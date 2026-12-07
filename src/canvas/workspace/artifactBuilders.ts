import type {DatabaseCellValue,DatabaseDocumentData,DatabasePropertySchema,DatabasePropertyType,NoteBlock,NoteBlockConfig,NoteBlockType,NoteDocumentData,IdeProjectData,IdeProjectFile} from '../../core/objects/WorkspaceObjects';
import {makeLocalId} from '../../core/objects/WorkspaceObjects';
import {createDatabaseProperty,createDatabaseRecord,DATABASE_PROPERTY_CATALOG_MAP} from '../../modules/database/properties/databasePropertyTypes';
import {createNoteBlock,NOTE_BLOCK_CATALOG_MAP} from '../../modules/notes/blocks/noteBlockTypes';
const object=(value:unknown):Record<string,unknown>|null=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
const text=(value:unknown)=>typeof value==='string'?value.trim():'';
const normalized=(value:string)=>value.normalize('NFKC').trim().toLowerCase();
const badKey=(value:string)=>['__proto__','prototype','constructor'].includes(value);
const colors=['#6366f1','#0ea5e9','#10b981','#f59e0b','#e879f9','#64748b'];
const numericTypes=new Set<DatabasePropertyType>(['number','currency','percent','slider','rating','duration']);
const systemTypes=new Set<DatabasePropertyType>(['created_time','updated_time','formula','rollup']);

