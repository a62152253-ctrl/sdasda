import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/workflow-intelligence.js',area:'program',role:'workflow-intelligence',version:'5300.0.0'});
import crypto from 'node:crypto';
import {normalizeWorkflow,validateWorkflow} from './workflow.js';

const uid=(prefix='Node')=>`${prefix}${crypto.randomBytes(3).toString('hex')}`;
const human=s=>String(s||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[._-]+/g,' ').replace(/\b\w/g,x=>x.toUpperCase());
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'');

export const WORKFLOW_NODE_SPECS=Object.freeze({
  start:{title:'Start',inputs:[],outputs:['success'],required:[],terminal:false},
  event:{title:'Event',inputs:[],outputs:['success','failure'],required:['event'],terminal:false},
  page:{title:'Page',inputs:['enter'],outputs:['success','submit','cancel'],required:['page'],terminal:false},
  action:{title:'Action',inputs:['input'],outputs:['success','failure'],required:[],terminal:false},
  capability:{title:'Capability',inputs:['input'],outputs:['success','failure'],required:['capability'],terminal:false},
  subflow:{title:'Subflow',inputs:['input'],outputs:['success','failure'],required:['workflow'],terminal:false},
  validate:{title:'Validate',inputs:['input'],outputs:['valid','invalid'],required:['rule'],terminal:false},
  authorize:{title:'Authorize',inputs:['input'],outputs:['success','unauthorized'],required:[],terminal:false},
  database:{title:'Database',inputs:['input'],outputs:['success','notFound','failure'],required:['operation'],terminal:false},
  query:{title:'Query',inputs:['input'],outputs:['success','empty','failure'],required:['model'],terminal:false},
  rpc:{title:'Server Function',inputs:['input'],outputs:['success','failure'],required:['function'],terminal:false},
  navigate:{title:'Navigate',inputs:['input'],outputs:['success'],required:['page'],terminal:false},
  condition:{title:'Condition',inputs:['input'],outputs:['true','false'],required:['expression'],terminal:false},
  switch:{title:'Switch',inputs:['input'],outputs:['default'],required:['field'],terminal:false},
  loop:{title:'Loop',inputs:['input'],outputs:['continue','done'],required:['while'],terminal:false},
  foreach:{title:'For each',inputs:['input'],outputs:['success','empty','failure'],required:['source'],terminal:false},
  notification:{title:'Notification',inputs:['input'],outputs:['success','failure'],required:['channel'],terminal:false},
  session:{title:'Session',inputs:['input'],outputs:['success','failure'],required:['operation'],terminal:false},
  auth:{title:'Authentication',inputs:['input'],outputs:['success','failure'],required:['operation'],terminal:false},
  transform:{title:'Transform',inputs:['input'],outputs:['success','failure'],required:[],terminal:false},
  variable:{title:'Variable',inputs:['input'],outputs:['success'],required:['key'],terminal:false},
  state:{title:'State',inputs:['input'],outputs:['success'],required:['key'],terminal:false},
  'state.set':{title:'Set State',inputs:['input'],outputs:['success'],required:['key'],terminal:false},
  'state.toggle':{title:'Toggle State',inputs:['input'],outputs:['success'],required:['key'],terminal:false},
  emit:{title:'Emit Event',inputs:['input'],outputs:['success'],required:['event'],terminal:false},
  delay:{title:'Delay',inputs:['input'],outputs:['success'],required:['duration'],terminal:false},
  parallel:{title:'Parallel',inputs:['input'],outputs:['success','failure'],required:[],terminal:false},
  error:{title:'Throw Error',inputs:['input'],outputs:['failure'],required:['message'],terminal:false},
  end:{title:'End',inputs:['input'],outputs:[],required:[],terminal:true}
});

