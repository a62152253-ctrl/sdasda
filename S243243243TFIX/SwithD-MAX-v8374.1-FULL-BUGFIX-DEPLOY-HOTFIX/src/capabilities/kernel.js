import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/kernel.js',area:'capabilities',role:'capability-kernel',version:'7100.0.0'});

const family=(id,summary,facets)=>Object.freeze({id,summary,facets:Object.freeze(facets)});

// Broad capability families. Facets are discoverability/projection metadata, not separate language domains.
export const CAPABILITY_FAMILIES=Object.freeze([
  family('web','Browser/document platform capabilities',['document','navigation','history','storage','worker','media','canvas','accessibility','clipboard','fullscreen','notification','file','cache']),
  family('ui','Presentation and interaction composition',['node','component','layout','style','state','event','form','validation','animation','accessibility','data-view']),
  family('data','Structured data and persistence',['schema','model','relation','query','transaction','migration','index','stream','storage','cache','search','analytics']),
  family('backend','Server application composition',['resource','route','middleware','service','controller','job','workflow','worker','schedule','event','email','billing']),
  family('network','Protocols and remote communication',['request','response','http','socket','stream','rpc','webhook','integration','serialization']),
  family('system','Host/project/toolchain capabilities',['file','environment','config','package','process','project','workspace','git','build','domain','device','backup']),
  family('security','Identity, trust and policy',['principal','credential','session','permission','policy','validation','crypto','secret','audit','rate-limit','threat']),
  family('runtime','Execution and observability',['effect','task','event','queue','signal','lifecycle','log','trace','metric','debug','test','monitor'])
]);

export const CAPABILITY_FAMILY_IDS=Object.freeze(CAPABILITY_FAMILIES.map(x=>x.id));
const FAMILY_SET=new Set(CAPABILITY_FAMILY_IDS);

// Compatibility namespaces are classified into the small capability model. They remain searchable/executable,
// but they no longer define the architecture of the language.
export const LEGACY_NAMESPACE_CAPABILITY=Object.freeze({
  app:['system','project'], page:['web','document'], ui:['ui','node'], layout:['ui','layout'], component:['ui','component'], form:['ui','form'],
  auth:['security','credential'], session:['security','session'], user:['security','principal'], team:['backend','resource'], workspace:['system','workspace'], project:['system','project'],
  database:['data','storage'], model:['data','model'], query:['data','query'], transaction:['data','transaction'], api:['backend','route'], http:['network','http'], websocket:['network','socket'],
  file:['system','file'], storage:['data','storage'], media:['web','media'], cache:['data','cache'], queue:['runtime','queue'], job:['backend','job'], event:['runtime','event'],
  workflow:['backend','workflow'], automation:['backend','workflow'], email:['backend','email'], notification:['web','notification'], security:['security','policy'], validation:['security','validation'],
  analytics:['data','analytics'], log:['runtime','log'], test:['runtime','test'], debug:['runtime','debug'], runtime:['runtime','lifecycle'], git:['system','git'], package:['system','package'],
 server:['backend','service'], mobile:['system','device'], animation:['ui','animation'], chart:['ui','data-view'], table:['ui','data-view'],
  integration:['network','integration'], search:['data','search'], feature:['system','project'], config:['system','config'], secret:['security','secret'], billing:['backend','billing'],
  usage:['data','analytics'], backup:['system','backup'], monitor:['runtime','monitor']
});

