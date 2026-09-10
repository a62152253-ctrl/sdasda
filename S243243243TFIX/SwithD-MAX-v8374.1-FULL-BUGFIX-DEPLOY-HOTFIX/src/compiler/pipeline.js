import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'compiler/pipeline.js',area:'compiler',role:'pipeline',version:'7800.0.0'});
import {performance} from 'node:perf_hooks';
import {Lexer} from '../lexer/lexer.js';
import {Parser} from '../parser/parser.js';
import {SemanticAnalyzer} from '../semantic/analyzer.js';
import {TypeChecker} from '../types/checker.js';
import {IRBuilder} from '../ir/builder.js';
import {Optimizer} from '../optimizer/pipeline.js';
import {indexIR} from '../ir/indexer.js';import {buildProjectIntelligence} from '../semantic/project-kernel.js';import {runMaturityPasses} from './v2/maturity-pipeline.js';

const emptyExtensions=()=>({extensions:[],language:{commands:[],blocks:[],types:[]},ui:{components:[]},editor:{panels:[],completions:[]},runtime:{capabilities:[]},novalite:{drivers:[]},mobile:{apis:[]},desktop:{apis:[]},debugger:{panels:[]},terminal:{commands:[]},build:{targets:[]},docs:[],failures:[]});
const phase=(timings,name,fn)=>{const start=performance.now();const value=fn();timings[name]=Number((performance.now()-start).toFixed(3));return value};
const diagnosticKey=d=>`${d.level||'error'}|${d.code||''}|${d.message||String(d)}|${JSON.stringify(d.span||null)}`;
const normalizeDiagnostics=items=>{const out=[],seen=new Set();for(const raw of items){const d=typeof raw==='string'?{level:'error',message:raw}:raw||{};const normalized={level:d.level||'error',code:d.code||'',message:d.message||String(d),span:d.span||null,...d};const key=diagnosticKey(normalized);if(seen.has(key))continue;seen.add(key);out.push(normalized)}return out.sort((a,b)=>{const al=a.span?.start?.offset??a.span?.start??Number.MAX_SAFE_INTEGER,bl=b.span?.start?.offset??b.span?.start??Number.MAX_SAFE_INTEGER;return al-bl})};

export function compileSource(source,{extensionHost=null,revision=0}={}){
  const registry=extensionHost?.registry||null,timings={},totalStart=performance.now();
  const lx=phase(timings,'lex',()=>new Lexer(source).run());
  const ps=phase(timings,'parse',()=>new Parser(lx.tokens).parse());
  let ast=ps.ast;const ctx={source,registry,extensionHost,diagnostics:[],timings};
  ast=phase(timings,'astPasses',()=>{let current=ast;for(const p of registry?.compilerPasses?.filter(x=>x.phase==='ast'||x.phase==='pre-semantic')||[])current=p.run(current,ctx)||current;return current});
  const sem=phase(timings,'semantic',()=>new SemanticAnalyzer(registry).run(ast));
  const types=phase(timings,'types',()=>new TypeChecker(registry).run(ast));
  let ir0=phase(timings,'ir',()=>new IRBuilder().build(ast));
  ir0=phase(timings,'irPasses',()=>{let current=ir0;for(const p of registry?.compilerPasses?.filter(x=>x.phase==='ir'||!x.phase)||[])current=p.run(current,ctx)||current;return current});
  ir0.extensions=extensionHost?.snapshot()||emptyExtensions();ir0.kind='SwithIR';ir0.languageVersion='3200.0';ir0.compatibility={legacyIR:'NovaIR@1',minimumStudio:'3200.0'};ir0.index=indexIR(ir0);
  const extra=(registry?.optimizerPasses||[]).map(x=>({run:ir=>x.run(ir,ctx)||ir}));
  const optimizer=new Optimizer(undefined,extra);const ir=phase(timings,'optimize',()=>optimizer.run(ir0,{rounds:2}));const optimizerReport=optimizer.report();
  timings.total=Number((performance.now()-totalStart).toFixed(3));
  const diagnostics=normalizeDiagnostics([
    ...lx.errors.map(message=>({level:'error',code:'LEXER',message,toString(){return message}})),...ps.diagnostics,...sem.diagnostics,...types.diagnostics,...ctx.diagnostics,
    ...(extensionHost?.failures||[]).map(x=>({level:'error',code:'EXTENSION_FAILURE',message:`Extension ${x.name} failed: ${x.error}`}))
  ]);
  const maturity=phase(timings,'maturity',()=>runMaturityPasses(ast,{diagnostics,source}));const intelligence=phase(timings,'projectIntelligence',()=>buildProjectIntelligence({source,ast,semantic:sem,types,ir,diagnostics,revision:Number(revision)||0}));return {source,tokens:lx.tokens,ast,maturity,syntaxAst:intelligence.syntaxAst,resolvedAst:intelligence.resolvedAst,typedAst:intelligence.typedAst,semanticIR:intelligence.semanticIR,executionIR:ir,ir,diagnostics,diagnosticRegistry:intelligence.diagnostics,semantic:sem,types,intelligence,extensions:extensionHost?.snapshot()||emptyExtensions(),stats:{timings,optimizer:optimizerReport,tokenCount:lx.tokens.length,diagnosticCount:diagnostics.length,errorCount:diagnostics.filter(x=>x.level==='error').length,warningCount:diagnostics.filter(x=>x.level==='warning').length,symbolCount:intelligence.symbols.length,referenceCount:intelligence.references.length,effectCount:intelligence.effects.length,screenCount:intelligence.screenGraph.length}};
}
