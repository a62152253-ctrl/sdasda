import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/utils.js',area:'targets',role:'utils',version:'3200.0.0'});
import path from 'node:path';
export const safeName=s=>String(s||'app').normalize('NFKD').replace(/[^A-Za-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').toLowerCase()||'app';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const safeRelativePath=value=>{const normalized=path.posix.normalize(String(value||'').replaceAll('\\','/')).replace(/^\/+/, '');if(!normalized||normalized==='.'||normalized.startsWith('../')||normalized.includes('/../'))throw new Error(`Unsafe generated path '${value}'`);return normalized};
export const textFile=value=>typeof value==='string'?value:`${JSON.stringify(value,null,2)}\n`;
