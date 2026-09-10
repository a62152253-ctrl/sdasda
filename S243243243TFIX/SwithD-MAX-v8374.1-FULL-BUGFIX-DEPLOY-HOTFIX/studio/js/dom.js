import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/dom.js',{area:'ide',capabilities:['diagnostics','v3200-contract']});
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const fmtMs=n=>`${Math.max(0,Number(n)||0).toFixed((Number(n)||0)<10?1:0)} ms`;
export const basename=p=>String(p||'').replaceAll('\\','/').split('/').pop()||'';
export const dirname=p=>{const a=String(p||'').replaceAll('\\','/').split('/');a.pop();return a.join('/')};
export const ext=p=>(basename(p).split('.').pop()||'').toLowerCase();
export const fileGlyph=p=>({swith:'S',nova:'N',js:'JS',cjs:'JS',json:'{}',md:'M',css:'#',html:'<>',cmd:'>',bat:'>'}[ext(p)]||'·');
export const debounce=(fn,ms=250)=>{let t;return(...args)=>{clearTimeout(t);t=setTimeout(()=>fn(...args),ms)}};
export function toast(message,kind=''){
  const el=$('#toast');if(!el)return;el.textContent=message;el.className=`toast ${kind} show`;clearTimeout(toast._t);toast._t=setTimeout(()=>el.className='toast',2300);
}
