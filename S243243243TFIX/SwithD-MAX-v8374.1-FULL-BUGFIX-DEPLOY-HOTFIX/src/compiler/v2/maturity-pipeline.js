import path from 'node:path';
import {walk} from '../../ast/visit.js';
import {K} from '../../ast/kinds.js';
import {AstIndex} from '../../ast/index.js';
import {validateAst} from '../../ast/validate-v2.js';
import {buildCFG} from '../../semantic/v2/cfg.js';
import {DataFlowAnalysis} from '../../semantic/v2/dataflow.js';
import {EffectGraph,effectOfCall} from '../../semantic/v2/effects.js';
import {createDefaultOptimizerV2} from '../../optimizer/v2/pipeline.js';
import {ConstraintSet,TypeVariable} from '../../types/v2/constraints.js';
import {ConstraintSolver} from '../../types/v2/solver.js';
import {primitive,generic,union} from '../../types/v2/type-node.js';
import {tryParseTypeExpression} from '../../types/v2/type-parser.js';
import {typeCheckV3} from '../../types/v3/checker.js';
import {ModuleResolver} from '../../modules/resolver.js';
import {analyzeModules} from '../../modules/analyzer.js';

const typeFromName=name=>tryParseTypeExpression(name||'any').type;
const literalType=value=>value===null?primitive('null'):typeof value==='boolean'?primitive('bool'):typeof value==='number'?(Number.isInteger(value)?primitive('int'):primitive('number')):typeof value==='string'?primitive('string'):primitive('unknown');

function inferNodeType(node,bindings){
  if(!node)return primitive('void');
  if(node.kind===K.LITERAL)return literalType(node.value);
  if(node.kind===K.IDENT)return bindings.get(node.name)||primitive('unknown');
  if(node.kind===K.EXPR&&node.form==='array'){
    const items=(node.items||[]).map(x=>inferNodeType(x,bindings));
    return generic('Array',items.length?union(...items):primitive('unknown'));
  }
  if(node.kind===K.EXPR&&node.form==='object')return primitive('record');
  if(node.kind===K.UNARY){if(['!','not'].includes(node.op))return primitive('bool');return inferNodeType(node.value,bindings)}
  if(node.kind===K.BINARY){
    if(['==','!=','<','>','<=','>=','&&','||','and','or','in','notin'].includes(node.op))return primitive('bool');
    const left=inferNodeType(node.left,bindings),right=inferNodeType(node.right,bindings);
    if(node.op==='+'&&(String(left)==='string'||String(right)==='string'))return primitive('string');
    if(['+','-','*','/','%'].includes(node.op))return union(left,right);
  }
  if(node.kind===K.CONDITIONAL)return union(inferNodeType(node.consequent,bindings),inferNodeType(node.alternate,bindings));
  if(node.kind===K.LAMBDA)return generic('Function',...(node.params||[]).map(p=>typeFromName(p.type||'unknown')),inferNodeType(node.body,bindings));
  return primitive('unknown');
}

function buildTypeConstraints(ast){
  const constraints=new ConstraintSet(),bindings=new Map(),variables=new Map(),diagnostics=[];
  walk(ast,node=>{
    if(node.kind===K.LET||node.kind===K.CONST){
      const variable=new TypeVariable(node.name||'T');variables.set(node.id,variable);
      const declared=node.type?typeFromName(node.type):null;
      const inferred=node.value?inferNodeType(node.value,bindings):primitive('unknown');
      if(declared)constraints.equal(variable,declared,{nodeId:node.id,reason:'declared binding'});
      constraints.equal(variable,inferred,{nodeId:node.id,reason:'initializer'});
      bindings.set(node.name,declared||inferred);
    } else if(node.kind===K.ASSIGN&&node.target?.kind===K.IDENT){
      const expected=bindings.get(node.target.name);
      if(expected)constraints.subtype(inferNodeType(node.value,bindings),expected,{nodeId:node.id,reason:'assignment'});
    } else if(node.kind===K.FOREACH){
      const item=new TypeVariable(node.item||'Item');
      constraints.iterable(inferNodeType(node.iterable,bindings),item,{nodeId:node.id,reason:'foreach'});
    }
  });
  const solved=new ConstraintSolver().solve(constraints);
  for(const e of solved.errors){
    // V2 is additive in v7800: uncertain constraints are reported internally until parity with the stable checker is proven.
    diagnostics.push({level:'info',code:e.code||'SWTYV2',message:e.message,constraint:e.constraint||null});
  }
  return {constraints:constraints.items.length,variables:variables.size,solutions:solved.solutions.size,rounds:solved.rounds,ok:solved.ok,diagnostics};
}

