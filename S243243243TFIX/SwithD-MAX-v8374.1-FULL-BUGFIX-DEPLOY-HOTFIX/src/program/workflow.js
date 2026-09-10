import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/workflow.js',area:'program',role:'workflow-engine',version:'7800.0.0'});
import crypto from 'node:crypto';

const id=prefix=>`${prefix}_${crypto.randomBytes(5).toString('hex')}`;
const q=s=>JSON.stringify(String(s??''));
const safe=s=>String(s||'item').replace(/[^A-Za-z0-9_.:-]/g,'_');
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?structuredClone(v):{};
const list=v=>Array.isArray(v)?v.map(String):[];
const positive=(v,fallback=0,max=300000)=>{const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(max,n)):fallback};
const position=v=>v&&typeof v==='object'?{x:Number(v.x)||0,y:Number(v.y)||0}:{x:0,y:0};
const rect=v=>v&&typeof v==='object'?{x:Number(v.x)||0,y:Number(v.y)||0,width:Math.max(180,Number(v.width)||420),height:Math.max(120,Number(v.height)||260)}:{x:0,y:0,width:420,height:260};

export function normalizeWorkflowEdge(raw={}){
  return {
    id:safe(raw.id||id('edge')),
    from:safe(raw.from),
    event:safe(raw.event||'success'),
    to:safe(raw.to),
    condition:raw.condition==null?null:String(raw.condition),
    retry:Math.max(0,Math.min(20,Number(raw.retry)||0)),
    retryDelayMs:positive(raw.retryDelayMs,0,60000),
    errorTo:raw.errorTo?safe(raw.errorTo):null,
    map:obj(raw.map),
    assign:obj(raw.assign),
    timeoutMs:positive(raw.timeoutMs,0,300000),
    priority:Number.isFinite(Number(raw.priority))?Number(raw.priority):0,
    label:raw.label==null?null:String(raw.label),
    disabled:Boolean(raw.disabled)
  };
}

export function normalizeWorkflowGroup(raw={}){
  return {
    id:safe(raw.id||id('group')),
    label:String(raw.label||raw.name||'Group'),
    description:String(raw.description||''),
    rect:rect(raw.rect||raw),
    collapsed:Boolean(raw.collapsed),
    color:String(raw.color||'default')
  };
}

export function normalizeWorkflowNode(raw={},fallbackId=null){
  return {
    id:safe(raw.id||raw.name||fallbackId||id('node')),
    type:safe(raw.type||'action'),
    label:String(raw.label||raw.name||raw.id||fallbackId||'Action'),
    config:obj(raw.config),
    position:position(raw.position),
    groupId:raw.groupId?safe(raw.groupId):null,
    disabled:Boolean(raw.disabled),
    notes:String(raw.notes||'')
  };
}

