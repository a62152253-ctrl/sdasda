import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/errors.js',area:'core',role:'errors',version:'3200.0.0'});
export class NovaError extends Error {
  constructor(message,{code='SWITH_ERROR',status=500,cause=null,...meta}={}){
    super(String(message),cause?{cause}:undefined);this.name='NovaError';this.code=code;this.status=status;this.meta=meta;Error.captureStackTrace?.(this,this.constructor)
  }
  toJSON(){return {name:this.name,code:this.code,message:this.message,status:this.status,meta:this.meta}}
  static wrap(error,message='Unexpected Swith error',meta={}){if(error instanceof NovaError)return error;return new NovaError(message,{...meta,cause:error,code:error?.code||'SWITH_ERROR'})}
}
export class CompileError extends NovaError {
  constructor(message,meta={}){super(message,{code:'SWITH_COMPILE',status:422,...meta});this.name='CompileError'}
}
export class ValidationError extends NovaError {
  constructor(message,meta={}){super(message,{code:'SWITH_VALIDATION',status:422,...meta});this.name='ValidationError'}
}
export class PermissionError extends NovaError {
  constructor(message='Permission denied',meta={}){super(message,{code:'SWITH_FORBIDDEN',status:403,...meta});this.name='PermissionError'}
}
