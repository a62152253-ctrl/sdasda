const normName=n=>{const s=String(n).trim().toLowerCase();if(!/^[!#$%&'*+.^_`|~0-9a-z-]+$/.test(s))throw new TypeError(`Invalid header name: ${n}`);return s};
const normValue=v=>{const s=String(v).trim();if(/[\r\n\0]/.test(s))throw new TypeError('Invalid header value');return s};
export class SwithHeaders {
  constructor(init){this.map=new Map();if(init instanceof SwithHeaders)for(const [k,v] of init)this.set(k,v);else if(Array.isArray(init))for(const pair of init){if(!Array.isArray(pair)||pair.length!==2)throw new TypeError('Header pair must contain name and value');this.append(pair[0],pair[1])}else if(init)for(const [k,v] of Object.entries(init))this.set(k,v)}
  append(name,value){const k=normName(name),v=normValue(value),prev=this.map.get(k);this.map.set(k,prev?`${prev}, ${v}`:v)}
  delete(name){this.map.delete(normName(name))}
  get(name){return this.map.get(normName(name))??null}
  getSetCookie(){const value=this.map.get('set-cookie');return value?[value]:[]}
  has(name){return this.map.has(normName(name))}
  set(name,value){this.map.set(normName(name),normValue(value))}
  entries(){return [...this.map.entries()].sort((a,b)=>a[0].localeCompare(b[0]))[Symbol.iterator]()}
  keys(){return [...this.entries()].map(x=>x[0])[Symbol.iterator]()}
  values(){return [...this.entries()].map(x=>x[1])[Symbol.iterator]()}
  forEach(fn,thisArg){for(const [k,v] of this)fn.call(thisArg,v,k,this)}
  [Symbol.iterator](){return this.entries()}
  toJSON(){return Object.fromEntries(this)}
}
