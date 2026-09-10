import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/daily.js',area:'stdlib',role:'daily-runtime-library',version:'7600.0.0'});
import {strings} from './strings.js';
import {collections} from './collections.js';
import {objects} from './objects.js';
import {numbers} from './numbers.js';
import {time} from './time.js';
import {validate} from './validate.js';
import {asyncStd} from './async.js';
import {cryptoStd} from './crypto.js';
import {GENERAL_RUNTIME_NAMESPACES,withDailyVariants} from './general.js';

const json=Object.freeze({parse:(s,fallback=null)=>{try{return JSON.parse(String(s))}catch{return fallback}},stringify:(v,space=0)=>JSON.stringify(v,null,space),clone:v=>structuredClone(v),pretty:v=>JSON.stringify(v,null,2),valid:s=>{try{JSON.parse(String(s));return true}catch{return false}}});
const url=Object.freeze({parse:(value,base)=>{try{return new URL(String(value),base)}catch{return null}},join:(base,part)=>new URL(String(part),String(base)).toString(),encode:encodeURIComponent,decode:decodeURIComponent,query:(value)=>Object.fromEntries(new URL(String(value),'http://swith.local').searchParams.entries()),withQuery:(value,params={})=>{const u=new URL(String(value),'http://swith.local');for(const [k,v] of Object.entries(params||{})){if(v==null)u.searchParams.delete(k);else u.searchParams.set(k,String(v))}return /^https?:/i.test(String(value))?u.toString():u.pathname+u.search+u.hash}});
const regex=Object.freeze({test:(pattern,value,flags='')=>new RegExp(pattern,flags).test(String(value??'')),match:(pattern,value,flags='')=>String(value??'').match(new RegExp(pattern,flags)),replace:(pattern,value,replacement,flags='g')=>String(value??'').replace(new RegExp(pattern,flags),replacement),escape:value=>String(value??'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')});
const math=Object.freeze({...numbers,sign:Math.sign,trunc:Math.trunc,sqrt:Math.sqrt,cbrt:Math.cbrt,pow:Math.pow,exp:Math.exp,log:Math.log,log10:Math.log10,log2:Math.log2,sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,atan2:Math.atan2,hypot:Math.hypot,square:n=>Number(n)**2,cube:n=>Number(n)**3,safeDivide:(a,b,fallback=0)=>Number(b)===0?fallback:Number(a)/Number(b)});
const date=Object.freeze({...time,today:()=>time.startOfDay(new Date()),tomorrow:()=>time.addDays(time.startOfDay(new Date()),1),yesterday:()=>time.addDays(time.startOfDay(new Date()),-1),parse:v=>new Date(v),valid:v=>!Number.isNaN(new Date(v).getTime()),year:v=>new Date(v).getFullYear(),month:v=>new Date(v).getMonth()+1,day:v=>new Date(v).getDate(),weekday:v=>new Date(v).getDay(),hour:v=>new Date(v).getHours(),minute:v=>new Date(v).getMinutes(),second:v=>new Date(v).getSeconds(),timestamp:v=>new Date(v??Date.now()).getTime()});

const thenable=v=>Boolean(v&&typeof v.then==='function');
const dailyArray=Object.freeze({...collections,
  map:(items,fn)=>{const out=Array.from(items??[]).map(fn);return out.some(thenable)?Promise.all(out):out},
  filter:(items,fn)=>{const input=Array.from(items??[]),tests=input.map(fn);return tests.some(thenable)?Promise.all(tests).then(flags=>input.filter((_x,i)=>flags[i])):input.filter((_x,i)=>tests[i])},
  reject:(items,fn)=>{const input=Array.from(items??[]),tests=input.map(fn);return tests.some(thenable)?Promise.all(tests).then(flags=>input.filter((_x,i)=>!flags[i])):input.filter((_x,i)=>!tests[i])},
  find:(items,fn)=>{const input=Array.from(items??[]),tests=input.map(fn);return tests.some(thenable)?Promise.all(tests).then(flags=>input.find((_x,i)=>flags[i])??null):input.find((_x,i)=>tests[i])??null},
  some:(items,fn)=>{const input=Array.from(items??[]),tests=input.map(fn);return tests.some(thenable)?Promise.all(tests).then(flags=>flags.some(Boolean)):tests.some(Boolean)},
  every:(items,fn)=>{const input=Array.from(items??[]),tests=input.map(fn);return tests.some(thenable)?Promise.all(tests).then(flags=>flags.every(Boolean)):tests.every(Boolean)},
  each:(items,fn)=>{const input=Array.from(items??[]),out=input.map(fn);return out.some(thenable)?Promise.all(out).then(()=>items):items}
});

const rootAliases=Object.freeze({
  map:dailyArray.map,filter:dailyArray.filter,reduce:collections.reduce,find:dailyArray.find,each:dailyArray.each,range:collections.range,unique:collections.unique,groupBy:collections.groupBy,
  trim:strings.trim,lower:strings.lower,upper:strings.upper,slug:strings.slug,
  clamp:numbers.clamp,round:numbers.round,
  sleep:asyncStd.sleep,
  parseJson:json.parse,stringifyJson:json.stringify
});
export function createDailyStdlib(){
  const core={array:withDailyVariants(dailyArray),string:withDailyVariants(strings),object:withDailyVariants(objects),number:withDailyVariants(numbers),math:withDailyVariants(math),date:withDailyVariants(date),time:withDailyVariants(time),validate:withDailyVariants(validate),async:withDailyVariants(asyncStd),crypto:withDailyVariants(cryptoStd),json:withDailyVariants(json),url:withDailyVariants(url),regex:withDailyVariants(regex)};
  const namespaces=Object.freeze({...core,collections:core.array,list:core.array,items:core.array,str:core.string,text:core.string,obj:core.object,record:core.object,num:core.number,check:core.validate,promise:core.async,...GENERAL_RUNTIME_NAMESPACES});
  const aliases=Object.freeze({...rootAliases,uuid:core.crypto.uuid,parseUrl:core.url.parse,formatNumber:GENERAL_RUNTIME_NAMESPACES.format.number});
  return Object.freeze({namespaces,aliases,roots:Object.freeze({...aliases,...namespaces})});
}
export const DAILY_RUNTIME_NAMESPACES=Object.freeze(['array','list','string','text','object','record','number','math','date','time','validate','async','promise','crypto','json','url','regex','map','dict','set','result','option','encoding','format','querystring','headers','cookie','http','path','env','assert','buffer','error']);
