const byName=xs=>new Map((xs||[]).map(x=>[x.name,x]));
export function diffSchemas(before,after,{renameHints={tables:{},columns:{}}}={}){
  const ops=[],a=byName(before?.tables),b=byName(after?.tables),tableRenames=new Map(Object.entries(renameHints.tables||{}));
  const consumedOld=new Set(),consumedNew=new Set();
  for(const [from,to] of tableRenames){if(a.has(from)&&b.has(to)){ops.push({kind:'renameTable',from,to});consumedOld.add(from);consumedNew.add(to);diffTable(a.get(from),b.get(to),to,ops,renameHints.columns?.[from]||renameHints.columns?.[to]||{})}}
  for(const [name,t] of b)if(!a.has(name)&&!consumedNew.has(name))ops.push({kind:'createTable',table:t});
  for(const [name,t] of a)if(!b.has(name)&&!consumedOld.has(name))ops.push({kind:'dropTable',table:t,dangerous:true});
  for(const [name,next] of b){if(consumedNew.has(name))continue;const prev=a.get(name);if(prev)diffTable(prev,next,name,ops,renameHints.columns?.[name]||{})}
  return {operations:ops,dangerous:ops.filter(x=>x.dangerous),safe:ops.filter(x=>!x.dangerous),summary:summarize(ops)};
}
function diffTable(prev,next,name,ops,columnHints){
  const pc=byName(prev.columns),nc=byName(next.columns),renames=new Map(Object.entries(columnHints||{})),oldUsed=new Set(),newUsed=new Set();
  for(const [from,to] of renames){if(pc.has(from)&&nc.has(to)){ops.push({kind:'renameColumn',table:name,from,to,before:pc.get(from),after:nc.get(to)});oldUsed.add(from);newUsed.add(to);const old=pc.get(from),col=nc.get(to);if(JSON.stringify(normalize(old))!==JSON.stringify(normalize(col)))ops.push({kind:'alterColumn',table:name,before:{...old,name:to},after:col,dangerous:isNarrowing(old,col)})}}
  for(const [c,col] of nc)if(!pc.has(c)&&!newUsed.has(c))ops.push({kind:'addColumn',table:name,column:col,dangerous:!col.nullable&&col.default==null});
  for(const [c,col] of pc)if(!nc.has(c)&&!oldUsed.has(c))ops.push({kind:'dropColumn',table:name,column:col,dangerous:true});
  for(const [c,col] of nc){if(newUsed.has(c))continue;const old=pc.get(c);if(old&&JSON.stringify(normalize(old))!==JSON.stringify(normalize(col)))ops.push({kind:'alterColumn',table:name,before:old,after:col,dangerous:isNarrowing(old,col)})}
  diffNamed('index',prev.indexes,next.indexes,name,ops);diffNamed('constraint',prev.constraints,next.constraints,name,ops);
}
function diffNamed(kind,before,after,table,ops){const a=byName(before),b=byName(after);for(const [name,value] of b)if(!a.has(name))ops.push({kind:`add${cap(kind)}`,table,[kind]:value});for(const [name,value] of a)if(!b.has(name))ops.push({kind:`drop${cap(kind)}`,table,[kind]:value,dangerous:kind==='constraint'});for(const [name,value] of b){const old=a.get(name);if(old&&JSON.stringify(old)!==JSON.stringify(value)){ops.push({kind:`drop${cap(kind)}`,table,[kind]:old,dangerous:kind==='constraint'});ops.push({kind:`add${cap(kind)}`,table,[kind]:value})}}}
const cap=s=>s[0].toUpperCase()+s.slice(1);
const normalize=x=>({type:String(x.type||'').toUpperCase(),nullable:Boolean(x.nullable),default:x.default??null,unique:Boolean(x.unique),primary:Boolean(x.primary),length:x.length??null,precision:x.precision??null,scale:x.scale??null});
const ranks={SMALLINT:1,INTEGER:2,INT:2,BIGINT:3,REAL:3,FLOAT:3,DOUBLE:4,DECIMAL:5,NUMERIC:5,TEXT:10};
const isNarrowing=(a,b)=>Boolean(a.nullable&&!b.nullable)||(String(a.type).toUpperCase()!==String(b.type).toUpperCase()&&((ranks[String(b.type).toUpperCase()]??0)<(ranks[String(a.type).toUpperCase()]??0)))||(a.length&&b.length&&b.length<a.length)||(a.precision&&b.precision&&b.precision<a.precision);
function summarize(ops){const counts={};for(const op of ops)counts[op.kind]=(counts[op.kind]||0)+1;return {total:ops.length,dangerous:ops.filter(x=>x.dangerous).length,counts}}
