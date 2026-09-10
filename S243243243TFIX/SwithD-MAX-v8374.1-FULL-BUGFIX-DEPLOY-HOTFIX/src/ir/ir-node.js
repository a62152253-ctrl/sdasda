import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ir/ir-node.js',area:'ir',role:'ir-node',version:'3200.0.0',capabilities:['metadata','clone']});
import {nextId} from '../core/ids.js';
export const ir=(op,data={})=>({id:data.id||nextId('ir'),op,...data});
export const isIRNode=(value,op=null)=>Boolean(value&&typeof value==='object'&&typeof value.op==='string'&&(op==null||value.op===op));
export const cloneIRNode=(value,patch={})=>({...structuredClone(value),...patch,id:patch.id??value.id??nextId('ir')});
