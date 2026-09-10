import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/work-context.js',{area:'ide',capabilities:['intent-ranking','work-context','context-evidence','non-disruptive-assistance'],version:'5900.0.0'});

const RULES=Object.freeze({
  data:{label:'Data',surface:'data',patterns:[[/\b(database|model|query|migration|relation|index|constraint|seed|record|schema|sql|transaction)\b/gi,7],[/\b(select|insert|update|delete|foreign key|unique)\b/gi,4]]},
  dist:{label:'Dist',surface:'ops',patterns:[[/\b(dist|distribution|production build|artifact|bundle|package|output|server files|apache|nginx)\b/gi,7],[/\b(build size|bundle size|checksum|manifest)\b/gi,5]]},
  debug:{label:'Debug',surface:'ops',patterns:[[/\b(debug|breakpoint|trace|profiler|network|exception|stack|watch|test failure)\b/gi,7],[/\b(runtime crash|process exited|eaddrinuse|spawn|port busy|stderr|uncaught)\b/gi,10]]},
  visual:{label:'Visual',surface:'visual',patterns:[[/\b(view|layout|grid|row|column|component|style|responsive|breakpoint|animation|variant|design token|accessibility)\b/gi,6],[/\b(padding|margin|width|height|flex|align|gap|color|font)\b/gi,3]]},
  workflow:{label:'Workflow',surface:'workflow',patterns:[[/\b(workflow|flow|node|edge|branch|foreach|parallel|retry|timeout|event|subflow|condition|switch)\b/gi,7],[/\b(on success|on error|navigate|mapping|assign)\b/gi,4]]},
  collaborate:{label:'Collaborate',surface:'team',patterns:[[/\b(team|member|invite|presence|chat|mention|review|comment|repository|repo|branch|commit|change request|issue|merge|source control|git conflict|collaborat)\b/gi,8]]},
  run:{label:'Run',surface:'ops',patterns:[[/\b(run|route|session|local runtime|runtime state|run screen|run module|run function)\b/gi,5]]},
  build:{label:'Build',surface:'code',patterns:[[/\b(page|server function|function|auth|state|app|code|symbol|refactor)\b/gi,3]]}
});
const SURFACE_HINT={code:'build',workflow:'workflow',visual:'visual',data:'data',ops:'run',team:'collaborate',capabilities:'build',guide:'build'};
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const localWindow=(source,cursor)=>{const text=String(source||''),pos=Math.max(0,Math.min(Number(cursor)||0,text.length)),lineStart=Math.max(0,text.lastIndexOf('\n',Math.max(0,pos-420))),lineEnd=text.indexOf('\n',Math.min(text.length,pos+420));return text.slice(lineStart,lineEnd<0?Math.min(text.length,pos+420):lineEnd)};
const countMatches=(text,re)=>{re.lastIndex=0;let n=0;while(re.exec(text)&&n<12)n++;return n};
const diagnosticText=diags=>(diags||[]).map(d=>`${d.code||''} ${d.message||''} ${d.category||''}`).join(' ');
const semanticText=value=>String(value||'').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g,'$1 $2').replace(/[._:/\\-]+/g,' ').replace(/([a-zA-Z])([0-9])/g,'$1 $2').toLowerCase();

export class WorkContextEngine{
  constructor({historyLimit=18}={}){this.history=[];this.historyLimit=historyLimit;this.current={primary:'build',ranked:[],confidence:0,evidence:[]}}
  record(action,detail={}){const item={action:String(action||''),detail,at:Date.now()};this.history.push(item);if(this.history.length>this.historyLimit)this.history.splice(0,this.history.length-this.historyLimit);return item}
  infer({source='',cursor=0,target=null,surface='code',diagnostics=[],runtimeMessage='',explicitAction=''}={}){
    const local=localWindow(source,cursor),targetText=[target?.selectedText,target?.symbol,target?.symbolKind,target?.parentScope,target?.file].filter(Boolean).join(' '),diag=diagnosticText(diagnostics),runtime=String(runtimeMessage||''),text=semanticText(`${local}\n${targetText}\n${diag}\n${runtime}`),semanticTarget=semanticText(targetText);
    const scores=new Map(Object.keys(RULES).map(k=>[k,0])),evidence=[];
    for(const [intent,rule] of Object.entries(RULES))for(const [re,weight] of rule.patterns){const matches=countMatches(text,re);if(matches){const points=Math.min(18,matches*weight);scores.set(intent,scores.get(intent)+points);evidence.push({intent,kind:'semantic',points,match:String(re.source).slice(0,70)})}}
    const surfaceIntent=SURFACE_HINT[surface]||'build';scores.set(surfaceIntent,(scores.get(surfaceIntent)||0)+6);evidence.push({intent:surfaceIntent,kind:'active-surface',points:6,value:surface});
    if(targetText){for(const [intent,rule] of Object.entries(RULES))for(const [re] of rule.patterns){if(countMatches(semanticTarget,re)){scores.set(intent,scores.get(intent)+9);evidence.push({intent,kind:'exact-target',points:9,value:target?.selectedText||target?.symbol})}}}
    if(explicitAction){const action=semanticText(explicitAction);for(const [intent,rule] of Object.entries(RULES))for(const [re] of rule.patterns){if(countMatches(action,re)){scores.set(intent,scores.get(intent)+12);evidence.push({intent,kind:'explicit-action',points:12,value:explicitAction})}}}
    const recent=this.history.slice(-8);for(let i=0;i<recent.length;i++){const item=recent[i],age=recent.length-i,weight=Math.max(1,6-age),hay=semanticText(`${item.action} ${JSON.stringify(item.detail||{})}`);for(const [intent,rule] of Object.entries(RULES))for(const [re] of rule.patterns){if(countMatches(hay,re)){scores.set(intent,scores.get(intent)+weight);evidence.push({intent,kind:'recent-work',points:weight,value:item.action})}}}
    const compileErrors=(diagnostics||[]).filter(d=>(d.level||'error')==='error');if(compileErrors.length){scores.set(surfaceIntent,(scores.get(surfaceIntent)||0)+8);evidence.push({intent:surfaceIntent,kind:'compile-error-context',points:8,value:compileErrors[0]?.code||'compile error'})}
    if(/\b(process exited|spawn|eaddrinuse|port busy|runtime crash|uncaught|unhandled rejection)\b/i.test(runtime)){scores.set('debug',(scores.get('debug')||0)+24);evidence.push({intent:'debug',kind:'runtime-failure',points:24,value:runtime.slice(0,120)})}
    const ranked=[...scores].map(([intent,score])=>({intent,label:RULES[intent].label,surface:RULES[intent].surface,score})).sort((a,b)=>b.score-a.score||a.intent.localeCompare(b.intent));const top=ranked[0],second=ranked[1],confidence=top?.score?clamp((top.score-(second?.score||0)+8)/(top.score+8)):0;
    this.current={primary:top?.intent||surfaceIntent,ranked,confidence:+confidence.toFixed(2),evidence:evidence.filter(x=>x.intent===(top?.intent||surfaceIntent)).slice(-8),localText:local,target:target?{selectedText:target.selectedText||'',symbol:target.symbol||'',file:target.file||''}:null,updatedAt:Date.now()};return this.current
  }
  suggestion(context=this.current){const top=context?.ranked?.[0],second=context?.ranked?.[1];if(!top)return null;return {intent:top.intent,label:top.label,surface:top.surface,confidence:context.confidence,alternatives:(second&&second.score>0)?[second]:[],evidence:context.evidence||[]}}
}

export const workContextEngine=new WorkContextEngine();
