import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/sqlite-driver.js',area:'novalite',role:'sqlite-driver',version:'3200.0.0'});
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {DatabaseSync} from '../compat/sqlite-sync.js';
import {DatabaseDriver} from './driver.js';
import {schemaToSQLite} from './sqlite-sql.js';

const qi=s=>`"${String(s).replaceAll('"','""')}"`;

export class SQLiteDriver extends DatabaseDriver {
  constructor(file=':memory:',{schema=[],wal=true,busyTimeout=5000}={}){
    super();this.file=file;this.schema=schema;this.wal=wal;this.busyTimeout=busyTimeout;this.db=null;this.connected=false;this.queryCount=0;this.writeCount=0;this.startedAt=Date.now();this.types=new Map();
    for(const db of schema||[])for(const table of db.tables||[])this.types.set(table.name,new Map((table.fields||[]).map(f=>[f.name,f.type])));
  }
  async connect(){
    if(this.connected)return this;
    if(this.file!==':memory:')fs.mkdirSync(path.dirname(path.resolve(this.file)),{recursive:true});
    this.db=new DatabaseSync(this.file);
    this.db.exec('PRAGMA foreign_keys=ON;');
    this.db.exec(`PRAGMA busy_timeout=${Math.max(0,Number(this.busyTimeout)||5000)};`);
    if(this.wal&&this.file!==':memory:')this.db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;');
    if(this.schema?.length)this.db.exec(schemaToSQLite(this.schema));
    this.connected=true;return this;
  }
  ensure(){if(!this.connected||!this.db)throw new Error('SQLiteDriver is not connected')}
  async close(){if(this.db){this.db.close();this.db=null}this.connected=false}
  columns(table){this.ensure();return this.db.prepare(`PRAGMA table_info(${qi(table)})`).all().map(r=>String(r.name))}
  encode(table,key,value){const type=this.types.get(table)?.get(key);if(value==null)return null;if(type==='bool')return value?1:0;if(type==='json')return typeof value==='string'?value:JSON.stringify(value);if(type==='datetime'||type==='date')return value instanceof Date?value.toISOString():String(value);if(typeof value==='object'&&!Buffer.isBuffer(value))return JSON.stringify(value);return value}
  decode(table,row){if(!row)return null;const types=this.types.get(table)||new Map(),out={};for(const [k,v] of Object.entries(row)){const type=types.get(k);if(type==='bool')out[k]=Boolean(v);else if(type==='json'&&typeof v==='string'){try{out[k]=JSON.parse(v)}catch{out[k]=v}}else out[k]=v}return out}
  normalizeInsert(table,row){const cols=new Set(this.columns(table));const src={...row};if(cols.has('id')&&src.id==null)src.id=crypto.randomUUID();const out={};for(const [k,v] of Object.entries(src))if(cols.has(k))out[k]=this.encode(table,k,v);return out}
  async insert(table,row){this.ensure();const data=this.normalizeInsert(table,row),keys=Object.keys(data);if(!keys.length)throw new Error(`No writable fields for ${table}`);const sql=`INSERT INTO ${qi(table)} (${keys.map(qi).join(',')}) VALUES (${keys.map(()=>'?').join(',')})`;this.db.prepare(sql).run(...keys.map(k=>data[k]));this.writeCount++;const id=data.id??this.db.prepare('SELECT last_insert_rowid() AS id').get()?.id;return id!=null?this.find(table,id):this.decode(table,data)}
  async insertMany(table,rows){this.ensure();return this.transaction(async()=>{const out=[];for(const row of rows)out.push(await this.insert(table,row));return out})}
  async find(table,id){this.ensure();this.queryCount++;return this.decode(table,this.db.prepare(`SELECT * FROM ${qi(table)} WHERE ${qi('id')}=? LIMIT 1`).get(id))}
  async update(table,id,patch){this.ensure();const cols=new Set(this.columns(table)),data=Object.fromEntries(Object.entries(patch||{}).filter(([k])=>k!=='id'&&cols.has(k)).map(([k,v])=>[k,this.encode(table,k,v)]));const keys=Object.keys(data);if(!keys.length)return this.find(table,id);this.db.prepare(`UPDATE ${qi(table)} SET ${keys.map(k=>`${qi(k)}=?`).join(',')} WHERE ${qi('id')}=?`).run(...keys.map(k=>data[k]),id);this.writeCount++;return this.find(table,id)}
  async updateMany(table,where,patch){this.ensure();const cols=new Set(this.columns(table)),data=Object.fromEntries(Object.entries(patch||{}).filter(([k])=>k!=='id'&&cols.has(k)).map(([k,v])=>[k,this.encode(table,k,v)]));const keys=Object.keys(data);if(!keys.length)return 0;const w=buildObjectWhere(table,where,this);const r=this.db.prepare(`UPDATE ${qi(table)} SET ${keys.map(k=>`${qi(k)}=?`).join(',')}${w.sql?` WHERE ${w.sql}`:''}`).run(...keys.map(k=>data[k]),...w.params);this.writeCount++;return Number(r.changes||0)}
  async remove(table,id){this.ensure();const r=this.db.prepare(`DELETE FROM ${qi(table)} WHERE ${qi('id')}=?`).run(id);this.writeCount++;return Number(r.changes||0)>0}
  async removeMany(table,where){this.ensure();const w=buildObjectWhere(table,where,this);const r=this.db.prepare(`DELETE FROM ${qi(table)}${w.sql?` WHERE ${w.sql}`:''}`).run(...w.params);this.writeCount++;return Number(r.changes||0)}
  async query(q){this.ensure();this.queryCount++;const params=[];const fields=q.selected?.length?q.selected.map(qi).join(', '):'*';let sql=`SELECT ${q.distinctFields?.length?'DISTINCT ':''}${fields} FROM ${qi(q.table)}`;const where=[];
    for(const f of q.filters||[]){const c=filterSQL(q.table,f,this);where.push(c.sql);params.push(...c.params)}
    if(q.orFilters?.length){const ors=[];for(const f of q.orFilters){const c=filterSQL(q.table,f,this);ors.push(c.sql);params.push(...c.params)}where.push(`(${ors.join(' OR ')})`)}
    if(q.searchTerm?.term){const cols=q.searchTerm.fields?.length?q.searchTerm.fields:this.columns(q.table).filter(x=>!['password','token'].includes(x));if(cols.length){where.push(`(${cols.map(c=>`CAST(${qi(c)} AS TEXT) LIKE ?`).join(' OR ')})`);for(const _ of cols)params.push(`%${String(q.searchTerm.term)}%`)}}
    if(where.length)sql+=` WHERE ${where.join(' AND ')}`;
    if(q.groups?.length)sql+=` GROUP BY ${q.groups.map(qi).join(', ')}`;
    if(q.havings?.length){const hs=[];for(const f of q.havings){const c=filterSQL(q.table,f,this);hs.push(c.sql);params.push(...c.params)}sql+=` HAVING ${hs.join(' AND ')}`}
    if(q.order?.length)sql+=` ORDER BY ${q.order.map(o=>`${qi(o.field)} ${o.dir==='desc'?'DESC':'ASC'}`).join(', ')}`;
    if(q.limit!==null&&q.limit!==undefined){sql+=' LIMIT ?';params.push(Math.max(0,Number(q.limit)||0));if(q.offset){sql+=' OFFSET ?';params.push(Math.max(0,Number(q.offset)||0))}}else if(q.offset){sql+=' LIMIT -1 OFFSET ?';params.push(Math.max(0,Number(q.offset)||0))}
    return this.db.prepare(sql).all(...params).map(r=>this.decode(q.table,r));
  }
  async count(q){this.ensure();this.queryCount++;const c={...q,selected:[],order:[],limit:null,offset:0,groups:[],havings:[]};const rows=await this.query(c);return rows.length}
  async begin(){this.ensure();this.db.exec('BEGIN IMMEDIATE')}
  async commit(){this.ensure();this.db.exec('COMMIT')}
  async rollback(){this.ensure();try{this.db.exec('ROLLBACK')}catch{}}
  async transaction(fn){await this.begin();try{const v=await fn(this);await this.commit();return v}catch(e){await this.rollback();throw e}}
  tables(){this.ensure();return this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(x=>x.name)}

