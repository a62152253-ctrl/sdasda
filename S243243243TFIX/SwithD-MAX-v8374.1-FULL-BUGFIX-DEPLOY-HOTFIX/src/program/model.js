import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/model.js',area:'program',role:'model',version:'4000.0.0'});
import crypto from 'node:crypto';
import {collect,walkIR} from '../ir/query.js';
import {buildUnifiedProgramModel} from './unified-model.js';

const hash=v=>crypto.createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const text=v=>String(v??'').replace(/^['"]|['"]$/g,'');
const blockKind=n=>n?.head?.[0]||n?.name||n?.op;
const compactCommand=n=>({id:n.id,command:n.command,args:n.args||[],raw:n.raw||`${n.command} ${(n.args||[]).join(' ')}`.trim()});

function componentFromNode(n,path=[]){
  if(n.op==='command')return {id:n.id,type:'command',command:n.command,args:n.args||[],label:(n.args||[]).find(x=>/^".*"$/.test(String(x)))?.replace(/^"|"$/g,'')||null,path};
  return {id:n.id,type:blockKind(n),name:n.name||null,head:n.head||[],path,children:(n.body||[]).map((x,i)=>componentFromNode(x,[...path,i]))};
}
function pageModel(n){const name=n.head?.find((x,i)=>i>1&&!String(x).startsWith('"'))||String(n.route||'').replace(/^\//,'')||'Home',view=(n.body||[]).find(x=>blockKind(x)==='view');return {id:n.id,name,route:text(n.route),head:n.head||[],components:(view?.body||n.body||[]).map((x,i)=>componentFromNode(x,[i])),commands:collect(n,'command').map(compactCommand)}}
function modelFields(n){return (n.body||[]).filter(x=>x.op==='command').map(x=>({name:x.command,definition:(x.args||[]).join(' '),args:x.args||[]}))}
function workflowModel(n){
  const nodes=[],edges=[],groups=[];
  for(const x of n.body||[]){
    const k=blockKind(x);
    if(k==='group'){
      let label=x.name||x.id,description='',rect={x:0,y:0,width:420,height:260},collapsed=false,color='default';
      for(const y of x.body||[]){if(y.op!=='command')continue;if(y.command==='label')label=text(y.args?.[0]||label);else if(y.command==='description')description=text(y.args?.[0]||'');else if(y.command==='rect')rect={x:Number(y.args?.[0])||0,y:Number(y.args?.[1])||0,width:Number(y.args?.[2])||420,height:Number(y.args?.[3])||260};else if(y.command==='collapsed')collapsed=String(y.args?.[0]||'true')!=='false';else if(y.command==='color')color=text(y.args?.[0]||'default')}
      groups.push({id:x.name||x.id,label,description,rect,collapsed,color});
    }else if(k==='node'){
      const cfg={};let label=x.name||x.id,position={x:0,y:0},groupId=null,disabled=false,notes='';
      for(const y of x.body||[]){
        if(y.op!=='command')continue;
        if(y.command==='label')label=text(y.args?.[0]||label);
        else if(y.command==='position')position={x:Number(y.args?.[0])||0,y:Number(y.args?.[1])||0};
        else if(y.command==='group')groupId=text(y.args?.[0]||'')||null;
        else if(y.command==='disabled')disabled=String(y.args?.[0]||'true')!=='false';
        else if(y.command==='notes')notes=text(y.args?.[0]||'');
        else if(y.command==='config'){
          const key=text(y.args?.[0]||'value'),raw=text(y.args?.slice(1).join(' ')||'');
          try{cfg[key]=JSON.parse(raw)}catch{cfg[key]=parseJsonish(raw)}
        }
      }
      nodes.push({id:x.name||x.id,type:x.head?.[2]||'action',label,position,groupId,disabled,notes,head:x.head||[],config:cfg});
    }else if(x.op==='command'&&['edge','connect'].includes(x.command)){
      const args=x.args||[],arrow=args.indexOf('->'),from=text(args[0]),event=text(args[1]||'success'),to=arrow>=0?text(args[arrow+1]):text(args.filter(v=>v!=='->').at(-1));
      let condition=null,retry=0,retryDelayMs=0,errorTo=null,map={},assign={},timeoutMs=0,priority=0,label=null,disabled=false,edgeId=x.id;
      for(let i=Math.max(0,arrow+2);i<args.length;i++){
        if(args[i]==='edgeId')edgeId=text(args[++i]||x.id);
        else if(args[i]==='when')condition=text(args[++i]||'');
        else if(args[i]==='retry')retry=Math.max(0,Number(args[++i])||0);
        else if(args[i]==='retryDelay')retryDelayMs=Math.max(0,Number(args[++i])||0);
        else if(args[i]==='error'&&args[i+1]==='->'){errorTo=text(args[i+2]||'');i+=2}
        else if(args[i]==='map')map=parseJsonish(args[++i]||'{}')||{};
        else if(args[i]==='assign')assign=parseJsonish(args[++i]||'{}')||{};
        else if(args[i]==='timeout')timeoutMs=Math.max(0,Number(args[++i])||0);
        else if(args[i]==='priority')priority=Number(args[++i])||0;
        else if(args[i]==='edgeLabel')label=text(args[++i]||'');
        else if(args[i]==='disabled'){disabled=String(args[++i]||'true')!=='false'}
      }
      edges.push({id:edgeId,from,event,to,condition,retry,retryDelayMs,errorTo,map:map&&typeof map==='object'?map:{},assign:assign&&typeof assign==='object'?assign:{},timeoutMs,priority,label,disabled});
    }
  }
  return {id:n.id,name:n.name||n.head?.[1]||'Flow',nodes,edges,groups,rawHead:n.head||[]};
}
const unquoteVisual=v=>text(v);
const tokenAfter=(args,key)=>{const i=args.indexOf(key);return i>=0&&i+1<args.length?unquoteVisual(args[i+1]):null};
const stableVisualId=(visualName,path,type)=>`vis_${crypto.createHash('sha1').update(`${visualName}:${path.join('.')}:${type}`).digest('hex').slice(0,12)}`;
const VISUAL_VARIANTS=new Set(['primary','secondary','ghost','danger','success','warning','active','outline']);
function parseJsonish(raw){const token=String(raw??'');try{const first=JSON.parse(token);if(typeof first==='string'){try{return JSON.parse(first)}catch{return first}}return first}catch{const value=unquoteVisual(token).replace(/\\"/g,'"').replace(/\\\\/g,'\\');try{return JSON.parse(value)}catch{return value}}}
function parseVisualArgs(args=[]){const props={},bindings={},events={},responsive={};let id=tokenAfter(args,'id'),name=tokenAfter(args,'name');const quoted=args.filter(x=>/^['"].*['"]$/.test(String(x))).map(unquoteVisual);let label=quoted[0]||null;const placeholder=tokenAfter(args,'placeholder');if(placeholder!=null)props.placeholder=placeholder;const bind=tokenAfter(args,'bind');if(bind!=null)bindings.value=bind;for(const v of args)if(VISUAL_VARIANTS.has(String(v)))props.variant=String(v);for(let i=0;i<args.length;i++){if(args[i]==='prop'&&args[i+1]!=null&&args[i+2]!=null){props[unquoteVisual(args[i+1])]=parseJsonish(args[i+2]);i+=2}else if(args[i]==='binding'&&args[i+1]!=null&&args[i+2]!=null){bindings[unquoteVisual(args[i+1])]=parseJsonish(args[i+2]);i+=2}else if(args[i]==='responsive'&&args[i+1]!=null&&args[i+2]!=null){responsive[unquoteVisual(args[i+1])]=parseJsonish(args[i+2]);i+=2}else if(args[i]==='on'&&args[i+1]!=null){const ev=unquoteVisual(args[i+1]),arrow=args.indexOf('->',i+2);if(arrow>=0){let target=args[arrow+1]==='workflow'?args[arrow+2]:args[arrow+1];if(target!=null)events[ev]=unquoteVisual(target)}}}return {id,name,label,props,bindings,events,responsive}}
function visualComponentFromNode(n,visualName,path=[]){const type=n.op==='command'?n.command:blockKind(n),args=n.op==='command'?(n.args||[]):((n.head||[]).slice(1)),parsed=parseVisualArgs(args),fallback=stableVisualId(visualName,path,type),id=parsed.id||fallback,name=parsed.name||parsed.label||id,props={...parsed.props};if(parsed.label!=null){if(['button','submit','link','metric','stat','table','chart','input','passwordInput','textarea','select','checkbox','toggle','badge'].includes(type))props.label=parsed.label;else props.text=parsed.label}return {id,type,name,props,bindings:parsed.bindings,events:parsed.events,responsive:parsed.responsive,children:n.op==='command'?[]:(n.body||[]).map((x,i)=>visualComponentFromNode(x,visualName,[...path,i])),path}}
function visualModel(n){let page=n.name||n.head?.[1]||'Home',route='';const body=[];for(const x of n.body||[]){if(x.op==='command'&&x.command==='page'){page=text(x.args?.[0]||page);continue}if(x.op==='command'&&x.command==='route'){route=text(x.args?.[0]||route);continue}body.push(x)}const name=n.name||n.head?.[1]||'Visual';return {id:n.id,name,page,route,components:body.map((x,i)=>visualComponentFromNode(x,name,[i]))}}

export function programModelFromIR(ir,{source='',revision=0,diagnostics=[]}={}){
  const pages=collect(ir,'page').map(pageModel),models=collect(ir,'model').map(n=>({id:n.id,name:n.name,fields:modelFields(n)})),databases=collect(ir,'database').map(n=>({id:n.id,name:n.name,models:collect(n,'model').map(x=>x.name)})),functions=collect(ir,'function').map(n=>({id:n.id,name:n.name,server:Boolean(n.server),async:Boolean(n.async),params:n.params||[],returnType:n.returnType||null}));
  const blocks=[];walkIR(ir,n=>{if(n.op==='block')blocks.push(n)});const workflows=blocks.filter(n=>blockKind(n)==='workflow').map(workflowModel),visuals=blocks.filter(n=>blockKind(n)==='visual').map(visualModel);
  const state=collect(ir,'state').flatMap(n=>(n.body||[]).filter(x=>x.op==='command'||x.op==='assign').map(x=>x.op==='assign'?({name:x.target?.name||x.id,value:x.value??null}):({name:x.command,value:(x.args||[]).slice(Math.max(0,(x.args||[]).indexOf('=')+1)).join(' ')})));
  const graph=buildUnifiedProgramModel(ir);
  const model={kind:'SwithProgramModel',version:2,architecture:'unified-graph',revision,pages,databases,models,functions,state,workflows,visuals,capabilities:ir.index?.capabilities||[],graph,entities:graph.entities,relations:graph.relations,index:{...(ir.index||{}),program:graph.indexes},diagnostics,sourceHash:hash(source),generatedAt:new Date().toISOString()};
  model.hash=hash({...model,generatedAt:undefined,hash:undefined});return model;
}

export function summarizeProgram(model){const gs=model.graph?.stats||{};return {revision:model.revision,hash:model.hash,architecture:model.architecture||'legacy',pages:model.pages.length,models:model.models.length,functions:model.functions.length,workflows:model.workflows.length,visuals:model.visuals.length,entities:gs.entities||0,relations:gs.relations||0,unresolvedRelations:gs.unresolvedRelations||0,ambiguousRelations:gs.ambiguousRelations||0,graphHealthy:(gs.ambiguousRelations||0)===0,diagnostics:model.diagnostics.length,capabilities:model.capabilities}}
export function findPage(model,ref){return model.pages.find(p=>p.id===ref||p.name===ref||p.route===ref)||null}
export function findWorkflow(model,ref){return model.workflows.find(x=>x.id===ref||x.name===ref)||null}
export function findVisual(model,ref){return model.visuals.find(x=>x.id===ref||x.name===ref)||null}