const CRUD_PRIMITIVES=Object.freeze({
  create:'entity.create',add:'entity.create',insert:'entity.create',register:'entity.create',
  get:'entity.read',read:'entity.read',getById:'entity.read',findById:'entity.read',
  list:'entity.list',many:'entity.list',findMany:'entity.list',
  search:'entity.search',find:'entity.search',query:'entity.search',filter:'entity.search',
  update:'entity.update',patch:'entity.update',set:'entity.update',upsert:'entity.update',
  delete:'entity.delete',remove:'entity.delete',destroy:'entity.delete',
  count:'entity.count',exists:'entity.exists',archive:'entity.archive',restore:'entity.restore',history:'entity.history'
});
const LIFECYCLE=new Set(['start','run','resume','restart','stop','pause','enable','disable','activate','deactivate','cancel','retry','rollback','promote']);
const EVENT_OPS=new Set(['publish','emit','dispatch','trigger','subscribe','on','watch']);
const CACHE_OPS=new Set(['get','read','fetch','set','put','write','delete','remove','clear','flush','purge','invalidate','increment','decrement','warm']);
const NETWORK_OPS=new Set(['get','post','put','patch','delete','head','options','request','fetch','send']);

export function classifyLegacyNamespace(namespace){
  const [familyId,facet]=LEGACY_NAMESPACE_CAPABILITY[String(namespace)]||['system','compatibility'];
  return Object.freeze({family:familyId,facet});
}

export function normalizeCapabilityDescriptor(descriptor={}){
  const legacy=classifyLegacyNamespace(descriptor.namespace||String(descriptor.name||'').split('.')[0]);
  const familyId=FAMILY_SET.has(descriptor.family)?descriptor.family:legacy.family;
  return {
    ...descriptor,
    family:familyId,
    facet:descriptor.facet||legacy.facet||descriptor.resource||'resource',
    architectureLayer:descriptor.architectureLayer||'capability',
    compatibility:Boolean(descriptor.compatibility??descriptor.name?.split('.').length>=3)
  };
}

const SPECIAL_PRIMITIVES=Object.freeze({
  'system:file':'file.command',
  'system:git':'git.command',
  'security:crypto':'crypto.command',
  'security:validation':'validation.check',
  'security:session':'session.command',
  'security:credential':'auth.command',
  'runtime:queue':'queue.command',
  'runtime:event':'event.command',
  'runtime:lifecycle':'runtime.command',
  'data:cache':'cache.command',
  'web:cache':'cache.command',
  'network:http':'http.command',
  'network:request':'http.command'
});
const READ_ONLY_OPERATIONS=new Set(['get','read','getById','findById','list','many','findMany','search','find','query','filter','count','exists','status','stats','inspect','health','validate','check','explain','metadata','stat','history']);
const IDEMPOTENT_OPERATIONS=new Set([...READ_ONLY_OPERATIONS,'update','patch','set','delete','remove','destroy','archive','restore','enable','disable','pause','resume']);
const SEGMENT_RE=/^[A-Za-z_][A-Za-z0-9_-]{0,127}$/;
function segment(value,label,fallback){
  const out=String(value??fallback??'').trim();
  if(!out)throw new TypeError(`Capability ${label} is required`);
  if(!SEGMENT_RE.test(out))throw new TypeError(`Invalid capability ${label} '${out}'. Use an identifier containing letters, numbers, '_' or '-'.`);
  return out;
}

export function primitiveForOperation({family='backend',facet='resource',operation='execute',primitive=null}={}){
  if(primitive)return primitive;
  const special=SPECIAL_PRIMITIVES[`${family}:${facet}`];
  if(special)return special;
  if(operation==='validate'||facet==='validation')return 'validation.check';
  if(family==='runtime'&&(facet==='event'||EVENT_OPS.has(operation)))return 'event.command';
  if((family==='data'||family==='web')&&facet==='cache'&&CACHE_OPS.has(operation))return 'cache.command';
  if(family==='network'&&(facet==='http'||facet==='request'||NETWORK_OPS.has(operation)))return 'http.command';
  if(LIFECYCLE.has(operation))return 'lifecycle.command';
  if(CRUD_PRIMITIVES[operation])return CRUD_PRIMITIVES[operation];
  return 'custom.command';
}

