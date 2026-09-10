export const testMeta=Object.freeze({id:'web-target',area:'web',version:'3200.0'});
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {WebTarget} from '../src/targets/web/generator.js';
import {STARTER_SOURCE} from '../src/language/scaffold.js';

export function testWebTarget(){
  const compiler=new Compiler({projectRoot:process.cwd()});
  const result=compiler.compile(new SourceFile('starter.swith',STARTER_SOURCE));
  eq(result.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'starter must compile without errors');
  const html=new WebTarget(compiler.extensionHost.registry).generate(result.ir)['index.html'];
  ok(html.length>25000,'web target should be a substantial rendered app');
  for(const route of ['/login','/register','/dashboard','/projects'])ok(html.includes(`data-route="${route}"`),`missing ${route}`);
  ok(html.includes('data-action="route"'),'navigation actions must render');
  ok(html.includes('data-action="auth-in"')&&html.includes('window.__SWITH_STATE__'),'auth/state runtime must render');
  ok(html.includes('data-rpc-load="getDashboard"')&&html.includes('data-rpc-table="getDashboard"'),'starter must render real RPC-backed widgets');
  ok(html.includes('data-rpc="createProject"'),'starter project write must call real RPC');
  ok(html.includes('SWITHCLOUD'),'dashboard brand should render');
}
