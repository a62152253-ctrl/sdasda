import {AstArena} from './arena.js';
import {structuralHash,nodeFingerprint} from './structural-hash.js';
export class AstIndex {
 constructor(program){this.arena=new AstArena().build(program);this.byName=new Map();this.byFile=new Map();for(const n of this.arena.nodes){const name=n.name||n.command||n.property;if(name){if(!this.byName.has(name))this.byName.set(name,[]);this.byName.get(name).push(n.id)}const file=n.span?.file||n.span?.start?.file;if(file){if(!this.byFile.has(file))this.byFile.set(file,[]);this.byFile.get(file).push(n.id)}}}
 findName(name){return (this.byName.get(name)||[]).map(x=>this.arena.get(x))} findFile(file){return (this.byFile.get(file)||[]).map(x=>this.arena.get(x))}
 nearest(id,predicate){let n=this.arena.get(id);while(n){if(predicate(n))return n;n=this.arena.parent(n.id)}return null}
 stats(){return {...this.arena.snapshot(),names:this.byName.size,files:this.byFile.size,hash:structuralHash(this.arena.root)}}
}
export {structuralHash,nodeFingerprint};
