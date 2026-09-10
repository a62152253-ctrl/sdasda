const EMPTY=Object.freeze([]);
const freezeArray=value=>Object.freeze(Array.isArray(value)?[...value]:[]);
const freezeObject=value=>Object.freeze({...value});

export class Type {
  constructor(kind,options={}){
    this.kind=kind;
    this.name=options.name??null;
    this.args=freezeArray(options.args);
    this.members=freezeArray(options.members);
    this.fields=freezeObject(options.fields);
    this.params=freezeArray(options.params);
    this.returnType=options.returnType??null;
    this.value=options.value;
    this.optional=Boolean(options.optional);
    this.readonly=Boolean(options.readonly);
    this.effects=freezeArray(options.effects);
    this.meta=freezeObject(options.meta);
    Object.freeze(this);
  }
  toString(){return formatType(this)}
}

export const t={
  any:()=>primitive('any'),unknown:()=>primitive('unknown'),never:()=>primitive('never'),void:()=>primitive('void'),null:()=>primitive('null'),
  bool:()=>primitive('bool'),int:()=>primitive('int'),float:()=>primitive('float'),number:()=>primitive('number'),decimal:()=>primitive('decimal'),
  string:()=>primitive('string'),bytes:()=>primitive('bytes'),date:()=>primitive('date'),datetime:()=>primitive('datetime'),
  primitive:name=>primitive(name),literal:value=>literal(value),generic:(name,...args)=>generic(name,args),array:item=>generic('Array',[item]),
  tuple:items=>new Type('tuple',{args:items}),record:(fields,options={})=>new Type('record',{fields,...options}),
  union:(...members)=>union(members),intersection:(...members)=>intersection(members),
  fn:(params,returnType,options={})=>new Type('function',{params,returnType,...options}),
  parameter:(name,constraint=null,defaultType=null)=>new Type('parameter',{name,meta:{constraint,defaultType}}),
  optional:type=>union([type,primitive('null')]),
  promise:type=>generic('Promise',[type]),result:(ok,error=primitive('Error'))=>generic('Result',[ok,error]),
};

const aliases=new Map([
  ['boolean','bool'],['integer','int'],['double','float'],['str','string'],['text','string'],['nil','null'],['none','null'],['unit','void']
]);
const primitiveCache=new Map();
export function primitive(name){
  const normalized=aliases.get(String(name).toLowerCase())||String(name).toLowerCase();
  if(!primitiveCache.has(normalized))primitiveCache.set(normalized,new Type('primitive',{name:normalized}));
  return primitiveCache.get(normalized);
}
export function literal(value){
  if(value===null)return primitive('null');
  return new Type('literal',{name:typeof value,value});
}
export function generic(name,args=EMPTY){return new Type('generic',{name:String(name),args})}

export function typeKey(type){
  if(!type)return 'unknown';
  if(!(type instanceof Type))return String(type);
  switch(type.kind){
    case 'primitive':return type.name;
    case 'literal':return `literal:${typeof type.value}:${String(type.value)}`;
    case 'generic':return `${type.name}<${type.args.map(typeKey).join(',')}>`;
    case 'tuple':return `[${type.args.map(typeKey).join(',')}]`;
    case 'record':return `{${Object.entries(type.fields).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}:${typeKey(v)}`).join(',')}}`;
    case 'union':return `union(${type.members.map(typeKey).sort().join('|')})`;
    case 'intersection':return `intersection(${type.members.map(typeKey).sort().join('&')})`;
    case 'function':return `fn(${type.params.map(p=>`${p.name||'_'}:${typeKey(p.type||p)}`).join(',')})->${typeKey(type.returnType)}`;
    case 'parameter':return `param:${type.name}`;
    default:return `${type.kind}:${type.name||''}`;
  }
}
export function sameType(a,b){return typeKey(a)===typeKey(b)}

function flatten(kind,members){
  const out=[];
  for(const item of members.flat(Infinity)){
    if(!item)continue;
    if(item.kind===kind)out.push(...item.members);else out.push(item);
  }
  return out;
}
function unique(members){
  const map=new Map();for(const item of members)map.set(typeKey(item),item);return [...map.values()];
}
export function union(members){
  const xs=unique(flatten('union',members));
  if(xs.some(x=>typeKey(x)==='any'))return primitive('any');
  const clean=xs.filter(x=>typeKey(x)!=='never');
  if(!clean.length)return primitive('never');
  if(clean.length===1)return clean[0];
  return new Type('union',{members:clean});
}
export function intersection(members){
  const xs=unique(flatten('intersection',members));
  if(xs.some(x=>typeKey(x)==='never'))return primitive('never');
  const clean=xs.filter(x=>typeKey(x)!=='any'&&typeKey(x)!=='unknown');
  if(!clean.length)return primitive('unknown');
  if(clean.length===1)return clean[0];
  return new Type('intersection',{members:clean});
}

export function widen(type){
  if(!type)return primitive('unknown');
  if(type.kind==='literal'){
    if(typeof type.value==='boolean')return primitive('bool');
    if(typeof type.value==='number')return Number.isInteger(type.value)?primitive('int'):primitive('number');
    if(typeof type.value==='string')return primitive('string');
  }
  if(type.kind==='union')return union(type.members.map(widen));
  return type;
}
export function nullable(type){return type?.kind==='union'&&type.members.some(x=>typeKey(x)==='null')||typeKey(type)==='null'}
export function withoutNull(type){
  if(typeKey(type)==='null')return primitive('never');
  if(type?.kind!=='union')return type;
  return union(type.members.filter(x=>typeKey(x)!=='null'));
}
export function onlyNull(type){return nullable(type)?primitive('null'):primitive('never')}

export function formatType(type){
  if(!type)return 'unknown';
  if(!(type instanceof Type))return String(type);
  switch(type.kind){
    case 'primitive':return type.name;
    case 'literal':return typeof type.value==='string'?JSON.stringify(type.value):String(type.value);
    case 'generic':return `${type.name}<${type.args.map(formatType).join(', ')}>`;
    case 'tuple':return `[${type.args.map(formatType).join(', ')}]`;
    case 'record':return `{ ${Object.entries(type.fields).map(([name,value])=>`${name}: ${formatType(value)}`).join(', ')} }`;
    case 'union':return type.members.map(formatType).join(' | ');
    case 'intersection':return type.members.map(formatType).join(' & ');
    case 'function':return `(${type.params.map(p=>`${p.name||'_'}: ${formatType(p.type||p)}`).join(', ')}) -> ${formatType(type.returnType)}`;
    case 'parameter':return type.name;
    default:return type.name||type.kind;
  }
}

export function substitute(type,bindings){
  if(!type||!(type instanceof Type))return type;
  if(type.kind==='parameter')return bindings.get(type.name)||type;
  if(type.kind==='generic')return generic(type.name,type.args.map(x=>substitute(x,bindings)));
  if(type.kind==='tuple')return t.tuple(type.args.map(x=>substitute(x,bindings)));
  if(type.kind==='record')return t.record(Object.fromEntries(Object.entries(type.fields).map(([k,v])=>[k,substitute(v,bindings)])),{readonly:type.readonly});
  if(type.kind==='union')return union(type.members.map(x=>substitute(x,bindings)));
  if(type.kind==='intersection')return intersection(type.members.map(x=>substitute(x,bindings)));
  if(type.kind==='function')return t.fn(type.params.map(p=>({...p,type:substitute(p.type||p,bindings)})),substitute(type.returnType,bindings),{effects:type.effects,meta:type.meta});
  return type;
}
