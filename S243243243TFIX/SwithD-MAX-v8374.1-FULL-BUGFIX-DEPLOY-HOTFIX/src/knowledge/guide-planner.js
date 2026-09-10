import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'knowledge/guide-planner.js',area:'knowledge',role:'dynamic-guide-planner',version:'5100.0.0'});
import {searchKnowledge} from './search.js';
import {capabilityDescriptor,capabilityRecommendations} from './capability-provider.js';
const human=s=>String(s||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[._-]+/g,' ').replace(/\b\w/g,x=>x.toUpperCase());
const hasProjectSignal=(model,term)=>{const q=String(term||'').toLowerCase();return [...(model.capabilities||[]),...(model.pages||[]).map(x=>x.name),...(model.models||[]).map(x=>x.name),...(model.workflows||[]).map(x=>x.name),...(model.functions||[]).map(x=>x.name)].some(x=>String(x||'').toLowerCase().includes(q))};

const SEMANTIC_INTENT_PLANS=[
  {test:/protect|protected route|require auth|public dashboard/i,names:['auth.policy.authorize','session.session.current','auth.credential.login']},
  {test:/auth|login|register|session|password/i,names:['auth.credential.register','auth.credential.login','session.session.current','session.session.list','auth.policy.authorize','auth.credential.recover']},
  {test:/team|member|invite|collab|project chat/i,names:['team.invite.invite','team.invite.accept','team.member.list','team.presence.sync','team.chat.create','team.activity.list']},
  {test:/\b(dist|distribution|production build|artifact|bundle|production package)\b/i,names:['package.package.pack','project.project.doctor','server.server.health']},
  {test:/validate email|email validation/i,names:['validation.rule.email']},
  {test:/database health|database status/i,names:['database.database.health','database.database.stats']},
  {test:/database backup|backup database/i,names:['database.database.health','database.database.backup']},
  {test:/query database|database query|records/i,names:['database.database.query','database.database.stats']}
];
const semanticPlan=intent=>SEMANTIC_INTENT_PLANS.find(x=>x.test.test(String(intent||'')))?.names||[];
export function planGuideFromIntent(model,intent,{maxCapabilities=6}={}){
  const limit=Math.max(1,Number(maxCapabilities)||6),knowledgeHits=searchKnowledge(intent,{limit:Math.max(20,limit*5)}).map(x=>x.entry).filter(x=>x.execution),goal=normalizeGoal(intent),profile=semanticPlan(intent),profileRank=new Map(profile.map((name,index)=>[name,index]));
  const recommendations=capabilityRecommendations({query:intent,goal,model,limit:Math.max(24,limit*6),preferSafe:true});
  const descriptors=[],seenDescriptors=new Set();
  const add=d=>{if(!d||seenDescriptors.has(d.name))return;seenDescriptors.add(d.name);descriptors.push(d)};
  for(const name of profile)add(capabilityDescriptor(name));
  for(const entry of knowledgeHits)add(capabilityDescriptor(entry.label));
  for(const descriptor of recommendations)add(descriptor);
  const hits=descriptors.sort((a,b)=>{const ar=profileRank.has(a.name)?profileRank.get(a.name):9999,br=profileRank.has(b.name)?profileRank.get(b.name):9999;if(ar!==br)return ar-br;return intentScore(b,intent,goal)-intentScore(a,intent,goal)||riskRank(a)-riskRank(b)||a.name.localeCompare(b.name)}).slice(0,limit),seen=new Set(),steps=[];
  for(const d of hits){
    for(const req of (d.requires||[]).filter(req=>!String(req).startsWith('ctx:'))){
      const id=`require:${d.name}:${req}`;
      if(seen.has(id))continue;
      seen.add(id);steps.push({id,title:`Prepare ${human(req)}`,kind:'dependency',knowledge:d.name,status:hasProjectSignal(model,req)?'done':'ready',surface:surfaceFor(d.namespace),reason:`${d.name} requires ${req}.`,automation:null});
    }
    const id=`cap:${d.name}`;
    if(seen.has(id))continue;
    seen.add(id);steps.push({id,title:`${human(d.operation)} ${human(d.resource)}`,kind:'capability',capability:d.name,knowledge:d.name,status:projectLikelyDone(model,d)?'done':'ready',surface:surfaceFor(d.namespace),reason:d.summary,risk:d.risk,sideEffects:d.sideEffects,automation:automationFor(d),verify:{kind:'capability-result',capability:d.name}});
  }
  const ready=steps.find(x=>x.status==='ready')||null,done=steps.filter(x=>x.status==='done').length;
  return {goal:`intent:${intent}`,title:`Build: ${human(intent)}`,intent,confidence:hits.length?Math.min(.99,.58+Math.min(7,hits.length)*.055):.2,progress:{done,total:steps.length,percent:Math.round(done/Math.max(1,steps.length)*100)},steps,next:ready,capabilities:hits.map(x=>x.name),warnings:hits.length?[]:[`No executable capability matched '${intent}'.`],source:'knowledge+capability-registry'};
}
function normalizeGoal(intent){const q=String(intent||'').toLowerCase();if(/auth|login|register|session|password|protect/.test(q))return'authentication';if(/team|member|invite|collab|chat/.test(q))return'team';if(/api|rest|http|endpoint/.test(q))return'api';if(/dist|production|package|artifact|release/.test(q))return'distribution';if(/dashboard|chart|metric|table/.test(q))return'dashboard';if(/notification|email|message/.test(q))return'notifications';if(/file|upload|storage|media/.test(q))return'file-upload';if(/search|filter|query/.test(q))return'search';if(/booking|reservation/.test(q))return'booking';return String(intent||'').trim().toLowerCase()}
function intentScore(d,intent,goal){const q=String(intent||'').toLowerCase(),hay=`${d.name} ${d.namespace} ${d.resource} ${d.operation} ${d.summary||''} ${(d.intents||[]).join(' ')} ${(d.guideGoals||[]).join(' ')}`.toLowerCase();let score=Number(d.recommendationScore||0);for(const token of q.split(/[^a-z0-9]+/).filter(x=>x.length>1)){if(d.name.toLowerCase().includes(token))score+=180;else if(hay.includes(token))score+=70}if(goal==='authentication'&&['auth','session','user','security','validation'].includes(d.namespace))score+=300;if(goal==='team'&&['team','project','workspace','user','event'].includes(d.namespace))score+=260;if(goal==='api'&&['api','http','validation','security','test'].includes(d.namespace))score+=260;if(goal==='distribution'&&['server','config','backup','monitor','project'].includes(d.namespace))score+=260;if(goal==='dashboard'&&['page','ui','layout','component','chart','table','query'].includes(d.namespace))score+=240;return score}
function riskRank(d){return {low:0,medium:10,high:30,critical:60}[d?.risk]||0}

