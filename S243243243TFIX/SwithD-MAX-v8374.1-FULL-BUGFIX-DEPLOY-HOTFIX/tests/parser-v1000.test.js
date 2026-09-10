export const testMeta=Object.freeze({id:'parser-v1000',area:'parser',version:'3200.0'});
import {ok} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
export function testParserV1000(){const src=`app Logic {
 async server function process(items: array) {
  require auth
  const limit: int = 10
  let total: int = 0
  total = total + 1
  if total >= 1 && true {
   foreach item in items {
    total = total + 1
   }
  } else {
   throw "invalid"
  }
  try {
   return await service.call(total)
  } catch (error) {
   throw error
  }
 }
 page "/" Home { view { heading "Home" } }
}`;const r=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('logic.swith',src));const errors=r.diagnostics.filter(x=>(x.level||'error')==='error');ok(errors.length===0,`parser v1000 errors: ${errors.map(x=>x.message).join('; ')}`);const fn=r.ir.body[0].body.find(x=>x.op==='function');ok(fn.async===true&&fn.server===true);ok(fn.body.some(x=>x.op==='const'));ok(fn.body.some(x=>x.op==='assign'));ok(fn.body.some(x=>x.op==='if'));ok(fn.body.some(x=>x.op==='try'))}
