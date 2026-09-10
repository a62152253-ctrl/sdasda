import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/server/codegen.js',area:'targets',role:'codegen',version:'3200.0.0'});
const rootMap={MainDB:'ctx.db?.MainDB',auth:'ctx.auth',request:'ctx.request',response:'ctx.response',env:'ctx.env',cache:'ctx.cache',queue:'ctx.queue',events:'ctx.events',log:'ctx.log',metric:'ctx.metrics',trace:'ctx.tracer',now:'ctx.now'};
export function emitExpression(e){if(!e)return 'undefined';switch(e.kind){
  case'Literal':return JSON.stringify(e.value);
  case'Identifier':{if(rootMap[e.name])return rootMap[e.name];const n=safe(e.name);return `(typeof ${n}!=='undefined'?${n}:ctx.scope?.[${JSON.stringify(e.name)}])`}
  case'Member':return `${emitExpression(e.object)}?.${safe(e.property)}`;
  case'Call':return emitCall(e);
  case'Binary':return `(${emitExpression(e.left)} ${mapOp(e.op)} ${emitExpression(e.right)})`;
  case'Unary':return e.op==='await'?`await ${emitExpression(e.value)}`:`(${e.op==='not'?'!':e.op}${emitExpression(e.value)})`;
  case'Expr':if(e.form==='array')return `[${(e.items||[]).map(emitExpression).join(', ')}]`;if(e.form==='object')return `{${(e.entries||[]).map(x=>`${JSON.stringify(x.key)}:${emitExpression(x.value)}`).join(',')}}`;return 'undefined';
  default:return 'undefined'
}}
function emitCall(e){const callee=e.callee,args=e.args||[];if(callee?.kind==='Member'){
  const method=callee.property,base=emitExpression(callee.object);
  if(['where','orWhere','having'].includes(method)&&args[0]?.kind==='Binary'&&args[0].left?.kind==='Identifier'){const b=args[0];return `${base}?.${safe(method)}(${JSON.stringify(b.left.name)}, ${JSON.stringify(b.op)}, ${emitExpression(b.right)})`}
  if(['sort','orderBy'].includes(method)&&args[0]?.kind==='Identifier'){const dir=args[1]?.kind==='Identifier'?JSON.stringify(args[1].name):args[1]?emitExpression(args[1]):`'asc'`;return `${base}?.${safe(method)}(${JSON.stringify(args[0].name)}, ${dir})`}
  if(['select','include','groupBy','distinct','pluck'].includes(method)){return `${base}?.${safe(method)}(${args.map(a=>a?.kind==='Identifier'?JSON.stringify(a.name):emitExpression(a)).join(', ')})`}
  if(['whereIn','whereNotIn'].includes(method)&&args[0]?.kind==='Identifier'){return `${base}?.${safe(method)}(${JSON.stringify(args[0].name)}, ${emitExpression(args[1])})`}
  return `${base}?.${safe(method)}(${args.map(emitExpression).join(', ')})`
}
return `${emitExpression(callee)}(${args.map(emitExpression).join(', ')})`}
export function emitFunction(f){
  const params=(f.params||[]).map(x=>safe(x.name));
  const declared=new Set(params),assigned=new Set();
  collectLocals(f.body||[],declared,assigned);
  const implicit=[...assigned].filter(x=>!declared.has(x));
  const prelude=implicit.length?`  let ${implicit.map(safe).join(', ')};\n`:'';
  return `export async function ${safe(f.name)}(ctx${params.length?`, ${params.join(', ')}`:''}) {\n${prelude}${emitStatements(f.body||[],1)}\n}`
}
function collectLocals(nodes,declared,assigned){for(const n of nodes||[]){
  if((n.op==='let'||n.op==='const')&&n.name)declared.add(String(n.name));
  if(n.op==='assign'&&n.target?.kind==='Identifier')assigned.add(String(n.target.name));
  if(n.op==='foreach'&&n.item)declared.add(String(n.item));
  if(n.op==='try'&&n.catchName)declared.add(String(n.catchName));
  if(n.body)collectLocals(n.body,declared,assigned);
  if(n.alternate)collectLocals(n.alternate,declared,assigned);
  if(n.catchBody)collectLocals(n.catchBody,declared,assigned);
}}
function emitAssignmentTarget(e){if(!e)return 'undefined';if(e.kind==='Identifier')return safe(e.name);if(e.kind==='Member')return `${emitAssignmentBase(e.object)}.${safe(e.property)}`;return emitExpression(e)}
function emitAssignmentBase(e){if(e?.kind==='Identifier'){if(rootMap[e.name])return rootMap[e.name].replaceAll('?.','.');return safe(e.name)}if(e?.kind==='Member')return `${emitAssignmentBase(e.object)}.${safe(e.property)}`;return emitExpression(e).replaceAll('?.','.')}

export function emitStatements(nodes,depth){const pad='  '.repeat(depth),out=[];for(const n of nodes||[]){switch(n.op){case'let':out.push(`${pad}let ${safe(n.name)} = ${emitExpression(n.value)};`);break;case'const':out.push(`${pad}const ${safe(n.name)} = ${emitExpression(n.value)};`);break;case'assign':out.push(`${pad}${emitAssignmentTarget(n.target)} = ${emitExpression(n.value)};`);break;case'expression':out.push(`${pad}await (${emitExpression(n.value)});`);break;case'return':out.push(`${pad}return ${emitExpression(n.value)};`);break;case'throw':out.push(`${pad}throw ${emitExpression(n.value)};`);break;case'if':out.push(`${pad}if (${emitExpression(n.test)}) {\n${emitStatements(n.body||[],depth+1)}\n${pad}}${n.alternate?.length?` else {\n${emitStatements(n.alternate,depth+1)}\n${pad}}`:''}`);break;case'while':out.push(`${pad}while (${emitExpression(n.test)}) {\n${emitStatements(n.body||[],depth+1)}\n${pad}}`);break;case'foreach':out.push(`${pad}for (const ${safe(n.item)} of ${emitExpression(n.iterable)}) {\n${emitStatements(n.body||[],depth+1)}\n${pad}}`);break;case'try':out.push(`${pad}try {\n${emitStatements(n.body||[],depth+1)}\n${pad}} catch (${safe(n.catchName||'error')}) {\n${emitStatements(n.catchBody||[],depth+1)}\n${pad}}`);break;case'command':out.push(`${pad}${emitGeneric(n)}`);break;default:out.push(`${pad}// SwithIR ${n.op} handled by runtime/adapter.`)}}return out.join('\n')}
function emitGeneric(n){const a=n.args||[];if(n.command==='require'&&a[0]==='auth')return `ctx.auth?.require?.();`;if(n.command==='require'&&a[0]==='guest')return `ctx.auth?.requireGuest?.();`;if(n.command==='require'&&a[0]==='role')return `ctx.auth?.requireRole?.(${JSON.stringify(a[1]||'')});`;if(n.command==='validate')return `ctx.validate?.(${safe(a[0]||'input')});`;if(n.command==='idempotent'||n.command==='idempotency')return `// idempotency policy: ${(a||[]).join(' ')||'enabled'}`;if(n.command==='audit')return `ctx.log?.info?.('audit', ${JSON.stringify((a||[]).join(' '))});`;return `// ${String(n.raw||[n.command,...a].join(' ')).replaceAll('*/','* /')}`}
const mapOp=op=>({'and':'&&','or':'||'}[op]||op);
const safe=s=>String(s||'_').replace(/[^A-Za-z0-9_$]/g,'_').replace(/^[0-9]/,'_$&');
