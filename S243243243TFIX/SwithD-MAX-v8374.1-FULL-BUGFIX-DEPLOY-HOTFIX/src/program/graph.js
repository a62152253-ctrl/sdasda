import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/graph.js',area:'program',role:'graph-projection-engine',version:'7100.0.0'});

export const PROGRAM_GRAPH_PROJECTIONS=Object.freeze({
  program:{kinds:null,relations:null},
  dependency:{kinds:['application','package','feature','function','service-function','service','component','resource','model','database','worker','job'],relations:['depends-on','calls','queries','references','contains']},
  api:{kinds:['route','service','service-function','middleware','security-boundary','permission','model'],relations:['contains','calls','requires','queries','routes-to']},
  database:{kinds:['database','model','table','field','query','relation','function','service-function'],relations:['contains','queries','references','calls']},
  runtime:{kinds:['service-function','worker','job','schedule','queue','event','event-handler','effect','resource'],relations:['contains','calls','triggers','emits','handles','depends-on']},
  workflow:{kinds:['workflow','event','event-handler','job','schedule','function','service-function','page'],relations:['contains','triggers','emits','handles','calls','routes-to']},
  infra:{kinds:['infrastructure','environment','service','worker','queue','database','resource','package'],relations:['contains','depends-on','requires']},
  security:{kinds:['security-boundary','permission','service-function','route','page','resource'],relations:['contains','requires','calls','routes-to']}
});

const graphOf=model=>model?.graph||model?.unified||model;
const norm=v=>String(v??'').trim().toLowerCase();

export function projectProgramGraph(model,projection='program',{kinds=null,relations=null,includeUnresolved=true}={}){
  const graph=graphOf(model);
  if(!graph?.entities||!graph?.relations)return Object.freeze({projection:typeof projection==='string'?projection:'custom',nodes:Object.freeze([]),edges:Object.freeze([]),stats:Object.freeze({nodes:0,edges:0,kinds:0,relationTypes:0,unresolvedEdges:0})});
  const preset=typeof projection==='string'?(PROGRAM_GRAPH_PROJECTIONS[projection]||PROGRAM_GRAPH_PROJECTIONS.program):(projection||{});
  const kindSet=new Set(kinds||preset.kinds||graph.entities.map(x=>x.kind));
  const relSet=new Set(relations||preset.relations||graph.relations.map(x=>x.type));
  const nodes=graph.entities.filter(x=>kindSet.has(x.kind)),ids=new Set(nodes.map(x=>x.id));
  const edges=graph.relations.filter(x=>relSet.has(x.type)&&ids.has(x.from)&&((x.to&&ids.has(x.to))||(includeUnresolved&&!x.to&&x.toRef)));
  const unresolvedEdges=edges.filter(x=>!x.to&&x.toRef).length;
  return Object.freeze({projection:typeof projection==='string'?projection:'custom',nodes:Object.freeze(nodes),edges:Object.freeze(edges),stats:Object.freeze({nodes:nodes.length,edges:edges.length,kinds:new Set(nodes.map(x=>x.kind)).size,relationTypes:new Set(edges.map(x=>x.type)).size,unresolvedEdges})});
}

export function graphNode(model,ref){
  const graph=graphOf(model);if(!graph?.entities)return null;
  const value=String(ref??'');
  const direct=graph.entities.find(x=>x.id===value);if(direct)return direct;
  const key=norm(value),indexes=graph.indexes||{};
  for(const index of [indexes.byQualifiedName,indexes.byRoute,indexes.byName]){
    const ids=index?.[key];if(ids?.length===1){const id=ids[0];return graph.entities.find(x=>x.id===id)||null}
  }
  const matches=graph.entities.filter(x=>norm(x.qualifiedName)===key||norm(x.attributes?.route)===key||norm(x.name)===key);
  return matches.length===1?matches[0]:null;
}

export function graphNeighbors(model,ref,{direction='both',types=null}={}){
  const graph=graphOf(model),node=graphNode(graph,ref);if(!node)return[];
  const allowed=types?new Set(types):null,out=[],seen=new Set();
  for(const relation of graph.relations||[]){
    if(allowed&&!allowed.has(relation.type))continue;
    const hit=((direction==='out'||direction==='both')&&relation.from===node.id)||((direction==='in'||direction==='both')&&relation.to===node.id);
    if(hit&&!seen.has(relation.id)){seen.add(relation.id);out.push(relation)}
  }
  return out;
}

