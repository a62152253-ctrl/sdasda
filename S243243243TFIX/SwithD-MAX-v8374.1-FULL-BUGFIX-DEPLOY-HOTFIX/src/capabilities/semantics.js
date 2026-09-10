import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/semantics.js',area:'capabilities',role:'semantic-contracts',version:'5100.0.0'});

const obj=(properties={},requiredKeys=[])=>({type:'object',requiredKeys,properties});
const str=(extra={})=>({type:'string',...extra});
const bool=()=>({type:'boolean'});
const integer=(extra={})=>({type:'integer',...extra});
const any=()=>({any:true});
const array=(items={any:true})=>({type:'array',items});
const EMAIL=str({format:'email'});
const URL=str({format:'url'});
const ID={type:['string','number']};

const exact={
  'auth.credential.register': contract('auth.command',obj({email:EMAIL,password:str({minLength:10}),name:str({minLength:2,maxLength:80})},['email','password','name']),{sideEffects:true,risk:'medium',permissions:[],requires:['ctx:authService'],summary:'Register a real SaaS user, create their organization/workspace and issue a session.',intents:['register account','create user account','sign up']}),
  'auth.credential.login': contract('auth.command',obj({email:EMAIL,password:str()},['email','password']),{sideEffects:true,risk:'medium',permissions:[],requires:['ctx:authService'],summary:'Authenticate credentials against the SaaS account store and issue a real session.',intents:['login user','sign in','authenticate credentials']}),
  'auth.credential.authenticate': contract('auth.command',obj({email:EMAIL,password:str()},['email','password']),{sideEffects:true,risk:'medium',permissions:[],requires:['ctx:authService'],summary:'Authenticate a SaaS user with email and password.',intents:['authenticate user','verify credentials']}),
  'auth.policy.authorize': contract('auth.command',obj({permission:str(),resource:str(),action:str()}),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:[],summary:'Check whether the current authenticated actor is allowed to perform an action.',intents:['protect page','authorize request','require authentication','check permission']}),
  'auth.credential.verify': contract('auth.command',obj({token:str()},['token']),{sideEffects:true,risk:'medium',permissions:[],requires:['ctx:account'],summary:'Consume an account verification token and mark the email as verified.',intents:['verify email','confirm email']}),
  'auth.credential.reset': contract('auth.command',obj({token:str(),password:str({minLength:10})},['token','password']),{sideEffects:true,risk:'high',permissions:[],requires:['ctx:account'],summary:'Reset an account password using a valid recovery token and revoke existing sessions.',intents:['reset password','recover account']}),
  'auth.credential.recover': contract('auth.command',obj({email:EMAIL},['email']),{sideEffects:true,risk:'medium',permissions:[],requires:['ctx:account'],summary:'Request a password recovery token without leaking account existence.',intents:['forgot password','request password reset','recover account']}),

  'session.session.current': contract('session.command',obj(),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:[],summary:'Return the current authenticated SaaS session.',intents:['current session','who am i','session status']}),
  'session.session.list': contract('session.command',obj(),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:['ctx:sessionService'],summary:'List recent sessions for the current account.',intents:['list sessions','session management']}),
  'session.session.revoke': contract('session.command',obj({id:ID},['id']),{sideEffects:true,risk:'high',permissions:['authenticated'],requires:['ctx:sessionService'],summary:'Revoke one of the current user’s sessions.',intents:['revoke session','log out device']}),
  'session.session.revokeAll': contract('session.command',obj({exceptCurrent:bool()}),{sideEffects:true,risk:'high',permissions:['authenticated'],requires:['ctx:sessionService'],summary:'Revoke the current user’s other sessions.',intents:['logout all devices','revoke all sessions']}),
  'session.device.list': contract('session.command',obj(),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:['ctx:account'],summary:'List trusted/remembered devices for the current user.',intents:['trusted devices','remembered devices']}),
  'session.rememberedDevice.issue': contract('session.command',obj({name:str(),deviceKey:str(),days:integer({minimum:1,maximum:180})}),{sideEffects:true,risk:'medium',permissions:['authenticated'],requires:['ctx:account'],summary:'Trust a remembered device for a bounded period.',intents:['remember device','trust device']}),

  'team.invite.invite': contract('collaboration.command',obj({project:ID,email:EMAIL},['email']),{sideEffects:true,risk:'medium',permissions:['authenticated'],requires:['ctx:collaboration'],summary:'Invite a user by email to the active project.',intents:['invite member','share project','team invite']}),
  'team.invite.accept': contract('collaboration.command',obj({token:str()},['token']),{sideEffects:true,risk:'medium',permissions:['authenticated'],requires:['ctx:collaboration'],summary:'Accept a project invitation and become a project member.',intents:['accept invite','join project']}),
  'team.member.list': contract('collaboration.command',obj({project:ID}),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:['ctx:collaboration'],summary:'List members of the active project.',intents:['project members','team list']}),
  'team.presence.sync': contract('collaboration.command',obj({project:ID,surface:str(),activeFile:str(),cursor:{type:'object'}}),{sideEffects:true,risk:'low',permissions:['authenticated'],requires:['ctx:collaboration'],summary:'Update real-time project presence and active editing surface.',intents:['presence','who is online','sync cursor']}),
  'team.chat.create': contract('collaboration.command',obj({project:ID,body:str({minLength:1,maxLength:10000}),reference:{type:'object'}},['body']),{sideEffects:true,risk:'low',permissions:['authenticated'],requires:['ctx:collaboration'],summary:'Persist a message in the current project chat.',intents:['project chat','send team message']}),
  'team.message.create': contract('collaboration.command',obj({project:ID,body:str({minLength:1,maxLength:10000}),reference:{type:'object'}},['body']),{sideEffects:true,risk:'low',permissions:['authenticated'],requires:['ctx:collaboration'],summary:'Persist a project message with an optional code/workflow/screen reference.',intents:['send project message','mention code']}),
  'team.activity.list': contract('collaboration.command',obj({project:ID,limit:integer({minimum:1,maximum:300})}),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:['ctx:collaboration'],summary:'Read project activity with authorship and timestamps.',intents:['activity history','project activity']}),

  'database.database.health': contract('database.command',obj(),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:['ctx:db'],summary:'Run a real database health/integrity check.',intents:['database health','database status']}),
  'database.database.stats': contract('database.command',obj(),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:['ctx:db'],summary:'Return real database table/row/query/write/storage statistics.',intents:['database stats','database usage']}),
  'database.database.backup': contract('database.command',obj({destination:str()}),{sideEffects:true,risk:'medium',permissions:['authenticated'],requires:['ctx:db'],summary:'Create a real file-backed database backup when supported by the active driver.',intents:['database backup','backup sqlite']}),
  'database.database.query': contract('database.command',obj({table:str(),where:{type:'object'},limit:integer({minimum:1,maximum:1000}),offset:integer({minimum:0})},['table']),{sideEffects:false,risk:'low',permissions:['authenticated'],requires:['ctx:db'],summary:'Execute a bounded query through the active NovaLite repository/driver.',intents:['query database','list records']}),
  'database.database.execute': contract('database.command',obj({sql:str({minLength:1}),params:array(any())},['sql']),{sideEffects:true,risk:'high',permissions:['authenticated'],requires:['ctx:db'],summary:'Execute explicit SQL through a supported driver. Requires confirmation because writes may be destructive.',intents:['execute sql','query console']}),

  'validation.rule.email': contract('validation.check',obj({value:EMAIL},['value']),{sideEffects:false,risk:'low',permissions:[],requires:[],summary:'Validate an email address with the Swith validation runtime.',intents:['validate email','email validation']}),
  'validation.rule.url': contract('validation.check',obj({value:URL},['value']),{sideEffects:false,risk:'low',permissions:[],requires:[],summary:'Validate a URL.',intents:['validate url']}),
  'validation.rule.uuid': contract('validation.check',obj({value:str()},['value']),{sideEffects:false,risk:'low',permissions:[],requires:[],summary:'Validate a UUID.',intents:['validate uuid']}),
};

