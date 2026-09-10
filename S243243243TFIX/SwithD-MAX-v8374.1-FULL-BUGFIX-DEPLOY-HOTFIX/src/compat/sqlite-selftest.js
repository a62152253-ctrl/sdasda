import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync,sqliteCompatibilityInfo} from './sqlite-sync.js';
const dir=path.resolve(process.env.SWITH_SQLITE_TEST_DIR||'.swith');fs.mkdirSync(dir,{recursive:true});const file=path.join(dir,'compat-selftest.sqlite');try{fs.rmSync(file,{force:true})}catch{}
const db=new DatabaseSync(file);db.exec('CREATE TABLE IF NOT EXISTS t(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL);');const r=db.prepare('INSERT INTO t(name) VALUES(?)').run('swith');const row=db.prepare('SELECT id,name FROM t WHERE name=? LIMIT 1').get('swith');if(!row||row.name!=='swith')throw new Error('SQLite compatibility read/write verification failed');console.log(JSON.stringify({ok:true,info:sqliteCompatibilityInfo(),row,lastInsertRowid:r.lastInsertRowid}));db.close();try{fs.rmSync(file,{force:true})}catch{}