  async raw(sql,params=[]){this.ensure();const text=String(sql||'').trim();if(!text)throw new Error('SQL is required');this.queryCount++;const stmt=this.db.prepare(text);if(/^(select|pragma|with|explain)\b/i.test(text))return stmt.all(...params);const r=stmt.run(...params);this.writeCount++;return {changes:Number(r.changes||0),lastInsertRowid:r.lastInsertRowid??null}}
  async checkpoint(mode='PASSIVE'){this.ensure();const safe=String(mode).toUpperCase();if(!['PASSIVE','FULL','RESTART','TRUNCATE'].includes(safe))throw new Error('Invalid WAL checkpoint mode');return this.db.prepare(`PRAGMA wal_checkpoint(${safe})`).get()}
  async backup(destination=null){this.ensure();if(this.file===':memory:')throw new Error('In-memory databases cannot be file-backed up');await this.checkpoint('FULL');const dest=path.resolve(destination||`${this.file}.${new Date().toISOString().replace(/[:.]/g,'-')}.bak`);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.resolve(this.file),dest);return {ok:true,file:dest,bytes:fs.statSync(dest).size,createdAt:new Date().toISOString()}}
  async health(){try{this.ensure();const r=this.db.prepare('PRAGMA quick_check').get();return {ok:String(Object.values(r||{})[0]||'ok')==='ok',driver:'sqlite',file:this.file,wal:this.wal}}catch(e){return {ok:false,driver:'sqlite',error:e.message}}}
  async stats(){this.ensure();let rows=0;const tables=this.tables();for(const t of tables)rows+=Number(this.db.prepare(`SELECT COUNT(*) AS n FROM ${qi(t)}`).get()?.n||0);let bytes=0;try{if(this.file!==':memory:')bytes=fs.statSync(this.file).size}catch{}return {driver:'sqlite',file:this.file,tables:tables.length,rows,queries:this.queryCount,writes:this.writeCount,bytes,uptimeMs:Date.now()-this.startedAt}}
}