export function graphImpact(model,ref,{direction='in',types=null,maxDepth=6,includeStart=false}={}){
  const graph=graphOf(model),start=graphNode(graph,ref);if(!start)return Object.freeze({start:null,nodes:Object.freeze([]),edges:Object.freeze([]),depth:0,truncated:false});
  const limit=Math.max(0,Math.min(50,Number(maxDepth)||0)),allowed=types?new Set(types):null;
  const visited=new Map([[start.id,0]]),edgeIds=new Set(),queue=[start.id];let truncated=false;
  while(queue.length){
    const id=queue.shift(),depth=visited.get(id)||0;if(depth>=limit){if((graph.relations||[]).some(r=>(!allowed||allowed.has(r.type))&&((direction!=='out'&&r.to===id)||(direction!=='in'&&r.from===id))))truncated=true;continue}
    for(const relation of graph.relations||[]){
      if(allowed&&!allowed.has(relation.type))continue;
      let next=null;
      if((direction==='in'||direction==='both')&&relation.to===id)next=relation.from;
      if(next==null&&(direction==='out'||direction==='both')&&relation.from===id)next=relation.to;
      if(!next)continue;
      edgeIds.add(relation.id);
      if(!visited.has(next)){visited.set(next,depth+1);queue.push(next)}
    }
  }
  const nodeIds=new Set([...visited.keys()].filter(id=>includeStart||id!==start.id));
  const nodes=(graph.entities||[]).filter(x=>nodeIds.has(x.id));
  const edges=(graph.relations||[]).filter(x=>edgeIds.has(x.id));
  return Object.freeze({start,nodes:Object.freeze(nodes),edges:Object.freeze(edges),depth:Math.max(0,...visited.values()),truncated});
}

export function graphPath(model,fromRef,toRef,{types=null,maxDepth=12}={}){
  const graph=graphOf(model),from=graphNode(graph,fromRef),to=graphNode(graph,toRef);if(!from||!to)return null;if(from.id===to.id)return Object.freeze({nodes:Object.freeze([from]),edges:Object.freeze([])});
  const allowed=types?new Set(types):null,limit=Math.max(1,Math.min(100,Number(maxDepth)||12)),queue=[from.id],depth=new Map([[from.id,0]]),prev=new Map();
  while(queue.length){
    const id=queue.shift(),d=depth.get(id)||0;if(d>=limit)continue;
    for(const relation of graph.relations||[]){if(relation.from!==id||!relation.to||(allowed&&!allowed.has(relation.type)))continue;const next=relation.to;if(depth.has(next))continue;depth.set(next,d+1);prev.set(next,{node:id,edge:relation.id});if(next===to.id){queue.length=0;break}queue.push(next)}
  }
  if(!prev.has(to.id))return null;
  const nodeIds=[to.id],edgeIds=[];let cursor=to.id;
  while(cursor!==from.id){const p=prev.get(cursor);if(!p)return null;edgeIds.push(p.edge);cursor=p.node;nodeIds.push(cursor)}
  nodeIds.reverse();edgeIds.reverse();
  const byNode=new Map((graph.entities||[]).map(x=>[x.id,x])),byEdge=new Map((graph.relations||[]).map(x=>[x.id,x]));
  return Object.freeze({nodes:Object.freeze(nodeIds.map(id=>byNode.get(id)).filter(Boolean)),edges:Object.freeze(edgeIds.map(id=>byEdge.get(id)).filter(Boolean))});
}

export function graphDiagnostics(model){
  const graph=graphOf(model);if(!graph?.entities||!graph?.relations)return Object.freeze({ok:true,unresolved:Object.freeze([]),ambiguous:Object.freeze([]),orphans:Object.freeze([])});
  const unresolved=graph.relations.filter(r=>!r.to&&r.toRef),ambiguous=unresolved.filter(r=>r.meta?.resolution==='ambiguous');
  const connected=new Set();for(const r of graph.relations){connected.add(r.from);if(r.to)connected.add(r.to)}
  const orphans=graph.entities.filter(e=>e.parentId==null&&!connected.has(e.id)&&e.kind!=='application');
  return Object.freeze({ok:ambiguous.length===0,unresolved:Object.freeze(unresolved),ambiguous:Object.freeze(ambiguous),orphans:Object.freeze(orphans)});
}
