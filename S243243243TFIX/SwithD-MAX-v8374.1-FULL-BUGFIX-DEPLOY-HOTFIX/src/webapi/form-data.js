export class SwithFormData {
  constructor(){this._entries=[]}
  append(name,value,filename){this._entries.push([String(name),normalize(value,filename)])}
  set(name,value,filename){const key=String(name);this.delete(key);this.append(key,value,filename)}
  get(name){const key=String(name),x=this._entries.find(([k])=>k===key);return x?x[1]:null}
  getAll(name){const key=String(name);return this._entries.filter(([k])=>k===key).map(([,v])=>v)}
  has(name){const key=String(name);return this._entries.some(([k])=>k===key)}
  delete(name){const key=String(name);this._entries=this._entries.filter(([k])=>k!==key)}
  entries(){return this._entries[Symbol.iterator]()}
  keys(){return this._entries.map(([k])=>k)[Symbol.iterator]()}
  values(){return this._entries.map(([,v])=>v)[Symbol.iterator]()}
  forEach(fn,thisArg){for(const [k,v] of this._entries)fn.call(thisArg,v,k,this)}
  [Symbol.iterator](){return this.entries()}
}
const normalize=(value,filename)=>filename==null?value:{value,filename:String(filename)};
