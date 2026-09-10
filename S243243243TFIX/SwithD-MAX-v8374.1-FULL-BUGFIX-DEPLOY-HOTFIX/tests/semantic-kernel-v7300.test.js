export const testMeta=Object.freeze({id:'semantic-kernel-v7300',area:'semantic-kernel',version:'7300.0'});
import assert from 'node:assert/strict';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {walk} from '../src/ast/visit.js';
import {K} from '../src/ast/kinds.js';

export function testSemanticKernelV7300(){
 const source=`app KernelLab {
  function fetchUser() { return request("/api/user") }
  function loadUser() { return fetchUser() }
  page "/dashboard" Dashboard { view { heading "Dashboard" } }
 }`;
 const result=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('kernel-v7300.swith',source),{cache:false,revision:73});
 assert.equal(result.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
 const intel=result.intelligence;assert.equal(intel.revision,73);assert.equal(intel.kind,'SwithProjectIntelligence');assert.equal(result.semanticIR.kind,'SwithSemanticIR');assert.equal(result.executionIR.kind,'SwithIR');
 const fetch=intel.symbols.find(x=>x.qualifiedName==='KernelLab.fetchUser'),load=intel.symbols.find(x=>x.qualifiedName==='KernelLab.loadUser');assert.ok(fetch&&load);assert.ok(fetch.effects.includes('Network'),'direct effect must be captured');assert.ok(load.effects.includes('Network'),'effects must propagate through the call graph');assert.ok(load.calls.includes(fetch.id));assert.ok(fetch.callers.includes(load.id));
 const resolved=result.resolvedAst;let resolvedFetchRef=null;walk(resolved,n=>{if(n.kind===K.IDENT&&n.name==='fetchUser')resolvedFetchRef=n});assert.equal(resolvedFetchRef?.resolution?.symbolId,fetch.id,'Resolved AST must bind identifiers to stable symbols');
 let typedCall=null;walk(result.typedAst,n=>{if(n.kind===K.CALL&&n.resolution?.callTargetSymbolId===fetch.id)typedCall=n});assert.ok(typedCall?.semantic,'Typed AST must annotate call expressions');assert.equal(typedCall.semantic.callTargetSymbolId,fetch.id);
 assert.ok(intel.screenGraph.some(x=>x.route==='/dashboard'&&x.source?.file==='kernel-v7300.swith'),'Screen graph must share the same source mapping');
 assert.equal(intel.callGraph.edges.some(x=>x.from===load.id&&x.to===fetch.id),true);assert.equal(intel.effectGraph.nodes.find(x=>x.symbolId===load.id)?.transitive.includes('Network'),true);
 const typedForFile=result.intelligence&&result.typedAst;assert.ok(typedForFile?.body?.length,'Kernel must retain the Typed AST for the revision');
}
