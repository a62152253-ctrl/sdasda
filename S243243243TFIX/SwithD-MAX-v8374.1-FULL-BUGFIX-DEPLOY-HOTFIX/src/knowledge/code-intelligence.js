import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'knowledge/code-intelligence.js',area:'knowledge',role:'revision-safe-analysis-target',version:'5600.0.0'});
import {walk} from '../ast/visit.js';

const DEFINITIONS=new Set(['App','Database','Model','Function','Page','Let','Const','State','Block','Type','Enum','Component']);
const SCOPE_KINDS=new Set(['App','Database','Model','Function','Page','State','Block','Workflow','Visual','Component']);
const IDENT=/[A-Za-z0-9_$.-]/;
const error=(code,message,status=422,extra={})=>Object.assign(new Error(message),{code,status,...extra});
const clamp=(value,min,max)=>Math.max(min,Math.min(Number(value)||0,max));

export function sourceFingerprint(text){
  const source=String(text??'');let a=0x811c9dc5,b=0x9e3779b9;
  for(let i=0;i<source.length;i++){const c=source.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b+(c^i),0x85ebca6b)>>>0}
  return `s${source.length.toString(36)}-${a.toString(36)}${b.toString(36)}`;
}

export function positionAt(text,offset){const source=String(text),safe=clamp(offset,0,source.length),before=source.slice(0,safe).split('\n');return {offset:safe,line:before.length,column:(before.at(-1)||'').length+1}}
export function offsetAt(text,line,column){const rows=String(text).split('\n'),ln=Math.max(1,Math.min(Number(line)||1,rows.length));let offset=0;for(let i=0;i<ln-1;i++)offset+=rows[i].length+1;return clamp(offset+Math.max(0,(Number(column)||1)-1),offset,offset+rows[ln-1].length)}
const lineTextAt=(text,line)=>String(text).split(/\r?\n/)[Math.max(0,(Number(line)||1)-1)]||'';
const spanContains=(span,line,column)=>Boolean(span&&(line>span.line||line===span.line&&column>=span.column)&&(line<span.endLine||line===span.endLine&&column<=span.endColumn));
const spanSize=span=>span?(Math.max(0,span.endLine-span.line)*100000+Math.max(0,span.endColumn-span.column)):Number.MAX_SAFE_INTEGER;
const esc=value=>String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

function legacyRange(source,line,column){const cursor=offsetAt(source,line,column);let start=cursor,end=cursor;while(start>0&&IDENT.test(source[start-1]))start--;while(end<source.length&&IDENT.test(source[end]))end++;return {start,end,cursor}}
function symbolFrom(text){const token=(String(text).match(/[A-Za-z_$][\w$.-]*/)||[])[0]||'';return {token,symbol:token.split('.').filter(Boolean).at(-1)||token}}
function location(span,file){return span?{file:span.file||file,line:span.line,column:span.column,endLine:span.endLine,endColumn:span.endColumn}:null}
function nodeSummary(node,file){if(!node)return null;return {id:node.id||null,kind:node.kind||null,name:node.name||node.command||null,location:location(node.span,file)}}

function astResolution(ast,{line,column,symbol,file}){
  if(!ast)return {astNode:null,parentScope:null,definition:null};const hits=[],definitions=[];
  walk(ast,(node,ctx)=>{
    if(spanContains(node.span,line,column))hits.push({node,ancestors:ctx.ancestors||[]});
    const named=node.name===symbol||node.command===symbol||node.target?.name===symbol;
    if(named&&(DEFINITIONS.has(node.kind)||node.kind==='Generic'&&ctx.ancestors?.some(x=>x.kind==='Model')))definitions.push({node,ancestors:ctx.ancestors||[]});
  });
  hits.sort((a,b)=>spanSize(a.node.span)-spanSize(b.node.span));const hit=hits[0]||null,scope=[...(hit?.ancestors||[])].reverse().find(x=>SCOPE_KINDS.has(x.kind))||null,definition=definitions.sort((a,b)=>spanSize(a.node.span)-spanSize(b.node.span))[0]||null;
  return {astNode:nodeSummary(hit?.node,file),parentScope:nodeSummary(scope,file),definition:definition?{...nodeSummary(definition.node,file),scope:nodeSummary([...definition.ancestors].reverse().find(x=>SCOPE_KINDS.has(x.kind)),file)}:null};
}

function sourceDefinition(source,symbol,file){
  if(!symbol)return null;const pattern=new RegExp(`\\b(?:app|database|model|table|server\\s+function|function|page|workflow|visual|component|type|enum|let|const)\\b[^\\n]*\\b${esc(symbol)}\\b`,'i'),rows=String(source).split(/\r?\n/);
  for(let i=0;i<rows.length;i++){const match=rows[i].match(pattern);if(match){const at=rows[i].indexOf(symbol,match.index);return {id:null,kind:(match[0].match(/^\s*([\w ]+)/)||[])[1]?.trim()||'declaration',name:symbol,location:{file,line:i+1,column:Math.max(1,at+1),endLine:i+1,endColumn:Math.max(1,at+symbol.length+1)}}}}
  return null;
}

function referencesIn(source,symbol,file,definition){
  if(!symbol)return [];const re=new RegExp(`(^|[^A-Za-z0-9_$-])(${esc(symbol)})(?=$|[^A-Za-z0-9_$-])`,'g'),rows=String(source).split(/\r?\n/),items=[];
  rows.forEach((row,index)=>{re.lastIndex=0;let match;while((match=re.exec(row))&&items.length<100){const column=match.index+match[1].length+1,def=definition?.location;items.push({file,line:index+1,column,endLine:index+1,endColumn:column+symbol.length,isDefinition:Boolean(def&&def.line===index+1&&def.column===column),preview:row.trim().slice(0,240)});if(match[0].length===0)re.lastIndex++}});return items;
}

