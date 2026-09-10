export const testMeta=Object.freeze({id:'semantic-v6',area:'semantic',version:'3200.0'});
import {ok} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';

const compile=source=>new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('semantic-v6.swith',source));
const codes=result=>new Set((result.diagnostics||[]).map(x=>x.code));

export function testSemanticV6(){
  const duplicate=compile(`app Semantic {
    state { email = "" }
    page "/same" First { view { input "Email" bind missing required } }
    page "/same" Second { view { button "Ghost" -> switch Missing } }
    server function createThing(name: string) { return name }
  }`);
  const d=codes(duplicate);
  ok(d.has('SWITH220'),'duplicate routes must be diagnosed');
  ok(d.has('SWITH230'),'missing UI binding state must be diagnosed');
  ok(d.has('SWITH223'),'invalid navigation target must be diagnosed');
  ok(d.has('SWITH260'),'mutating server functions without guard must be diagnosed');

  const model=compile(`app Data {
    database MainDB {
      model User {
        id uuid primary auto
        password string password
        password string
      }
    }
    page "/" Home { view { heading "Home" } }
  }`);
  const m=codes(model);
  ok(m.has('SWITH240'),'duplicate model fields must be diagnosed');
  ok(m.has('SWITH241'),'password-like non-hash field must be warned');

  const secret=compile(`app Secret {
    apiKey "abcdefghijklmnop"
    page "/" Home { view { heading "Home" } }
  }`);
  ok(codes(secret).has('SWITH270'),'hardcoded secret must be diagnosed');
}
