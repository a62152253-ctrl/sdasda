import {registerStudioModule} from '../studio-registry.js';
registerStudioModule('js/surfaces/shared.js',{area:'ide',capabilities:['program-surfaces'],version:'4000.0.0'});
import {esc,toast} from '../dom.js';
export {esc,toast};
export const qs=(root,s)=>root?.querySelector(s)||null;
export const qsa=(root,s)=>[...(root?.querySelectorAll(s)||[])];
export const button=(label,cls='surface-button')=>`<button class="${cls}">${esc(label)}</button>`;
export const empty=(icon,title,text,actions='')=>`<div class="surface-empty"><div class="surface-empty-icon">${esc(icon)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${actions?`<div class="surface-empty-actions">${actions}</div>`:''}</div>`;
export const badge=(text,tone='neutral')=>`<span class="surface-badge ${tone}">${esc(text)}</span>`;
export const field=(label,value='',name='')=>`<label class="surface-field"><span>${esc(label)}</span><input ${name?`name="${esc(name)}"`:''} value="${esc(value)}"></label>`;
export const safeJson=v=>{try{return JSON.stringify(v,null,2)}catch{return String(v)}};
export const problemTone=p=>p?.severity==='error'?'bad':p?.severity==='warning'?'warn':'info';
export const human=s=>String(s||'').replace(/[._-]+/g,' ').replace(/\b\w/g,m=>m.toUpperCase());
export const formDataObject=form=>Object.fromEntries(new FormData(form).entries());
export function reconcileConflict(error,_onReload){const code=error?.code||error?.data?.error;if(code==='SWITH_SYNC_CONFLICT'||code==='SYNC_CONFLICT'){toast('Project changed. Swith blocked the write; choose Review, Reload or Cancel.','bad');return true}return false}
