import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/smart-components.js',area:'program',role:'smart-component-engine',version:'5000.0.0',capabilities:['semantic-components','database-binding','workflow-generation','backend-generation']});
import {insertIntoApp,upsertAppBlock} from './source-blocks.js';
import {workflowToSwith} from './workflow.js';
import {visualToSwith} from './visual.js';

const safe=s=>String(s||'Item').replace(/[^A-Za-z0-9_]/g,'');
const lower=s=>String(s||'').replace(/^./,c=>c.toLowerCase());
const title=s=>String(s||'').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,c=>c.toUpperCase());
const isSecret=f=>/password|secret|token|hash/i.test(f.name);
const isSystem=f=>/^id$|At$|^created|^updated/i.test(f.name);
const fieldType=f=>String(f.definition||'').split(/\s+/)[0]||'string';
const inputType=f=>/email/i.test(fieldType(f))?'input':/bool/i.test(fieldType(f))?'checkbox':/int|float|number|decimal/i.test(fieldType(f))?'numberInput':/text/i.test(fieldType(f))?'textarea':'input';
const q=s=>JSON.stringify(String(s));

export function smartComponentModels(model){return (model?.models||[]).map(m=>({name:m.name,fields:m.fields.map(f=>({name:f.name,type:fieldType(f),definition:f.definition,system:isSystem(f),secret:isSecret(f)}))}))}

export function planSmartComponent(model,{kind='table',modelName,page=null,visualName=null,features={}}={}){
  const entity=(model?.models||[]).find(x=>x.name===modelName);if(!entity)throw Object.assign(new Error(`Model '${modelName}' not found`),{code:'SMART_MODEL_NOT_FOUND',status:404});
  const name=safe(entity.name),plural=`${name}${name.endsWith('s')?'':'s'}`,displayFields=entity.fields.filter(f=>!isSecret(f)).slice(0,12),editableFields=entity.fields.filter(f=>!isSecret(f)&&!isSystem(f)).slice(0,16),targetPage=page||model.pages?.[0]?.name||`${name}Page`,targetRoute=model.pages?.find(x=>x.name===targetPage)?.route||`/${lower(plural)}`,vName=visualName||`${name}${kind==='form'?'Form':'Table'}Visual`;
  if(kind==='table'){
    const fn=`list${plural}`,columns=displayFields.map(f=>f.name),server=`server function ${fn}() {\n  require auth\n  return MainDB.${name}.take(${Math.max(10,Math.min(500,Number(features.limit)||100))})\n}`;
    const component={id:`Smart${name}Table`,type:'rpcTable',name:`${title(name)} table`,props:{rpc:fn,label:features.title||plural,columns,field:features.field||''},bindings:{model:name},events:{},responsive:{mobile:{mode:'cards'},desktop:{mode:'table'}},children:[]};
    const visual={name:vName,page:targetPage,route:targetRoute,root:[{id:`${name}TableLayout`,type:'column',name:`${name} table layout`,props:{gap:16},children:[{id:`${name}TableTitle`,type:'heading',props:{text:features.title||plural},children:[]},component]}]};
    return {kind,model:name,page:targetPage,route:targetRoute,visual,workflow:null,serverFunctions:[{name:fn,source:server}],features:{search:features.search!==false,sort:features.sort!==false,pagination:features.pagination!==false,filters:Boolean(features.filters),bulk:Boolean(features.bulk),export:Boolean(features.export)},columns,explain:[`Reads real ${name} records through ${fn}()`,`Binds the Visual table to ${name} data`,`Keeps the generated backend function in the same Swith program`]};
  }
  if(kind==='form'){
    const fn=`create${name}`,flow=`Create${name}Flow`,params=editableFields.map(f=>`${f.name}: ${normalizeParamType(fieldType(f))}`).join(', '),data=editableFields.map(f=>`${f.name}: ${f.name}`).join(', '),server=`server function ${fn}(${params}) {\n  require auth\n${editableFields.map(f=>`  validate ${f.name}`).join('\n')}\n  return MainDB.${name}.add({ ${data} })\n}`;
    const children=editableFields.map(f=>({id:`${name}_${f.name}`,type:inputType(f),name:title(f.name),props:{label:title(f.name),placeholder:title(f.name)},bindings:{value:f.name},events:{},responsive:{},children:[]}));children.push({id:`${name}_submit`,type:'button',name:`Create ${name}`,props:{label:`Create ${title(name)}`,variant:'primary'},bindings:{},events:{click:flow},responsive:{},children:[]});
    const visual={name:vName,page:targetPage,route:targetRoute,root:[{id:`${name}Form`,type:'form',name:`${name} form`,props:{},children}]};
    const workflow={name:flow,nodes:[{id:'Start',type:'start',label:'Submit',config:{},position:{x:40,y:120}},{id:'Validate',type:'validate',label:'Validate form',config:{field:editableFields[0]?.name||'',rule:'required'},position:{x:260,y:120}},{id:'Create',type:'rpc',label:`Create ${name}`,config:{function:fn,args:editableFields.map(f=>f.name)},position:{x:500,y:120}},{id:'Success',type:'toast',label:'Created',config:{message:`${title(name)} created`},position:{x:740,y:70}},{id:'Failure',type:'toast',label:'Validation failed',config:{message:`Could not create ${title(name)}`},position:{x:500,y:300}}],edges:[{from:'Start',event:'success',to:'Validate'},{from:'Validate',event:'valid',to:'Create'},{from:'Validate',event:'invalid',to:'Failure'},{from:'Create',event:'success',to:'Success'},{from:'Create',event:'error',to:'Failure'}]};
    return {kind,model:name,page:targetPage,route:targetRoute,visual,workflow,serverFunctions:[{name:fn,source:server}],fields:editableFields.map(f=>({name:f.name,type:fieldType(f),component:inputType(f)})),explain:[`Generates a real ${fn} backend function`,`Creates form fields from the ${name} schema`,`Creates a Workflow for validation → database mutation → success/error`,`Visual, Workflow and Code remain the same program`]};
  }
  throw Object.assign(new Error(`Unsupported smart component '${kind}'`),{code:'SMART_COMPONENT_KIND',status:422});
}

export function applySmartComponentPlan(source,plan){let next=String(source);for(const fn of plan.serverFunctions||[])if(!new RegExp(`\\bserver\\s+function\\s+${escapeRegExp(fn.name)}\\s*\\(`).test(next))next=insertIntoApp(next,fn.source);if(plan.workflow)next=upsertAppBlock(next,'workflow',plan.workflow.name,workflowToSwith(plan.workflow));if(plan.visual)next=upsertAppBlock(next,'visual',plan.visual.name,visualToSwith(plan.visual));return next}
function normalizeParamType(type){if(/email/i.test(type))return'email';if(/uuid/i.test(type))return'uuid';if(/bool/i.test(type))return'bool';if(/int/i.test(type))return'int';if(/float|decimal|number/i.test(type))return'number';if(/date|time/i.test(type))return'datetime';return'string'}
function escapeRegExp(s){return String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
