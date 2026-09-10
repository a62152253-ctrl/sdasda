import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/collections.js',area:'stdlib',role:'collections',version:'3200.0.0'});
const NO_SEED=Symbol('no-seed');
const A=a=>Array.from(a??[]);
export const collections={
  first:a=>A(a)[0]??null,last:a=>A(a).at(-1)??null,at:(a,i)=>A(a).at(i)??null,count:a=>A(a).length,isEmpty:a=>A(a).length===0,
  unique:a=>[...new Set(A(a))],uniqueBy:(a,f)=>{const seen=new Set();return A(a).filter(x=>{const k=f(x);if(seen.has(k))return false;seen.add(k);return true})},
  map:(a,f)=>A(a).map(f),flatMap:(a,f)=>A(a).flatMap(f),filter:(a,f)=>A(a).filter(f),reject:(a,f)=>A(a).filter(x=>!f(x)),find:(a,f)=>A(a).find(f)??null,findIndex:(a,f)=>A(a).findIndex(f),
  some:(a,f)=>A(a).some(f),any:(a,f)=>A(a).some(f),every:(a,f)=>A(a).every(f),all:(a,f)=>A(a).every(f),each:(a,f)=>{A(a).forEach(f);return a},
  reduce:(a,f,seed=NO_SEED)=>seed===NO_SEED?A(a).reduce(f):A(a).reduce(f,seed),sum:(a,f=x=>x)=>A(a).reduce((n,x)=>n+Number(f(x)||0),0),average:(a,f=x=>x)=>{const x=A(a);return x.length?collections.sum(x,f)/x.length:0},
  min:(a,f=x=>x)=>{const x=A(a);return x.length?x.reduce((m,v)=>f(v)<f(m)?v:m):null},max:(a,f=x=>x)=>{const x=A(a);return x.length?x.reduce((m,v)=>f(v)>f(m)?v:m):null},
  sort:(a,compare)=>A(a).sort(compare),sortBy:(a,f,dir='asc')=>A(a).sort((x,y)=>{const a=f(x),b=f(y);return(a>b?1:a<b?-1:0)*(dir==='desc'?-1:1)}),reverse:a=>A(a).reverse(),
  groupBy:(a,f)=>A(a).reduce((m,x)=>{const k=f(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x);return m},new Map()),group:(a,f)=>collections.groupBy(a,f),
  chunk:(a,n)=>{const x=A(a),out=[];n=Math.max(1,n|0);for(let i=0;i<x.length;i+=n)out.push(x.slice(i,i+n));return out},partition:(a,f)=>A(a).reduce((r,x)=>(r[f(x)?0:1].push(x),r),[[],[]]),
  take:(a,n)=>A(a).slice(0,Math.max(0,n)),drop:(a,n)=>A(a).slice(Math.max(0,n)),slice:(a,s,e)=>A(a).slice(s,e),
  append:(a,...v)=>[...A(a),...v],prepend:(a,...v)=>[...v,...A(a)],insert:(a,i,...v)=>{const x=A(a);x.splice(i,0,...v);return x},removeAt:(a,i)=>{const x=A(a);x.splice(i,1);return x},
  concat:(...xs)=>xs.flatMap(A),flatten:a=>A(a).flat(Infinity),flat:(a,d=1)=>A(a).flat(d),compact:a=>A(a).filter(Boolean),
  contains:(a,v)=>A(a).includes(v),difference:(a,b)=>{const s=new Set(A(b));return A(a).filter(x=>!s.has(x))},intersect:(a,b)=>{const s=new Set(A(b));return A(a).filter(x=>s.has(x))},
  zip:(a,b)=>{const x=A(a),y=A(b);return Array.from({length:Math.min(x.length,y.length)},(_,i)=>[x[i],y[i]])},pluck:(a,key)=>A(a).map(x=>x?.[key]),keyBy:(a,f=x=>x?.id)=>new Map(A(a).map(x=>[f(x),x])),countBy:(a,f=x=>x)=>A(a).reduce((m,x)=>m.set(f(x),(m.get(f(x))||0)+1),new Map()),
  range:(start,end,step=1)=>{const out=[];let s=Number(start),e=Number(end),d=Number(step)||1;if(d===0)return out;if(s<=e&&d<0)d=-d;if(s>e&&d>0)d=-d;for(let x=s;d>0?x<e:x>e;x+=d)out.push(x);return out},window:(a,size,step=1)=>{const x=A(a),out=[];size=Math.max(1,Number(size)||1);step=Math.max(1,Number(step)||1);for(let i=0;i+size<=x.length;i+=step)out.push(x.slice(i,i+size));return out},

  toMap:(a,key=x=>x[0],value=x=>x[1])=>new Map(A(a).map(x=>[key(x),value(x)])),shuffle:a=>{const x=A(a);for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x},sample:(a,n=1)=>collections.shuffle(a).slice(0,n)
};
