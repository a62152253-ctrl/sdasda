export const testMeta=Object.freeze({id:'server-v1000',area:'server',version:'3200.0'});
import {ok} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {ServerTarget} from '../src/targets/server/generator.js';
export function testServerV1000(){const src=`app ServerApp {
 capacity users 2000000
 server function createThing(name: string) {
  require auth
  idempotent required
  const x: string = name
  return x
 }
 page "/" Home { view { heading "Home" } }
}`;const r=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('server.swith',src));const files=new ServerTarget().generate(r.ir);ok(files['server.mjs'].includes('/ready'));ok(files['rpc-handlers.mjs'].includes('createThing'));const manifest=JSON.parse(files['server-manifest.json']);ok(manifest.architecture.expectedUsers===2000000);ok(manifest.security.secureCookies===true)}
