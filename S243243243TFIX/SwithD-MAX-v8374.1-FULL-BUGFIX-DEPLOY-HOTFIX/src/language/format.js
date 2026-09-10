import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'language/format.js',area:'language',role:'format',version:'3200.0.0'});
function scanCode(line){
  let quote=null,escaped=false,commentAt=-1;const mask=[];
  for(let i=0;i<line.length;i++){
    const c=line[i],n=line[i+1];
    if(quote){mask.push(' ');if(!escaped&&c===quote)quote=null;escaped=!escaped&&c==='\\';if(c!=='\\')escaped=false;continue}
    if(c==='"'||c==="'"||c==='`'){quote=c;mask.push(' ');continue}
    if(c==='/'&&n==='/'){commentAt=i;break}
    mask.push(c);
  }
  const code=commentAt>=0?line.slice(0,commentAt):line,comment=commentAt>=0?line.slice(commentAt):'';
  return {code,comment,structural:mask.join('')};
}
function normalizeCode(code){
  let out='',quote=null,escaped=false;
  for(let i=0;i<code.length;i++){
    const c=code[i];
    if(quote){out+=c;if(!escaped&&c===quote)quote=null;escaped=!escaped&&c==='\\';if(c!=='\\')escaped=false;continue}
    if(c==='"'||c==="'"||c==='`'){quote=c;out+=c;continue}
    if(c==='-'&&code[i+1]==='>'){out=out.trimEnd()+' -> ';i++;while(code[i+1]===' ')i++;continue}
    if(c===','){out=out.trimEnd()+', ';while(code[i+1]===' ')i++;continue}
    out+=c;
  }
  out=out.trim();
  out=out.replace(/(\S)\s*\{$/,'$1 {');
  return out;
}
export function formatSwith(source){
  const lines=String(source??'').replace(/\r\n?/g,'\n').split('\n');let depth=0;const out=[];
  for(const raw of lines){
    const trimmed=raw.trim();if(!trimmed){if(out.length&&out.at(-1)!=='')out.push('');continue}
    const {code,comment}=scanCode(trimmed),normalized=normalizeCode(code),structure=scanCode(normalized).structural;
    const leading=(structure.trimStart().match(/^}+/)?.[0].length)||0,renderDepth=Math.max(0,depth-leading);
    const content=[normalized,comment.trim()].filter(Boolean).join(normalized&&comment?' ':'');out.push(`${'  '.repeat(renderDepth)}${content}`.trimEnd());
    const opens=(structure.match(/\{/g)||[]).length,closes=(structure.match(/\}/g)||[]).length;depth=Math.max(0,depth+opens-closes);
  }
  while(out.length&&out.at(-1)==='')out.pop();return out.join('\n')+'\n';
}
