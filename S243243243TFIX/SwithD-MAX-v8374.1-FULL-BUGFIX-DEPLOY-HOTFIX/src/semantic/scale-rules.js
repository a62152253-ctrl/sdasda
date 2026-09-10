import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'semantic/scale-rules.js',area:'semantic',role:'scale-rules',version:'3200.0.0'});
import {K} from '../ast/kinds.js';
import {warn} from '../core/diagnostic.js';
const walk=(n,fn,parent=null)=>{if(!n||typeof n!=='object')return;fn(n,parent);for(const v of Object.values(n)){if(Array.isArray(v))for(const x of v)if(x&&typeof x==='object'&&x.kind)walk(x,fn,n)}};
const num=v=>{const s=String(v??'').toLowerCase().replaceAll('_','');const m=s.match(/^([0-9]+(?:\.[0-9]+)?)(k|m|b)?$/);if(!m)return Number(s)||0;return Number(m[1])*({k:1e3,m:1e6,b:1e9}[m[2]]||1)};
const generic=(n,name)=>n.kind===K.GENERIC&&n.command===name;
export function runScaleRules(ast){const ds=[];let users=0,hasMultiTenant=false,hasCache=false,hasQueue=false,hasObservability=false;const queues=[],workers=[],sockets=[],mutations=[];
  walk(ast,(n)=>{if(generic(n,'capacity')&&n.args?.[0]==='users')users=Math.max(users,num(n.args[1]));if(generic(n,'users'))users=Math.max(users,num(n.args?.[0]));if(generic(n,'multiTenant'))hasMultiTenant=true;if(n.kind===K.BLOCK&&n.head?.[0]==='cache')hasCache=true;if(n.kind===K.BLOCK&&n.head?.[0]==='queue'){hasQueue=true;queues.push(n)}if(n.kind===K.BLOCK&&n.head?.[0]==='worker')workers.push(n);if(n.kind===K.BLOCK&&['socket','websocket'].includes(n.head?.[0]))sockets.push(n);if(generic(n,'observability'))hasObservability=true;if(n.kind===K.FUNCTION&&n.server&&/^(create|update|delete|remove|add|pay|charge|refund|issue|send|upload|archive|restore|change|set)/i.test(n.name||''))mutations.push(n)});
  if(users<1_000_000)return ds;
  if(!hasCache)ds.push(warn(`Capacity target is ${Math.round(users).toLocaleString()} users but no explicit cache policy is declared. Profile first, then declare cache for hot reads.`,null,'SWITH401'));
  if(!hasQueue)ds.push(warn(`Capacity target is ${Math.round(users).toLocaleString()} users but no durable queue is declared for background work.`,null,'SWITH402'));
  if(!hasObservability)ds.push(warn('Million-user capacity target should declare observability/metrics/tracing so saturation and failures are measurable.',null,'SWITH403'));
  if(!hasMultiTenant)ds.push(warn('Large SaaS target has no explicit multiTenant policy. Declare it when tenant isolation is part of the product model.',null,'SWITH404'));
  for(const f of mutations){const idem=(f.body||[]).some(x=>generic(x,'idempotent')||generic(x,'idempotency'));if(!idem)ds.push(warn(`Mutating server function '${f.name}' has no idempotency declaration. Retries at scale can duplicate writes.`,f.span,'SWITH405'))}
  for(const q of queues){const retry=(q.body||[]).some(x=>generic(x,'retries')),dlq=(q.body||[]).some(x=>generic(x,'deadLetter'));if(!retry)ds.push(warn(`Queue '${q.name||q.head?.[1]||'queue'}' has no retries policy.`,q.span,'SWITH406'));if(!dlq)ds.push(warn(`Queue '${q.name||q.head?.[1]||'queue'}' has no dead-letter policy.`,q.span,'SWITH407'))}
  for(const w of workers){if(!(w.body||[]).some(x=>generic(x,'concurrency')))ds.push(warn(`Worker '${w.name||w.head?.[1]||'worker'}' has no explicit concurrency/backpressure limit.`,w.span,'SWITH408'))}
  for(const s of sockets){const auth=(s.body||[]).some(x=>generic(x,'auth')&&x.args?.includes('required'))||(s.body||[]).some(x=>generic(x,'require')&&x.args?.includes('auth'));if(!auth)ds.push(warn(`Realtime socket '${s.name||s.head?.[1]||'socket'}' has no explicit auth requirement.`,s.span,'SWITH409'))}
  return ds;
}
