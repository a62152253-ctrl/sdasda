import { isNode } from './node.js';

const META_KEYS = new Set(['span','params','specifiers','head','raw','project','source','loc','location','metadata']);

/**
 * Structural AST validator.
 *
 * Swith AST nodes intentionally coexist with descriptor records (function params,
 * import specifiers, object literal entries, generic-command argument strings).
 * The validator therefore follows only values that are actual AST nodes. This
 * prevents metadata records from being misclassified as malformed nodes while
 * still enforcing node count/depth/cycle limits on the executable tree.
 */
export function validateAst(program,{maxNodes=1_000_000,maxDepth=512}={}) {
  const diagnostics=[];
  const seen=new WeakSet();
  let count=0;
  const add=(code,message,path,level='error')=>diagnostics.push({code,level,message,path});

  const visit=(n,depth,path)=>{
    if(!isNode(n)){add('SWAST000','Program/child is not an AST node',path);return;}
    if(depth>maxDepth){add('SWAST003',`AST depth exceeds ${maxDepth}`,path);return;}
    if(seen.has(n)){add('SWAST004','AST contains object cycle',path);return;}
    seen.add(n);
    count++;
    if(count>maxNodes){add('SWAST005',`AST node count exceeds ${maxNodes}`,path);return;}
    if(n.id!=null&&typeof n.id!=='string')add('SWAST002','Node id should be a string',path,'warning');

    for(const [key,value] of Object.entries(n)){
      if(META_KEYS.has(key)||key==='id'||key==='kind')continue;
      if(isNode(value)){visit(value,depth+1,`${path}.${key}`);continue;}
      if(Array.isArray(value)){
        for(let i=0;i<value.length;i++)if(isNode(value[i]))visit(value[i],depth+1,`${path}.${key}[${i}]`);
        continue;
      }
      // Object literal entries are descriptor records whose `value` can be an AST node.
      if(key==='entries'&&value&&typeof value==='object'){
        for(const [entryKey,entry] of Object.entries(value))if(isNode(entry?.value))visit(entry.value,depth+1,`${path}.entries.${entryKey}.value`);
      }
    }
    if(Array.isArray(n.entries))for(let i=0;i<n.entries.length;i++)if(isNode(n.entries[i]?.value))visit(n.entries[i].value,depth+1,`${path}.entries[${i}].value`);
  };

  if(!isNode(program))add('SWAST000','Program root is not an AST node','$');
  else visit(program,0,'$');
  return {ok:!diagnostics.some(x=>x.level==='error'),nodeCount:count,diagnostics};
}
