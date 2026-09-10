export const testMeta=Object.freeze({id:'web-runtime-v2000',area:'web',version:'3200.0'});
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';import {WebTarget} from '../src/targets/web/generator.js';

export function testWebRuntimeV2000(){
  const src=`app Web {
    state {
      email = ""
      password = ""
      projectName = ""
      dashboard = null
    }
    page "/login" Login {
      view {
        input "Email" bind email type email
        input "Password" bind password type password
        button "Sign in" -> auth.login "/dashboard"
      }
    }
    page "/dashboard" Dashboard {
      view {
        input "Project" bind projectName
        button "Create" -> rpc createProject projectName
        rpcLoad "getDashboard" into dashboard
        rpcTable "getDashboard" "Projects" field projects columns "name,status"
      }
    }
  }`;
  const c=new Compiler({projectRoot:process.cwd()}),r=c.compile(new SourceFile('web.swith',src));
  eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0);const html=new WebTarget(c.extensionHost.registry).generate(r.ir)['index.html'];
  ok(html.includes("window.__SWITH_API_BASE__")&&html.includes("DEV_RUNTIME?'/__swith':''"),'Studio/deploy API base selection must be emitted');
  ok(html.includes("'/auth/'")&&html.includes("'/rpc/'"),'auth/RPC routes must be emitted');
  ok(html.includes('data-rpc-load="getDashboard"'),'rpcLoad must render');
  ok(html.includes('data-rpc-table="getDashboard"'),'rpcTable must render');
  ok(html.includes('data-action="rpc"')&&html.includes('data-rpc="createProject"'),'RPC button action must render');
  ok(html.includes('/\\{\\{\\s*([\\w.]+)\\s*\\}\\}/g'),'template binding regex must survive code generation');
}
