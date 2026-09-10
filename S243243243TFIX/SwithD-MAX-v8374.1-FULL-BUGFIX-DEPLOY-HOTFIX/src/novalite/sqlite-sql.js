import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/sqlite-sql.js',area:'novalite',role:'sqlite-sql',version:'3200.0.0'});
const mapType=t=>({uuid:'TEXT',email:'TEXT',url:'TEXT',password:'TEXT',hash:'TEXT',string:'TEXT',text:'TEXT',int:'INTEGER',integer:'INTEGER',float:'REAL',number:'REAL',money:'REAL',bool:'INTEGER',datetime:'TEXT',date:'TEXT',json:'TEXT',binary:'BLOB'}[t]||'TEXT');
const quoteIdent=s=>`"${String(s).replaceAll('"','""')}"`;
const sqlDefault=(value,type)=>{
  if(value==null)return '';
  const v=String(value);
  if(v==='now'&&(type==='datetime'||type==='date'))return ' DEFAULT CURRENT_TIMESTAMP';
  if(v==='true')return ' DEFAULT 1';if(v==='false')return ' DEFAULT 0';if(v==='null')return ' DEFAULT NULL';
  if(/^[-+]?\d+(?:\.\d+)?$/.test(v))return ` DEFAULT ${v}`;
  if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))return ` DEFAULT '${v.slice(1,-1).replaceAll("'","''")}'`;
  return ` DEFAULT '${v.replaceAll("'","''")}'`;
};
export function schemaToSQLite(schema){
  const out=['PRAGMA foreign_keys = ON;'];
  for(const db of schema)for(const t of db.tables){
    const cols=t.fields.length?t.fields.map(f=>`  ${quoteIdent(f.name)} ${mapType(f.type)}${f.mods.includes('primary')?' PRIMARY KEY':''}${f.mods.includes('unique')?' UNIQUE':''}${f.mods.includes('required')||f.mods.includes('notnull')?' NOT NULL':''}${sqlDefault(f.default,f.type)}`).join(',\n'):'  id TEXT PRIMARY KEY';
    out.push(`CREATE TABLE IF NOT EXISTS ${quoteIdent(t.name)} (\n${cols}\n);`);
    const seen=new Set();
    for(const idx of t.indexes||[]){const valid=(idx.fields||[]).filter(name=>t.fields.some(f=>f.name===name));if(!valid.length)continue;const key=`${idx.unique?'U':'I'}:${valid.join(',')}`;if(seen.has(key))continue;seen.add(key);out.push(`CREATE ${idx.unique?'UNIQUE ':''}INDEX IF NOT EXISTS ${quoteIdent(idx.name)} ON ${quoteIdent(t.name)}(${valid.map(quoteIdent).join(', ')});`)}
  }
  return out.join('\n\n')+'\n';
}
