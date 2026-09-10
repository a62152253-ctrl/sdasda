import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/platform.js',area:'stdlib',role:'platform',version:'3200.0.0'});
import {PlatformService} from '../platform/services.js';
import {RESOURCE_TYPES,RESOURCE_ACTIONS,RESOURCE_COMMAND_COUNT} from '../platform/resource-spec.js';

function splitArgs(values){const args=[...values];let opts={};if(args.length&&args.at(-1)&&typeof args.at(-1)==='object'&&!Array.isArray(args.at(-1))){opts=args.pop()}return {args:args.map(x=>x==null?'':String(x)),opts}}
export function createPlatformStdlib(projectRoot){
 const service=new PlatformService(projectRoot),api={};
 for(const type of RESOURCE_TYPES){const ns={};for(const action of RESOURCE_ACTIONS)ns[action]=(...values)=>{const {args,opts}=splitArgs(values);return service.resource(type,action,args,opts)};api[type]=Object.freeze(ns)}
 api.project=Object.freeze({list:()=>service.listProjects(),get:ref=>service.current(ref),create:(name,opts={})=>service.createProject(name,opts),update:(ref,patch={})=>service.updateProject(ref,patch),version:(ref,note)=>service.versionProject(ref,note),versions:ref=>service.listVersions(ref)});
 api.environment=Object.freeze({list:ref=>service.environments(ref),set:(ref,name,patch)=>service.setEnvironment(ref,name,patch)});
 api.backup=Object.freeze({list:ref=>service.listBackups(ref),create:(ref,opts={})=>service.backup(ref,opts),restore:(ref,id)=>service.restoreBackup(ref,id)});
 api.doctor=(ref=null)=>service.doctor(ref);api.dashboard=()=>service.dashboard();api.commandCount=RESOURCE_COMMAND_COUNT;
 return {api:Object.freeze(api),close:()=>service.close()}
}
export {RESOURCE_COMMAND_COUNT as PLATFORM_STDLIB_COMMAND_COUNT};
