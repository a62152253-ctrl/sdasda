/** Per-canvas, bounded request cache. Never share workspace data across sessions. */
export function createArtifactRequests<T>(fetcher:(id:string)=>Promise<T>, options:{ttl?:number;max?:number;now?:()=>number}={}) {
  const ttl=options.ttl??20_000, max=options.max??48, now=options.now??Date.now;
  const entries=new Map<string,{promise:Promise<T>;expires:number}>();
  return {
    load(id:string,version?:number,force=false):Promise<T>{
      const key=JSON.stringify([id,version??null]);
      const existing=entries.get(key);
      if(!force&&existing&&existing.expires>now())return existing.promise;
      if(force)for(const k of entries.keys())if(JSON.parse(k)[0]===id)entries.delete(k);
      const entry={promise:Promise.resolve().then(()=>fetcher(id)),expires:Infinity};
      entries.delete(key);entries.set(key,entry);
      entry.promise.then(()=>{entry.expires=now()+ttl;},()=>{if(entries.get(key)===entry)entries.delete(key);});
      while(entries.size>max){const oldest=entries.keys().next().value;if(oldest===undefined)break;entries.delete(oldest);}
      return entry.promise;
    },
    clear(){entries.clear();},
  };
}
