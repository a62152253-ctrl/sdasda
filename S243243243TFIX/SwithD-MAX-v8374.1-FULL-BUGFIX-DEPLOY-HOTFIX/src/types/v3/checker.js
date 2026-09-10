import {K} from '../../ast/kinds.js';
import {walk} from '../../ast/visit.js';
import {parseType,tryParseType} from './parser.js';
import {t,primitive,literal,widen,typeKey,nullable,withoutNull} from './type.js';
import {isAssignable,commonType,inferTypeParameters} from './relations.js';
import {TypeEnvironment,applyConditionNarrowing} from './environment.js';

const numeric=new Set(['int','float','number','decimal']);
const boolOps=new Set(['==','!=','===','!==','<','>','<=','>=','&&','||','and','or','in','notin']);
const arithmetic=new Set(['+','-','*','/','%']);
const unknown=()=>primitive('unknown');

export class TypeCheckerV3{
  constructor({strictNulls=true,noImplicitAny=false,maxDiagnostics=5000}={}){this.strictNulls=strictNulls;this.noImplicitAny=noImplicitAny;this.maxDiagnostics=maxDiagnostics;this.diagnostics=[];this.nodeTypes=new Map();this.symbolTypes=new Map();this.functionTypes=new Map();this.returnStack=[];this.stats={nodes:0,expressions:0,functions:0,bindings:0,calls:0,narrowings:0,errors:0,warnings:0}}
  check(ast){
    this.diagnostics=[];this.nodeTypes.clear();this.symbolTypes.clear();this.functionTypes.clear();this.returnStack=[];this.stats={nodes:0,expressions:0,functions:0,bindings:0,calls:0,narrowings:0,errors:0,warnings:0};
    const env=new TypeEnvironment();this.predeclare(ast,env);this.checkStatements(ast.body||[],env);return this.result(env);
  }
  result(env){return {ok:!this.diagnostics.some(x=>x.level==='error'),diagnostics:this.diagnostics,nodeTypes:this.nodeTypes,symbolTypes:this.symbolTypes,functionTypes:this.functionTypes,environment:env.snapshot(),stats:{...this.stats,typedNodes:this.nodeTypes.size,symbols:this.symbolTypes.size}}}
  diag(level,code,message,node,extra={}){if(this.diagnostics.length>=this.maxDiagnostics)return;this.diagnostics.push({level,code,message,nodeId:node?.id??null,span:node?.span??null,...extra});this.stats[level==='error'?'errors':'warnings']++}
  remember(node,type){if(node?.id!=null)this.nodeTypes.set(node.id,type);this.stats.expressions++;return type}
  parseDeclared(text,node){if(!text)return null;const parsed=tryParseType(text);if(!parsed.ok){this.diag('error','SWTY300',`Invalid type '${text}': ${parsed.error.message}`,node);return unknown()}return parsed.type}

  predeclare(ast,env){
    for(const node of ast.body||[])this.predeclareNode(node,env);
  }
  predeclareNode(node,env){
    if(!node)return;
    if(node.kind===K.FUNCTION){const type=this.functionSignature(node);env.defineFunction(node.name,type,{nodeId:node.id});this.functionTypes.set(node.name,type);this.symbolTypes.set(node.name,type);this.stats.functions++;}
    if(node.kind===K.MODEL){const fields={};for(const child of node.body||[]){if(child.kind===K.GENERIC&&child.command){const typeText=(child.args||[]).join(' ')||'unknown';fields[child.command]=this.parseDeclared(typeText,child)||unknown()}}const model=t.record(fields,{meta:{name:node.name}});env.defineType(node.name,model);this.symbolTypes.set(node.name,model)}
    if(node.kind===K.APP||node.kind===K.MODULE||node.kind===K.SERVICE||node.kind===K.REPOSITORY||node.kind===K.COMPONENT||node.kind===K.SCREEN||node.kind===K.RESOURCE||node.kind===K.WORKFLOW){for(const child of node.body||[])this.predeclareNode(child,env)}
  }
  functionSignature(node){const params=(node.params||[]).map(param=>({name:param.name,type:this.parseDeclared(param.type,node)||unknown(),optional:false}));const returnType=this.parseDeclared(node.returnType,node)||unknown();return t.fn(params,returnType,{effects:node.effects||[],meta:{async:Boolean(node.async),server:Boolean(node.server)}})}

