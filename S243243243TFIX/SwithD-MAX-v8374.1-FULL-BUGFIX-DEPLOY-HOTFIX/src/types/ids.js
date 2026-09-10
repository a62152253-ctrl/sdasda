import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'types/ids.js',area:'types',role:'ids',version:'3200.0.0',capabilities:['nominal-ids','guards']});
export const nominalId=entity=>Object.freeze({kind:'nominal-id',entity:String(entity),name:`uuid<${entity}>`,nullable:false});
export const isNominalId=value=>Boolean(value?.kind==='nominal-id'&&value.entity);
export const sameNominalId=(a,b)=>isNominalId(a)&&isNominalId(b)&&a.entity===b.entity;
