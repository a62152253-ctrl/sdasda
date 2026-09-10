const clone=value=>{
  if(value==null)return value;
  if(typeof structuredClone==='function')return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
};

export class StudioModelBase {
  constructor(name='model'){
    this.modelName=name;
    this.revision=0;
    this.status='idle';
    this.error=null;
    this.updatedAt=Date.now();
    this.listeners=new Set();
    this.changeLog=[];
  }
  touch(reason='update',payload=null){
    this.revision++;
    this.updatedAt=Date.now();
    const event={model:this.modelName,revision:this.revision,reason,time:this.updatedAt,payload};
    this.changeLog.push(event);
    if(this.changeLog.length>500)this.changeLog.splice(0,this.changeLog.length-500);
    for(const listener of [...this.listeners]){try{listener(event,this)}catch{}}
    return event;
  }
  setStatus(status,error=null){this.status=String(status||'idle');this.error=error||null;this.touch('status',{status:this.status,error:this.error?.message||this.error||null});return this.status}
  subscribe(listener){if(typeof listener!=='function')throw new TypeError('Model listener must be a function');this.listeners.add(listener);return()=>this.listeners.delete(listener)}
  clearError(){this.error=null;return this}
  meta(){return {name:this.modelName,revision:this.revision,status:this.status,error:this.error?.message||this.error||null,updatedAt:this.updatedAt,subscribers:this.listeners.size,changes:this.changeLog.length}}
  clone(value){return clone(value)}
}

export const modelClone=clone;
export const boundedPush=(array,value,limit=1000)=>{array.push(value);if(array.length>limit)array.splice(0,array.length-limit);return value};
export const normalizeQuery=value=>String(value||'').trim().toLowerCase();