function nodeSpec(node){return WORKFLOW_NODE_SPECS[node?.type]||WORKFLOW_NODE_SPECS.action}
function pageByRef(model,ref){const n=norm(ref);return model?.pages?.find(p=>norm(p.name)===n||norm(p.route)===n)||null}
function nodeOrPage(model,flow,ref){return flow.nodes.find(n=>n.id===ref||norm(n.label)===norm(ref))||pageByRef(model,ref)}
function usesAuthenticatedIdentity(page){return Boolean(page?.commands?.some(c=>/user\s+current|session\s+current|auth\.user|currentUser/i.test(`${c.command} ${(c.args||[]).join(' ')}`)))}
function requiresAuth(page){return Boolean(page?.commands?.some(c=>/auth\s+require|require\s+auth/i.test(`${c.command} ${(c.args||[]).join(' ')}`)))}
function hasModel(model,name){return Boolean(model?.models?.some(m=>norm(m.name)===norm(name)))}
function hasPage(model,name){return Boolean(pageByRef(model,name))}
function hasCapability(model,name){return Boolean(model?.capabilities?.some(x=>norm(x).includes(norm(name))))}
function idFor(flow,base){let x=base,i=2;const ids=new Set(flow.nodes.map(n=>n.id));while(ids.has(x))x=`${base}${i++}`;return x}

export function validateWorkflowSemantic(input,model=null){
  const flow=normalizeWorkflow(input),issues=[...validateWorkflow(flow)],byId=new Map(flow.nodes.map(n=>[n.id,n]));
  const outgoing=new Map(flow.nodes.map(n=>[n.id,[]]));
  const incoming=new Map(flow.nodes.map(n=>[n.id,[]]));
  for(const edge of flow.edges){(outgoing.get(edge.from)||[]).push(edge);(incoming.get(edge.to)||[]).push(edge);const spec=nodeSpec(byId.get(edge.from));if(spec.outputs.length&&!spec.outputs.includes(edge.event)&&!['success','failure','error'].includes(edge.event))issues.push({category:'Broken Flow',severity:'warning',code:'FLOW_EVENT_UNKNOWN',message:`${edge.from} emits '${edge.event}', but ${human(byId.get(edge.from)?.type)} normally emits ${spec.outputs.join(', ')}`,edge:edge.id,node:edge.from});if(edge.errorTo&&!byId.has(edge.errorTo)&&!pageByRef(model,edge.errorTo))issues.push({category:'Broken Flow',severity:'error',code:'FLOW_ERROR_TARGET_UNKNOWN',message:`Error branch from '${edge.from}' points to missing '${edge.errorTo}'`,edge:edge.id});}
  for(const node of flow.nodes){const spec=nodeSpec(node);for(const key of spec.required)if(node.config?.[key]==null||node.config?.[key]==='')issues.push({category:'Missing Dependency',severity:'warning',code:'FLOW_NODE_CONFIG',message:`${node.label||node.id} requires '${key}' configuration`,node:node.id,field:key});const outs=outgoing.get(node.id)||[];if(!spec.terminal&&outs.length===0&&!['page'].includes(node.type))issues.push({category:'Broken Flow',severity:'warning',code:'FLOW_DEAD_END',message:`${node.label||node.id} has no outgoing path`,node:node.id});const duplicateKeys=new Set();for(const e of outs){const k=`${e.event}|${e.condition||''}`;if(duplicateKeys.has(k)&&!e.condition)issues.push({category:'Architecture Warning',severity:'warning',code:'FLOW_AMBIGUOUS_BRANCH',message:`${node.label||node.id} has more than one '${e.event}' branch without conditions`,node:node.id});duplicateKeys.add(k)}if(node.type==='page'&&model){const page=pageByRef(model,node.config?.page||node.label||node.id);if(!page)issues.push({category:'Missing Dependency',severity:'warning',code:'FLOW_PAGE_MISSING',message:`Workflow node '${node.label||node.id}' references a page that does not exist`,node:node.id});}
    if(node.type==='subflow'&&model){const target=String(node.config?.workflow||'');if(target&&!model.workflows?.some(w=>w.name===target||w.id===target))issues.push({category:'Missing Dependency',severity:'error',code:'FLOW_SUBFLOW_MISSING',message:`Subflow '${node.label||node.id}' references missing workflow '${target}'`,node:node.id,workflow:target});}
    if(node.type==='capability'&&node.config?.capability&&/\s/.test(String(node.config.capability)))issues.push({category:'Type Error',severity:'warning',code:'FLOW_CAPABILITY_NAME',message:`Capability '${node.config.capability}' should use a canonical dotted name`,node:node.id});
    if(Number(node.config?.timeoutMs)>300000)issues.push({category:'Performance Problem',severity:'warning',code:'FLOW_NODE_TIMEOUT',message:`${node.label||node.id} timeout exceeds the 5 minute Workflow safety limit`,node:node.id});}
  // Detect cycles, but allow explicit retry/self-loop patterns.
  const visiting=new Set(),done=new Set();
  const dfs=id=>{if(done.has(id))return;if(visiting.has(id)){issues.push({category:'Architecture Warning',severity:'info',code:'FLOW_CYCLE',message:`Workflow contains a cycle through '${id}'. Make sure it has an exit condition.`,node:id});return}visiting.add(id);for(const e of outgoing.get(id)||[])if(e.to!==id)dfs(e.to);visiting.delete(id);done.add(id)};
  for(const n of flow.nodes)dfs(n.id);
  const seen=new Set();return issues.filter(x=>{const key=`${x.code}|${x.node||''}|${x.edge||''}|${x.message}`;if(seen.has(key))return false;seen.add(key);return true});
}

