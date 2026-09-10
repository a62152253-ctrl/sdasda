import {modelClone} from './model-base.js';

const severity=x=>x?.severity||x?.level||'error';
const loc=x=>({file:x?.file||x?.range?.file||x?.span?.file||'',line:Number(x?.line||x?.range?.start?.line||x?.span?.start?.line||0),column:Number(x?.column||x?.range?.start?.column||x?.span?.start?.column||0)});
export class AnalysisSnapshot {
  constructor(){this.revision=0;this.diagnostics=[];this.symbols=[];this.references=[];this.effects=[];this.sourceMap=[];this.nodes=[];}
  ingest(snapshot={}){const intel=snapshot.intelligence||snapshot;this.revision=Number(snapshot.revision??intel.revision??0);this.diagnostics=modelClone(snapshot.diagnosticRegistry||intel.diagnostics||snapshot.diagnostics||[]).map((d,i)=>({...d,id:d.id||`analysis:${this.revision}:${i}`,severity:severity(d),...loc(d)}));this.symbols=modelClone(intel.symbols||[]);this.references=modelClone(intel.references||[]);this.effects=modelClone(intel.effects||[]);this.sourceMap=modelClone(intel.sourceMap||[]);this.nodes=modelClone(intel.semanticGraph?.nodes||[]);return this;}
  diagnosticsFor(file=null){return file?this.diagnostics.filter(x=>x.file===file):this.diagnostics;}
  at({file,line,column=0}={}){const rows=this.diagnosticsFor(file).filter(x=>!line||x.line===Number(line));return {revision:this.revision,diagnostics:rows,symbols:this.symbols.filter(x=>x.source?.file===file&&(!line||Number(x.source?.line||0)===Number(line))),references:this.references.filter(x=>x.source?.file===file&&(!line||Number(x.source?.line||0)===Number(line))),effects:this.effects.filter(x=>x.source?.file===file&&(!line||Number(x.source?.line||0)===Number(line))),location:{file,line,column}};}
  summary(){return {revision:this.revision,total:this.diagnostics.length,error:this.diagnostics.filter(x=>x.severity==='error').length,warning:this.diagnostics.filter(x=>x.severity==='warning').length,info:this.diagnostics.filter(x=>x.severity==='info').length,hint:this.diagnostics.filter(x=>x.severity==='hint').length,symbols:this.symbols.length,references:this.references.length,effects:this.effects.length};}
}
export const analysisSnapshot=new AnalysisSnapshot();
