export const testMeta=Object.freeze({id:'parser-advanced',area:'parser',version:'3200.0'});
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
export function testParserAdvanced(){
  const source=`app Advanced {
    database MainDB { model Project { id uuid primary auto name string } }
    server function createProject(name: string) {
      require auth
      return MainDB.Project.add({
        name: name
        status: "active"
      })
    }
    server function listProjects() {
      require auth
      return MainDB.Project
        .where(status == "active")
        .sort(name asc)
        .take(20)
    }
    page "/" Home { view { heading "Advanced" } }
  }`;
  const c=new Compiler({projectRoot:process.cwd()}),r=c.compile(new SourceFile('advanced.swith',source));
  eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'multiline object/chaining must compile');
  eq(r.ir.body.length,1,'all declarations must remain nested in app');
  ok(r.ir.body[0].body.filter(x=>x.op==='function').length===2,'server functions must remain in app scope');
}
