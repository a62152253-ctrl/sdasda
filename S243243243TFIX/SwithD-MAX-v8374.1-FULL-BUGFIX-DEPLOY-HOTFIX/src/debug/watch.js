import {evaluateDebugExpression} from './expression-evaluator.js';
export class WatchStore {
  constructor({max=200}={}){this.max=max;this.items=new Map();this.next=1}
  add(expression,{label=null,enabled=true}={}){if(this.items.size>=this.max)throw Object.assign(new Error('Watch limit exceeded'),{code:'SWDBG_WATCH_LIMIT'});const id=`watch${this.next++}`;this.items.set(id,{id,expression:String(expression),label:label||String(expression),enabled});return this.items.get(id)}
  remove(id){return this.items.delete(id)}
  enable(id,value=true){const item=this.items.get(id);if(item)item.enabled=Boolean(value);return item||null}
  evaluate(context={}){return [...this.items.values()].map(item=>{if(!item.enabled)return {...item,status:'disabled'};try{return {...item,status:'ok',value:evaluateDebugExpression(item.expression,context)}}catch(error){return {...item,status:'error',error:{name:error.name,message:error.message,code:error.code||'SWDBG_WATCH'}}}})}
  snapshot(){return [...this.items.values()].map(x=>({...x}))}
}
