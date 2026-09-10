export class SwithEvent {
  constructor(type,{bubbles=false,cancelable=false,composed=false}={}){
    if(!String(type))throw new TypeError('Event type is required');
    this.type=String(type);this.bubbles=Boolean(bubbles);this.cancelable=Boolean(cancelable);this.composed=Boolean(composed);
    this.defaultPrevented=false;this.target=null;this.currentTarget=null;this.eventPhase=0;this.timeStamp=performance.now();
    this._stopped=false;this._immediate=false;
  }
  preventDefault(){if(this.cancelable)this.defaultPrevented=true}
  stopPropagation(){this._stopped=true}
  stopImmediatePropagation(){this._immediate=true;this._stopped=true}
}
export class SwithCustomEvent extends SwithEvent {constructor(type,{detail=null,...init}={}){super(type,init);this.detail=detail}}
export class SwithEventTarget {
  constructor(){this._listeners=new Map()}
  addEventListener(type,callback,options={}){
    if(callback==null)return;const t=String(type),opt=typeof options==='boolean'?{capture:options}:options||{};
    if(opt.signal?.aborted)return;
    const list=this._listeners.get(t)||[];
    if(list.some(x=>x.callback===callback&&x.capture===Boolean(opt.capture)))return;
    const entry={callback,capture:Boolean(opt.capture),once:Boolean(opt.once),passive:Boolean(opt.passive),signal:opt.signal||null,abort:null};
    if(entry.signal){entry.abort=()=>this.removeEventListener(t,callback,{capture:entry.capture});entry.signal.addEventListener('abort',entry.abort,{once:true})}
    list.push(entry);this._listeners.set(t,list);
  }
  removeEventListener(type,callback,options={}){const t=String(type),capture=typeof options==='boolean'?options:Boolean(options?.capture),list=this._listeners.get(t);if(!list)return;for(let i=list.length-1;i>=0;i--)if(list[i].callback===callback&&list[i].capture===capture){list[i].signal?.removeEventListener?.('abort',list[i].abort);list.splice(i,1)}if(!list.length)this._listeners.delete(t)}
  dispatchEvent(event){if(!(event instanceof SwithEvent))throw new TypeError('dispatchEvent expects SwithEvent');event.target=this;event.currentTarget=this;event.eventPhase=2;const list=[...(this._listeners.get(event.type)||[])];for(const entry of list){if(event._immediate)break;try{if(typeof entry.callback==='function')entry.callback.call(this,event);else entry.callback?.handleEvent?.(event)}finally{if(entry.once)this.removeEventListener(event.type,entry.callback,{capture:entry.capture})}}event.currentTarget=null;event.eventPhase=0;return !event.defaultPrevented}
}