export function validateWorkflow(flow){
  const issues=[],nodes=new Map((flow.nodes||[]).map(n=>[n.id,n])),groups=new Map((flow.groups||[]).map(g=>[g.id,g]));
  const nodeIds=new Set(),edgeIds=new Set(),groupIds=new Set();
  for(const g of flow.groups||[]){
    if(groupIds.has(g.id))issues.push({category:'Architecture Warning',severity:'warning',code:'FLOW_GROUP_ID_DUPLICATE',message:`Duplicate workflow group id '${g.id}'`,group:g.id});
    groupIds.add(g.id);
  }
  for(const n of flow.nodes||[]){
    if(!n.id)issues.push({category:'Broken Flow',severity:'error',code:'FLOW_NODE_ID',message:'Workflow node has no id'});
    if(nodeIds.has(n.id))issues.push({category:'Broken Flow',severity:'error',code:'FLOW_NODE_ID_DUPLICATE',message:`Duplicate workflow node id '${n.id}'`,node:n.id});
    nodeIds.add(n.id);
    if(!n.type)issues.push({category:'Architecture Warning',severity:'warning',code:'FLOW_NODE_TYPE',message:`Node ${n.id||'?'} has no type`});
    if(n.groupId&&!groups.has(n.groupId))issues.push({category:'Architecture Warning',severity:'warning',code:'FLOW_GROUP_MISSING',message:`Node '${n.id}' references missing group '${n.groupId}'`,node:n.id,group:n.groupId});
  }
  for(const e of flow.edges||[]){
    if(edgeIds.has(e.id))issues.push({category:'Architecture Warning',severity:'warning',code:'FLOW_EDGE_ID_DUPLICATE',message:`Duplicate workflow edge id '${e.id}'`,edge:e.id});
    edgeIds.add(e.id);
    if(!nodes.has(e.from))issues.push({category:'Broken Flow',severity:'error',code:'FLOW_EDGE_FROM',message:`Edge starts at missing node '${e.from}'`,edge:e.id});
    if(!nodes.has(e.to))issues.push({category:'Broken Flow',severity:'error',code:'FLOW_EDGE_TO',message:`Edge points to missing node '${e.to}'`,edge:e.id});
    if(e.from===e.to&&!e.retry&&!e.condition)issues.push({category:'Architecture Warning',severity:'warning',code:'FLOW_SELF_LOOP',message:`Node '${e.from}' loops to itself without retry or exit condition`,edge:e.id});
    if(e.errorTo&&!nodes.has(e.errorTo))issues.push({category:'Broken Flow',severity:'error',code:'FLOW_ERROR_TARGET',message:`Edge error target '${e.errorTo}' does not exist`,edge:e.id});
    if(e.timeoutMs<0||e.timeoutMs>300000)issues.push({category:'Performance Problem',severity:'warning',code:'FLOW_TIMEOUT_RANGE',message:`Edge '${e.id}' has an invalid timeout`,edge:e.id});
  }
  const enabledEdges=(flow.edges||[]).filter(e=>!e.disabled),incoming=new Map((flow.nodes||[]).map(n=>[n.id,0]));
  for(const e of enabledEdges)incoming.set(e.to,(incoming.get(e.to)||0)+1);
  for(const n of flow.nodes||[])if(!n.disabled&&(incoming.get(n.id)||0)===0&&!['start','page','event','trigger'].includes(n.type))issues.push({category:'Broken Flow',severity:'warning',code:'FLOW_UNREACHABLE',message:`Node '${n.id}' has no incoming path`,node:n.id});
  return issues;
}

export function normalizeWorkflow(input={}){
  const flow={name:safe(input.name||'MainFlow'),nodes:[],edges:[],groups:[]},seen=new Set(),groupSeen=new Set();
  for(const raw of input.groups||[]){let g=normalizeWorkflowGroup(raw);while(groupSeen.has(g.id))g={...g,id:id('group')};groupSeen.add(g.id);flow.groups.push(g)}
  for(const raw of input.nodes||[]){let node=normalizeWorkflowNode(raw);while(seen.has(node.id))node={...node,id:id('node')};seen.add(node.id);flow.nodes.push(node)}
  for(const raw of input.edges||[])flow.edges.push(normalizeWorkflowEdge(raw));
  return flow;
}

function uniqueNodeId(flow,wanted){let x=safe(wanted||id('node')),i=2;const ids=new Set(flow.nodes.map(n=>n.id));while(ids.has(x))x=`${safe(wanted||'Node')}${i++}`;return x}
function uniqueGroupId(flow,wanted){let x=safe(wanted||id('group')),i=2;const ids=new Set(flow.groups.map(g=>g.id));while(ids.has(x))x=`${safe(wanted||'Group')}${i++}`;return x}
function removeNodes(next,ids){const set=new Set(ids.map(String));next.nodes=next.nodes.filter(x=>!set.has(x.id));next.edges=next.edges.filter(x=>!set.has(x.from)&&!set.has(x.to)&&!set.has(x.errorTo));return next}