const namespaceRules={
  http:d=>({...d,requires:[...new Set([...(d.requires||[]),'ctx:fetch'])]}),
  git:d=>({...d,requires:[...new Set([...(d.requires||[]),'ctx:git'])]}),
};

export function enhanceCapabilityDescriptor(descriptor){
  let d={...descriptor};
  const rule=namespaceRules[d.namespace];if(rule)d=rule(d);
  const override=exact[d.name];if(override)d=mergeContract(d,override);
  d.examples=buildExamples(d);
  d.requiresConfirmation=Boolean(d.sideEffects||['high','critical'].includes(d.risk));
  d.implementation=implementationContract(d);
  d.semanticVersion='5300.0.0';
  return d;
}

export function capabilitySemanticOverrides(){return Object.keys(exact)}

function implementationContract(d){
  const p=d.primitive||'';
  if(['validation.check','crypto.command','file.command','transform.command'].includes(p))return Object.freeze({class:'native',binding:'built-in',productionReadyWhenBound:true});
  if(p==='http.command')return Object.freeze({class:'native-network',binding:'network',productionReadyWhenBound:true});
  if(p.startsWith('entity.'))return Object.freeze({class:'service-or-runtime-local',binding:'resource-service',productionReadyWhenBound:true,fallback:'runtime-local'});
  if(p==='lifecycle.command')return Object.freeze({class:'service-or-runtime-local',binding:'resource-service',productionReadyWhenBound:true,fallback:'runtime-local'});
  if(p==='auth.command'&&d.operation==='authorize')return Object.freeze({class:'native',binding:'authenticated-session',productionReadyWhenBound:true});
  if(p==='session.command'&&d.operation==='current')return Object.freeze({class:'native',binding:'session-context',productionReadyWhenBound:true});
  if(p==='platform.command'&&d.namespace==='integration')return Object.freeze({class:'service-backed',binding:'IntegrationProvider',productionReadyWhenBound:true});
  if(p==='platform.command')return Object.freeze({class:'persistent-control-plane',binding:'PlatformService',productionReadyWhenBound:true});
  if(['event.command','cache.command','queue.command','auth.command','session.command','collaboration.command','database.command','runtime.command','git.command'].includes(p))return Object.freeze({class:'service-backed',binding:p.replace('.command',''),productionReadyWhenBound:true});
  return Object.freeze({class:'custom-bound',binding:'capabilityHandlers',productionReadyWhenBound:true});
}