function dynamicInputSchema(operation,primitive='custom.command'){
  if(primitive==='file.command'){
    if(['copy','move'].includes(operation))return {type:'object',requiredKeys:['path','to'],properties:{path:{type:'string',required:true},to:{type:'string',required:true},recursive:{type:'boolean'}}};
    if(['list','search'].includes(operation))return {type:'object',properties:{path:{type:'string'},query:{type:'string'}}};
    return {type:'object',requiredKeys:['path'],properties:{path:{type:'string',required:true},text:{type:'string'},data:{any:true},recursive:{type:'boolean'}}};
  }
  if(primitive==='http.command')return {type:'object',requiredKeys:['url'],properties:{url:{type:'string',required:true},method:{type:'string'},headers:{type:'object'},body:{any:true},timeoutMs:{type:'integer',minimum:100,maximum:120000}}};
  if(primitive==='crypto.command')return {type:'object',properties:{value:{any:true},data:{any:true},algorithm:{type:'string'},encoding:{type:'string'},key:{type:'string'},bytes:{type:'integer',minimum:8,maximum:1024}}};
  if(['get','read','getById','findById','delete','remove','destroy','archive','restore','history'].includes(operation))return {type:'object',requiredKeys:['id'],properties:{id:{type:['string','number'],required:true}}};
  if(['update','patch','set','upsert'].includes(operation))return {type:'object',requiredKeys:['id'],properties:{id:{type:['string','number'],required:true},patch:{type:'object'},data:{type:'object'},expectedVersion:{type:'integer',minimum:0}}};
  if(['list','many','findMany','search','find','query','filter','count','exists'].includes(operation))return {type:'object',properties:{query:{type:['string','object']},where:{type:'object'},limit:{type:'integer',minimum:1,maximum:1000},offset:{type:'integer',minimum:0},id:{type:['string','number']}}};
  return {type:'object',properties:{data:{any:true},value:{any:true},options:{type:'object'}}};
}

export function createComposedCapabilityDescriptor(spec={}){
  const familyId=String(spec.family||'backend');
  if(!FAMILY_SET.has(familyId))throw new TypeError(`Unknown capability family '${familyId}'`);
  const facet=segment(spec.facet,'facet','resource');
  const resource=segment(spec.resource??spec.resourceName??spec.subject,'resource',facet);
  const operation=segment(spec.operation,'operation','execute');
  const primitive=primitiveForOperation({...spec,family:familyId,facet,operation});
  const explicitName=spec.name==null?null:String(spec.name).trim();
  if(explicitName&&(/[\u0000-\u001F]/.test(explicitName)||explicitName.length>512))throw new TypeError('Invalid capability name');
  const name=explicitName&&explicitName.includes('.')?explicitName:`@${familyId}.${facet}.${resource}.${operation}`;
  const sideEffects=spec.sideEffects??!READ_ONLY_OPERATIONS.has(operation);
  return normalizeCapabilityDescriptor({
    name,namespace:familyId,family:familyId,facet,resource,operation,primitive,
    category:`${familyId}:${facet}`,
    summary:spec.summary||`${operation} arbitrary ${resource} through the ${familyId}/${facet} capability primitive.`,
    sideEffects:Boolean(sideEffects),idempotent:spec.idempotent??IDEMPOTENT_OPERATIONS.has(operation),
    risk:spec.risk||(sideEffects?'medium':'low'),timeoutMs:spec.timeoutMs||10000,
    permissions:spec.permissions||[],requires:spec.requires||[],
    inputSchema:spec.inputSchema||dynamicInputSchema(operation,primitive),outputSchema:spec.outputSchema||{any:true},
    intents:spec.intents||[`${operation} ${resource}`],errors:spec.errors||[],examples:spec.examples||[],
    architectureLayer:'capability',compatibility:false,userDefined:Boolean(spec.userDefined??true)
  });
}

export function capabilityKernelSnapshot(){
  return Object.freeze({
    version:'7100.0.0',
    familyCount:CAPABILITY_FAMILIES.length,
    families:CAPABILITY_FAMILIES,
    compatibilityNamespaces:Object.keys(LEGACY_NAMESPACE_CAPABILITY).length,
    principle:'Capabilities describe powers and contracts. Resources are user-defined values; they are not required to exist in a generated command catalog.'
  });
}
