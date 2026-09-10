export const testMeta=Object.freeze({id:'recovery',area:'recovery',version:'3200.0'});
import {ok} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';

export function testRecovery(){
  const source='app Broken { page "/" Home { view { text "hello" } } } }';
  const started=Date.now();
  const result=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('broken.swith',source));
  ok(Date.now()-started<1500,'parser recovery should never hang on an unmatched brace');
  ok(result.diagnostics.some(x=>x.code==='SWITH012'),'unmatched brace should report a useful diagnostic');
}
