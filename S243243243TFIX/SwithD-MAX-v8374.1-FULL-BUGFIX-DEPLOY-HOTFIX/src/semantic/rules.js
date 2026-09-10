import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'semantic/rules.js',area:'semantic',role:'rules',version:'3200.0.0'});
import {K} from '../ast/kinds.js';
import {error,warn} from '../core/diagnostic.js';

const walkWithParent=(node,fn,parent=null)=>{if(!node||typeof node!=='object')return;fn(node,parent);for(const v of Object.values(node)){if(Array.isArray(v))for(const x of v)walkWithParent(x,fn,node);else if(v&&typeof v==='object'&&v.kind)walkWithParent(v,fn,node)}};
const unquote=s=>String(s??'').replace(/^['"]|['"]$/g,'');
const pageSymbol=n=>n.kind===K.PAGE?(n.head?.[2]||unquote(n.head?.[1])||n.name):null;
const stateKeys=ast=>{const out=new Set();walkWithParent(ast,n=>{if(n.kind===K.STATE)for(const x of n.body||[]){if(x.kind===K.GENERIC&&x.command)out.add(x.command);if((x.kind===K.ASSIGN||x.kind===K.LET||x.kind===K.CONST)&&x.target?.name)out.add(x.target.name);if((x.kind===K.LET||x.kind===K.CONST)&&x.name)out.add(x.name)}});return out};
const pages=ast=>{const byName=new Map(),byRoute=new Map();walkWithParent(ast,n=>{if(n.kind!==K.PAGE)return;const route=n.name||unquote(n.head?.[1]),name=pageSymbol(n);if(name)byName.set(name,n);if(route)byRoute.set(route,n)});return{byName,byRoute}};
const hasToken=(args,token)=>Array.isArray(args)&&args.includes(token);
const after=(args,key)=>{const i=args?.indexOf(key)??-1;return i>=0?unquote(args[i+1]):null};

export function runSemanticRules(ast){
  const diagnostics=[];
  const states=stateKeys(ast),p=pages(ast),routeSeen=new Map(),pageNameSeen=new Map();
  const modelFields=new Map();

  walkWithParent(ast,(n,parent)=>{
    if(n.kind===K.PAGE){
      const route=n.name||unquote(n.head?.[1])||'',name=pageSymbol(n)||route;
      if(routeSeen.has(route))diagnostics.push(error(`Duplicate page route ${route}. Routes must be unique.`,n.span,'SWITH220'));
      else routeSeen.set(route,n);
      if(pageNameSeen.has(name))diagnostics.push(warn(`Duplicate page symbol ${name}. Navigation by symbol may be ambiguous.`,n.span,'SWITH221'));
      else pageNameSeen.set(name,n);
      if(route&&!route.startsWith('/'))diagnostics.push(warn(`Route '${route}' should start with '/'.`,n.span,'SWITH222'));
    }

    if(n.kind===K.MODEL||(n.kind===K.TABLE&&parent?.kind===K.DATABASE)){
      const fields=new Map();
      for(const x of n.body||[]){
        if(x.kind!==K.GENERIC||!x.command)continue;
        if(['index','relation','unique','constraint','policy','timestamps'].includes(x.command))continue;
        if(fields.has(x.command))diagnostics.push(error(`Duplicate field '${x.command}' in ${n.name}.`,x.span,'SWITH240'));
        fields.set(x.command,x);
        if(x.args?.includes('password')&&!x.args?.includes('hash'))diagnostics.push(warn(`Field '${x.command}' looks like a password but is not declared as hash.`,x.span,'SWITH241'));
      }
      modelFields.set(n.name,fields);
    }

    if(n.kind===K.FUNCTION&&n.server){
      const mutating=/^(create|update|delete|remove|change|set|add|issue|pay|refund|upload|save|archive|restore)/i.test(n.name||'');
      const hasRequire=(n.body||[]).some(x=>x.kind===K.GENERIC&&x.command==='require');
      if(mutating&&!hasRequire)diagnostics.push(warn(`Server function '${n.name}' mutates data but has no explicit require guard.`,n.span,'SWITH260'));
    }

    if(n.kind===K.GENERIC){
      const args=n.args||[];
      const bind=after(args,'bind');
      if(bind&&states.size&&!states.has(bind))diagnostics.push(warn(`UI binding '${bind}' has no matching state declaration.`,n.span,'SWITH230'));

      const arrow=args.indexOf('->');
      if(arrow>=0){
        let action=args[arrow+1]||'';let target=unquote(args[arrow+2]||'');
        if(args[arrow+2]==='.'&&args[arrow+3]){action=`${action}.${args[arrow+3]}`;target=unquote(args[arrow+4]||'')}
        if(['switch','navigate','replace'].includes(action)&&target&&!p.byName.has(target)&&!p.byRoute.has(target))diagnostics.push(warn(`Navigation target '${target}' does not match a declared page symbol or route.`,n.span,'SWITH223'));
      }

      if(n.command==='input'||n.command==='passwordInput'||n.command==='textarea'||n.command==='numberInput'){
        if(hasToken(args,'required')&&!bind)diagnostics.push(warn(`Required ${n.command} has no bind target, so its value cannot participate in form state.`,n.span,'SWITH231'));
      }

      if(/^(apiKey|secret|token|privateKey)$/i.test(n.command)&&args.some(x=>/^['"].{8,}['"]$/.test(String(x))))diagnostics.push(error(`Possible hardcoded secret in '${n.command}'. Use env/secret references.`,n.span,'SWITH270'));
    }
  });

  return diagnostics;
}
