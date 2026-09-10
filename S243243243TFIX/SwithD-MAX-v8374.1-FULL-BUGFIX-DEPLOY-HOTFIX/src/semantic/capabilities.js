import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'semantic/capabilities.js',area:'semantic',role:'capabilities',version:'3200.0.0',capabilities:['lookup','platform-groups']});
const MAP=Object.freeze({camera:'mobile.camera',location:'mobile.location',notifications:'mobile.notifications',biometric:'mobile.biometric',filesystem:'desktop.filesystem',window:'desktop.window',clipboard:'desktop.clipboard',push:'mobile.push',geofence:'mobile.location',background:'mobile.background'});
export const capabilityForCommand=c=>MAP[String(c).split('.')[0]]||null;
export const capabilityMap=()=>MAP;
export const commandsForCapability=capability=>Object.keys(MAP).filter(k=>MAP[k]===capability);