  checkStatements(statements,env){
    for(const node of statements){if(!env.reachable){this.diag('warning','SWTY390','Unreachable statement',node);break}this.stats.nodes++;this.checkStatement(node,env)}return env;
  }
  checkStatement(node,env){
    switch(node.kind){
      case K.LET:case K.CONST:return this.checkBinding(node,env);
      case K.ASSIGN:return this.checkAssignment(node,env);
      case K.EXPR_STMT:this.infer(node.value,env);return;
      case K.RETURN:return this.checkReturn(node,env);
      case K.THROW:if(node.value)this.infer(node.value,env);env.reachable=false;return;
      case K.ASSERT:{const test=this.infer(node.test,env);if(!this.isTruthyType(test))this.diag('warning','SWTY319',`Assertion has non-boolean type ${test}`,node);if(node.message)this.infer(node.message,env);return}
      case K.IF:return this.checkIf(node,env);
      case K.WHILE:return this.checkWhile(node,env);
      case K.DO_WHILE:return this.checkDoWhile(node,env);
      case K.FOREACH:return this.checkForeach(node,env);
      case K.SWITCH:return this.checkSwitch(node,env);
      case K.TRY:return this.checkTry(node,env);
      case K.FUNCTION:return this.checkFunction(node,env);
      case K.APP:case K.MODULE:case K.SERVICE:case K.REPOSITORY:case K.COMPONENT:case K.SCREEN:case K.RESOURCE:case K.WORKFLOW:{const child=env.fork();this.predeclare({body:node.body||[]},child);this.checkStatements(node.body||[],child);return}
      default:if(Array.isArray(node.body))this.checkStatements(node.body,env.fork());return;
    }
  }
  checkBinding(node,env){
    const declared=this.parseDeclared(node.type,node),inferred=node.value?this.infer(node.value,env):unknown();const finalType=declared||widen(inferred);
    if(declared&&node.value&&!isAssignable(inferred,declared))this.diag('error','SWTY301',`Cannot assign ${inferred} to ${declared}`,node,{expected:String(declared),actual:String(inferred)});
    if(this.noImplicitAny&&typeKey(finalType)==='unknown')this.diag('warning','SWTY302',`Could not infer type of '${node.name}'`,node);
    env.define(node.name,finalType,{mutable:node.kind===K.LET,nodeId:node.id,declared:Boolean(declared)});this.symbolTypes.set(node.name,finalType);this.remember(node,finalType);this.stats.bindings++;
  }
  checkAssignment(node,env){
    if(node.target?.kind===K.IDENT){const symbol=env.lookup(node.target.name);const value=this.infer(node.value,env);if(!symbol){this.diag('error','SWTY303',`Unknown assignment target '${node.target.name}'`,node);return}if(!symbol.mutable)this.diag('error','SWTY304',`Cannot assign to immutable '${node.target.name}'`,node);if(!isAssignable(value,symbol.type))this.diag('error','SWTY305',`Cannot assign ${value} to ${symbol.type}`,node,{expected:String(symbol.type),actual:String(value)});return}
    this.infer(node.target,env);this.infer(node.value,env);
  }
  checkReturn(node,env){
    const value=node.value?this.infer(node.value,env):primitive('void');const expected=this.returnStack.at(-1);if(expected&&!isAssignable(value,expected))this.diag('error','SWTY306',`Return type ${value} is not assignable to ${expected}`,node,{expected:String(expected),actual:String(value)});env.reachable=false;
  }
  checkFunction(node,parent){
    const signature=this.functionTypes.get(node.name)||this.functionSignature(node);const env=parent.fork();for(const param of signature.params)env.define(param.name,param.type,{mutable:true,declared:true});this.returnStack.push(signature.returnType);this.predeclare({body:node.body||[]},env);this.checkStatements(node.body||[],env);this.returnStack.pop();
  }
  checkIf(node,env){
    const condition=this.infer(node.test,env);if(!this.isTruthyType(condition))this.diag('warning','SWTY307',`Condition has non-boolean type ${condition}`,node.test);
    const yes=applyConditionNarrowing(node.test,true,env.fork()),no=applyConditionNarrowing(node.test,false,env.fork());if(typeKey(yes.get(node.test?.left?.name||''))!==typeKey(env.get(node.test?.left?.name||'')))this.stats.narrowings++;
    this.checkStatements(node.thenBody||node.body||[],yes);this.checkStatements(node.elseBody||[],no);const merged=yes.merge(no);for(const name of merged.keys())if(env.has(name))env.set(name,merged.get(name));env.reachable=merged.reachable;
  }
  checkWhile(node,env){this.infer(node.test,env);const body=env.fork();this.checkStatements(node.body||[],body);for(const name of env.keys())if(body.has(name))env.set(name,commonType([env.get(name),body.get(name)]));env.reachable=true}
  checkDoWhile(node,env){const body=env.fork();this.checkStatements(node.body||[],body);this.infer(node.test,body);for(const name of env.keys())if(body.has(name))env.set(name,commonType([env.get(name),body.get(name)]));env.reachable=true}
  checkForeach(node,env){const iterable=this.infer(node.iterable,env);const item=this.iterableItem(iterable);if(typeKey(item)==='unknown')this.diag('warning','SWTY308',`Cannot determine item type of ${iterable}`,node);const body=env.fork();body.define(node.item,item,{mutable:true});this.checkStatements(node.body||[],body);env.reachable=true}
  checkSwitch(node,env){this.infer(node.test,env);const branches=[];for(const c of node.cases||[]){if(c.test)this.infer(c.test,env);const branch=env.fork();this.checkStatements(c.body||[],branch);branches.push(branch)}if(node.defaultBody){const branch=env.fork();this.checkStatements(node.defaultBody,branch);branches.push(branch)}if(branches.length){let merged=branches[0];for(let i=1;i<branches.length;i++)merged=merged.merge(branches[i]);for(const name of env.keys())env.set(name,merged.get(name));env.reachable=merged.reachable}}
  checkTry(node,env){const success=env.fork();this.checkStatements(node.body||[],success);const failure=env.fork();failure.define(node.catchName||'error',primitive('Error'),{mutable:false});this.checkStatements(node.catchBody||[],failure);const merged=success.merge(failure);for(const name of env.keys())env.set(name,merged.get(name));env.reachable=merged.reachable}

