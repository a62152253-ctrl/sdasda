import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/server/rpc.js',area:'targets',role:'rpc',version:'3200.0.0'});
import {collect} from '../../ir/query.js';
const has=(f,command,arg=null)=>(f.body||[]).some(x=>x.op==='command'&&x.command===command&&(arg===null||(x.args||[]).includes(arg)));
export function rpcManifest(ir){return collect(ir,'function').filter(f=>f.server).map(f=>({
  name:f.name,params:f.params||[],returnType:f.returnType||null,async:f.async!==false,transport:'SwithRPC/1',
  auth:has(f,'require','auth'),guest:has(f,'require','guest'),idempotent:has(f,'idempotent')||/^(create|update|delete|pay|charge|refund|issue|send|upload|archive|restore)/i.test(f.name||''),
  timeoutMs:extractNumber(f,'timeout',30_000),rateLimit:extractRule(f,'rateLimit'),transactional:has(f,'transaction')
}))}
function extractNumber(f,command,fallback){const x=(f.body||[]).find(x=>x.op==='command'&&x.command===command);if(!x)return fallback;const n=Number((x.args||[]).find(a=>/^\d+$/.test(String(a))));return Number.isFinite(n)?n:fallback}
function extractRule(f,command){const x=(f.body||[]).find(x=>x.op==='command'&&x.command===command);return x?{raw:x.raw,args:x.args}:null}
