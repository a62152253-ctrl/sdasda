import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/strings.js',area:'stdlib',role:'strings',version:'3200.0.0'});
const S=v=>String(v??'');
export const strings={
  lower:s=>S(s).toLowerCase(),upper:s=>S(s).toUpperCase(),trim:s=>S(s).trim(),trimStart:s=>S(s).trimStart(),trimEnd:s=>S(s).trimEnd(),
  contains:(s,x)=>S(s).includes(S(x)),startsWith:(s,x)=>S(s).startsWith(S(x)),endsWith:(s,x)=>S(s).endsWith(S(x)),
  capitalize:s=>{s=S(s);return s?`${s[0].toUpperCase()}${s.slice(1)}`:s},title:s=>S(s).replace(/\b\p{L}/gu,c=>c.toUpperCase()),
  length:s=>[...S(s)].length,charAt:(s,i)=>[...S(s)][i]??'',slice:(s,a,b)=>S(s).slice(a,b),substring:(s,a,b)=>S(s).substring(a,b),
  split:(s,sep,limit)=>S(s).split(sep,limit),join:(items,sep='')=>Array.from(items??[]).join(sep),repeat:(s,n)=>S(s).repeat(Math.max(0,n|0)),
  replace:(s,a,b)=>S(s).replace(a,b),replaceAll:(s,a,b)=>S(s).replaceAll(a,b),remove:(s,x)=>S(s).replaceAll(S(x),''),
  indexOf:(s,x)=>S(s).indexOf(S(x)),lastIndexOf:(s,x)=>S(s).lastIndexOf(S(x)),reverse:s=>[...S(s)].reverse().join(''),
  words:s=>S(s).trim().split(/\s+/).filter(Boolean),isBlank:s=>/^\s*$/.test(S(s)),isNumeric:s=>/^[-+]?\d+(?:\.\d+)?$/.test(S(s).trim()),
  normalize:(s,form='NFC')=>S(s).normalize(form),casefold:s=>S(s).normalize('NFKC').toLocaleLowerCase(),
  padStart:(s,n,p=' ')=>S(s).padStart(n,p),padEnd:(s,n,p=' ')=>S(s).padEnd(n,p),truncate:(s,n,suffix='…')=>{s=S(s);return s.length<=n?s:s.slice(0,Math.max(0,n-suffix.length))+suffix},
  slug:s=>S(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,''),camel:s=>S(s).trim().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((x,i)=>i?x[0]?.toUpperCase()+x.slice(1).toLowerCase():x.toLowerCase()).join(''),snake:s=>S(s).trim().replace(/([a-z0-9])([A-Z])/g,'$1_$2').replace(/[^\p{L}\p{N}]+/gu,'_').replace(/^_+|_+$/g,'').toLowerCase(),kebab:s=>strings.slug(S(s).replace(/([a-z0-9])([A-Z])/g,'$1-$2')),lines:s=>S(s).replace(/\r\n?/g,'\n').split('\n'),dedent:s=>{const lines=S(s).replace(/\r\n?/g,'\n').split('\n'),indents=lines.filter(x=>x.trim()).map(x=>x.match(/^\s*/)[0].length),n=indents.length?Math.min(...indents):0;return lines.map(x=>x.slice(n)).join('\n')},
  escapeHtml:s=>S(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  unescapeHtml:s=>S(s).replace(/&(amp|lt|gt|quot|#39);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"}[m])),
  stripHtml:s=>S(s).replace(/<[^>]*>/g,''),
  toJson:v=>JSON.stringify(v),parseJson:(s,fallback=null)=>{try{return JSON.parse(S(s))}catch{return fallback}},
  isEmail:s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(S(s)),
  format:(template,values={})=>S(template).replace(/\{([A-Za-z0-9_.-]+)\}/g,(_,k)=>{const v=k.split('.').reduce((o,p)=>o?.[p],values);return v==null?'':S(v)}),
  compare:(a,b,locale=undefined,options={})=>S(a).localeCompare(S(b),locale,options)
};
