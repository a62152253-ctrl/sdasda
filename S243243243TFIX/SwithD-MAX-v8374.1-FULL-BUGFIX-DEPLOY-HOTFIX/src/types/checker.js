import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'types/checker.js',area:'types',role:'checker',version:'3200.0.0'});
import {K} from '../ast/kinds.js';
import {inferExpr} from './infer.js';
import {TypeRegistry} from './registry.js';
import {warn,error} from '../core/diagnostic.js';
import {isNullable} from './null-safety.js';

const typeName=t=>t?.name||String(t||'any');
export class TypeChecker {
  constructor(extensionRegistry=null){this.extensionRegistry=extensionRegistry}
  run(ast){
    const reg=new TypeRegistry(this.extensionRegistry?[...this.extensionRegistry.types.keys()]:[]),diagnostics=[],global=new Map(),constants=new Set();
    const compatible=(wanted,actual)=>{
      if(!wanted||!actual)return true;
      const w=typeName(wanted),a=typeName(actual);
      if(w==='any'||a==='any'||wanted.equals?.(actual))return true;
      if(w==='union')return (wanted.args||[]).some(part=>compatible(part,actual));
      if(a==='union')return (actual.args||[]).every(part=>compatible(wanted,part));
      if(w==='intersection')return (wanted.args||[]).every(part=>compatible(part,actual));
      if(a==='intersection')return (actual.args||[]).some(part=>compatible(wanted,part));
      if(isNullable(wanted)&&a==='null')return true;
      if(w===a){const wa=wanted.args||[],aa=actual.args||[];return !wa.length||!aa.length||(wa.length===aa.length&&wa.every((part,i)=>compatible(part,aa[i])))}
      return (w==='number'&&['int','float','decimal'].includes(a))||(w==='float'&&['int','number'].includes(a))||(w==='decimal'&&['int','number','float'].includes(a))||(w==='text'&&a==='string');
    };
    const declaredType=(raw,span)=>{if(!raw)return null;const t=reg.get(raw);if(!reg.has(raw))diagnostics.push(warn(`Unknown type '${raw}'`,span,'SWITH304',{hint:'Register the type in a module/extension or use a built-in type.'}));return t};
    const checkBlock=(nodes,env,returnType=null,constEnv=new Set())=>{
      for(const n of nodes||[]){
        if(n.kind===K.LET||n.kind===K.CONST){
          if(env.has(n.name))diagnostics.push(warn(`'${n.name}' shadows an existing binding`,n.span,'SWITH305'));
          const actual=inferExpr(n.value,env),wanted=declaredType(n.type,n.span)||actual;if(n.type&&!compatible(wanted,actual))diagnostics.push(warn(`Initializer for ${n.name} is ${actual}, declared ${wanted}`,n.span,'SWITH301'));
          env.set(n.name,wanted);if(n.kind===K.CONST)constEnv.add(n.name);if(n.value==null&&n.kind===K.CONST)diagnostics.push(error(`Const '${n.name}' requires an initializer`,n.span,'SWITH306'));
        } else if(n.kind===K.ASSIGN&&n.target?.name){
          if(constEnv.has(n.target.name))diagnostics.push(error(`Cannot assign to const '${n.target.name}'`,n.span,'SWITH307'));
          const wanted=env.get(n.target.name),actual=inferExpr(n.value,env);if(!wanted){env.set(n.target.name,actual)}else if(!compatible(wanted,actual))diagnostics.push(warn(`Assignment to ${n.target.name} is ${actual}, expected ${wanted}`,n.span,'SWITH302'))
        } else if(n.kind===K.STATE){
          // State blocks use `name = value` as declaration syntax. Treat these assignments as
          // state bindings rather than warning that they should have been introduced by `let`.
          const local=new Map(env),lc=new Set(constEnv);
          for(const item of n.body||[]){if(item.kind===K.ASSIGN&&item.target?.name&&!local.has(item.target.name))local.set(item.target.name,inferExpr(item.value,local));}
          checkBlock(n.body,local,returnType,lc);
        } else if(n.kind===K.RETURN){
          if(returnType){const actual=inferExpr(n.value,env),wanted=reg.get(returnType);if(!compatible(wanted,actual))diagnostics.push(warn(`Return value is ${actual}, function declares ${wanted}`,n.span,'SWITH303'))}
          // Functions without an explicit return type use inference; no warning is needed here.
        } else if(n.kind===K.FUNCTION){
          const local=new Map(global),localConsts=new Set(constants);for(const p of n.params||[]){if(local.has(p.name))diagnostics.push(warn(`Duplicate parameter '${p.name}'`,p.span,'SWITH310'));local.set(p.name,declaredType(p.type,p.span)||reg.get('any'))}if(n.returnType)declaredType(n.returnType,n.span);checkBlock(n.body,local,n.returnType,localConsts);
        } else if(n.kind===K.IF){checkBlock(n.consequent,new Map(env),returnType,new Set(constEnv));checkBlock(n.alternate,new Map(env),returnType,new Set(constEnv));}
        else if(n.kind===K.WHILE)checkBlock(n.body,new Map(env),returnType,new Set(constEnv));
        else if(n.kind===K.SWITCH){for(const c of n.cases||[])checkBlock(c.body,new Map(env),returnType,new Set(constEnv));checkBlock(n.defaultBody||[],new Map(env),returnType,new Set(constEnv));}
        else if(n.kind===K.FOREACH){const local=new Map(env),lc=new Set(constEnv);local.set(n.item,reg.get('any'));lc.add(n.item);checkBlock(n.body,local,returnType,lc);}
        else if(n.kind===K.TRY){checkBlock(n.body,new Map(env),returnType,new Set(constEnv));const local=new Map(env),lc=new Set(constEnv);local.set(n.catchName||'error',reg.get('error'));lc.add(n.catchName||'error');checkBlock(n.catchBody,local,returnType,lc);}
        else if(Array.isArray(n.body))checkBlock(n.body,new Map(env),returnType,new Set(constEnv));
      }
    };
    checkBlock(ast.body||[],global,null,constants);return {registry:reg,diagnostics,summary:{bindings:global.size,diagnostics:diagnostics.length,knownTypes:reg.list().length}};
  }
}
