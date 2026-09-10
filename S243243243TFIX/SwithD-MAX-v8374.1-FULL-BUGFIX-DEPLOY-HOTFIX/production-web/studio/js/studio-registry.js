const KEY=Symbol.for('swith.studio.modules.v3200');
const root=globalThis;
const state=root[KEY]||(root[KEY]={modules:new Map(),startedAt:Date.now(),events:[]});

export function registerStudioModule(id,meta={}){
  const key=String(id||'unknown');
  const previous=state.modules.get(key);
  const record=Object.freeze({id:key,version:'3200.0',area:'studio',capabilities:[],loadedAt:Date.now(),...meta});
  state.modules.set(key,record);
  if(!previous)state.events.push({type:'module:loaded',id:key,at:record.loadedAt});
  return record;
}
export function studioModules(area=null){return [...state.modules.values()].filter(x=>!area||x.area===area).sort((a,b)=>a.id.localeCompare(b.id))}
export function studioHealth(){const modules=studioModules();return Object.freeze({ok:true,version:'3200.0',uptimeMs:Date.now()-state.startedAt,moduleCount:modules.length,areas:Object.fromEntries([...new Set(modules.map(x=>x.area))].map(area=>[area,modules.filter(x=>x.area===area).length])),modules})}
export function reportStudioError(error,context={}){const item={type:'error',message:String(error?.message||error),stack:String(error?.stack||''),context,at:Date.now()};state.events.push(item);if(state.events.length>200)state.events.splice(0,state.events.length-200);window.dispatchEvent(new CustomEvent('swith:studio-error',{detail:item}));return item}
export function studioEvents(){return state.events.slice()}
