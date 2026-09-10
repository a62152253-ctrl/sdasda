import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'semantic/symbol.js',area:'semantic',role:'symbol',version:'3200.0.0',capabilities:['references','metadata']});
export class SymbolInfo {constructor(name,kind,node,type=null,meta={}){Object.assign(this,{name:String(name),kind,node,type,meta:{...meta},references:[]})}addReference(span){if(span)this.references.push(span);return this}toJSON(){return {name:this.name,kind:this.kind,type:String(this.type||''),span:this.node?.span||null,references:this.references,meta:this.meta}}}