export function applyWorkflowOperation(flow,op={}){
  const next=structuredClone(normalizeWorkflow(flow));
  switch(op.type){
    case 'node.add': {const node=normalizeWorkflowNode(op.node);node.id=uniqueNodeId(next,node.id);if(node.groupId&&!next.groups.some(g=>g.id===node.groupId))node.groupId=null;next.nodes.push(node);break}
    case 'node.update': {const n=next.nodes.find(x=>x.id===op.id);if(!n)throw new Error(`Workflow node '${op.id}' not found`);const patch={...(op.patch||{})};if(patch.config!==undefined)patch.config=obj(patch.config);if(patch.position!==undefined)patch.position=position(patch.position);if(patch.groupId!==undefined)patch.groupId=patch.groupId?safe(patch.groupId):null;delete patch.id;Object.assign(n,patch);break}
    case 'node.remove': removeNodes(next,[op.id]);break;
    case 'nodes.remove': removeNodes(next,list(op.ids));break;
    case 'nodes.move': {const delta=position(op.delta),positions=obj(op.positions);for(const n of next.nodes){if(positions[n.id])n.position=position(positions[n.id]);else if((op.ids||[]).includes(n.id))n.position={x:n.position.x+delta.x,y:n.position.y+delta.y}}break}
    case 'nodes.duplicate': {
      const ids=new Set(list(op.ids)),offset=position(op.offset||{x:36,y:36}),mapping={};
      for(const n of next.nodes.filter(x=>ids.has(x.id))){const clone=structuredClone(n),wanted=`${n.id}_copy`;clone.id=uniqueNodeId(next,wanted);mapping[n.id]=clone.id;clone.position={x:n.position.x+offset.x,y:n.position.y+offset.y};next.nodes.push(clone)}
      for(const e of [...next.edges])if(ids.has(e.from)&&ids.has(e.to)){const clone=structuredClone(e);clone.id=safe(id('edge'));clone.from=mapping[e.from];clone.to=mapping[e.to];clone.errorTo=e.errorTo&&mapping[e.errorTo]?mapping[e.errorTo]:null;next.edges.push(clone)}
      next.lastOperation={mapping};break;
    }
    case 'nodes.group': {const ids=list(op.ids).filter(x=>next.nodes.some(n=>n.id===x));if(!ids.length)throw new Error('No nodes selected for grouping');let groupId=op.groupId?safe(op.groupId):null;if(!groupId){const xs=ids.map(x=>next.nodes.find(n=>n.id===x).position.x),ys=ids.map(x=>next.nodes.find(n=>n.id===x).position.y);groupId=uniqueGroupId(next,op.group?.id||'Group');next.groups.push(normalizeWorkflowGroup({...op.group,id:groupId,rect:{x:Math.min(...xs)-30,y:Math.min(...ys)-55,width:Math.max(320,Math.max(...xs)-Math.min(...xs)+250),height:Math.max(190,Math.max(...ys)-Math.min(...ys)+180)}}))}for(const n of next.nodes)if(ids.includes(n.id))n.groupId=groupId;break}
    case 'nodes.enable': {const ids=new Set(list(op.ids));for(const n of next.nodes)if(ids.has(n.id))n.disabled=false;break}
    case 'nodes.disable': {const ids=new Set(list(op.ids));for(const n of next.nodes)if(ids.has(n.id))n.disabled=true;break}
    case 'nodes.align': {const ids=new Set(list(op.ids)),selected=next.nodes.filter(n=>ids.has(n.id));if(selected.length<2)break;const axis=String(op.axis||'x'),mode=String(op.mode||'start');if(axis==='x'){const xs=selected.map(n=>n.position.x),target=mode==='center'?(Math.min(...xs)+Math.max(...xs))/2:mode==='end'?Math.max(...xs):Math.min(...xs);for(const n of selected)n.position.x=target}else{const ys=selected.map(n=>n.position.y),target=mode==='center'?(Math.min(...ys)+Math.max(...ys))/2:mode==='end'?Math.max(...ys):Math.min(...ys);for(const n of selected)n.position.y=target}break}
    case 'nodes.distribute': {const ids=new Set(list(op.ids)),selected=next.nodes.filter(n=>ids.has(n.id));if(selected.length<3)break;const axis=String(op.axis||'x'),key=axis==='y'?'y':'x';selected.sort((a,b)=>a.position[key]-b.position[key]);const start=selected[0].position[key],end=selected.at(-1).position[key],step=(end-start)/(selected.length-1);selected.forEach((n,i)=>n.position[key]=start+step*i);break}
    case 'nodes.ungroup': {const ids=new Set(list(op.ids));for(const n of next.nodes)if(ids.has(n.id))n.groupId=null;break}
    case 'group.add': {const g=normalizeWorkflowGroup(op.group);g.id=uniqueGroupId(next,g.id);next.groups.push(g);break}
    case 'group.update': {const g=next.groups.find(x=>x.id===op.id);if(!g)throw new Error(`Workflow group '${op.id}' not found`);const patch={...(op.patch||{})};if(patch.rect!==undefined)patch.rect=rect(patch.rect);delete patch.id;Object.assign(g,patch);break}
    case 'group.remove': {const id=String(op.id);next.groups=next.groups.filter(g=>g.id!==id);for(const n of next.nodes)if(n.groupId===id)n.groupId=null;break}
    case 'edge.add': {const edge=normalizeWorkflowEdge(op.edge||{});if(!next.nodes.some(n=>n.id===edge.from)||!next.nodes.some(n=>n.id===edge.to))throw new Error('Workflow edge endpoints must exist');next.edges.push(edge);break}
    case 'edge.duplicate': {const edge=next.edges.find(x=>x.id===op.id);if(!edge)throw new Error(`Workflow edge '${op.id}' not found`);const clone=structuredClone(edge);clone.id=safe(id('edge'));clone.label=clone.label?`${clone.label} copy`:null;next.edges.push(clone);break}
    case 'edge.remove': next.edges=next.edges.filter(x=>x.id!==op.id);break;
    case 'edge.update': {const i=next.edges.findIndex(x=>x.id===op.id);if(i<0)throw new Error(`Workflow edge '${op.id}' not found`);next.edges[i]=normalizeWorkflowEdge({...next.edges[i],...(op.patch||{}),id:next.edges[i].id});break}
    case 'edge.reconnect': {const i=next.edges.findIndex(x=>x.id===op.id);if(i<0)throw new Error(`Workflow edge '${op.id}' not found`);const patch={};if(op.from!=null)patch.from=safe(op.from);if(op.to!=null)patch.to=safe(op.to);if(!next.nodes.some(n=>n.id===(patch.from||next.edges[i].from))||!next.nodes.some(n=>n.id===(patch.to||next.edges[i].to)))throw new Error('Workflow edge endpoints must exist');next.edges[i]=normalizeWorkflowEdge({...next.edges[i],...patch,id:next.edges[i].id});break}
    case 'batch': {let result=next;for(const child of op.operations||[])result=applyWorkflowOperation(result,child);return normalizeWorkflow(result)}
    case 'replace': return normalizeWorkflow(op.workflow||{});
    default: throw new Error(`Unsupported workflow operation '${op.type}'`);
  }
  delete next.lastOperation;
  return next;
}