  infer(node,env){
    if(!node)return primitive('void');
    switch(node.kind){
      case K.LITERAL:return this.remember(node,literal(node.value));
      case K.IDENT:{const symbol=env.lookup(node.name);if(!symbol){this.diag('error','SWTY310',`Unknown symbol '${node.name}'`,node);return this.remember(node,unknown())}return this.remember(node,symbol.type)}
      case K.EXPR:return this.inferComposite(node,env);
      case K.UNARY:return this.inferUnary(node,env);
      case K.BINARY:return this.inferBinary(node,env);
      case K.CONDITIONAL:{this.infer(node.test,env);const a=this.infer(node.consequent,applyConditionNarrowing(node.test,true,env.fork())),b=this.infer(node.alternate,applyConditionNarrowing(node.test,false,env.fork()));return this.remember(node,commonType([a,b]))}
      case K.MEMBER:return this.inferMember(node,env);
      case K.INDEX:return this.inferIndex(node,env);
      case K.CALL:return this.inferCall(node,env);
      case K.LAMBDA:return this.inferLambda(node,env);
      default:return this.remember(node,unknown());
    }
  }
  inferComposite(node,env){
    if(node.form==='array'){const types=(node.items||[]).map(x=>this.infer(x,env));return this.remember(node,t.array(commonType(types.length?types:[unknown()])))}
    if(node.form==='object'){const fields={};for(const entry of node.entries||[])fields[entry.key]=this.infer(entry.value,env);return this.remember(node,t.record(fields))}
    return this.remember(node,unknown());
  }
  inferUnary(node,env){const inner=this.infer(node.value,env);if(['!','not'].includes(node.op))return this.remember(node,primitive('bool'));if(['-','+'].includes(node.op)&&!this.isNumeric(inner))this.diag('error','SWTY311',`Unary ${node.op} requires numeric value, got ${inner}`,node);return this.remember(node,inner)}
  inferBinary(node,env){
    const left=this.infer(node.left,env),right=this.infer(node.right,env),op=node.op;
    if(boolOps.has(op))return this.remember(node,primitive('bool'));
    if(arithmetic.has(op)){
      if(op==='+'&&(this.isString(left)||this.isString(right)))return this.remember(node,primitive('string'));
      if(!this.isNumeric(left)||!this.isNumeric(right)){this.diag('error','SWTY312',`Operator '${op}' requires numeric operands, got ${left} and ${right}`,node);return this.remember(node,unknown())}
      return this.remember(node,commonType([widen(left),widen(right)]));
    }
    return this.remember(node,commonType([left,right]));
  }
  inferMember(node,env){
    const object=this.infer(node.object,env);if(this.strictNulls&&nullable(object)&&!node.optional)this.diag('error','SWTY313',`Possible null access on ${object}`,node);const base=withoutNull(object);
    if(base.kind==='record'){const field=base.fields[node.property];if(!field){this.diag('error','SWTY314',`Property '${node.property}' does not exist on ${base}`,node);return this.remember(node,unknown())}return this.remember(node,node.optional?t.optional(field):field)}
    if(base.kind==='generic'&&['Array','List','ReadonlyArray'].includes(base.name)&&node.property==='length')return this.remember(node,primitive('int'));
    if(typeKey(base)==='string'&&node.property==='length')return this.remember(node,primitive('int'));
    return this.remember(node,unknown());
  }
  inferIndex(node,env){
    const object=this.infer(node.object,env),index=this.infer(node.index,env);
    if(object.kind==='generic'&&['Array','List','ReadonlyArray'].includes(object.name)){if(!this.isNumeric(index))this.diag('error','SWTY315',`Array index must be numeric, got ${index}`,node.index);return this.remember(node,object.args[0]||unknown())}
    if(object.kind==='tuple'&&node.index?.kind===K.LITERAL&&Number.isInteger(node.index.value))return this.remember(node,object.args[node.index.value]||unknown());
    if(object.kind==='record'&&node.index?.kind===K.LITERAL&&typeof node.index.value==='string')return this.remember(node,object.fields[node.index.value]||unknown());
    return this.remember(node,unknown());
  }
  inferCall(node,env){
    this.stats.calls++;const callee=this.infer(node.callee,env),args=(node.args||[]).map(x=>this.infer(x,env));if(callee.kind!=='function'){if(typeKey(callee)!=='unknown')this.diag('error','SWTY316',`Type ${callee} is not callable`,node);return this.remember(node,unknown())}
    const required=callee.params.filter(x=>!x.optional).length;if(args.length<required||(!callee.meta?.variadic&&args.length>callee.params.length))this.diag('error','SWTY317',`Expected ${required}${required!==callee.params.length?`-${callee.params.length}`:''} argument(s), got ${args.length}`,node);
    const generic=inferTypeParameters(callee,args);const params=callee.params.map(p=>({...p,type:p.type}));for(let i=0;i<Math.min(args.length,params.length);i++){const expected=params[i].type||params[i];if(!isAssignable(args[i],expected))this.diag('error','SWTY318',`Argument ${i+1}: ${args[i]} is not assignable to ${expected}`,node.args[i],{expected:String(expected),actual:String(args[i])})}
    return this.remember(node,generic.ok?generic.returnType:callee.returnType);
  }
  inferLambda(node,env){const child=env.fork(),params=(node.params||[]).map(p=>({name:p.name,type:this.parseDeclared(p.type,node)||unknown()}));for(const p of params)child.define(p.name,p.type,{mutable:true});const body=this.infer(node.body,child);return this.remember(node,t.fn(params,body))}
  iterableItem(type){if(type?.kind==='generic'&&['Array','List','Set','Iterable','ReadonlyArray'].includes(type.name))return type.args[0]||unknown();if(type?.kind==='tuple')return commonType(type.args);if(typeKey(type)==='string')return primitive('string');return unknown()}
  isNumeric(type){return numeric.has(typeKey(widen(type)))}isString(type){return typeKey(widen(type))==='string'}isTruthyType(type){return ['bool','any','unknown'].includes(typeKey(widen(type)))||type?.kind==='union'}
}

export function typeCheckV3(ast,options={}){return new TypeCheckerV3(options).check(ast)}