function callName(node){
  if(!node)return '';
  if(node.kind===K.IDENT)return node.name||'';
  if(node.kind===K.MEMBER)return `${callName(node.object)}.${node.property}`.replace(/^\./,'');
  return '';
}

function buildEffectSummary(ast,index){
  const graph=new EffectGraph();
  walk(ast,node=>{
    if(node.kind!==K.CALL)return;
    const owner=index.nearest(node.id,n=>n.kind===K.FUNCTION||n.kind===K.SERVICE||n.kind===K.JOB||n.kind===K.TASK);
    if(!owner)return;
    const name=callName(node.callee),effect=effectOfCall(name);
    graph.addEffect(owner.id,effect);
    const targets=index.findName(name.split('.').at(-1));
    if(targets.length===1)graph.addCall(owner.id,targets[0].id);
  });
  const solved=graph.solve();
  return {symbols:[...solved].map(([symbolId,effects])=>({symbolId,effects})),count:[...solved].length};
}

function extractProjectUnits(source){
  const text=String(source?.text||'');
  const units=[];
  const re=/\/\/ --- swith:file ([^\n]+) ---\n([\s\S]*?)\n\/\/ --- swith:end \1 ---/g;
  for(const match of text.matchAll(re))units.push({path:match[1].trim(),text:match[2]});
  if(!units.length)units.push({path:source?.project?.primary||source?.path||'app.swith',text});
  return units;
}

function analyzeProjectModules(source){
  const units=extractProjectUnits(source);
  const root=source?.project?.root||process.cwd();
  const resolver=new ModuleResolver({root});
  const result=analyzeModules(units,{resolver});
  return {
    files:units.length,
    edges:result.graph.edges.length,
    cycles:result.cycles,
    topology:result.topology,
    diagnostics:result.diagnostics,
    graph:result.graph.snapshot()
  };
}

export function runMaturityPasses(ast,{diagnostics=[],source=null}={}){
  const validation=validateAst(ast);
  const index=new AstIndex(ast);
  const cfg=buildCFG(ast.body||[]);
  const dataflow=new DataFlowAnalysis(cfg).run();
  const typeSystem=buildTypeConstraints(ast);
  const typeSystemV3=typeCheckV3(ast,{strictNulls:true,noImplicitAny:false,maxDiagnostics:5000});
  const modules=analyzeProjectModules(source);
  const effects=buildEffectSummary(ast,index);
  const optimizer=createDefaultOptimizerV2().run(ast,{rounds:3});
  const extra=[...validation.diagnostics];
  for(const b of cfg.unreachable())if(b.nodes.length)extra.push({level:'warning',code:'SWSEM801',message:`Unreachable block ${b.label}`,nodeId:b.nodes[0]?.id||null});
  for(const d of modules.diagnostics)if(d.level==='error')extra.push(d);
  diagnostics.push(...extra);
  return {
    astIndex:index.stats(),
    astValidation:validation,
    cfg:{blocks:cfg.blocks.size,edges:cfg.edges.length,unreachable:cfg.unreachable().length},
    dataflow:dataflow.snapshot(),
    typeSystem,
    typeSystemV3:{ok:typeSystemV3.ok,stats:typeSystemV3.stats,diagnostics:typeSystemV3.diagnostics.map(d=>({...d}))},
    modules,
    effects,
    optimizerV2:{changes:optimizer.totalChanges,stats:optimizer.stats},
    optimizedAst:optimizer.program
  };
}
