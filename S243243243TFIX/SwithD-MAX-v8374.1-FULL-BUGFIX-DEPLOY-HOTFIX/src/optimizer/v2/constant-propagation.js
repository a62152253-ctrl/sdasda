import {K} from '../../ast/kinds.js';

const clone=x=>structuredClone(x);
const literal=n=>n?.kind===K.LITERAL;

function collectWrites(body,writes=new Map()){
  for(const node of body||[]){
    if(!node||typeof node!=='object')continue;
    if(node.kind===K.ASSIGN&&node.target?.kind===K.IDENT)writes.set(node.target.name,(writes.get(node.target.name)||0)+1);
    for(const key of ['body','consequent','alternate','catchBody','finallyBody','defaultBody'])if(Array.isArray(node[key]))collectWrites(node[key],writes);
    for(const c of node.cases||[])collectWrites(c.body,writes);
  }
  return writes;
}

function replaceExpr(node,constants,blocked=new Set()){
  if(!node||typeof node!=='object')return node;
  if(node.kind===K.IDENT&&constants.has(node.name)&&!blocked.has(node.name))return clone(constants.get(node.name));
  const out={...node};
  for(const [key,value] of Object.entries(out)){
    if(Array.isArray(value))out[key]=value.map(x=>x&&typeof x==='object'?replaceExpr(x,constants,blocked):x);
    else if(value&&typeof value==='object'&&value.kind)out[key]=replaceExpr(value,constants,blocked);
  }
  return out;
}

export function propagateConstants(program){
  let changes=0;
  const processBody=body=>{
    const writes=collectWrites(body),constants=new Map(),out=[];
    for(const original of body||[]){
      let node=clone(original);
      if([K.LET,K.CONST].includes(node.kind)&&literal(node.value)&&(!writes.get(node.name)||node.kind===K.CONST))constants.set(node.name,node.value);
      const before=JSON.stringify(node);
      const blocked=new Set();
      if([K.LET,K.CONST].includes(node.kind))blocked.add(node.name);
      if(node.kind===K.FUNCTION)for(const p of node.params||[])blocked.add(typeof p==='string'?p:p.name);
      node=replaceExpr(node,constants,blocked);
      if(JSON.stringify(node)!==before)changes++;
      for(const key of ['body','consequent','alternate','catchBody','finallyBody','defaultBody'])if(Array.isArray(node[key]))node[key]=processBody(node[key]);
      for(const c of node.cases||[])c.body=processBody(c.body);
      out.push(node);
      if(node.kind===K.ASSIGN&&node.target?.kind===K.IDENT)constants.delete(node.target.name);
    }
    return out;
  };
  const node=clone(program);node.body=processBody(node.body);return {node,changes};
}