function bridgeNode(flow,type,label,config,positionIndex=0){return {id:idFor(flow,label.replace(/[^A-Za-z0-9]/g,'')||uid('Node')),type,label,config,position:{x:300+positionIndex*210,y:180}}}
function plan(id,title,description,nodes,events,{security=0,confidence=.8,why=[],requirements=[],warnings=[]}={}){return {id,title,description,nodes,events,security,confidence,why,requirements,warnings,operations:[]}}

export function recommendMagicConnections(model,input,{from,to,event='success',intent=''}={}){
  const flow=normalizeWorkflow(input),fromObj=nodeOrPage(model,flow,from),toObj=nodeOrPage(model,flow,to);if(!fromObj||!toObj)return {ok:false,reason:'Both source and target must exist in the Workflow or project pages',plans:[]};
  const fromId=flow.nodes.find(n=>n===fromObj)?.id||String(fromObj.name),toId=flow.nodes.find(n=>n===toObj)?.id||String(toObj.name);
  const targetPage=pageByRef(model,toObj.name||toObj.label||to),sourcePage=pageByRef(model,fromObj.name||fromObj.label||from);
  const direct=plan('direct','Direct connection',`${fromId}.${event} → ${toId}`,[],[{from:fromId,event,to:toId}],{confidence:.72,why:['No intermediate dependency was inferred.']});
  const plans=[direct];
  const fromLooksRegister=/register|signup|createaccount/.test(norm(fromId)+norm(sourcePage?.name)),targetProtected=usesAuthenticatedIdentity(targetPage)||requiresAuth(targetPage)||/dashboard|account|settings|admin|profile/.test(norm(targetPage?.name||toId));
  if(fromLooksRegister&&targetProtected){
    const session=bridgeNode(flow,'session','CreateSession',{operation:'create'},0),recommendedNodes=[session],recommendedEvents=[{from:fromId,event,to:session.id},{from:session.id,event:'success',to:toId}];
    plans.unshift(plan('recommended','Recommended auth handoff','Create a session before entering authenticated application pages.',recommendedNodes,recommendedEvents,{security:2,confidence:.97,requirements:[hasModel(model,'User')?null:'User model'].filter(Boolean),why:['The source looks like registration.','The destination consumes or likely requires authenticated identity.','A session boundary prevents redirect loops and anonymous current-user access.']}));
    if(hasPage(model,'VerifyEmail')||hasCapability(model,'verifyemail')){const verify=bridgeNode(flow,'action','VerifyEmail',{operation:'auth.verifyEmail'},0),secureSession=bridgeNode({...flow,nodes:[...flow.nodes,verify]},'session','CreateSession',{operation:'create'},1);plans.unshift(plan('secure','More secure: verify email first','Verify identity, create session, then enter the protected page.',[verify,secureSession],[{from:fromId,event,to:verify.id},{from:verify.id,event:'success',to:secureSession.id},{from:secureSession.id,event:'success',to:toId}],{security:3,confidence:.99,requirements:[hasModel(model,'User')?null:'User model'].filter(Boolean),why:['Email verification is available in this project.','The target is an authenticated area.','Session creation happens only after verification succeeds.']}))}
  }
  if(/delete|remove|destroy/.test(norm(intent)+norm(fromId))){const auth=bridgeNode(flow,'authorize','Authorize',{operation:'permission.check'},0),confirm=bridgeNode({...flow,nodes:[...flow.nodes,auth]},'validate','ConfirmAction',{rule:'confirmed == true'},1);plans.unshift(plan('safe-mutation','Safe destructive action','Authorize and validate confirmation before the destructive action.',[auth,confirm],[{from:fromId,event,to:auth.id},{from:auth.id,event:'success',to:confirm.id},{from:confirm.id,event:'valid',to:toId}],{security:3,confidence:.9,why:['Destructive actions should be authorized and explicitly confirmed.']}))}
  if(/database|create|save|update/.test(norm(intent)+norm(toObj.type||''))&&hasModel(model,'User')){const valid=bridgeNode(flow,'validate','ValidateInput',{rule:'input.valid'},0),auth=bridgeNode({...flow,nodes:[...flow.nodes,valid]},'authorize','Authorize',{operation:'permission.check'},1);plans.push(plan('validated','Validate + authorize','Validate input and authorization before continuing.',[valid,auth],[{from:fromId,event,to:valid.id},{from:valid.id,event:'valid',to:auth.id},{from:auth.id,event:'success',to:toId}],{security:2,confidence:.84,why:['The target looks like a mutation or database operation.']}))}
  for(const p of plans){p.requirements=p.requirements.filter(Boolean);p.operations=[...p.nodes.map(node=>({type:'node.add',node})),...p.events.map(edge=>({type:'edge.add',edge:{...edge,retry:0}}))]}
  return {ok:true,from:fromId,to:toId,event,analysis:{source:{id:fromId,type:fromObj.type||'page'},target:{id:toId,type:toObj.type||'page',authenticated:targetProtected},facts:{userModel:hasModel(model,'User'),verifyEmail:hasPage(model,'VerifyEmail')||hasCapability(model,'verifyemail')}},plans};
}