export function workflowToSwith(flow){
  const n=normalizeWorkflow(flow),lines=[`workflow ${n.name} {`];
  for(const group of n.groups){
    lines.push(`  group ${group.id} {`);
    lines.push(`    label ${q(group.label)}`);
    if(group.description)lines.push(`    description ${q(group.description)}`);
    lines.push(`    rect ${group.rect.x} ${group.rect.y} ${group.rect.width} ${group.rect.height}`);
    if(group.collapsed)lines.push('    collapsed true');
    if(group.color&&group.color!=='default')lines.push(`    color ${q(group.color)}`);
    lines.push('  }');
  }
  for(const node of n.nodes){
    lines.push(`  node ${node.id} ${node.type} {`);
    lines.push(`    label ${q(node.label)}`);
    lines.push(`    position ${Number(node.position?.x)||0} ${Number(node.position?.y)||0}`);
    if(node.groupId)lines.push(`    group ${node.groupId}`);
    if(node.disabled)lines.push('    disabled true');
    if(node.notes)lines.push(`    notes ${q(node.notes)}`);
    for(const [k,v] of Object.entries(node.config||{}))lines.push(`    config ${safe(k)} ${q(typeof v==='string'?v:JSON.stringify(v))}`);
    lines.push('  }');
  }
  for(const e of n.edges){
    const extra=[
      `edgeId ${q(e.id)}`,
      e.condition?`when ${q(e.condition)}`:'',e.retry?`retry ${e.retry}`:'',e.retryDelayMs?`retryDelay ${e.retryDelayMs}`:'',e.errorTo?`error -> ${e.errorTo}`:'',
      Object.keys(e.map||{}).length?`map ${q(JSON.stringify(e.map))}`:'',Object.keys(e.assign||{}).length?`assign ${q(JSON.stringify(e.assign))}`:'',e.timeoutMs?`timeout ${e.timeoutMs}`:'',e.priority?`priority ${e.priority}`:'',e.label?`edgeLabel ${q(e.label)}`:'',e.disabled?'disabled true':''
    ].filter(Boolean).join(' ');
    lines.push(`  edge ${e.from} ${e.event} -> ${e.to}${extra?' '+extra:''}`);
  }
  lines.push('}');return lines.join('\n');
}

