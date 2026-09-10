import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/diagnostic.js',area:'core',role:'diagnostic',version:'3200.0.0'});
export class Diagnostic {
  constructor(level,message,span=null,code='SWITH000',{source='compiler',hint=null,fixes=[],related=[]}={}){Object.assign(this,{level,message,span,code,source,hint,fixes,related})}
  toString(){const at=this.span?` ${this.span.file}:${this.span.line}:${this.span.column}`:'';return `${this.level.toUpperCase()} ${this.code}${at} ${this.message}${this.hint?` — ${this.hint}`:''}`}
  toJSON(){return {level:this.level,message:this.message,span:this.span,code:this.code,source:this.source,hint:this.hint,fixes:this.fixes,related:this.related}}
  withHint(hint){this.hint=hint;return this}
  withFix(fix){this.fixes.push(fix);return this}
}
export const error=(m,s,c='SWITH001',meta={})=>new Diagnostic('error',m,s,c,meta);
export const warn=(m,s,c='SWITH101',meta={})=>new Diagnostic('warning',m,s,c,meta);
export const info=(m,s,c='SWITH201',meta={})=>new Diagnostic('info',m,s,c,meta);
