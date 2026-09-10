import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/language-bridge.js',area:'capabilities',role:'language-bridge',version:'5000.0.0'});
export function capabilityToLanguageEntry(d){const args=exampleArgs(d);return Object.freeze({label:d.name,category:`capability:${d.category||d.namespace}`,kind:'executable-capability',detail:d.summary,snippet:`${d.name}(${args})`,capability:d.name,primitive:d.primitive,inputSchema:d.inputSchema,outputSchema:d.outputSchema,sideEffects:d.sideEffects,risk:d.risk,since:d.since||'5000.0.0'})}
function exampleArgs(d){const required=d.inputSchema?.requiredKeys||[];if(!required.length)return '{}';const out={};for(const key of required)out[key]=key==='id'?'id':key==='url'?'https://example.com':key==='data'?{}:null;return JSON.stringify(out)}
export function capabilityCatalogToLanguage(items=[]){return items.map(capabilityToLanguageEntry)}
