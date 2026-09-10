const REGISTRY_KEY=Symbol.for('swith.moduleRegistry.v3200');
const state=globalThis[REGISTRY_KEY]??={modules:new Map(),startedAt:Date.now()};
if(!globalThis[REGISTRY_KEY])Object.defineProperty(globalThis,REGISTRY_KEY,{value:state,configurable:false,enumerable:false,writable:false});

function normalizeUrl(url){
  try{return new URL(String(url)).pathname.replace(/\\/g,'/')}catch{return String(url||'unknown')}
}
function freezeMeta(meta){return Object.freeze({...meta,capabilities:Object.freeze([...(meta.capabilities||[])])})}

export function registerModule(url,meta={}){
  const id=String(meta.id||normalizeUrl(url).split('/src/').at(-1)||normalizeUrl(url));
  const prev=state.modules.get(id);
  const next=freezeMeta({
    id,
    area:String(meta.area||id.split('/')[0]||'core'),
    role:String(meta.role||id.split('/').at(-1)?.replace(/\.js$/,'')||'module'),
    version:String(meta.version||'3200.0.0'),
    stability:String(meta.stability||'production'),
    loadedAt:prev?.loadedAt||new Date().toISOString(),
    capabilities:meta.capabilities||prev?.capabilities||[]
  });
  state.modules.set(id,next);
  return next;
}

export function moduleRegistrySnapshot({area=null}={}){
  const modules=[...state.modules.values()].filter(x=>!area||x.area===area).sort((a,b)=>a.id.localeCompare(b.id));
  const byArea={};for(const x of modules)byArea[x.area]=(byArea[x.area]||0)+1;
  return Object.freeze({version:'3200.0.0',uptimeMs:Date.now()-state.startedAt,count:modules.length,byArea:Object.freeze(byArea),modules:Object.freeze(modules)});
}

export function moduleHealth({requiredAreas=[]}={}){
  const snapshot=moduleRegistrySnapshot(),issues=[];
  for(const area of requiredAreas)if(!snapshot.byArea[area])issues.push({code:'SWITH-MODULE-AREA-MISSING',area,message:`No loaded modules registered for ${area}`});
  const duplicateRoles=new Map();for(const x of snapshot.modules){const key=`${x.area}:${x.role}`;duplicateRoles.set(key,(duplicateRoles.get(key)||0)+1)}
  return Object.freeze({ok:issues.length===0,issues:Object.freeze(issues),snapshot});
}

export function resetModuleRegistryForTests(){state.modules.clear();state.startedAt=Date.now()}
