import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/visual.js',area:'program',role:'visual-engine',version:'7800.0.0',capabilities:['tree-edit','duplicate','wrap','reorder','bindings','events','responsive','outline','metrics','diagnostics']});
import crypto from 'node:crypto';
const id=prefix=>`${prefix}_${crypto.randomBytes(5).toString('hex')}`;
const safe=s=>String(s||'item').replace(/[^A-Za-z0-9_.:-]/g,'_');
const q=s=>JSON.stringify(String(s??''));
const CONTAINERS=new Set(['view','main','section','article','aside','header','footer','nav','div','row','column','stack','grid','card','panel','form','fieldset','sidebar','hero','toolbar','topbar','tabs','modal','dialog','drawer','sheet','menu','details','ul','ol','table','thead','tbody','tfoot','tr','layout','scroll','list']);
const COMPONENTS=new Set(['span','p','small','strong','em','label','heading','title','subtitle','caption','h1','h2','h3','h4','h5','h6','button','link','a','input','passwordInput','numberInput','searchInput','textarea','select','option','checkbox','toggle','radio','img','image','video','audio','canvas','badge','chip','divider','hr','spacer','progress','spinner','skeleton','alert','metric','chart','li','td','th','dataGrid','formGroup','dropZone','datePicker','filePicker','colorPicker','rpcTable','rpcLoad','code','markdown','avatar','empty','stat']);
const own=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
const finite=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;

export function normalizeVisual(input={}){
  const seen=new Set();
  const walk=(raw,parent=null)=>{
    let nid=safe(raw?.id||id('cmp'));while(seen.has(nid))nid=id('cmp');seen.add(nid);
    return {id:nid,type:safe(raw?.type||'component'),name:String(raw?.name||raw?.label||nid),props:structuredClone(own(raw?.props)),bindings:structuredClone(own(raw?.bindings)),events:structuredClone(own(raw?.events)),responsive:structuredClone(own(raw?.responsive)),children:(raw?.children||[]).map(x=>walk(x,nid)),parent};
  };
  return {name:safe(input.name||'MainVisual'),route:String(input.route||'/'),page:String(input.page||input.name||'Home'),root:(input.root||input.components||[]).map(x=>walk(x,null))};
}
function flatten(nodes,out=[],depth=0,parent=null){for(const n of nodes||[]){out.push({node:n,depth,parent});flatten(n.children,out,depth+1,n)}return out}
function findTree(root,id,parent=null){for(let i=0;i<root.length;i++){const n=root[i];if(n.id===id)return {node:n,parent,index:i,array:root};const x=findTree(n.children||[],id,n);if(x)return x}return null}
function descendant(node,wanted){if(!node)return false;if(node.id===wanted)return true;return (node.children||[]).some(x=>descendant(x,wanted))}
function uniqueId(root,wanted){let base=safe(wanted||'component'),value=base,i=2;while(findTree(root,value))value=`${base}_${i++}`;return value}
function cloneTree(node,root,suffix='copy'){
  const clone=structuredClone(node);const assign=n=>{n.id=uniqueId(root,`${n.id}_${suffix}`);for(const child of n.children||[])assign(child)};assign(clone);return clone;
}
function patchMap(target,key,value){if(value==null||value===''){delete target[key]}else target[key]=structuredClone(value)}

