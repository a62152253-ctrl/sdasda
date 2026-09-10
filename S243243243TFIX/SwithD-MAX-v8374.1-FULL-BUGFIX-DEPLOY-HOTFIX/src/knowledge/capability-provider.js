import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'knowledge/capability-provider.js',area:'knowledge',role:'capability-provider',version:'5100.0.0'});
import {GENERATED_CAPABILITY_CATALOG} from '../capabilities/generated/index.js';

const BY_NAME=new Map();
const BY_NAMESPACE=new Map();
const BY_GOAL=new Map();
const BY_INTENT_TOKEN=new Map();
const RISK_WEIGHT={low:0,medium:10,high:30,critical:60};

const KNOWLEDGE_ALIASES={
  'auth.require':'auth.policy.authorize','auth.login':'auth.credential.login','auth.register':'auth.credential.register',
  'session.create':'session.session.issue','session.refresh':'session.session.refresh','session.current':'session.session.current',
  'page.create':'page.page.create','ui.loading':'ui.state.create','ui.empty':'ui.state.create','ui.error':'ui.state.create','ui.list':'ui.element.list','ui.search':'ui.element.search',
  'query.search':'query.query.search','query.index':'model.index.create','database.create':'database.database.create','database.migrate':'database.database.migrate','database.index':'database.index.create',
  'api.create':'api.endpoint.create','test.api':'test.test.run','validation.check':'validation.rule.validate','validation.file':'validation.rule.validate',
  'team.member':'team.member.create','team.invite':'team.invite.invite','team.chat':'team.chat.create','log.activity':'team.activity.list',
  'notification.send':'notification.notification.send','notification.preferences':'notification.preference.update',
  'storage.create':'storage.bucket.create','file.upload':'storage.upload.create','security.permission':'security.permission.validate','security.secret':'secret.secret.create',
  'workflow.create':'workflow.workflow.create','workflow.connect':'workflow.edge.connect','workflow.workflow.connect':'workflow.edge.connect',
  'form.create':'form.form.create',
'doctor.check':'monitor.health.check'
};

const GOAL_NAMESPACE_HINTS={
  authentication:['auth','session','user','security','validation'],
  dashboard:['page','ui','layout','component','chart','table','query'],
  api:['api','http','validation','security','test'],
  team:['team','user','project','workspace','notification','event'],
  notifications:['notification','email','event','queue','user'],
  'file-upload':['file','storage','media','validation','security'],
  search:['search','query','database','table','cache'],
  booking:['database','model','query','workflow','notification'],
};

for(const descriptor of GENERATED_CAPABILITY_CATALOG){
  BY_NAME.set(descriptor.name,descriptor);
  push(BY_NAMESPACE,descriptor.namespace,descriptor);
  for(const goal of descriptor.guideGoals||[])push(BY_GOAL,normalize(goal),descriptor);
  for(const token of tokenize([descriptor.name,descriptor.summary,...(descriptor.intents||[]),...(descriptor.guideGoals||[])]))push(BY_INTENT_TOKEN,token,descriptor);
}

export const capabilityDescriptor=name=>BY_NAME.get(String(name||''))||null;
export const capabilityNamespaces=()=>[...BY_NAMESPACE.entries()].map(([name,items])=>({name,count:items.length})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));
export const capabilityKnowledgeStats=()=>({
  count:BY_NAME.size,
  namespaces:BY_NAMESPACE.size,
  sideEffecting:GENERATED_CAPABILITY_CATALOG.filter(x=>x.sideEffects).length,
  highRisk:GENERATED_CAPABILITY_CATALOG.filter(x=>['high','critical'].includes(x.risk)).length,
  workflowMapped:GENERATED_CAPABILITY_CATALOG.filter(x=>x.workflow?.node).length,
  visualMapped:GENERATED_CAPABILITY_CATALOG.filter(x=>x.visual?.available).length,
  guideMapped:GENERATED_CAPABILITY_CATALOG.filter(x=>(x.guideGoals||[]).length).length
});

export function capabilityKnowledgeSearch(query,{limit=100,namespace=null,risk=null,sideEffects=null}={}){
  const q=String(query||'').toLowerCase().trim();
  let rows=namespace?(BY_NAMESPACE.get(namespace)||[]):GENERATED_CAPABILITY_CATALOG;
  if(risk)rows=rows.filter(x=>x.risk===risk);
  if(sideEffects!==null)rows=rows.filter(x=>Boolean(x.sideEffects)===Boolean(sideEffects));
  if(!q)return rows.slice(0,clamp(limit));
  const tokenCandidates=new Set();
  for(const token of tokenize([q]))for(const item of BY_INTENT_TOKEN.get(token)||[])tokenCandidates.add(item);
  const source=tokenCandidates.size?[...tokenCandidates]:rows;
  return source.filter(x=>!namespace||x.namespace===namespace)
    .map(x=>({x,score:score(x,q)})).filter(x=>x.score>0)
    .sort((a,b)=>b.score-a.score||riskRank(a.x)-riskRank(b.x)||a.x.name.localeCompare(b.x.name))
    .slice(0,clamp(limit)).map(x=>x.x);
}

