import {isIP} from 'node:net';
import {isDeepStrictEqual} from 'node:util';
import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/schema.js',area:'capabilities',role:'schema-validation',version:'7100.0.0'});
const typeOf=v=>v===null?'null':Array.isArray(v)?'array':typeof v;
const formatChecks={
  email:v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)),
  uuid:v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(v)),
  url:v=>{try{new URL(String(v));return true}catch{return false}},
  'http-url':v=>{try{return ['http:','https:'].includes(new URL(String(v)).protocol)}catch{return false}},
  slug:v=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(v)),
  date:v=>{const t=Date.parse(String(v));return Number.isFinite(t)},
  ip:v=>isIP(String(v))!==0
};
export function validateSchema(schema={},value,path='$'){
  const issues=[];walk(schema,value,path,issues);
  const seen=new Set(),deduped=issues.filter(x=>{const key=`${x.path}|${x.code}|${x.message}`;if(seen.has(key))return false;seen.add(key);return true});
  return {ok:deduped.length===0,issues:deduped,value};
}
function walk(schema,value,path,issues){
  if(!schema||schema.any)return;
  if(value===undefined){if(schema.required===true)issues.push({path,code:'required',message:`${path} is required`});return}
  const expected=schema.type,allowed=expected?(Array.isArray(expected)?expected:[expected]):[];
  if(value===null){if(schema.nullable||allowed.includes('null'))return;issues.push({path,code:'null',message:`${path} cannot be null`});return}
  if(expected){const actual=typeOf(value),integerOk=allowed.includes('integer')&&actual==='number'&&Number.isInteger(value);if(!allowed.includes(actual)&&!integerOk){issues.push({path,code:'type',message:`Expected ${allowed.join('|')}, got ${actual}`});return}}
  if(schema.enum&&!schema.enum.some(x=>isDeepStrictEqual(x,value)))issues.push({path,code:'enum',message:`Expected one of ${schema.enum.map(x=>String(x)).join(', ')}`});
  if(typeof value==='string'){
    if(schema.minLength!=null&&value.length<schema.minLength)issues.push({path,code:'minLength',message:`Minimum length is ${schema.minLength}`});
    if(schema.maxLength!=null&&value.length>schema.maxLength)issues.push({path,code:'maxLength',message:`Maximum length is ${schema.maxLength}`});
    if(schema.pattern){try{if(!new RegExp(schema.pattern).test(value))issues.push({path,code:'pattern',message:`Value does not match ${schema.pattern}`})}catch{issues.push({path,code:'schema-pattern',message:'Schema contains an invalid regular expression'})}}
    if(schema.format&&formatChecks[schema.format]&&!formatChecks[schema.format](value))issues.push({path,code:'format',message:`Invalid ${schema.format}`});
  }
  if(typeof value==='number'){
    if(!Number.isFinite(value)){issues.push({path,code:'finite',message:`${path} must be a finite number`});return}
    if(schema.minimum!=null&&value<schema.minimum)issues.push({path,code:'minimum',message:`Minimum is ${schema.minimum}`});
    if(schema.maximum!=null&&value>schema.maximum)issues.push({path,code:'maximum',message:`Maximum is ${schema.maximum}`});
  }
  if(Array.isArray(value)){
    if(schema.minItems!=null&&value.length<schema.minItems)issues.push({path,code:'minItems',message:`At least ${schema.minItems} item(s) required`});
    if(schema.maxItems!=null&&value.length>schema.maxItems)issues.push({path,code:'maxItems',message:`At most ${schema.maxItems} item(s) allowed`});
    if(schema.uniqueItems){outer:for(let i=0;i<value.length;i++)for(let j=i+1;j<value.length;j++)if(isDeepStrictEqual(value[i],value[j])){issues.push({path,code:'uniqueItems',message:'Items must be unique'});break outer}}
    if(schema.items)value.forEach((x,i)=>walk(schema.items,x,`${path}[${i}]`,issues));
  }
  if(value&&typeof value==='object'&&!Array.isArray(value)){
    const required=new Set(schema.requiredKeys||[]);
    for(const key of required)if(value[key]===undefined)issues.push({path:`${path}.${key}`,code:'required',message:`${key} is required`});
    for(const [key,s] of Object.entries(schema.properties||{})){if(value[key]===undefined&&required.has(key))continue;walk(s,value[key],`${path}.${key}`,issues)}
    if(schema.additionalProperties===false){const allowedKeys=new Set(Object.keys(schema.properties||{}));for(const key of Object.keys(value))if(!allowedKeys.has(key))issues.push({path:`${path}.${key}`,code:'additional',message:`Unknown property '${key}'`})}
  }
}
export const inputSchemas=Object.freeze({
  none:{type:'object',properties:{}},
  id:{type:'object',requiredKeys:['id'],properties:{id:{type:['string','number'],required:true}}},
  query:{type:'object',properties:{query:{type:['string','object']},limit:{type:'integer',minimum:1,maximum:1000},offset:{type:'integer',minimum:0}}},
  entity:{type:'object',requiredKeys:['data'],properties:{data:{type:'object',required:true},idempotencyKey:{type:'string',maxLength:200}}},
  patch:{type:'object',requiredKeys:['id','patch'],properties:{id:{type:['string','number'],required:true},patch:{type:'object',required:true},expectedVersion:{type:'integer',minimum:0}}},
  command:{type:'object',properties:{id:{type:['string','number']},name:{type:'string'},options:{type:'object'},args:{type:'array'},data:{type:'object'}}}
});