export function validateVisual(input){
  const v=normalizeVisual(input),issues=[],flat=flatten(v.root),ids=new Set();
  for(const {node:c,depth,parent} of flat){
    if(ids.has(c.id))issues.push({category:'Architecture Warning',severity:'error',code:'VISUAL_DUPLICATE_ID',message:`Duplicate component id '${c.id}'`,component:c.id});ids.add(c.id);
    if(!CONTAINERS.has(c.type)&&!COMPONENTS.has(c.type))issues.push({category:'Missing Dependency',severity:'warning',code:'VISUAL_UNKNOWN_COMPONENT',message:`Unknown visual component '${c.type}'`,component:c.id});
    if(depth>24)issues.push({category:'Complexity',severity:'warning',code:'VISUAL_DEEP_TREE',message:`Component '${c.id}' is nested ${depth} levels deep`,component:c.id});
    if((c.children||[]).length&&!CONTAINERS.has(c.type))issues.push({category:'Architecture Warning',severity:'warning',code:'VISUAL_NON_CONTAINER_CHILDREN',message:`${c.type} '${c.id}' contains child components`,component:c.id});
    for(const [event,target] of Object.entries(c.events||{}))if(!target)issues.push({category:'Broken Flow',severity:'warning',code:'VISUAL_EMPTY_EVENT',message:`${c.id}.${event} has no target`,component:c.id});
    for(const [binding,target] of Object.entries(c.bindings||{}))if(!String(target??'').trim())issues.push({category:'Broken Binding',severity:'warning',code:'VISUAL_EMPTY_BINDING',message:`${c.id}.${binding} has no source`,component:c.id});
    if(parent&&parent.id===c.id)issues.push({category:'Architecture Warning',severity:'error',code:'VISUAL_SELF_PARENT',message:`${c.id} cannot contain itself`,component:c.id});
  }
  return issues;
}

export function applyVisualOperation(visual,op={}){
  let v=structuredClone(normalizeVisual(visual));
  switch(op.type){
    case 'component.add':{
      const parent=op.parentId?findTree(v.root,op.parentId):null;if(op.parentId&&!parent)throw new Error(`Visual parent '${op.parentId}' not found`);
      const target=parent?parent.node.children:v.root,component=normalizeVisual({components:[op.component||{}]}).root[0];component.id=uniqueId(v.root,component.id);target.splice(Math.max(0,Math.min(target.length,finite(op.index,target.length))),0,component);break;
    }
    case 'component.update':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);const patch=op.patch||{};for(const k of ['type','name','props','bindings','events','responsive'])if(k in patch)hit.node[k]=structuredClone(patch[k]);break}
    case 'component.bind':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);patchMap(hit.node.bindings,safe(op.binding||'value'),op.source);break}
    case 'component.event':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);patchMap(hit.node.events,safe(op.event||'click'),op.target);break}
    case 'component.responsive':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);patchMap(hit.node.responsive,safe(op.breakpoint||'desktop'),op.value);break}
    case 'component.remove':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);hit.array.splice(hit.index,1);break}
    case 'component.clear':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);hit.node.children=[];break}
    case 'component.duplicate':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);const clone=cloneTree(hit.node,v.root);hit.array.splice(hit.index+1,0,clone);break}
    case 'component.wrap':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);const wrapper=normalizeVisual({components:[op.wrapper||{type:'div',name:'Wrapper'}]}).root[0];wrapper.id=uniqueId(v.root,wrapper.id);const [child]=hit.array.splice(hit.index,1);wrapper.children=[child];hit.array.splice(hit.index,0,wrapper);break}
    case 'component.move':{
      const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);if(op.parentId&&descendant(hit.node,op.parentId))throw new Error('Cannot move a component into itself or its descendant');
      const [node]=hit.array.splice(hit.index,1),dest=op.parentId?findTree(v.root,op.parentId):null;if(op.parentId&&!dest)throw new Error(`Visual parent '${op.parentId}' not found`);const target=dest?dest.node.children:v.root,idx=Math.max(0,Math.min(target.length,finite(op.index,target.length)));target.splice(idx,0,node);break;
    }
    case 'component.reorder':{const hit=findTree(v.root,op.id);if(!hit)throw new Error(`Visual component '${op.id}' not found`);const [node]=hit.array.splice(hit.index,1),idx=Math.max(0,Math.min(hit.array.length,finite(op.index,hit.index)));hit.array.splice(idx,0,node);break}
    case 'batch':{for(const child of op.operations||[])v=applyVisualOperation(v,child);return normalizeVisual(v)}
    case 'replace':return normalizeVisual(op.visual||{});
    default:throw new Error(`Unsupported visual operation '${op.type}'`);
  }
  return normalizeVisual(v);
}