export function workflowExecutionPlan(flow,{event='start',payload={}}={}){
  const f=normalizeWorkflow(flow),issues=validateWorkflow(f);if(issues.some(x=>x.severity==='error'))return {ok:false,issues,steps:[],transitions:[]};
  const byFrom=new Map();for(const e of f.edges.filter(x=>!x.disabled)){if(!byFrom.has(e.from))byFrom.set(e.from,[]);byFrom.get(e.from).push(e)}for(const entries of byFrom.values())entries.sort((a,b)=>(b.priority||0)-(a.priority||0));
  const enabled=f.nodes.filter(n=>!n.disabled),starts=enabled.filter(n=>n.type==='start'||(n.type==='event'&&n.config?.event===event));
  const queue=(starts.length?starts:enabled.filter(n=>!f.edges.some(e=>!e.disabled&&e.to===n.id))).map(n=>n.id),steps=[],transitions=[],visited=new Set();
  while(queue.length&&steps.length<1000){const nid=queue.shift();if(visited.has(nid))continue;visited.add(nid);const node=enabled.find(n=>n.id===nid);if(!node)continue;steps.push({node:nid,type:node.type,label:node.label,config:node.config,payload,groupId:node.groupId});for(const e of byFrom.get(nid)||[]){transitions.push({edge:e.id,from:e.from,to:e.to,event:e.event,condition:e.condition,map:e.map,assign:e.assign,retry:e.retry,retryDelayMs:e.retryDelayMs,timeoutMs:e.timeoutMs,priority:e.priority,errorTo:e.errorTo});if(!visited.has(e.to))queue.push(e.to)}}
  return {ok:true,issues,steps,transitions,groups:f.groups,unvisited:enabled.filter(n=>!visited.has(n.id)).map(n=>n.id)};
}


export function workflowMetrics(input){
  const flow=normalizeWorkflow(input),issues=validateWorkflow(flow),enabledNodes=flow.nodes.filter(n=>!n.disabled),enabledEdges=flow.edges.filter(e=>!e.disabled),incoming=new Map(flow.nodes.map(n=>[n.id,0])),outgoing=new Map(flow.nodes.map(n=>[n.id,0]));
  for(const e of enabledEdges){incoming.set(e.to,(incoming.get(e.to)||0)+1);outgoing.set(e.from,(outgoing.get(e.from)||0)+1)}
  const branches=enabledNodes.filter(n=>(outgoing.get(n.id)||0)>1).length,retries=enabledEdges.filter(e=>e.retry>0).length,errorPaths=enabledEdges.filter(e=>e.errorTo).length,unreachable=enabledNodes.filter(n=>(incoming.get(n.id)||0)===0&&!['start','event','trigger','page'].includes(n.type)).length;
  return Object.freeze({nodes:flow.nodes.length,enabledNodes:enabledNodes.length,disabledNodes:flow.nodes.length-enabledNodes.length,edges:flow.edges.length,enabledEdges:enabledEdges.length,groups:flow.groups.length,branches,retries,errorPaths,unreachable,maxFanout:Math.max(0,...outgoing.values()),errors:issues.filter(x=>x.severity==='error').length,warnings:issues.filter(x=>x.severity!=='error').length});
}
export const WORKFLOW_NODE_CATEGORIES=Object.freeze({
  Flow:Object.freeze(['start','end','page','navigate','subflow','event','trigger']),
  Logic:Object.freeze(['condition','switch','loop','foreach','parallel','delay','transform']),
  Data:Object.freeze(['variable','state','query','database','repository','cache']),
  Backend:Object.freeze(['action','rpc','service','capability','worker','job']),
  Security:Object.freeze(['auth','session','validate','authorize','permission']),
  Integration:Object.freeze(['http','emit','notification','webhook','queue']),
  Reliability:Object.freeze(['error','retry','fallback','timeout','checkpoint'])
});
export function workflowCatalog(){return WORKFLOW_NODE_CATEGORIES}
