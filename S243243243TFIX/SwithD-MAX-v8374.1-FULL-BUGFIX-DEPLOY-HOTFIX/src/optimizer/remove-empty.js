import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'optimizer/remove-empty.js',area:'optimizer',role:'remove-empty',version:'3200.0.0',capabilities:['nested-bodies']});
import {OptimizationPass} from './pass.js';
export class RemoveEmptyBlocks extends OptimizationPass {constructor(){super('remove-empty')}run(ir){const visit=n=>{for(const key of ['body','alternate','catchBody'])if(Array.isArray(n?.[key]))n[key]=n[key].filter(x=>!(x.op==='block'&&(x.body?.length??0)===0)).map(visit);return n};return visit(ir)}}
