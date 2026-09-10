import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/numbers.js',area:'stdlib',role:'numbers',version:'3200.0.0'});
const finite=v=>{const n=Number(v);return Number.isFinite(n)?n:null};
export const numbers={
 parse:v=>Number(v),int:v=>Math.trunc(Number(v)),float:v=>Number(v),
 clamp:(v,min,max)=>Math.min(Number(max),Math.max(Number(min),Number(v))),between:(v,min,max)=>Number(v)>=Number(min)&&Number(v)<=Number(max),
 round:(v,d=0)=>{const digits=Math.max(0,Math.min(12,Math.trunc(Number(d)||0))),p=10**digits;return Math.round((Number(v)+Number.EPSILON)*p)/p},
 floor:Math.floor,ceil:Math.ceil,abs:Math.abs,min:Math.min,max:Math.max,isFinite:Number.isFinite,isInteger:Number.isInteger,
 sum:values=>(values||[]).reduce((n,v)=>n+(finite(v)??0),0),avg:values=>{const xs=(values||[]).map(finite).filter(v=>v!=null);return xs.length?numbers.sum(xs)/xs.length:0},
 median:values=>{const xs=(values||[]).map(finite).filter(v=>v!=null).sort((a,b)=>a-b);if(!xs.length)return 0;const m=Math.floor(xs.length/2);return xs.length%2?xs[m]:(xs[m-1]+xs[m])/2},percentile:(values,p=0.5)=>{const xs=(values||[]).map(finite).filter(v=>v!=null).sort((a,b)=>a-b);if(!xs.length)return 0;const q=Math.min(1,Math.max(0,Number(p))),at=(xs.length-1)*q,lo=Math.floor(at),hi=Math.ceil(at);return xs[lo]+(xs[hi]-xs[lo])*(at-lo)},variance:values=>{const xs=(values||[]).map(finite).filter(v=>v!=null);if(!xs.length)return 0;const mean=numbers.avg(xs);return xs.reduce((n,x)=>n+(x-mean)**2,0)/xs.length},stddev:values=>Math.sqrt(numbers.variance(values)),
 lerp:(a,b,t)=>Number(a)+(Number(b)-Number(a))*Number(t),mapRange:(v,inMin,inMax,outMin,outMax)=>Number(inMax)===Number(inMin)?Number(outMin):numbers.lerp(outMin,outMax,(Number(v)-Number(inMin))/(Number(inMax)-Number(inMin))),
 random:(min=0,max=1)=>Number(min)+Math.random()*(Number(max)-Number(min)),randomInt:(min,max)=>Math.floor(numbers.random(Math.ceil(Number(min)),Math.floor(Number(max))+1)),
 format:(v,locale='en',options={})=>new Intl.NumberFormat(locale,options).format(Number(v)),percent:(v,locale='en',options={})=>new Intl.NumberFormat(locale,{style:'percent',...options}).format(Number(v)),
 currency:(v,currency='USD',locale='en',options={})=>new Intl.NumberFormat(locale,{style:'currency',currency,...options}).format(Number(v))
};
