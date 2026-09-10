import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'semantic/analyzer.js',area:'semantic',role:'analyzer',version:'7300.0.0'});
import {walk} from '../ast/visit.js';
import {K} from '../ast/kinds.js';
import {Scope} from './scope.js';
import {SymbolInfo} from './symbol.js';
import {error,warn} from '../core/diagnostic.js';
import {runSemanticRules} from './rules.js';
import {runScaleRules} from './scale-rules.js';


function validateControlFlow(ast){
  const diagnostics=[];
  const returnBlocks=new Set(['cache','computed','action','handler','resolver','transaction']);
  const visit=(nodes,ctx={functionDepth:0,loopDepth:0,switchDepth:0})=>{
    for(const n of nodes||[]){
      if(n.kind===K.RETURN&&ctx.functionDepth===0)diagnostics.push(error('return can only be used inside a function or value-producing block',n.span,'SWITH220'));
      if(n.kind===K.BREAK&&ctx.loopDepth===0&&ctx.switchDepth===0)diagnostics.push(error('break can only be used inside a loop or switch',n.span,'SWITH221'));
      if(n.kind===K.CONTINUE&&ctx.loopDepth===0)diagnostics.push(error('continue can only be used inside a loop',n.span,'SWITH222'));
      if(n.kind===K.FUNCTION){visit(n.body,{functionDepth:ctx.functionDepth+1,loopDepth:0,switchDepth:0});continue}
      if((n.kind===K.GENERIC&&returnBlocks.has(String(n.command||'').toLowerCase()))||(n.kind===K.BLOCK&&returnBlocks.has(String(n.head?.[0]||'').toLowerCase()))){visit(n.body||[],{functionDepth:ctx.functionDepth+1,loopDepth:0,switchDepth:0});continue}
      if(n.kind===K.WHILE||n.kind===K.DO_WHILE||n.kind===K.FOREACH){visit(n.body,{...ctx,loopDepth:ctx.loopDepth+1});continue}
      if(n.kind===K.SWITCH){for(const c of n.cases||[])visit(c.body,{...ctx,switchDepth:ctx.switchDepth+1});visit(n.defaultBody||[],{...ctx,switchDepth:ctx.switchDepth+1});continue}
      if(n.kind===K.IF){visit(n.thenBody||n.consequent||n.body||[],ctx);visit(n.elseBody||n.alternate||[],ctx);continue}
      if(n.kind===K.TRY){visit(n.body||[],ctx);visit(n.catchBody||[],ctx);visit(n.finallyBody||[],ctx);continue}
      if(Array.isArray(n.body))visit(n.body,ctx);
    }
  };
  visit(ast.body||[]);return diagnostics;
}

export class SemanticAnalyzer {
  constructor(extensionRegistry=null){this.extensions=extensionRegistry}
  run(ast){
    const root=new Scope(null,'root'),diagnostics=[],scopes=new Map([[ast.id,root]]);
    const define=(scope,n,name,kind,type=null,code='SWITH201')=>{if(name&&!scope.define(new SymbolInfo(name,kind,n,type)))diagnostics.push(error(`Duplicate symbol ${name} in ${scope.label}`,n.span,code))};
    // Global declarations only. Local variables no longer collide across different functions/pages.
    for(const n of ast.body||[])if([K.APP,K.MODULE,K.PAGE,K.SCREEN,K.COMPONENT,K.ROUTE,K.DATABASE,K.TABLE,K.MODEL,K.SERVICE,K.REPOSITORY,K.QUERY,K.RESOURCE,K.PERMISSION,K.EVENT,K.JOB,K.TASK,K.WORKFLOW,K.TEST,K.COMMAND_DECL,K.FUNCTION].includes(n.kind))define(root,n,n.name,n.kind,n.returnType);
    const visitScope=(nodes,parentScope,label)=>{for(const n of nodes||[]){let scope=parentScope;
      if(n.kind===K.FUNCTION){scope=new Scope(parentScope,`function ${n.name}`);scopes.set(n.id,scope);const seen=new Set();for(const p of n.params||[]){if(seen.has(p.name))diagnostics.push(error(`Duplicate parameter ${p.name} in function ${n.name}`,p.span||n.span,'SWITH202'));seen.add(p.name);define(scope,n,p.name,'parameter',p.type,'SWITH202')}visitScope(n.body,scope,scope.label);continue}
      if(n.kind===K.PAGE||n.kind===K.SCREEN||n.kind===K.COMPONENT||n.kind===K.SERVICE||n.kind===K.REPOSITORY||n.kind===K.WORKFLOW||n.kind===K.TEST){scope=new Scope(parentScope,`${n.kind.toLowerCase()} ${n.name||''}`);scopes.set(n.id,scope);visitScope(n.body||[],scope,scope.label);continue}
      if(n.kind===K.BLOCK||n.kind===K.STATE){scope=new Scope(parentScope,`${n.kind.toLowerCase()} ${n.name||n.head?.[0]||''}`);scopes.set(n.id,scope);visitScope(n.body||[],scope,scope.label);continue}
      if(n.kind===K.LET||n.kind===K.CONST)define(parentScope,n,n.name,n.kind,n.type,'SWITH203');
      if(n.kind===K.FOREACH){const loop=new Scope(parentScope,`foreach ${n.item}`);scopes.set(n.id,loop);define(loop,n,n.item,'iterator',null,'SWITH203');visitScope(n.body||[],loop,loop.label);continue}
      if(n.kind===K.IF){visitScope(n.consequent||[],new Scope(parentScope,'if'),label);visitScope(n.alternate||[],new Scope(parentScope,'else'),label);continue}
      if(n.kind===K.WHILE){visitScope(n.body||[],new Scope(parentScope,'while'),label);continue}
      if(n.kind===K.SWITCH){for(const c of n.cases||[])visitScope(c.body||[],new Scope(parentScope,'case'),label);visitScope(n.defaultBody||[],new Scope(parentScope,'default'),label);continue}
      if(n.kind===K.TRY){visitScope(n.body||[],new Scope(parentScope,'try'),label);const catchScope=new Scope(parentScope,'catch');define(catchScope,n,n.catchName||'error','catch');visitScope(n.catchBody||[],catchScope,label);continue}
    }};
    visitScope(ast.body||[],root,'root');
    if(![...root.symbols.values()].some(s=>s.kind===K.APP))diagnostics.push(warn('No app declaration found',null,'SWITH210'));
    diagnostics.push(...validateControlFlow(ast));diagnostics.push(...runSemanticRules(ast));diagnostics.push(...runScaleRules(ast));
    return {scope:root,scopes,diagnostics,extensionCommands:[...(this.extensions?.commands?.keys()||[])],extensionTypes:[...(this.extensions?.types?.keys()||[])]};
  }
}
