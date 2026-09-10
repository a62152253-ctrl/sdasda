import {K} from '../../ast/kinds.js';

const literal=value=>({kind:K.LITERAL,value,valueType:value===null?'null':typeof value});
const isLiteral=n=>n?.kind===K.LITERAL;
const truthy=n=>isLiteral(n)?Boolean(n.value):null;

function visitChildren(node,visit){
  if(!node||typeof node!=='object')return node;
  for(const [key,value] of Object.entries(node)){
    if(Array.isArray(value))node[key]=value.map(item=>item&&typeof item==='object'?visit(item):item);
    else if(value&&typeof value==='object'&&value.kind)node[key]=visit(value);
  }
  return node;
}

export function simplifyAlgebra(program){
  let changes=0;
  const visit=node=>{
    if(!node||typeof node!=='object')return node;
    node=visitChildren({...node},visit);
    if(node.kind===K.BINARY){
      const {op,left,right}=node;
      if(op==='+'&&isLiteral(right)&&right.value===0){changes++;return left}
      if(op==='+'&&isLiteral(left)&&left.value===0){changes++;return right}
      if(op==='-'&&isLiteral(right)&&right.value===0){changes++;return left}
      if(op==='*'&&isLiteral(right)&&right.value===1){changes++;return left}
      if(op==='*'&&isLiteral(left)&&left.value===1){changes++;return right}
      if(op==='*'&&isLiteral(right)&&right.value===0){changes++;return literal(0)}
      if(op==='*'&&isLiteral(left)&&left.value===0){changes++;return literal(0)}
      if(op==='/'&&isLiteral(right)&&right.value===1){changes++;return left}
      if(op==='&&'&&isLiteral(left)){changes++;return left.value?right:left}
      if(op==='||'&&isLiteral(left)){changes++;return left.value?left:right}
      if(op==='??'&&isLiteral(left)){changes++;return left.value==null?right:left}
    }
    if(node.kind===K.CONDITIONAL&&isLiteral(node.test)){changes++;return node.test.value?node.consequent:node.alternate}
    return node;
  };
  return {node:visit(structuredClone(program)),changes};
}

export function simplifyBranches(program){
  let changes=0,removed=0;
  const visit=node=>{
    if(!node||typeof node!=='object')return node;
    node=visitChildren({...node},visit);
    if(node.kind===K.IF&&isLiteral(node.test)){
      changes++;
      const selected=node.test.value?(node.consequent||node.body||[]):(node.alternate||[]);
      removed+=(node.test.value?(node.alternate||[]):(node.consequent||node.body||[])).length;
      return {kind:K.BLOCK,body:selected,optimizedFrom:'If'};
    }
    if(node.kind===K.WHILE&&isLiteral(node.test)&&!node.test.value){changes++;removed+=(node.body||[]).length;return {kind:K.BLOCK,body:[],optimizedFrom:'While'}}
    if(node.kind===K.SWITCH&&isLiteral(node.test)){
      const cases=node.cases||[];
      const found=cases.find(c=>isLiteral(c.test)&&Object.is(c.test.value,node.test.value));
      if(found||node.defaultBody){changes++;return {kind:K.BLOCK,body:found?.body||node.defaultBody||[],optimizedFrom:'Switch'}}
    }
    return node;
  };
  const node=visit(structuredClone(program));
  return {node,changes,removed};
}

export function flattenBlocks(program){
  let changes=0;
  const flatten=body=>{
    const out=[];
    for(const item of body||[]){
      if(item?.kind===K.BLOCK){changes++;out.push(...flatten(item.body))}
      else out.push(item);
    }
    return out;
  };
  const visit=node=>{
    if(!node||typeof node!=='object')return node;
    node=visitChildren({...node},visit);
    if(Array.isArray(node.body))node.body=flatten(node.body);
    if(Array.isArray(node.consequent))node.consequent=flatten(node.consequent);
    if(Array.isArray(node.alternate))node.alternate=flatten(node.alternate);
    return node;
  };
  return {node:visit(structuredClone(program)),changes};
}