function buildObjectWhere(table,where,driver){const parts=[],params=[];for(const [k,v] of Object.entries(where||{})){parts.push(`${qi(k)}=?`);params.push(driver.encode(table,k,v))}return {sql:parts.join(' AND '),params}}
function filterSQL(table,f,driver){const col=qi(f.field),op=f.op||'==',v=f.value;switch(op){case'==':case'=':return v==null?{sql:`${col} IS NULL`,params:[]}:{sql:`${col}=?`,params:[driver.encode(table,f.field,v)]};case'!=':return v==null?{sql:`${col} IS NOT NULL`,params:[]}:{sql:`${col}<>?`,params:[driver.encode(table,f.field,v)]};case'>':case'>=':case'<':case'<=':return {sql:`${col}${op}?`,params:[driver.encode(table,f.field,v)]};case'in':case'notIn':{const a=Array.isArray(v)?v:[];if(!a.length)return {sql:op==='in'?'0=1':'1=1',params:[]};return {sql:`${col} ${op==='in'?'IN':'NOT IN'} (${a.map(()=>'?').join(',')})`,params:a.map(x=>driver.encode(table,f.field,x))}}case'null':return {sql:`${col} IS NULL`,params:[]};case'notNull':return {sql:`${col} IS NOT NULL`,params:[]};case'between':return {sql:`${col} BETWEEN ? AND ?`,params:[driver.encode(table,f.field,v?.[0]),driver.encode(table,f.field,v?.[1])]};case'contains':return {sql:`CAST(${col} AS TEXT) LIKE ?`,params:[`%${String(v??'')}%`]};case'startsWith':return {sql:`CAST(${col} AS TEXT) LIKE ?`,params:[`${String(v??'')}%`]};default:throw new Error(`Unsupported SQLite filter operator: ${op}`)}}
