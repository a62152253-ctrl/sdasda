import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/diagnostics.js',area:'program',role:'context-intelligence',version:'4000.0.0'});
import {validateWorkflowSemantic} from './workflow-intelligence.js';
import {validateVisual} from './visual.js';

const issue=(category,severity,code,message,extra={})=>({category,severity,code,message,...extra});
export function analyzeProgram(model,{environment={}}={}){
  const out=[];
  for(const d of model.diagnostics||[])out.push(issue(d.level==='error'?'Syntax Error':'Type Error',d.level||'error',d.code||'COMPILER',d.message,{span:d.span,source:'compiler'}));
  const pageNames=new Set(model.pages.map(p=>p.name)),routes=new Set();for(const p of model.pages){if(routes.has(p.route))out.push(issue('Architecture Warning','error','ROUTE_DUPLICATE',`Route '${p.route}' is declared more than once`,{page:p.name}));routes.add(p.route);const readsUser=p.commands.some(c=>/user\s+current|session\s+current|auth\.user|currentUser/i.test(`${c.command} ${c.args.join(' ')}`)),requiresAuth=p.commands.some(c=>/auth\s+require|require\s+auth/i.test(`${c.command} ${c.args.join(' ')}`));if(readsUser&&!requiresAuth)out.push(issue('Security Problem','warning','AUTH_PUBLIC_USER',`${p.name} reads the current user but does not require authentication`,{page:p.name,fix:{kind:'insert-command',page:p.name,command:'auth require'},knowledge:'auth.require'}))}
  const modelNames=new Set(model.models.map(x=>x.name));for(const m of model.models){for(const f of m.fields){if(/Id\b/.test(f.name)&&!/index/.test(f.definition))out.push(issue('Performance Problem','info','DB_FOREIGN_KEY_INDEX',`${m.name}.${f.name} looks like a relation key but is not indexed`,{model:m.name,field:f.name,knowledge:'database.index'}))}}
  for(const w of model.workflows)out.push(...validateWorkflowSemantic(w,model).map(x=>({...x,workflow:w.name,source:'workflow'})));
  for(const v of model.visuals)out.push(...validateVisual(v).map(x=>({...x,visual:v.name,source:'visual'})));
  for(const w of model.workflows)for(const e of w.edges||[])if(e.to&&!w.nodes.some(n=>n.id===e.to)&&!pageNames.has(e.to))out.push(issue('Broken Flow','error','FLOW_TARGET_UNKNOWN',`Workflow '${w.name}' points to '${e.to}', which is neither a node nor a page`,{workflow:w.name,edge:e.id}));
  if(environment.production&&environment.missing?.length)for(const key of environment.missing)out.push(issue('Missing Dependency','error','ENV_MISSING',`Production environment is missing ${key}`,{key,source:'environment'}));
  const seen=new Set();return out.filter(x=>{const k=`${x.code}|${x.message}|${x.page||''}|${x.workflow||''}`;if(seen.has(k))return false;seen.add(k);return true})
}

export function groupProblems(items){const groups={};for(const i of items||[]){const k=i.category||'Problem';(groups[k]??=[]).push(i)}return groups}
export function healthScore(items){let score=100;for(const x of items||[])score-=x.severity==='error'?15:x.severity==='warning'?6:2;return Math.max(0,Math.min(100,score))}
