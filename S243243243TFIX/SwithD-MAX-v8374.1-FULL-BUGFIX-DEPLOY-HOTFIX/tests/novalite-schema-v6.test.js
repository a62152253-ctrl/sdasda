export const testMeta=Object.freeze({id:'novalite-schema-v6',area:'novalite',version:'3200.0'});
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {extractSchema} from '../src/novalite/schema.js';
import {schemaToSQLite} from '../src/novalite/sqlite-sql.js';

export function testNovaLiteSchemaV6(){
  const source=`app Db {
    database MainDB {
      model User {
        id uuid primary auto
        email email unique index
        role string default "member"
        active bool default true
        createdAt datetime default now
        index(role, createdAt)
      }
    }
    page "/" Home { view { table "UI table" { columns "A,B" rowdata "1,2" } } }
  }`;
  const c=new Compiler({projectRoot:process.cwd()}),r=c.compile(new SourceFile('db.swith',source));
  eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'schema fixture must compile');
  const schema=extractSchema(r.ir),user=schema[0].tables[0];
  ok(!user.fields.some(x=>x.name==='index'),'index directive must not become a field');
  ok(user.indexes.some(x=>x.fields.join(',')==='role,createdAt'),'composite index must be represented in NovaLite schema');
  ok(user.indexes.some(x=>x.fields[0]==='email'),'field index modifier must be represented in NovaLite schema');
  const sql=schemaToSQLite(schema);
  ok(!sql.includes('"index" TEXT'),'SQLite target must not emit fake index column');
  ok(sql.includes('idx_User_role_createdAt'),'SQLite target must emit composite index');
  ok(sql.includes('idx_User_email'),'SQLite target must emit field index');
  ok(sql.includes("DEFAULT 'member'")&&sql.includes('DEFAULT 1')&&sql.includes('DEFAULT CURRENT_TIMESTAMP'),'SQLite defaults must compile');
  ok(!sql.includes('UI table'),'UI table must never enter NovaLite schema');
}
