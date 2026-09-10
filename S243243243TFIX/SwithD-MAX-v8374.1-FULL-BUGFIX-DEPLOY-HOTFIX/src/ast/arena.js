import crypto from 'node:crypto';
const freeze=v=>v&&typeof v==='object'?Object.freeze(v):v;
const stable=v=>JSON.stringify(v,(k,x)=>k==='span'?undefined:x,Object.keys(v||{}).sort());
export class AstArena {
  constructor(){this.nodes=[];this.byId=new Map();this.parents=new Map();this.children=new Map();this.kindIndex=new Map();}
  intern(node,parentId=null){if(!node||typeof node!=='object'||!node.kind)return null;const copy={...node};if(!copy.id)copy.id=`n_${crypto.createHash('sha1').update(stable(copy)).digest('hex').slice(0,14)}_${this.nodes.length}`;if(this.byId.has(copy.id))return this.byId.get(copy.id);this.nodes.push(copy);this.byId.set(copy.id,copy);if(parentId)this.parents.set(copy.id,parentId);if(!this.kindIndex.has(copy.kind))this.kindIndex.set(copy.kind,[]);this.kindIndex.get(copy.kind).push(copy.id);const childIds=[];for(const [key,val] of Object.entries(copy)){if(['id','kind','span','semantic','resolution'].includes(key))continue;if(Array.isArray(val)){for(const child of val){if(child&&typeof child==='object'&&child.kind){const c=this.intern(child,copy.id);if(c)childIds.push(c.id)}}}else if(val&&typeof val==='object'&&val.kind){const c=this.intern(val,copy.id);if(c)childIds.push(c.id)}}this.children.set(copy.id,freeze(childIds));return copy;}
  build(program){this.nodes=[];this.byId.clear();this.parents.clear();this.children.clear();this.kindIndex.clear();this.root=this.intern(program,null);return this;}
  get(id){return this.byId.get(id)||null} parent(id){return this.get(this.parents.get(id))} childNodes(id){return (this.children.get(id)||[]).map(x=>this.get(x)).filter(Boolean)}
  ancestors(id){const out=[];let p=this.parents.get(id);while(p){const n=this.get(p);if(!n)break;out.push(n);p=this.parents.get(p)}return out}
  descendants(id,{kind=null}={}){const out=[],stack=[...(this.children.get(id)||[])];while(stack.length){const x=stack.pop(),n=this.get(x);if(!n)continue;if(!kind||n.kind===kind)out.push(n);stack.push(...(this.children.get(x)||[]))}return out}
  ofKind(kind){return (this.kindIndex.get(kind)||[]).map(id=>this.get(id))}
  path(id){return [...this.ancestors(id).reverse().map(x=>x.id),id]}
  lowestCommonAncestor(a,b){const pa=this.path(a),pb=this.path(b);let last=null;for(let i=0;i<Math.min(pa.length,pb.length);i++){if(pa[i]!==pb[i])break;last=pa[i]}return last?this.get(last):null}
  snapshot(){return Object.freeze({nodeCount:this.nodes.length,kinds:Object.freeze(Object.fromEntries([...this.kindIndex].map(([k,v])=>[k,v.length]))),roots:Object.freeze(this.root?[this.root.id]:[])})}
}
