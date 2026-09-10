import {SwithError,normalizeError} from './error.js';
export class ErrorRegistry{
  constructor(){this.definitions=new Map();this.mappers=[]}
  define(code,{kind='RuntimeError',message=null,severity='error',retryable=false,transient=false,httpStatus=null}={}){if(this.definitions.has(code))throw new Error(`Duplicate error code '${code}'`);this.definitions.set(code,Object.freeze({code,kind,message,severity,retryable,transient,httpStatus}));return this}
  map(predicate,mapper){if(typeof predicate!=='function'||typeof mapper!=='function')throw new TypeError('Error mapper requires predicate and mapper');this.mappers.push({predicate,mapper});return this}
  create(code,message=null,options={}){const d=this.definitions.get(code)||{code,kind:'RuntimeError',severity:'error'};return new SwithError(message||d.message||code,{...d,...options,code})}
  normalize(error,context={}){if(error instanceof SwithError)return error.withContext(context);for(const {predicate,mapper} of this.mappers){try{if(predicate(error)){const mapped=mapper(error,context);return mapped instanceof SwithError?mapped:normalizeError(mapped,{context})}}catch{}}return normalizeError(error,{context})}
  snapshot(){return [...this.definitions.values()]}
}
