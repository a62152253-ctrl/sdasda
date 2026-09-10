import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/unified-model.js',area:'program',role:'canonical-program-model',version:'7100.0.0'});
import crypto from 'node:crypto';

const UI_BLOCKS=new Set(['view','layout','row','column','stack','grid','scroll','list','virtualList','card','panel','section','hero','sidebar','navbar','toolbar','topbar','tabs','split','drawer','sheet','modal','popover','menu','contextMenu','main']);
const BLOCK_KIND=Object.freeze({
  component:'component',form:'component',service:'service',controller:'service',middleware:'middleware',api:'route',route:'route',workflow:'workflow',job:'job',worker:'worker',queue:'queue',schedule:'schedule',package:'package',module:'package',feature:'feature',test:'test',environment:'environment',role:'permission',permission:'permission',policy:'permission',auth:'security-boundary',cache:'resource',socket:'service',event:'event',on:'event-handler',effect:'effect',query:'query',relation:'relation',resource:'resource',infra:'infrastructure',infrastructure:'infrastructure'
});
const SEMANTIC_COMMANDS=new Set(['route','redirect','relation','query','emit','require','use','import','export','permission','policy','event','job','worker','schedule','environment','resource','api','middleware','service','index']);
const hash=v=>crypto.createHash('sha1').update(String(v)).digest('hex').slice(0,14);
const text=v=>String(v??'').replace(/^['"]|['"]$/g,'');
const blockType=n=>n?.head?.[0]||n?.name||n?.op;
const stableId=(prefix,...parts)=>`${prefix}_${hash(parts.join(':'))}`;
const norm=v=>String(v??'').trim().toLowerCase();

function entityKind(node){
  if(!node)return null;
  if(node.op==='app')return'application';
  if(node.op==='page')return'page';
  if(node.op==='database')return'database';
  if(node.op==='table')return'table';
  if(node.op==='model')return'model';
  if(node.op==='function')return node.server?'service-function':'function';
  if(node.op==='state')return'state';
  if(node.op==='let'||node.op==='const')return'symbol';
  if(node.op==='block'){const t=blockType(node);return BLOCK_KIND[t]||(UI_BLOCKS.has(t)?'ui-node':'block')}
  if(node.op==='command'&&SEMANTIC_COMMANDS.has(node.command))return'operation';
  if(node.op==='assign')return'symbol';
  return null;
}
function entityName(node,path){
  if(node.op==='page')return text(node.head?.[2]||node.route||node.id);
  if(node.op==='state')return node.name||'state';
  if(node.op==='assign')return node.target?.name||node.id;
  if(node.op==='command')return node.command;
  if(node.op==='block')return text(node.name||node.head?.[1]||node.head?.[0]||node.id);
  return text(node.name||node.command||node.id||path.join('.'));
}
function attrs(node){
  const out={op:node.op};
  if(node.head)out.head=[...node.head];
  if(node.server!=null)out.server=Boolean(node.server);
  if(node.async!=null)out.async=Boolean(node.async);
  if(node.params)out.params=node.params.map(x=>({...x}));
  if(node.returnType)out.returnType=node.returnType;
  if(node.op==='page')out.route=text(node.head?.[1]||node.route||'');
  if(node.op==='command'){out.command=node.command;out.args=[...(node.args||[])]}
  if(node.op==='assign')out.value=node.value??null;
  return out;
}
function addRelation(relations,seen,from,type,to,{toRef=null,meta=null,inferred=false}={}){
  if(!from||(!to&&!toRef))return;
  const key=`${from}|${type}|${to||''}|${toRef||''}`;
  if(seen.has(key))return;
  seen.add(key);
  relations.push(Object.freeze({id:stableId('rel',key),from,type,to:to||null,toRef:toRef||null,inferred:Boolean(inferred),meta:meta||null}));
}
function memberPath(expr){
  if(!expr||typeof expr!=='object')return null;
  if(expr.kind==='Identifier')return expr.name;
  if(expr.kind==='Member'){const left=memberPath(expr.object);return left?`${left}.${expr.property}`:expr.property}
  return null;
}
function walkObject(value,visit,seen=new Set()){
  if(!value||typeof value!=='object'||seen.has(value))return;
  seen.add(value);visit(value);
  if(Array.isArray(value)){for(const x of value)walkObject(x,visit,seen);return}
  for(const [k,v] of Object.entries(value)){if(k==='span'||k==='body'||k==='alternate'||k==='catchBody'||k==='index')continue;walkObject(v,visit,seen)}
}
function commandRelations(node,ownerId,relations,seen){
  const args=(node.args||[]).map(text),cmd=node.command;
  if(['use','import'].includes(cmd)&&args[0])addRelation(relations,seen,ownerId,'depends-on',null,{toRef:args[0]});
  if(cmd==='require'&&args.length)addRelation(relations,seen,ownerId,'requires',null,{toRef:args.join(' '),meta:{domain:'security'}});
  if(cmd==='emit'&&args[0])addRelation(relations,seen,ownerId,'emits',null,{toRef:args[0]});
  if(['route','redirect'].includes(cmd)&&args.length)addRelation(relations,seen,ownerId,'routes-to',null,{toRef:args.at(-1)});
  if(['rpcLoad','rpcTable','rpc'].includes(cmd)&&args[0])addRelation(relations,seen,ownerId,'calls',null,{toRef:args[0]});
  const arrow=args.indexOf('->');
  if(arrow>=0&&args[arrow+1]){
    addRelation(relations,seen,ownerId,'triggers',null,{toRef:args[arrow+1]});
    if(args[arrow+1]==='switch'&&args[arrow+2])addRelation(relations,seen,ownerId,'routes-to',null,{toRef:args[arrow+2]});
    if(args[arrow+1]==='rpc'&&args[arrow+2])addRelation(relations,seen,ownerId,'calls',null,{toRef:args[arrow+2]});
  }
}
function expressionRelations(node,ownerId,relations,seen){
  walkObject(node,obj=>{
    if(obj.kind!=='Call')return;
    const call=memberPath(obj.callee);if(!call)return;
    addRelation(relations,seen,ownerId,'calls',null,{toRef:call});
    const parts=call.split('.');
    if(parts.length>=2&&/DB$|database/i.test(parts[0]))addRelation(relations,seen,ownerId,'queries',null,{toRef:parts[1]});
    else if(parts.length>=3&&/^(find|where|sort|take|count|add|update|remove|query|aggregate)/i.test(parts.at(-1)))addRelation(relations,seen,ownerId,'queries',null,{toRef:parts.at(-2)});
  });
}
function pushIndex(map,key,id){const k=norm(key);if(!k)return;(map.get(k)??map.set(k,[]).get(k)).push(id)}
function relationLookup(entities){
  const exact=new Map(),simple=new Map();
  for(const e of entities){
    pushIndex(exact,e.qualifiedName,e.id);pushIndex(exact,e.attributes?.route,e.id);
    pushIndex(simple,e.name,e.id);
  }
  return {exact,simple};
}
function chooseUnique(ids){return ids?.length===1?ids[0]:null}
function resolveRelations(entities,relations){
  const lookup=relationLookup(entities);
  return relations.map(r=>{
    if(r.to||!r.toRef)return r;
    const ref=norm(r.toRef),exact=chooseUnique(lookup.exact.get(ref));
    if(exact)return Object.freeze({...r,to:exact,meta:r.meta});
    const simple=chooseUnique(lookup.simple.get(ref));
    if(simple)return Object.freeze({...r,to:simple,meta:r.meta});
    // Never guess from an arbitrary path segment. Resolve a qualified suffix only when the full suffix is unique.
    // Example: `Orders.update` may resolve to `App.Api.Orders.update`, while a bare `update` remains ambiguous.
    if(ref.includes('.')){
      const suffix=`.${ref}`,suffixMatches=entities.filter(e=>norm(e.qualifiedName).endsWith(suffix)).map(e=>e.id);
      const suffixHit=chooseUnique(suffixMatches);
      if(suffixHit)return Object.freeze({...r,to:suffixHit,meta:{...(r.meta||{}),resolution:'unique-qualified-suffix'}});
      if(suffixMatches.length>1)return Object.freeze({...r,meta:{...(r.meta||{}),resolution:'ambiguous',candidateCount:new Set(suffixMatches).size}});
    }
    const candidates=[...(lookup.exact.get(ref)||[]),...(lookup.simple.get(ref)||[])];
    if(new Set(candidates).size>1)return Object.freeze({...r,meta:{...(r.meta||{}),resolution:'ambiguous',candidateCount:new Set(candidates).size}});
    return Object.freeze({...r,meta:{...(r.meta||{}),resolution:'unresolved'}});
  });
}
function freezeIndexObject(obj){for(const value of Object.values(obj))Object.freeze(value);return Object.freeze(obj)}
function buildIndexes(entities,relations){
  const byKind={},byName={},byQualifiedName={},byRoute={},outgoing={},incoming={},unresolved=[];
  for(const e of entities){
    (byKind[e.kind]??=[]).push(e.id);
    if(e.name)(byName[norm(e.name)]??=[]).push(e.id);
    if(e.qualifiedName)(byQualifiedName[norm(e.qualifiedName)]??=[]).push(e.id);
    if(e.attributes?.route)(byRoute[norm(e.attributes.route)]??=[]).push(e.id);
  }
  for(const r of relations){(outgoing[r.from]??=[]).push(r.id);if(r.to)(incoming[r.to]??=[]).push(r.id);else if(r.toRef)unresolved.push(r.id)}
  return Object.freeze({byKind:freezeIndexObject(byKind),byName:freezeIndexObject(byName),byQualifiedName:freezeIndexObject(byQualifiedName),byRoute:freezeIndexObject(byRoute),outgoing:freezeIndexObject(outgoing),incoming:freezeIndexObject(incoming),unresolved:Object.freeze(unresolved)});
}
function inferModelReferences(entities,relations,seen){
  const models=new Map();
  for(const e of entities.filter(x=>x.kind==='model')){const key=norm(e.name);if(!models.has(key))models.set(key,[]);models.get(key).push(e)}
  for(const field of entities.filter(e=>e.kind==='field')){
    const m=/^(.+)Id$/i.exec(field.name||'');if(!m)continue;
    const candidates=models.get(norm(m[1]))||[];
    if(candidates.length===1)addRelation(relations,seen,field.id,'references',candidates[0].id,{inferred:true,meta:{reason:'field-name'}});
  }
}

export function buildUnifiedProgramModel(ir){
  const entities=[],relations=[],seenRelations=new Set(),entityById=new Map(),sourceByEntityId=new Map();
  const traverse=(node,parentEntityId=null,path=[])=>{
    if(!node||typeof node!=='object')return;
    const kind=entityKind(node);let current=parentEntityId;
    if(kind){
      const id=node.id||stableId('entity',path.join('.'),kind),name=entityName(node,path),subtype=node.op==='block'?blockType(node):node.op;
      const parent=parentEntityId?entityById.get(parentEntityId):null;
      const qualifiedName=parent?.qualifiedName&&name?`${parent.qualifiedName}.${name}`:name;
      const entity=Object.freeze({id,kind,subtype,name,qualifiedName,parentId:parentEntityId||null,path:Object.freeze([...path]),attributes:Object.freeze(attrs(node))});
      entities.push(entity);entityById.set(id,entity);sourceByEntityId.set(id,node);current=id;
      if(parentEntityId)addRelation(relations,seenRelations,parentEntityId,'contains',id);
      if(kind==='event-handler'&&node.head?.[1])addRelation(relations,seenRelations,parentEntityId||id,'handles',null,{toRef:text(node.head[1])});
    }
    const owner=current||parentEntityId;
    if(node.op==='command')commandRelations(node,owner,relations,seenRelations);
    expressionRelations(node,owner,relations,seenRelations);
    for(const key of ['body','alternate','catchBody'])for(const [i,child] of (node[key]||[]).entries())traverse(child,owner,[...path,key,i]);
  };
  for(const [i,node] of (ir?.body||[]).entries())traverse(node,null,['body',i]);

  // Model fields become first-class graph entities. The source-node map avoids a second O(N²) IR scan.
  for(const model of entities.filter(e=>e.kind==='model')){
    const node=sourceByEntityId.get(model.id);if(!node)continue;
    for(const fieldNode of node.body||[]){
      if(fieldNode.op!=='command'||fieldNode.command==='index')continue;
      const id=stableId('field',model.id,fieldNode.id||fieldNode.command),name=fieldNode.command;
      const entity=Object.freeze({id,kind:'field',subtype:'model-field',name,qualifiedName:`${model.qualifiedName}.${name}`,parentId:model.id,path:Object.freeze([]),attributes:Object.freeze({definition:(fieldNode.args||[]).join(' '),args:[...(fieldNode.args||[])]})});
      entities.push(entity);entityById.set(id,entity);sourceByEntityId.set(id,fieldNode);
      addRelation(relations,seenRelations,model.id,'contains',id);
    }
  }
  inferModelReferences(entities,relations,seenRelations);
  const resolved=resolveRelations(entities,relations),indexes=buildIndexes(entities,resolved);
  const ambiguous=resolved.filter(r=>r.meta?.resolution==='ambiguous').length;
  return Object.freeze({
    version:2,
    entities:Object.freeze(entities),
    relations:Object.freeze(resolved),
    indexes,
    stats:Object.freeze({entities:entities.length,relations:resolved.length,kinds:Object.keys(indexes.byKind).length,unresolvedRelations:indexes.unresolved.length,ambiguousRelations:ambiguous})
  });
}
