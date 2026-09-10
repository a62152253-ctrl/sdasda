import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'architecture/planner.js',area:'architecture',role:'planner',version:'3200.0.0'});
const flatten=(nodes,out=[])=>{for(const n of nodes||[]){out.push(n);flatten(n.body,out);flatten(n.alternate,out);flatten(n.catchBody,out)}return out};
const unquote=s=>String(s??'').replace(/^['"]|['"]$/g,'');
const numberValue=v=>{const s=unquote(v).toLowerCase().replaceAll('_','');const m=s.match(/^([0-9]+(?:\.[0-9]+)?)(k|m|b)?$/);if(!m)return Number(s)||0;const mul={k:1e3,m:1e6,b:1e9}[m[2]]||1;return Math.round(Number(m[1])*mul)};
const hasRaw=(nodes,re)=>nodes.some(n=>re.test(String(n.raw||n.head?.join(' ')||'')));
export function planArchitecture(ir,{defaultUsers=1000}={}){
  const nodes=flatten(ir?.body||[]);let users=defaultUsers;
  for(const n of nodes){if(n.op==='command'&&['users','capacity','expectedUsers','scaleUsers'].includes(n.command)){const vals=(n.args||[]).map(numberValue).filter(Boolean);if(vals.length)users=Math.max(users,...vals)}const h=n.head||[];if(['production','dist','infra'].includes(h[0])){const i=h.findIndex(x=>x==='users');if(i>=0&&h[i+1])users=Math.max(users,numberValue(h[i+1]))}}
  const tier=users>=10_000_000?'planet':users>=1_000_000?'massive':users>=100_000?'large':users>=10_000?'growth':'small';
  const presets={
    small:{apiMin:1,apiMax:4,workersMin:1,workersMax:4,dbPool:20,readReplicas:0,regions:1,cache:'memory-or-redis',queue:'local-or-durable'},
    growth:{apiMin:2,apiMax:12,workersMin:2,workersMax:12,dbPool:60,readReplicas:1,regions:1,cache:'redis',queue:'durable'},
    large:{apiMin:4,apiMax:40,workersMin:4,workersMax:40,dbPool:160,readReplicas:2,regions:1,cache:'redis-cluster',queue:'durable-partitioned'},
    massive:{apiMin:8,apiMax:120,workersMin:8,workersMax:120,dbPool:400,readReplicas:3,regions:2,cache:'redis-cluster',queue:'durable-partitioned'},
    planet:{apiMin:16,apiMax:300,workersMin:16,workersMax:300,dbPool:800,readReplicas:5,regions:3,cache:'distributed-multi-region',queue:'durable-partitioned-multi-region'}
  };
  const p={...presets[tier]};
  const features={
    multiTenant:hasRaw(nodes,/\bmultiTenant\b|\btenant\./i),cache:hasRaw(nodes,/\bcache\b|cache\./i),queue:hasRaw(nodes,/\bqueue\b|queue\./i),workers:hasRaw(nodes,/\bworker\b|worker\./i),realtime:hasRaw(nodes,/\bsocket\b|websocket\.|realtime\./i),outbox:hasRaw(nodes,/\boutbox\b|outbox\./i),saga:hasRaw(nodes,/\bsaga\b|saga\./i),sharding:hasRaw(nodes,/\bshard\b|shard\./i),replicas:hasRaw(nodes,/\breplica\b|replica\.|readReplicas/i),idempotency:hasRaw(nodes,/idempotenc/i),observability:hasRaw(nodes,/observability|metric\.|trace\.|log\./i),multiRegion:hasRaw(nodes,/multiRegion|region\.|residency/i)
  };
  const recommendations=[];
  if(users>=100_000&&!features.cache)recommendations.push('Add a distributed cache for high-read paths after profiling.');
  if(users>=100_000&&!features.queue)recommendations.push('Move slow/non-critical work to durable queues and workers.');
  if(users>=1_000_000&&!features.idempotency)recommendations.push('Use idempotency keys on externally retried write operations.');
  if(users>=1_000_000&&!features.outbox)recommendations.push('Use an outbox/event-delivery pattern for reliable DB -> event publication.');
  if(users>=1_000_000&&!features.replicas)recommendations.push('Plan read replicas or a distributed database adapter for read-heavy traffic.');
  if(users>=10_000_000&&!features.multiRegion)recommendations.push('Define residency/failover strategy before multi-region rollout.');
  return {version:1,expectedUsers:users,tier,...p,features,defaults:{statelessApi:true,gracefulShutdown:true,healthChecks:true,requestIds:true,rateLimits:true,secureHeaders:true,structuredLogs:true,metrics:true,tracing:true,backpressure:true},recommendations,disclaimer:'Capacity is an architecture plan, not a load-test guarantee. Validate with production-like load tests and provider-specific adapters.'};
}
