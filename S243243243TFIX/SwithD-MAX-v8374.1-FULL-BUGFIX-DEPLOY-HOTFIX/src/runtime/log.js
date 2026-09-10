import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/log.js',area:'runtime',role:'log',version:'3200.0.0'});
const redact=value=>{if(value==null||typeof value!=='object')return value;const out=Array.isArray(value)?[]:{};for(const [k,v] of Object.entries(value)){out[k]=/(token|password|secret|authorization|cookie)/i.test(k)?'[redacted]':typeof v==='object'?redact(v):v}return out};
const write=(level,args,context={})=>{const payload=args.map(x=>typeof x==='object'?redact(x):x),prefix=`[swith:${level}]`;console[level==='debug'?'log':level]?.(prefix,...payload,Object.keys(context).length?redact(context):'')};
export const createLogger=context=>({debug:(...a)=>write('debug',a,context),info:(...a)=>write('info',a,context),warn:(...a)=>write('warn',a,context),error:(...a)=>write('error',a,context),child:extra=>createLogger({...context,...extra})});
export const log=createLogger({});
