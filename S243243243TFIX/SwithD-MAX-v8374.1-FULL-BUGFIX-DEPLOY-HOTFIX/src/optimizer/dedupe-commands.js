import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'optimizer/dedupe-commands.js',area:'optimizer',role:'dedupe-commands',version:'3200.0.0',capabilities:['semantic-signature']});
import {OptimizationPass} from './pass.js';
function signature(n){return n?.op==='command'?`${n.command||''}\0${JSON.stringify(n.args||[])}\0${n.raw||''}`:null}
export class DedupeAdjacentCommands extends OptimizationPass {constructor(){super('dedupe-adjacent-commands')}run(ir){const visit=n=>{for(const key of ['body','alternate','catchBody'])if(Array.isArray(n?.[key])){const out=[];for(const child of n[key].map(visit)){const prev=out.at(-1),a=signature(prev),b=signature(child);if(a&&b&&a===b)continue;out.push(child)}n[key]=out}return n};return visit(ir)}}
