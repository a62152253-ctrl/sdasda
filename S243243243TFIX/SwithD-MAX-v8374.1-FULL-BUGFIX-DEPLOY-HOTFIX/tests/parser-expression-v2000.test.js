export const testMeta=Object.freeze({id:'parser-expression-v2000',area:'parser',version:'3200.0'});
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {extractSchema} from '../src/novalite/schema.js';

export function testParserExpressionV2000(){
  const src=`app X {
    database MainDB {
      model User {
        id uuid primary auto
        email email unique index
        index(email)
      }
    }
    server function touch(email: email) {
      require auth
      log.info("touch")
      MainDB.User.add({ email: email })
      return true
    }
  }`;
  const r=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('expr.swith',src));
  eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'expression source must compile');
  const json=JSON.stringify(r.ir);
  ok(json.includes('"op":"expression"'),'method calls must compile to expression statements');
  const schema=extractSchema(r.ir),user=schema[0].tables.find(x=>x.name==='User');
  ok(user,'User schema must exist');
  ok(!user.fields.some(x=>x.name==='index'),'index(...) must not become a fake field');
  ok(user.indexes.some(x=>x.fields.includes('email')),'schema index must survive parser expression support');
}