function relatedModel(model,symbol){
  if(!model||!symbol)return {pages:[],functions:[],models:[],workflows:[],visuals:[],state:[]};const match=value=>String(value??'').toLowerCase().includes(String(symbol).toLowerCase()),walkVisual=(items,out=[])=>{for(const item of items||[]){if(match(item.id)||match(item.name)||match(item.type)||Object.values(item.bindings||{}).some(match)||Object.values(item.events||{}).some(match))out.push({id:item.id,name:item.name,type:item.type});walkVisual(item.children,out)}return out};
  return {pages:(model.pages||[]).filter(x=>match(x.name)||match(x.route)),functions:(model.functions||[]).filter(x=>match(x.name)),models:(model.models||[]).filter(x=>match(x.name)||x.fields?.some(f=>match(f.name))),workflows:(model.workflows||[]).filter(x=>match(x.name)||x.nodes?.some(n=>match(n.id)||match(n.label)||match(n.type))),visuals:(model.visuals||[]).filter(x=>match(x.name)||walkVisual(x.components,[]).length),state:(model.state||[]).filter(x=>match(x.name))};
}

export function createLegacyTarget(source,{projectId=null,projectRevision=null,file='app.swith',line=1,column=1,symbol='',text=''}={}){
  const range=legacyRange(String(source),line,column),selected=String(source).slice(range.start,range.end),derived=symbolFrom(selected||symbol||text),start=positionAt(source,range.start),end=positionAt(source,range.end);
  return {id:`legacy-${projectRevision??'r'}-${start.line}-${start.column}`,projectId,projectRevision,file,fileRevision:projectRevision??0,editorInstanceId:'legacy-api',sourceFingerprint:sourceFingerprint(source),cursor:positionAt(source,range.cursor),range:{start,end},startOffset:range.start,endOffset:range.end,selectedText:selected||symbol||text,token:derived.token||symbol,symbol:symbol||derived.symbol,symbolKind:'symbol',requestedAt:new Date().toISOString()};
}

export function resolveAnalysisTarget(snapshot,incoming,source,{projectId=null,file='app.swith',compileResult=null}={}){
  const text=String(source??'');if(text.length>2_000_000)throw error('SWITH_ANALYSIS_SOURCE_TOO_LARGE','The analysis buffer exceeds the 2 MB safety limit',413);const target=incoming&&typeof incoming==='object'?incoming:{};
  if(target.projectId!=null&&projectId!=null&&String(target.projectId)!==String(projectId))throw error('SWITH_ANALYSIS_PROJECT_MISMATCH','The target belongs to a different project',409,{currentRevision:snapshot.revision});
  if(target.projectRevision!=null&&Number(target.projectRevision)!==Number(snapshot.revision))throw error('SWITH_ANALYSIS_TARGET_STALE',`Analysis target revision ${target.projectRevision} is stale; current project revision is ${snapshot.revision}`,409,{currentRevision:snapshot.revision,targetRevision:Number(target.projectRevision)});
  if(target.sourceFingerprint&&target.sourceFingerprint!==sourceFingerprint(text))throw error('SWITH_ANALYSIS_BUFFER_CHANGED','The editor buffer changed after the analysis target was captured',409,{currentRevision:snapshot.revision});
  const safeFile=String(target.file||file||'app.swith').replaceAll('\\','/');if(!safeFile||safeFile.includes('\0'))throw error('SWITH_ANALYSIS_FILE_INVALID','Analysis target file is invalid',422);
  const legacy=legacyRange(text,target.cursor?.line||1,target.cursor?.column||1),start=clamp(target.startOffset??target.range?.start?.offset??legacy.start,0,text.length),end=clamp(target.endOffset??target.range?.end?.offset??legacy.end,start,text.length),selected=text.slice(start,end);
  if(target.selectedText!=null&&String(target.selectedText)!==selected)throw error('SWITH_ANALYSIS_RANGE_MISMATCH','The selected text no longer matches the captured offsets',409,{currentRevision:snapshot.revision});
  const startPos=positionAt(text,start),endPos=positionAt(text,end),cursor=positionAt(text,target.cursor?.offset??start),derived=symbolFrom(selected),symbol=String(target.symbol||derived.symbol||'').trim(),token=String(target.token||derived.token||symbol).trim(),ast=astResolution(compileResult?.ast,{line:cursor.line,column:cursor.column,symbol,file:safeFile}),definition=ast.definition||sourceDefinition(text,symbol,safeFile),references=referencesIn(text,symbol,safeFile,definition),lineText=lineTextAt(text,startPos.line);
  const resolved=Object.freeze({...target,id:String(target.id||`analysis-${snapshot.revision}-${start}-${end}`),projectId:projectId==null?target.projectId??null:String(projectId),projectRevision:Number(snapshot.revision),file:safeFile,fileRevision:Number(target.fileRevision)||0,editorInstanceId:String(target.editorInstanceId||'unknown'),sourceFingerprint:sourceFingerprint(text),cursor:Object.freeze(cursor),range:Object.freeze({start:Object.freeze(startPos),end:Object.freeze(endPos)}),startOffset:start,endOffset:end,selectedText:selected,lineText,token,symbol,symbolKind:String(target.symbolKind||(/\([^)]*\)\s*$/s.test(selected)?'call':token.includes('.')?'property':'symbol')),astNode:ast.astNode,parentScope:ast.parentScope,definition,references:Object.freeze(references),requestedAt:String(target.requestedAt||new Date().toISOString())});
  return {target:resolved,related:relatedModel(snapshot.model,symbol)};
}
