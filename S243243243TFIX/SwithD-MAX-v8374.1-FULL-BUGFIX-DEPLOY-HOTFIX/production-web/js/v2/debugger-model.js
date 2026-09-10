import {StudioModelBase,boundedPush,modelClone,normalizeQuery} from './model-base.js';

const STEP_MODES=new Set(['continue','into','over','out','runTo']);
const eventTime=e=>Number(e?.time||e?.timestamp||Date.now());
const eventText=e=>`${e?.type||''} ${e?.message||''} ${e?.name||''} ${e?.kind||''} ${e?.file||e?.source||''}`.toLowerCase();

export class DebuggerModel extends StudioModelBase {
  constructor(){
    super('debugger');
    this.state='idle';this.frames=[];this.variables={};this.breakpoints=[];this.watches=[];this.events=[];this.network=[];this.database=[];this.effects=[];this.logs=[];this.selectedFrame=0;this.pauseReason=null;this.stepMode='continue';this.sessionId=null;this.startedAt=0;this.stoppedAt=0;this.pauseCount=0;this.resumeCount=0;this.filters={query:'',eventType:'all'};this.analysisDiagnostics=[];this.analysisRevision=0;
  }
  setAnalysis(snapshot={}){const intel=snapshot.intelligence||snapshot;this.analysisRevision=Number(snapshot.revision??intel.revision??0);this.analysisDiagnostics=modelClone(snapshot.diagnosticRegistry||intel.diagnostics||snapshot.diagnostics||[]).map(x=>({...x,severity:x.severity||x.level||'error',source:x.source||'compiler'}));this.touch('analysis',{revision:this.analysisRevision,count:this.analysisDiagnostics.length});return this}
  reset({preserveBreakpoints=true,preserveWatches=true}={}){const bp=preserveBreakpoints?this.breakpoints:[],w=preserveWatches?this.watches:[];this.state='idle';this.frames=[];this.variables={};this.events=[];this.network=[];this.database=[];this.effects=[];this.logs=[];this.breakpoints=bp;this.watches=w;this.selectedFrame=0;this.pauseReason=null;this.sessionId=null;this.startedAt=0;this.stoppedAt=0;this.pauseCount=0;this.resumeCount=0;this.touch('reset');return this}
  apply(event){if(!event)return this;const row={...modelClone(event),time:eventTime(event)};boundedPush(this.events,row,5000);switch(row.type){
    case'started':this.state='running';this.sessionId=row.sessionId||row.data?.sessionId||this.sessionId;this.startedAt=row.time;this.stoppedAt=0;break;
    case'paused':this.state='paused';this.pauseReason=row.reason||row.data?.reason||null;this.frames=modelClone(row.frames||row.data?.frames||[]);this.variables=modelClone(row.variables||row.data?.variables||this.variables);this.selectedFrame=0;this.pauseCount++;break;
    case'resumed':this.state='running';this.pauseReason=null;this.resumeCount++;break;
    case'stopped':this.state='stopped';this.stoppedAt=row.time;break;
    case'breakpoints':this.breakpoints=[...(row.items||row.data||[])].map(normalizeBreakpoint);break;
    case'watches':this.watches=[...(row.items||row.data||[])].map(normalizeWatch);break;
    case'network':this.network.unshift(row);break;
    case'database':this.database.unshift(row);break;
    case'effect':this.effects.unshift(row);break;
    case'log':boundedPush(this.logs,row,5000);break;
  }this.trim();this.touch(`event:${row.type}`,{state:this.state});return this}
  trim(){this.network=this.network.slice(0,500);this.database=this.database.slice(0,500);this.effects=this.effects.slice(0,1000);if(this.logs.length>5000)this.logs.splice(0,this.logs.length-5000);return this}
  frame(index){return this.frames[index]||null}
  selectFrame(index){if(Number.isInteger(index)&&index>=0&&index<this.frames.length){this.selectedFrame=index;this.touch('frame:select',{index})}return this.currentFrame()}
  currentFrame(){return this.frame(this.selectedFrame)}
  scope(name='locals'){const frame=this.currentFrame();return frame?.scopes?.[name]||this.variables[name]||{}}
  scopes(){const frame=this.currentFrame(),raw=frame?.scopes||this.variables||{};return Object.entries(raw).map(([name,value])=>({name,value,count:value&&typeof value==='object'?Object.keys(value).length:1}))}
  semanticStack(){return this.frames.map((f,index)=>({index,label:f.semanticLabel||f.name||`Frame ${index}`,source:f.source||f.file,location:f.location||{line:f.line,column:f.column},kind:f.semanticKind||'function',effect:f.effect||'Pure',async:Boolean(f.async),selected:index===this.selectedFrame}))}
  timeline({type='all',query=this.filters.query,from=0,to=Infinity}={}){const q=normalizeQuery(query);return this.events.filter(e=>(type==='all'||e.type===type)&&e.time>=from&&e.time<=to&&(!q||eventText(e).includes(q))).map((e,i)=>({...e,index:i+1}))}
  addBreakpoint(bp){const item=normalizeBreakpoint(bp);if(!item.file)throw new Error('Breakpoint requires file');if(!item.line)throw new Error('Breakpoint requires line');const existing=this.breakpoints.find(x=>x.file===item.file&&x.line===item.line&&x.column===item.column);if(existing)Object.assign(existing,item);else this.breakpoints.push(item);this.touch('breakpoint:add',item);return existing||item}
  removeBreakpoint(match){const before=this.breakpoints.length;this.breakpoints=this.breakpoints.filter(x=>typeof match==='string'?x.id!==match:!(x.file===match.file&&x.line===match.line&&(match.column==null||x.column===match.column)));const removed=before-this.breakpoints.length;if(removed)this.touch('breakpoint:remove',{removed});return removed}
  toggleBreakpoint(match){const found=this.breakpoints.find(x=>x.id===match||x.file===match?.file&&x.line===match?.line);if(!found)return null;found.enabled=!found.enabled;this.touch('breakpoint:toggle',{id:found.id,enabled:found.enabled});return found}
  addWatch(expression){const item=normalizeWatch(typeof expression==='string'?{expression}:expression);if(!item.expression)throw new Error('Watch expression is required');const existing=this.watches.find(x=>x.expression===item.expression);if(existing)return existing;this.watches.push(item);this.touch('watch:add',{expression:item.expression});return item}
  removeWatch(expression){const before=this.watches.length;this.watches=this.watches.filter(x=>x.expression!==expression&&x.id!==expression);const removed=before-this.watches.length;if(removed)this.touch('watch:remove',{removed});return removed}
  updateWatch(expression,value,error=null){const item=this.watches.find(x=>x.expression===expression||x.id===expression);if(!item)return null;item.value=modelClone(value);item.error=error?.message||error||null;item.updatedAt=Date.now();this.touch('watch:update',{expression:item.expression});return item}
  effectSummary(){const out={};for(const e of this.effects){const k=e.effect||e.kind||'Unknown';out[k]=(out[k]||0)+1}return out}
  requestSummary(){const rows=this.network;return {total:rows.length,failed:rows.filter(x=>(x.status||x.response?.status)>=400||x.error).length,pending:rows.filter(x=>x.pending).length,slow:rows.filter(x=>Number(x.durationMs||0)>=500).length,totalMs:rows.reduce((a,b)=>a+Number(b.durationMs||0),0)}}
  databaseSummary(){const rows=this.database;return {queries:rows.length,slow:rows.filter(x=>Number(x.durationMs||0)>=100).length,writes:rows.filter(x=>/insert|update|delete|write/i.test(x.kind||x.operation||'')).length,totalMs:rows.reduce((a,b)=>a+Number(b.durationMs||0),0)}}
  setStepMode(mode){if(!STEP_MODES.has(mode))throw new Error(`Unknown step mode ${mode}`);this.stepMode=mode;this.touch('step-mode',{mode});return mode}
  up(){return this.selectFrame(Math.min(this.frames.length-1,this.selectedFrame+1))}
  down(){return this.selectFrame(Math.max(0,this.selectedFrame-1))}
  sourceLocation(){const f=this.currentFrame();return f?{file:f.file||f.source,line:f.line||f.location?.line,column:f.column||f.location?.column}:null}
  duration(){if(!this.startedAt)return 0;return (this.stoppedAt||Date.now())-this.startedAt}
  diagnostics(){const out=[...this.analysisDiagnostics];if(this.state==='paused'&&!this.frames.length)out.push({code:'DBG1001',severity:'warning',message:'Debugger is paused without a call stack'});for(const bp of this.breakpoints)if(!bp.file||!bp.line)out.push({code:'DBG1101',severity:'error',breakpoint:bp,message:'Invalid breakpoint'});for(const w of this.watches)if(w.error)out.push({code:'DBG2101',severity:'info',expression:w.expression,message:w.error});return out}
  snapshot(){return {state:this.state,sessionId:this.sessionId,frames:modelClone(this.frames),variables:modelClone(this.variables),breakpoints:modelClone(this.breakpoints),watches:modelClone(this.watches),pauseReason:this.pauseReason,stepMode:this.stepMode,summary:this.summary()}}
  summary(){return {state:this.state,sessionId:this.sessionId,frames:this.frames.length,breakpoints:this.breakpoints.length,watches:this.watches.length,events:this.events.length,pauses:this.pauseCount,resumes:this.resumeCount,durationMs:this.duration(),network:this.requestSummary(),database:this.databaseSummary(),effects:this.effectSummary(),diagnostics:this.diagnostics().length,...this.meta()}}
}

function normalizeBreakpoint(x={}){return {id:x.id||`${x.file||'unknown'}:${Number(x.line||0)}:${Number(x.column||0)}`,file:String(x.file||''),line:Number(x.line)||0,column:Number(x.column)||0,enabled:x.enabled!==false,condition:x.condition||null,hitCondition:x.hitCondition||null,logMessage:x.logMessage||null,verified:x.verified!==false,...x}}
function normalizeWatch(x={}){return {id:x.id||String(x.expression||''),expression:String(x.expression||''),value:x.value,error:x.error||null,updatedAt:x.updatedAt||0,...x}}
