import {AsyncLocalStorage} from 'node:async_hooks';
const als=new AsyncLocalStorage();
export class TraceTimeline {
  constructor({maxSpans=100000,clock=()=>performance.now()}={}){this.maxSpans=maxSpans;this.clock=clock;this.spans=[];this.nextId=1;this.dropped=0}
  start(name,attributes={}){const parent=als.getStore()||null,span={id:this.nextId++,parentId:parent?.id||null,name:String(name),start:this.clock(),end:null,durationMs:null,status:'running',attributes:{...attributes},events:[]};this.push(span);return span}
  event(span,name,attributes={}){if(!span||span.end!==null)return false;span.events.push({name:String(name),time:this.clock(),attributes:{...attributes}});return true}
  end(span,{status='ok',error=null,attributes={}}={}){if(!span||span.end!==null)return span;span.end=this.clock();span.durationMs=Math.max(0,span.end-span.start);span.status=error?'error':status;Object.assign(span.attributes,attributes);if(error)span.error={name:error.name,message:error.message,code:error.code};return span}
  async trace(name,fn,attributes={}){const span=this.start(name,attributes);try{return await als.run(span,()=>fn(span))}catch(error){this.end(span,{error});throw error}finally{this.end(span)}}
  push(span){if(this.spans.length>=this.maxSpans){this.spans.shift();this.dropped++}this.spans.push(span)}
  report(){const done=this.spans.filter(x=>x.durationMs!==null),byName=new Map();for(const s of done){if(!byName.has(s.name))byName.set(s.name,[]);byName.get(s.name).push(s.durationMs)}return {spans:this.spans.length,dropped:this.dropped,errors:done.filter(x=>x.status==='error').length,groups:[...byName].map(([name,xs])=>({name,count:xs.length,totalMs:sum(xs),avgMs:sum(xs)/xs.length,maxMs:Math.max(...xs)})).sort((a,b)=>b.totalMs-a.totalMs),criticalPath:criticalPath(done)}}
}
function sum(xs){return xs.reduce((a,b)=>a+b,0)}
function criticalPath(spans){const children=new Map();for(const s of spans){if(!children.has(s.parentId))children.set(s.parentId,[]);children.get(s.parentId).push(s)};const roots=children.get(null)||[];const walk=s=>({span:s,children:(children.get(s.id)||[]).map(walk).sort((a,b)=>b.span.durationMs-a.span.durationMs)});return roots.map(walk).sort((a,b)=>b.span.durationMs-a.span.durationMs)}
