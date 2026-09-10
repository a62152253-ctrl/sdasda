import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/server/security.js',area:'targets',role:'security',version:'3200.0.0'});
export const securityDefaults=()=>({xssEscaping:true,parameterizedQueries:true,csrf:true,secureCookies:true,sessionRotation:true,passwordHash:'argon2id-adapter',rateLimits:true,secrets:'environment/provider-adapter'});