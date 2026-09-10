export class SwithStorage {
  constructor(seed={}){this._map=new Map();for(const [k,v] of Object.entries(seed||{}))this.setItem(k,v)}
  get length(){return this._map.size}
  key(index){const i=Number(index);return Number.isInteger(i)&&i>=0?[...this._map.keys()][i]??null:null}
  getItem(key){const k=String(key);return this._map.has(k)?this._map.get(k):null}
  setItem(key,value){this._map.set(String(key),String(value))}
  removeItem(key){this._map.delete(String(key))}
  clear(){this._map.clear()}
  entries(){return this._map.entries()}
  toJSON(){return Object.fromEntries(this._map)}
}
