import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/language.js',{area:'ide',capabilities:['lazy-language-search','indexed-reference','composition-first-language-reference'],version:'7100.0.0'});
import {$,esc,debounce} from './dom.js';
import {state} from './store.js';
import {searchLanguageRemote,seedLanguageCache,cachedLanguageEntries} from './language-client.js';

let renderSeq=0;
const searchSoon=debounce(()=>void renderLanguage(lastInsert),120);
let lastInsert=null;

export function bindLanguageSearch(onInsert){
  lastInsert=onInsert;
  const input=$('#languageSearch');if(input)input.oninput=searchSoon;
}
export async function renderLanguage(onInsert){
  lastInsert=onInsert;seedLanguageCache(state.language);
  const seq=++renderSeq,q=($('#languageSearch')?.value||'').trim(),active=$('#languageCategories')?.dataset.active||'';
  const stats=state.language?.stats||{},categories=Object.keys(stats.byCategory||{});
  const primitives=state.language?.corePrimitiveCount||state.language?.kernel?.primitiveCount||0,families=state.language?.capabilityFamilies?.familyCount||0,catalogEntries=state.language?.catalog?.entryCount||cachedLanguageEntries().length;
  $('#languageCount').textContent=`${primitives} core`;
  $('#languageStats').innerHTML=`<div><b>${primitives}</b><span>primitives</span></div><div><b>${families}</b><span>capability families</span></div><div><b>${catalogEntries}</b><span>stdlib / catalog</span></div>`;
  const catList=['',...categories.slice(0,160)];
  $('#languageCategories').innerHTML=catList.map(c=>`<button class="category-button${c===active?' active':''}" data-category="${esc(c)}">${esc(c||'All')}</button>`).join('');
  $('#languageCategories').querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>{$('#languageCategories').dataset.active=b.dataset.category;void renderLanguage(onInsert)});
  $('#languageResults').innerHTML='<div class="muted" style="padding:10px">Searching capabilities, standard library and compatibility catalog…</div>';
  try{
    const response=await searchLanguageRemote(q,{category:active||undefined,limit:180});if(seq!==renderSeq)return;
    const rows=response.items||[];
    $('#languageResults').innerHTML=rows.map(x=>`<div class="language-row" data-lang-label="${esc(x.label)}"><b>${esc(x.label)}</b><small>${esc(x.category||'core')} · ${esc(x.detail||'')}</small></div>`).join('')||'<div class="muted" style="padding:10px">No indexed language capabilities match.</div>';
    $('#languageResults').querySelectorAll('[data-lang-label]').forEach((el,i)=>el.onclick=()=>onInsert(rows[i]));
  }catch(e){if(seq!==renderSeq)return;$('#languageResults').innerHTML=`<div class="muted" style="padding:10px">Language index unavailable: ${esc(e.message||String(e))}</div>`}
}
