import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/format.js',area:'cli',role:'format',version:'3200.0.0',capabilities:['ansi','tables','json-safe']});

const ANSI=Object.freeze({reset:'\x1b[0m',dim:'\x1b[2m',bold:'\x1b[1m',green:'\x1b[32m',yellow:'\x1b[33m',red:'\x1b[31m',cyan:'\x1b[36m'});
const useColor=()=>Boolean(process.stdout.isTTY&&!process.env.NO_COLOR&&process.env.TERM!=='dumb');
export function color(name,text){return useColor()&&ANSI[name]?`${ANSI[name]}${text}${ANSI.reset}`:String(text)}
export function ok(text){return `${color('green','✓')} ${text}`}
export function warn(text){return `${color('yellow','!')} ${text}`}
export function fail(text){return `${color('red','✗')} ${text}`}
export function heading(text){return color('bold',text)}
export function dim(text){return color('dim',text)}
export function json(value,space=2){try{return JSON.stringify(value,null,space)}catch{return JSON.stringify({error:'Value is not JSON serializable'})}}
export function columns(rows,{gap=2}={}){
  if(!rows?.length)return '';
  const widths=[];for(const row of rows)row.forEach((cell,i)=>widths[i]=Math.max(widths[i]||0,String(cell??'').length));
  return rows.map(row=>row.map((cell,i)=>i===row.length-1?String(cell??''):String(cell??'').padEnd(widths[i]+gap)).join('')).join('\n');
}
export function table(objects,fields){
  const rows=[fields.map(f=>f.label||f.key),...objects.map(x=>fields.map(f=>f.format?f.format(x[f.key],x):x[f.key]??''))];return columns(rows);
}
export function printResult(payload,{jsonMode=false}={}){if(jsonMode){console.log(json(payload));return}for(const line of payload?.lines||[])console.log(line)}
export function printDiagnostics(diagnostics=[]){for(const x of diagnostics){if(!x)continue;const level=String(x.level||'error').toUpperCase(),code=x.code?` ${x.code}`:'',span=x.span?` ${x.span.file||''}:${x.span.line||1}:${x.span.column||1}`:'',hint=x.hint?`\n  hint: ${x.hint}`:'';const custom=typeof x.toString==='function'&&x.toString!==Object.prototype.toString?x.toString():null;console.log(custom||`${level}${code}${span} ${x.message||String(x)}${hint}`)}}