function projectLikelyDone(model,d){if(d.namespace==='page')return (model.pages||[]).some(x=>String(x.name).toLowerCase().includes(String(d.resource).toLowerCase()));if(['database','model'].includes(d.namespace))return (model.models||[]).some(x=>String(x.name).toLowerCase().includes(String(d.resource).toLowerCase()));if(d.namespace==='workflow')return (model.workflows||[]).some(x=>String(x.name).toLowerCase().includes(String(d.resource).toLowerCase()));return (model.capabilities||[]).some(x=>String(x).includes(d.name))}
function surfaceFor(ns){if(['page','ui','layout','component','form','chart','table','animation'].includes(ns))return'visual';if(['database','model','query','transaction'].includes(ns))return'data';if(['workflow','automation','event'].includes(ns))return'workflow';if(['server','runtime','debug','test','monitor'].includes(ns))return'ops';return'code'}
function automationFor(d){const required=[...(d.inputSchema?.requiredKeys||[])],needsInput=required.length>0,base={kind:'capability',name:d.name,input:{},capability:d.name,requiredInput:required,needsInput};if(!d.sideEffects&&!needsInput)return {...base,mode:'run',safe:true,requiresConfirmation:false};if(!d.sideEffects)return {...base,mode:'inspect',safe:false,requiresConfirmation:false};return {...base,mode:'review',safe:false,requiresConfirmation:true}}
export function suggestBuildIntents(model,{limit=20}={}){const queries=['authentication','dashboard','team collaboration','file upload','notifications','search','REST API','booking','payments','production dist','artifact inspection','backup','monitoring','tests','security hardening','mobile navigation','analytics','realtime websocket','background jobs','email'];return queries.map(q=>planGuideFromIntent(model,q,{maxCapabilities:3})).map(x=>({...x,score:(100-x.progress.percent)+(x.confidence*30)})).sort((a,b)=>b.score-a.score).slice(0,limit)}
