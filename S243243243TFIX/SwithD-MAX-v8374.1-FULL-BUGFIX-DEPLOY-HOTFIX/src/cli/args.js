import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/args.js',area:'cli',role:'args',version:'3200.0.0',capabilities:['short-flags','equals-options','repeat-options','passthrough']});

const SHORT_ALIASES=Object.freeze({p:'port',o:'out',h:'help',v:'version',q:'quiet',j:'json',f:'force'});
function pushOpt(target,key,value){
  if(!(key in target)){target[key]=value;return}
  if(Array.isArray(target[key]))target[key].push(value);else target[key]=[target[key],value];
}
function parseScalar(value){
  if(value===true)return true;
  const s=String(value);
  if(s==='true')return true;if(s==='false')return false;if(s==='null')return null;
  if(/^-?\d+(?:\.\d+)?$/.test(s)&&s.length<18)return Number(s);
  return s;
}

export function parseArgs(argv=[]){
  const input=[...argv].map(String),raw=[...input],opts={},positionals=[];let command='help',passthrough=[],stop=false;
  if(input.length&&!input[0].startsWith('-'))command=input.shift();
  for(let i=0;i<input.length;i++){
    const token=input[i];
    if(stop){passthrough.push(token);continue}
    if(token==='--'){stop=true;continue}
    if(token.startsWith('--no-')&&token.length>5){pushOpt(opts,token.slice(5),false);continue}
    if(token.startsWith('--')){
      const body=token.slice(2),eq=body.indexOf('=');let key=eq>=0?body.slice(0,eq):body,value=eq>=0?body.slice(eq+1):true;
      if(eq<0&&input[i+1]!==undefined&&!input[i+1].startsWith('-'))value=input[++i];
      pushOpt(opts,key,parseScalar(value));continue;
    }
    if(/^-[A-Za-z]+$/.test(token)&&token.length>2){
      const chars=token.slice(1).split('');for(const ch of chars)pushOpt(opts,SHORT_ALIASES[ch]||ch,true);continue;
    }
    if(/^-[A-Za-z]$/.test(token)){
      const ch=token[1],key=SHORT_ALIASES[ch]||ch;let value=true;
      if(input[i+1]!==undefined&&!input[i+1].startsWith('-'))value=input[++i];
      pushOpt(opts,key,parseScalar(value));continue;
    }
    positionals.push(token);
  }
  const subject=positionals[0]||null;
  return Object.freeze({command,subject,file:subject,positionals:positionals.slice(1),opts,raw,passthrough});
}

export function optionValue(opts,key,fallback=null){const value=opts?.[key];return Array.isArray(value)?value.at(-1):value??fallback}
export function optionValues(opts,key){const value=opts?.[key];return value===undefined?[]:Array.isArray(value)?value:[value]}
export function optionBoolean(opts,key,fallback=false){const value=optionValue(opts,key,fallback);if(typeof value==='boolean')return value;return !['0','false','no','off',''].includes(String(value).toLowerCase())}