/** AI creation is intentionally separate from UI sample templates. */
export function buildAiNoteData(title:string,args:Record<string,unknown>):NoteDocumentData {
  const blocks:NoteBlock[]=[];
  if(Array.isArray(args.blocks)&&args.blocks.length){
    for(const entry of args.blocks){
      const b=object(entry);if(!b)throw Error('Każdy blok notatki musi być obiektem.');
      const type=text(b.type) as NoteBlockType;
      if(!NOTE_BLOCK_CATALOG_MAP.has(type))throw Error(`Nieobsługiwany typ bloku: ${type||'(pusty)'}`);
      if(b.content!==undefined&&typeof b.content!=='string')throw Error('Treść bloku musi być tekstem.');
      if(b.data!==undefined&&!object(b.data))throw Error('Dane bloku muszą być obiektem.');
      const config=object(b.config) as Partial<NoteBlockConfig>|null;
      // Explicit empty data disables template defaults, including fake tasks and SWOT items.
      blocks.push(createNoteBlock(type,typeof b.content==='string'?b.content:'',{data:object(b.data)??{},config:config??{}}));
    }
  }else{
    for(const paragraph of Array.isArray(args.paragraphs)?args.paragraphs:[])if(typeof paragraph==='string'&&paragraph.trim())blocks.push(createNoteBlock('paragraph',paragraph));
    const todos=(Array.isArray(args.todoItems)?args.todoItems:[]).filter((v):v is string=>typeof v==='string'&&!!v.trim());
    if(todos.length)blocks.push(createNoteBlock('todo_list','Lista zadań',{data:{items:todos.map(t=>({id:makeLocalId('td'),text:t,done:false}))}}));
  }
  if(blocks[0]?.type!=='heading1')blocks.unshift(createNoteBlock('heading1',title));
  return {blocks,documentConfig:{width:'wide',fontStyle:'sans',showOutline:true,attachedPlanIds:[]},linkedCanvasId:null};
}
export function makeAiDatabaseProperty(entry:unknown):DatabasePropertySchema {
  const raw=typeof entry==='string'?{name:entry,type:'text'}:object(entry);
  if(!raw)throw Error('Kolumna musi być nazwą lub obiektem.');
  const name=text(raw.name),type=(text(raw.type)||'text') as DatabasePropertyType;
  if(!name||name.length>120||badKey(normalized(name)))throw Error('Nieprawidłowa nazwa kolumny.');
  if(!DATABASE_PROPERTY_CATALOG_MAP.has(type))throw Error(`Nieobsługiwany typ kolumny ${name}: ${type}`);
  const prop=createDatabaseProperty(type,name);
  if(type==='select'||type==='multi_select')prop.options=[];
  if(Array.isArray(raw.options)&&['select','multi_select','status','priority'].includes(type)){
    const seen=new Set<string>();prop.options=[];
    for(const entry of raw.options){const label=typeof entry==='string'?text(entry):text(object(entry)?.label);if(!label||seen.has(normalized(label)))continue;seen.add(normalized(label));prop.options.push({id:makeLocalId('opt'),label,color:colors[(prop.options.length)%colors.length]});}
  }
  if(type==='formula')prop.formulaExpression=text(raw.formulaExpression);
  if(type==='currency'&&typeof raw.currencyCode==='string'&&/^[A-Z]{3}$/.test(raw.currencyCode))prop.currencyCode=raw.currencyCode;
  if(typeof raw.precision==='number'&&Number.isInteger(raw.precision))prop.precision=Math.max(0,Math.min(8,raw.precision));
  if(type==='relation')prop.relationDatabaseId=text(raw.relationDatabaseId)||undefined;
  return prop;
}
function choiceValue(prop:DatabasePropertySchema,raw:string){const option=prop.options?.find(o=>o.id===raw||normalized(o.label)===normalized(raw));if(option)return option.id;if(!prop.options?.length)return raw;throw Error(`Nieznana opcja „${raw}” w kolumnie ${prop.name}.`);}
export function coerceAiDatabaseCell(prop:DatabasePropertySchema,raw:unknown):DatabaseCellValue {
  if(raw===null||raw===undefined)return null;
  if(systemTypes.has(prop.type))throw Error(`Kolumna ${prop.name} jest wyliczana automatycznie.`);
  if(numericTypes.has(prop.type)){
    if(typeof raw!=='number'||!Number.isFinite(raw))throw Error(`Kolumna ${prop.name} wymaga liczby.`);
    if((prop.type==='percent'||prop.type==='slider')&&(raw<0||raw>100))throw Error(`Kolumna ${prop.name}: zakres 0–100.`);
    if(prop.type==='rating'&&(raw<0||raw>5))throw Error(`Kolumna ${prop.name}: zakres 0–5.`);
    return raw;
  }
  if(prop.type==='checkbox'){if(typeof raw!=='boolean')throw Error(`Kolumna ${prop.name} wymaga true/false.`);return raw;}
  if(prop.type==='date_range'){const r=object(raw);if(!r||typeof r.start!=='string'||typeof r.end!=='string')throw Error(`Kolumna ${prop.name} wymaga {start,end}.`);return {start:r.start,end:r.end};}
  if(prop.type==='multi_select'||prop.type==='relation'){if(!Array.isArray(raw)||!raw.every(v=>typeof v==='string'))throw Error(`Kolumna ${prop.name} wymaga tablicy tekstów.`);return prop.type==='multi_select'?raw.map(v=>choiceValue(prop,v)):raw.slice();}
  if(prop.type==='json'&&typeof raw!=='string'){const value=JSON.stringify(raw);if(typeof value==='string')return value;}
  if(typeof raw!=='string')throw Error(`Kolumna ${prop.name} wymaga tekstu.`);
  if(['select','status','priority'].includes(prop.type))return choiceValue(prop,raw);
  return raw;
}
export function mapAiDatabaseValues(properties:DatabasePropertySchema[],entry:unknown):Record<string,DatabaseCellValue> {
  const raw=object(entry);if(!raw)throw Error('Rekord musi być obiektem wartości.');
  const vals:Record<string,DatabaseCellValue>=Object.create(null);
  for(const [key,value] of Object.entries(raw)){
    const prop=properties.find(p=>p.id===key||normalized(p.name)===normalized(key));
    if(!prop)throw Error(`Nieznana kolumna: ${key}. Użyj nazwy lub ID istniejącej kolumny.`);
    vals[prop.id]=coerceAiDatabaseCell(prop,value);
  }
  return vals;
}
export function createAiDatabaseRecord(properties:DatabasePropertySchema[],entry:unknown){
  const vals=mapAiDatabaseValues(properties,entry);
  for(const p of properties)if(!Object.hasOwn(vals,p.id)&&p.type!=='created_time'&&p.type!=='updated_time')vals[p.id]=null;
  return createDatabaseRecord(properties,vals);
}
export function buildAiDatabaseData(args:Record<string,unknown>):DatabaseDocumentData {
  const explicit=Array.isArray(args.schema)&&args.schema.length>0;
  const fields:unknown[]=explicit?args.schema as unknown[]:[{name:'Nazwa',type:'title'}, {name:'Status',type:'status'},...(Array.isArray(args.columns)?args.columns:[])];
  if(fields.length>100)throw Error('Maksymalnie 100 kolumn w pojedynczej operacji.');
  const properties=fields.map(makeAiDatabaseProperty);
  const names=new Set<string>();for(const p of properties){const n=normalized(p.name);if(names.has(n))throw Error(`Powtórzona nazwa kolumny: ${p.name}`);names.add(n);}
  const inputRows=Array.isArray(args.rows)?args.rows:[];
  if(inputRows.length>5000)throw Error('Maksymalnie 5000 rekordów w pojedynczej operacji.');
  const records=inputRows.map(r=>createAiDatabaseRecord(properties,r));
  if(!inputRows.length&&Array.isArray(args.records)){
    const titleProp=properties.find(p=>p.type==='title')??properties.find(p=>p.type==='text');
    if(!titleProp&&args.records.length)throw Error('Tekstowe rekordy wymagają kolumny title lub text.');
    for(const r of args.records)if(typeof r==='string'&&r.trim()&&titleProp)records.push(createAiDatabaseRecord(properties,{[titleProp.id]:r}));
  }
  return {properties,records,views:[{id:'v_table',name:'Tabela',type:'table',filters:[],sortBy:null}],activeViewId:'v_table',attachedPlanIds:[],linkedCanvasId:null};
}
export function buildAiIdeData(file:IdeProjectFile):IdeProjectData {
  return {files:{[file.path]:file},activeFilePath:file.path,attachedPlanIds:[],runtimeTarget:file.language==='html'?'html':'react',commits:[],terminalLogs:[],linkedCanvasId:null};
}