export function applyMagicConnectionPlan(input,plan){let flow=normalizeWorkflow(input);for(const op of plan?.operations||[]){if(op.type==='node.add'){if(!flow.nodes.some(n=>n.id===op.node.id))flow.nodes.push(structuredClone(op.node))}else if(op.type==='edge.add'){const edge={id:uid('edge'),condition:null,errorTo:null,retry:0,...structuredClone(op.edge)};if(!flow.edges.some(e=>e.from===edge.from&&e.to===edge.to&&e.event===edge.event))flow.edges.push(edge)}}return flow}

export function workflowInsights(model,flow){const issues=validateWorkflowSemantic(flow,model),insights=[];for(const issue of issues){let action=null;if(issue.code==='FLOW_DEAD_END'){const target=model.pages?.find(p=>/dashboard|home/i.test(p.name));if(target)action={kind:'magic-connect',from:issue.node,to:target.name,event:'success'}}if(issue.code==='FLOW_NODE_CONFIG')action={kind:'configure-node',node:issue.node,field:issue.field};insights.push({...issue,action})}return insights.sort((a,b)=>({error:0,warning:1,info:2}[a.severity]??3)-({error:0,warning:1,info:2}[b.severity]??3))}

export function autoLayoutWorkflow(input,{xGap=230,yGap=130,startX=70,startY=70}={}){
  const flow=normalizeWorkflow(input),incoming=new Map(flow.nodes.map(n=>[n.id,0])),next=new Map(flow.nodes.map(n=>[n.id,[]]));
  for(const e of flow.edges){incoming.set(e.to,(incoming.get(e.to)||0)+1);if(next.has(e.from))next.get(e.from).push(e.to)}
  const roots=flow.nodes.filter(n=>['start','event','page'].includes(n.type)||(incoming.get(n.id)||0)===0).map(n=>n.id),queue=roots.map(id=>[id,0]),layer=new Map();
  while(queue.length){const [id,d]=queue.shift();if(layer.has(id)&&layer.get(id)<=d)continue;layer.set(id,d);for(const to of next.get(id)||[])queue.push([to,d+1])}
  for(const n of flow.nodes)if(!layer.has(n.id))layer.set(n.id,Math.max(0,...layer.values())+1);
  const rows=new Map();for(const n of flow.nodes){const d=layer.get(n.id)||0;if(!rows.has(d))rows.set(d,[]);rows.get(d).push(n)}
  for(const [d,nodes] of rows)nodes.forEach((n,i)=>{n.position={x:startX+d*xGap,y:startY+i*yGap}});
  return flow;
}
function pathValue(obj,path){return String(path||'').split('.').filter(Boolean).reduce((v,k)=>v==null?undefined:v[k],obj)}
function setPath(obj,path,value){const parts=String(path||'').split('.').filter(Boolean);if(!parts.length)return obj;let at=obj;for(let i=0;i<parts.length-1;i++){const k=parts[i];if(!at[k]||typeof at[k]!=='object')at[k]={};at=at[k]}at[parts.at(-1)]=value;return obj}
function literal(v){const s=String(v??'').trim();if(s==='true')return true;if(s==='false')return false;if(s==='null')return null;if(/^[-+]?\d+(\.\d+)?$/.test(s))return Number(s);return s.replace(/^['"]|['"]$/g,'')}
function conditionPath(p){const s=String(p||'');if(s.startsWith('$.'))return 'payload.'+s.slice(2);if(s.startsWith('$'))return 'payload.'+s.slice(1);return s}function conditionResult(expr,ctx){const s=String(expr||'').trim();if(!s)return true;const m=s.match(/^([A-Za-z_$][\w.$]*)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);if(!m)return Boolean(pathValue(ctx,conditionPath(s)));const a=pathValue(ctx,conditionPath(m[1])),b=literal(m[3]);return ({'==':()=>a==b,'!=':()=>a!=b,'>':()=>a>b,'<':()=>a<b,'>=':()=>a>=b,'<=':()=>a<=b}[m[2]])()}
function emittedEvent(node,ctx,output){if(node.type==='condition')return conditionResult(node.config?.expression,{...ctx,payload:ctx.payload})?'true':'false';if(node.type==='switch')return String(output?.$switch??'default');if(node.type==='loop')return output?.loopContinue?'continue':'done';if(node.type==='validate')return ctx.valid===false?'invalid':'valid';if(node.type==='authorize'||node.type==='auth')return ctx.authorized===false?'unauthorized':'success';if(['query','foreach'].includes(node.type)&&Array.isArray(output)&&output.length===0)return'empty';if(node.type==='error'||ctx.failNode===node.id)return'failure';return'success'}
function mappedPayload(payload,edge,context={}){
  const source={payload,...payload,state:context.state||{},context};
  let out=Object.keys(edge.map||{}).length?{}:(payload&&typeof payload==='object'?structuredClone(payload):{value:payload});
  for(const [target,from] of Object.entries(edge.map||{})){const value=typeof from==='string'?pathValue(source,String(from).replace(/^\$\./,'').replace(/^\$/,'payload')):from;setPath(out,target,value)}
  for(const [target,value] of Object.entries(edge.assign||{}))setPath(out,target,value);
  return out;
}
function transformDryRun(node,payload){const c=node.config||{};if(c.operation==='pick'&&payload&&typeof payload==='object'){const out={};for(const key of c.keys||[])out[key]=payload[key];return out}if(c.operation==='rename'&&payload&&typeof payload==='object'){const out={...payload};for(const [from,to] of Object.entries(c.map||{})){if(from in out){out[to]=out[from];delete out[from]}}return out}if(c.operation==='merge')return {...(payload&&typeof payload==='object'?payload:{}),...(c.value&&typeof c.value==='object'?c.value:{})};return payload}
function dryNodeValue(node,payload,context,visit=1){if(node.type==='transform')return transformDryRun(node,payload);if(node.type==='switch'){const value=pathValue({payload,...payload,state:context.state||{}},String(node.config?.field||'payload.status').replace(/^\$\.?/,'payload.'));return {...(payload&&typeof payload==='object'?payload:{value:payload}),$switch:String(value??node.config?.default??'default')}}if(node.type==='loop'){const index=Math.max(0,visit-1),max=Math.max(1,Math.min(1000,Number(node.config?.maxIterations)||100)),ctx={...(payload&&typeof payload==='object'?payload:{value:payload}),payload,index,state:context.state||{}};return {...(payload&&typeof payload==='object'?payload:{value:payload}),$loop:{node:node.id,index,max},loopContinue:index<max&&conditionResult(node.config?.while||node.config?.condition||'true',ctx)}}if(node.type==='foreach'){const root={payload,...(payload&&typeof payload==='object'?payload:{}),state:context.state||{}},source=String(node.config?.source||'payload.items').replace(/^\$\.?/,'payload.'),items=pathValue(root,source);return Array.isArray(items)?items.slice(0,Math.max(1,Math.min(1000,Number(node.config?.maxItems)||250))):[]}if(node.type==='variable'){const out=payload&&typeof payload==='object'?structuredClone(payload):{value:payload};setPath(out,node.config?.key||node.label,node.config?.value===undefined?pathValue({payload,...out},String(node.config?.from||'payload').replace(/^\$\.?/,'payload.')):node.config.value);return out}if(node.type==='state'||node.type==='state.set'){const key=node.config?.key||node.label;context.state=context.state||{};context.state[key]=node.config?.value===undefined?payload:node.config.value;return context.state[key]}if(node.type==='state.toggle'){const key=node.config?.key||node.label;context.state=context.state||{};context.state[key]=!context.state[key];return context.state[key]}if(node.type==='emit')return {event:node.config?.event||node.label,payload};if(node.type==='error')return {error:node.config?.message||node.label};return payload}

export function simulateWorkflow(input,model=null,{startId=null,event='start',context={},maxSteps=200,maxDepth=8,_depth=0}={}){
  const flow=normalizeWorkflow(input),issues=validateWorkflowSemantic(flow,model);if(issues.some(x=>x.severity==='error'))return {ok:false,dryRun:true,issues,trace:[],reason:'Workflow has structural errors'};
  if(_depth>maxDepth)return {ok:false,dryRun:true,issues,trace:[],reason:'Subflow depth limit exceeded'};
  const enabledNodes=flow.nodes.filter(n=>!n.disabled),enabledEdges=flow.edges.filter(e=>!e.disabled),roots=startId?[startId]:enabledNodes.filter(n=>n.type==='start'||(n.type==='event'&&(!n.config?.event||n.config.event===event))),fallback=enabledNodes.filter(n=>!enabledEdges.some(e=>e.to===n.id));
  const initialPayload=context.payload&&typeof context.payload==='object'?context.payload:{};
  const queue=(roots.length?roots:fallback).map(n=>({id:typeof n==='string'?n:n.id,payload:structuredClone(initialPayload),via:null,attempt:0})),trace=[],visits=new Map(),runtimeContext={...context,state:{...(context.state||{})}};
  while(queue.length&&trace.length<maxSteps){
    const item=queue.shift(),node=enabledNodes.find(n=>n.id===item.id);if(!node){trace.push({node:item.id,status:'missing'});continue}
    const count=(visits.get(node.id)||0)+1;visits.set(node.id,count);const visitLimit=node.type==='loop'?Math.max(2,Math.min(1000,Number(node.config?.maxIterations)||100)+1):Math.max(5,(item.attempt||0)+5);if(count>visitLimit){trace.push({node:node.id,type:node.type,status:'cycle-limit'});continue}
    const localCtx={...runtimeContext,...item.payload,payload:item.payload},sideEffect=['database','rpc','notification','auth','session','capability'].includes(node.type);
    let output=dryNodeValue(node,item.payload,runtimeContext,count),subflow=null;
    if(node.type==='subflow'&&model){const target=model.workflows?.find(w=>w.name===node.config?.workflow||w.id===node.config?.workflow);if(target){subflow=simulateWorkflow(target,model,{context:{...runtimeContext,payload:item.payload},maxSteps:Math.max(20,maxSteps-trace.length),maxDepth,_depth:_depth+1});output={...item.payload,$subflow:{name:target.name,ok:subflow.ok}}}}
    if(node.type==='foreach'&&model&&node.config?.workflow&&Array.isArray(output)){const target=model.workflows?.find(w=>w.name===node.config.workflow||w.id===node.config.workflow);if(target){const traces=[],values=[];for(let i=0;i<output.length;i++){const r=simulateWorkflow(target,model,{context:{...runtimeContext,payload:{item:output[i],index:i,parent:item.payload}},maxSteps:Math.max(20,maxSteps-trace.length),maxDepth,_depth:_depth+1});traces.push(r);values.push(r.trace?.at(-1)?.output??output[i])}subflow={ok:traces.every(x=>x.ok),items:traces};output=values}}
    const emitted=emittedEvent(node,localCtx,output);
    const edgeCtx={...localCtx,...(output&&typeof output==='object'&&!Array.isArray(output)?output:{}),payload:output};
    let candidates=enabledEdges.filter(e=>e.from===node.id&&(e.event===emitted||e.event==='always'||e.event==='next'||(emitted==='success'&&e.event==='success'))).filter(e=>!e.condition||conditionResult(e.condition,edgeCtx)).sort((a,b)=>(b.priority||0)-(a.priority||0));
    if(node.type==='switch'&&!candidates.some(e=>e.event===emitted)){const fallbackEdge=enabledEdges.filter(e=>e.from===node.id&&e.event==='default'&&(!e.condition||conditionResult(e.condition,edgeCtx))).sort((a,b)=>(b.priority||0)-(a.priority||0));if(fallbackEdge.length)candidates=fallbackEdge}
    if(emitted==='failure'&&!candidates.length){const errorEdge=enabledEdges.find(e=>e.from===node.id&&e.errorTo);if(errorEdge)candidates=[{...errorEdge,to:errorEdge.errorTo,event:'error'}]}
    const next=candidates.map(edge=>({edge:edge.id,to:edge.to,event:edge.event,payload:mappedPayload(output,edge,runtimeContext),retry:edge.retry,retryDelayMs:edge.retryDelayMs,timeoutMs:edge.timeoutMs,priority:edge.priority}));
    trace.push({node:node.id,type:node.type,label:node.label,event:emitted,config:node.config,input:item.payload,output,sideEffect,attempt:item.attempt||0,via:item.via,next:next.map(x=>({edge:x.edge,to:x.to,event:x.event,retry:x.retry,timeoutMs:x.timeoutMs,priority:x.priority,payload:x.payload})),subflow:subflow?{ok:subflow.ok,trace:subflow.trace,issues:subflow.issues}:null});
    for(const n of next)queue.push({id:n.to,payload:n.payload,via:n.edge,attempt:0});
  }
  const truncated=queue.length>0;return {ok:!truncated,dryRun:true,issues,trace,truncated,visited:[...visits.keys()],unvisited:enabledNodes.filter(n=>!visits.has(n.id)).map(n=>n.id),state:runtimeContext.state,note:'Dry-run evaluates control flow, subflows, data mapping and retry/error metadata without performing database/RPC/notification/capability side effects.'};
}