export function capabilityRecommendations({query='',goal='',knowledge='',namespace='',limit=8,preferSafe=true,model=null}={}){
  const candidates=new Map();
  const add=(items,boost)=>{for(const item of items||[]){if(namespace&&item.namespace!==namespace)continue;const prev=candidates.get(item.name)||{item,score:0};prev.score=Math.max(prev.score,boost);candidates.set(item.name,prev)}};
  const canonicalKnowledge=KNOWLEDGE_ALIASES[knowledge]||knowledge;
  if(canonicalKnowledge&&BY_NAME.has(canonicalKnowledge))add([BY_NAME.get(canonicalKnowledge)],1800);
  if(knowledge&&BY_NAME.has(knowledge))add([BY_NAME.get(knowledge)],1900);
  const normalizedGoal=normalize(goal),goalNamespaces=new Set(GOAL_NAMESPACE_HINTS[normalizedGoal]||[]);
  add(BY_GOAL.get(normalizedGoal),820);
  for(const ns of goalNamespaces)add(BY_NAMESPACE.get(ns),560);
  if(query)add(capabilityKnowledgeSearch(query,{limit:Math.max(50,Number(limit)*12),namespace:namespace||null}),600);
  if(knowledge&&!BY_NAME.has(knowledge)&&!BY_NAME.has(canonicalKnowledge))add(capabilityKnowledgeSearch(knowledge,{limit:Math.max(30,Number(limit)*8)}),640);
  const facts=model?projectCapabilityFacts(model):null;
  return [...candidates.values()].map(({item,score:base})=>{
    let total=base;
    if(query)total+=score(item,String(query).toLowerCase())*.45;
    if(knowledge&&item.name===knowledge)total+=900;
    if(canonicalKnowledge&&item.name===canonicalKnowledge)total+=1000;
    if(goalNamespaces.size){if(goalNamespaces.has(item.namespace))total+=260;else total-=220}
    if(preferSafe&&!item.sideEffects)total+=55;
    if(preferSafe&&item.risk==='low')total+=35;
    total-=RISK_WEIGHT[item.risk]||0;
    if(facts){if(facts.namespaces.has(item.namespace))total+=25;if(facts.capabilities.has(normalize(item.name)))total+=80}
    return {...item,recommendationScore:+total.toFixed(2),requiresConfirmation:Boolean(item.sideEffects||['high','critical'].includes(item.risk)),safeToInspect:!item.sideEffects&&item.risk==='low'};
  }).sort((a,b)=>b.recommendationScore-a.recommendationScore||riskRank(a)-riskRank(b)||a.name.localeCompare(b.name)).slice(0,clamp(limit));
}

export function capabilityForGuideStep(step,{goal='',model=null,limit=6}={}){
  const query=[step?.title,step?.why,step?.knowledge].filter(Boolean).join(' '),canonical=KNOWLEDGE_ALIASES[step?.knowledge]||step?.knowledge,prefix=String(canonical||'').split('.')[0],namespace=BY_NAMESPACE.has(prefix)?prefix:'';
  return capabilityRecommendations({query,goal,knowledge:step?.knowledge||'',namespace,model,limit,preferSafe:true}).map(compactCapability);
}

export function capabilityForProblem(problem,{model=null,limit=8}={}){
  const query=[problem?.code,problem?.category,problem?.message,problem?.knowledge].filter(Boolean).join(' ');
  const goal=/auth|session|security/i.test(query)?'authentication':/dist|build|artifact/i.test(query)?'distribution':/team|invite|member|chat/i.test(query)?'team':/api|http/i.test(query)?'api':'';
  return capabilityRecommendations({query,goal,knowledge:problem?.knowledge||'',model,limit,preferSafe:true}).map(compactCapability);
}

export const compactCapability=d=>({
  name:d.name,namespace:d.namespace,resource:d.resource,operation:d.operation,summary:d.summary,primitive:d.primitive,
  sideEffects:Boolean(d.sideEffects),idempotent:d.idempotent,risk:d.risk,permissions:d.permissions||[],requires:d.requires||[],
  inputSchema:d.inputSchema||{},outputSchema:d.outputSchema||{},workflow:d.workflow||null,visual:d.visual||null,
  requiresConfirmation:Boolean(d.requiresConfirmation ?? (d.sideEffects||['high','critical'].includes(d.risk))),safeToInspect:Boolean(d.safeToInspect??(!d.sideEffects&&d.risk==='low')),
  implementation:d.implementation||null,recommendationScore:d.recommendationScore??null
});

function projectCapabilityFacts(model){return {capabilities:new Set((model.capabilities||[]).map(normalize)),namespaces:new Set((model.capabilities||[]).map(x=>String(x).split('.')[0]).filter(Boolean))}}
function normalize(value){return String(value||'').toLowerCase().replace(/[^a-z0-9.:-]/g,'')}
function tokenize(values){return [...new Set(values.flatMap(v=>String(v||'').toLowerCase().split(/[^a-z0-9]+/)).filter(x=>x.length>1))]}
function push(map,key,value){if(!key)return;if(!map.has(key))map.set(key,[]);map.get(key).push(value)}
function clamp(n){return Math.max(1,Math.min(500,Number(n)||100))}
function riskRank(d){return RISK_WEIGHT[d?.risk]||0}
function score(x,q){let s=0;const name=x.name.toLowerCase(),hay=`${x.name} ${x.summary} ${(x.intents||[]).join(' ')} ${(x.guideGoals||[]).join(' ')} ${x.primitive||''}`.toLowerCase();if(name===q)s+=1000;else if(name.startsWith(q))s+=650;else if(name.includes(q))s+=380;for(const t of q.split(/\s+/).filter(Boolean)){if(name.includes(t))s+=90;else if(hay.includes(t))s+=45}return s}
