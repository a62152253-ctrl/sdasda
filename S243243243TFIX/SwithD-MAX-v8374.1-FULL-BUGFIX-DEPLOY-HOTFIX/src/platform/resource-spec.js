import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/resource-spec.js',area:'platform',role:'resource-spec',version:'3200.0.0'});
export const RESOURCE_GROUPS=Object.freeze({
 development:['service','process','task','script','dependency','package','module','workspace','profile','feature','flag','secret'],
 database:['schema','table','index','migration','replica','shard','query','datasource','pipeline','snapshot','seed','connection'],
 observability:['monitor','alert','metric','trace','logstream','dashboard','slo','incident','uptimecheck','probe','profile','errorgroup'],
 security:['policy','role','permission','token','apikey','firewall','ratelimit','allowlist','blocklist','scanner','finding','audit'],
 automation:['workflow','job','schedule','trigger','hook','webhook','queue','consumer','event','rule','action','pipelinejob'],
 collaboration:['team','member','invite','review','comment','approval','branchrule','ownership','note','milestone','ticket','session'],
 api:['endpoint','request','collection','environmentvar','mock','contract','schemaapi','client','credential','headerpreset','testcase','scenario'],
});
export const RESOURCE_TYPES=Object.freeze(Object.values(RESOURCE_GROUPS).flat());
export const RESOURCE_ACTIONS=Object.freeze([
 'create','list','show','get','update','configure','delete','enable','disable','start','stop','pause','resume','status',
 'history','validate','export','import','stats','exists','count','search','filter','sort','clone','archive','restore','lock','unlock',
 'touch','reset','check','health','plan','apply','diff','snapshot','inspect','logs','events','metrics','test','run','retry','sync',
 'tag','untag','metadata','set','unset','dependencies','dependents','graph','doctor'
]);
export const RESOURCE_COMMAND_COUNT=RESOURCE_TYPES.length*RESOURCE_ACTIONS.length;
