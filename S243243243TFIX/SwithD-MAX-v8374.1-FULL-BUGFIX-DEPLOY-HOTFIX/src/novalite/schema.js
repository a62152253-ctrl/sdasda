import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/schema.js',area:'novalite',role:'schema',version:'3200.0.0'});
import {collect} from '../ir/query.js';

const DIRECTIVES=new Set(['index','unique','relation','constraint','policy','timestamps']);
const cleanNames=args=>(args||[]).filter(x=>x!==','&&x!=='('&&x!==')').map(String).filter(x=>/^[A-Za-z_][A-Za-z0-9_]*$/.test(x));

export function extractSchema(ir){
  const dbs=collect(ir,'database');
  return dbs.map(db=>({
    name:db.name||'MainDB',
    tables:(db.body||[]).filter(x=>x.op==='table'||x.op==='model').map(tableFromIR)
  }));
}

function tableFromIR(t){
  const commands=(t.body||[]).filter(x=>x.op==='command');
  const fields=commands.filter(x=>!DIRECTIVES.has(x.command)).map(fieldFromCommand);
  const indexes=[];
  for(const field of fields){
    if(field.mods.includes('index')||field.mods.includes('indexed'))indexes.push({name:`idx_${t.name}_${field.name}`,fields:[field.name],unique:false});
  }
  for(const c of commands.filter(x=>x.command==='index'||x.command==='unique')){
    const names=cleanNames(c.args);if(!names.length)continue;
    indexes.push({name:`${c.command==='unique'?'uq':'idx'}_${t.name}_${names.join('_')}`,fields:names,unique:c.command==='unique'});
  }
  return {name:t.name,fields,indexes};
}

function fieldFromCommand(c){
  const [type,...rest]=c.args||[];
  const i=rest.indexOf('default');
  return {name:c.command,type:type||'string',mods:rest,default:i>=0?rest[i+1]??null:null};
}
