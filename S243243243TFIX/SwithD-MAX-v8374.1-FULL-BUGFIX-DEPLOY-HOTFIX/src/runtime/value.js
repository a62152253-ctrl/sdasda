import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/value.js',area:'runtime',role:'value',version:'3200.0.0',capabilities:['typed-value','serialization']});
export class NovaValue {constructor(value,type='any',meta={}){this.value=value;this.type=String(type);this.meta=Object.freeze({...meta})}valueOf(){return this.value}toJSON(){return {value:this.value,type:this.type,meta:this.meta}}toString(){return String(this.value)}map(fn,type=this.type){return new NovaValue(fn(this.value),type,this.meta)}is(type){return this.type===type}}
export const value=(input,type='any',meta={})=>new NovaValue(input,type,meta);
