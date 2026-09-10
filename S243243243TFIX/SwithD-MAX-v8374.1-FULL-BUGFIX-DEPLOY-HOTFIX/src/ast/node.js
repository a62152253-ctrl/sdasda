import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ast/node.js',area:'ast',role:'node',version:'3200.0.0',capabilities:['create','clone','freeze']});
import {nextId} from '../core/ids.js';
export const node=(kind,props={})=>({id:nextId(),kind,...props});
export const cloneNode=(value,patch={})=>({...structuredClone(value),...patch,id:patch.id??nextId()});
export const withSpan=(value,span)=>({...value,span});
export const isNode=(value,kind=null)=>Boolean(value&&typeof value==='object'&&typeof value.kind==='string'&&(kind==null||value.kind===kind));
export function freezeNode(value,{deep=true}={}){if(!value||typeof value!=='object')return value;if(deep)for(const child of Object.values(value)){if(Array.isArray(child))child.forEach(x=>freezeNode(x,{deep}));else if(child&&typeof child==='object')freezeNode(child,{deep})}return Object.freeze(value)}
export function nodeSummary(value){return isNode(value)?Object.freeze({id:value.id||null,kind:value.kind,name:value.name||null,span:value.span||null,children:Array.isArray(value.body)?value.body.length:0}):null}
