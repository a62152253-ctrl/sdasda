import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/language-client.js',{area:'ide',capabilities:['lazy-language-index','autocomplete-cache','v5000-contract']});
import {api} from './api.js';

const cache=new Map(), entries=new Map();
let seq=0;
const key=(q,{category='',kind='',limit=80}={})=>`${String(q||'').toLowerCase()}|${category||''}|${kind||''}|${limit}`;
export function seedLanguageCache(language){
  for(const item of language?.bootstrapCommands||language?.coreCommands||[]){if(item?.label)entries.set(item.label,item)}
  for(const item of language?.extensionCommands||[]){if(item?.label)entries.set(item.label,item)}
}
export function cachedLanguageEntries(){return [...entries.values()]}
export function cachedLanguageEntry(label){return entries.get(String(label))||null}
export async function searchLanguageRemote(q='',options={}){
  const k=key(q,options);if(cache.has(k))return cache.get(k);
  const params=new URLSearchParams({q:String(q||''),limit:String(options.limit||80)});if(options.category)params.set('category',options.category);if(options.kind)params.set('kind',options.kind);
  const requestId=++seq,promise=api(`/__swith/language/search?${params}`).then(r=>{for(const item of r.items||[])if(item?.label)entries.set(item.label,item);return {...r,requestId}}).catch(e=>{cache.delete(k);throw e});
  cache.set(k,promise);return promise;
}
export async function languageEntryRemote(label){const id=String(label||'');if(entries.has(id))return entries.get(id);const r=await api(`/__swith/language/entry/${encodeURIComponent(id)}`);if(r.entry)entries.set(id,r.entry);return r.entry||null}
export function clearLanguageCache(){cache.clear();entries.clear()}
