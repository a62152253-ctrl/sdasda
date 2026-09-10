import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'semantic/boundary.js',area:'semantic',role:'boundary',version:'3200.0.0',capabilities:['client-server-shared','boundary-checks']});
export const classifyBoundary=node=>node?.server?'server':node?.kind==='Page'||node?.client?'client':'shared';
export const boundaryAllows=(from,to)=>from==='shared'||from===to||from==='client'&&to==='shared'||from==='server'&&to==='shared';
export function boundaryViolation(fromNode,toNode){const from=classifyBoundary(fromNode),to=classifyBoundary(toNode);return boundaryAllows(from,to)?null:{from,to,message:`${from} code cannot directly depend on ${to} code`}}