function encoded(v){return q(typeof v==='string'?v:JSON.stringify(v))}
function argsFor(c){const p=c.props||{},a=[];if(c.type==='rpcTable'){a.push(q(p.rpc||c.name||'loadData'),q(p.label||c.name||'Data'));if(p.field)a.push('field',q(p.field));if(p.columns?.length)a.push('columns',q(Array.isArray(p.columns)?p.columns.join(','):p.columns))}else if(c.type==='rpcLoad'){a.push(q(p.rpc||c.name||'loadData'));if(p.into)a.push('into',q(p.into))}else if(p.text!=null)a.push(q(p.text));else if(p.label!=null)a.push(q(p.label));a.push('id',q(c.id));if(c.name&&c.name!==c.id)a.push('name',q(c.name));if(p.placeholder!=null)a.push('placeholder',q(p.placeholder));if(p.variant)a.push(safe(p.variant));for(const [k,v] of Object.entries(p)){if(['text','label','placeholder','variant','rpc','field','columns','into'].includes(k))continue;a.push('prop',safe(k),encoded(v))}for(const [k,v] of Object.entries(c.bindings||{})){if(k==='value')a.push('bind',q(v));else a.push('binding',safe(k),encoded(v))}for(const [ev,target] of Object.entries(c.events||{}))a.push('on',safe(ev),'->','workflow',safe(target));for(const [bp,value] of Object.entries(c.responsive||{}))a.push('responsive',safe(bp),encoded(value));return a}
function componentLines(c,depth=2){const pad=' '.repeat(depth),head=`${pad}${c.type}${argsFor(c).length?' '+argsFor(c).join(' '):''}`;if((c.children||[]).length||CONTAINERS.has(c.type)){const out=[head+' {'];for(const ch of c.children||[])out.push(...componentLines(ch,depth+2));out.push(pad+'}');return out}return [head]}
export function visualToSwith(input){const v=normalizeVisual(input),lines=[`visual ${v.name} {`,`  page ${q(v.page)}`,`  route ${q(v.route)}`];for(const c of v.root)lines.push(...componentLines(c,2));lines.push('}');return lines.join('\n')}
function depth(nodes,d=0){return (nodes||[]).reduce((m,n)=>Math.max(m,depth(n.children,d+1)),d)}
export function visualMetrics(input){const v=normalizeVisual(input),flat=flatten(v.root),types=new Set(flat.map(x=>x.node.type));return {components:flat.length,containers:flat.filter(x=>CONTAINERS.has(x.node.type)).length,interactive:flat.filter(x=>Object.keys(x.node.events||{}).length>0).length,bound:flat.filter(x=>Object.keys(x.node.bindings||{}).length>0).length,responsive:flat.filter(x=>Object.keys(x.node.responsive||{}).length>0).length,eventHandlers:flat.reduce((n,x)=>n+Object.keys(x.node.events||{}).length,0),bindings:flat.reduce((n,x)=>n+Object.keys(x.node.bindings||{}).length,0),uniqueTypes:types.size,maxDepth:depth(v.root),issues:validateVisual(v).length}}
export function visualOutline(input){const v=normalizeVisual(input);return flatten(v.root).map(({node,depth,parent})=>({id:node.id,type:node.type,name:node.name,depth,parentId:parent?.id||null,children:node.children.length,bound:Object.keys(node.bindings||{}).length,events:Object.keys(node.events||{}).length,responsive:Object.keys(node.responsive||{}).length}))}
export function visualDiagnostics(input){return validateVisual(input)}
export const visualCatalog=Object.freeze({containers:Object.freeze([...CONTAINERS]),components:Object.freeze([...COMPONENTS]),all:Object.freeze([...new Set([...CONTAINERS,...COMPONENTS])].sort())});