function contract(primitive,inputSchema,rest={}){return {primitive,inputSchema,...rest}}
function mergeContract(base,patch){return {...base,...patch,inputSchema:patch.inputSchema||base.inputSchema,outputSchema:patch.outputSchema||base.outputSchema,permissions:patch.permissions??base.permissions,requires:patch.requires??base.requires,intents:[...new Set([...(base.intents||[]),...(patch.intents||[])])],guideGoals:[...new Set([...(base.guideGoals||[]),...(patch.guideGoals||[])])]}}
function buildExamples(d){const sample=sampleInput(d.inputSchema||{}),code=`${d.name}(${JSON.stringify(sample,null,2)})`;return Object.freeze([{title:'Contract example',code},{title:'Workflow equivalent',code:`${d.workflow?.node||d.resource} → ${d.workflow?.action||d.operation}`}])}
function sampleInput(schema){const out={};const required=new Set(schema?.requiredKeys||[]);for(const [key,spec] of Object.entries(schema?.properties||{})){if(!required.has(key)&&Object.keys(out).length>=5)continue;const v=sampleValue(key,spec,required.has(key));if(v!==undefined)out[key]=v}return out}
function sampleValue(key,spec={},required=false){const types=Array.isArray(spec.type)?spec.type:[spec.type].filter(Boolean);if(key==='email')return'user@example.com';if(key==='password')return'change-me-123';if(key==='token')return'verification-token';if(key==='project')return'current';if(key==='subdomain')return'myapp';if(key==='host')return'myapp.searchpoint.pl';if(key==='environment')return'production';if(key==='body')return'Hello from Swith';if(key==='permission')return'project.write';if(key==='resource')return'Dashboard';if(key==='action')return'open';if(key==='table')return'User';if(key==='sql')return'SELECT 1';if(key==='value'&&spec.format==='email')return'user@example.com';if(key==='value'&&spec.format==='url')return'https://example.com';if(types.includes('object'))return{};if(types.includes('array'))return[];if(types.includes('integer')||types.includes('number'))return spec.minimum??1;if(types.includes('boolean'))return false;if(types.includes('string'))return required?'value':'';return required?null:undefined}
