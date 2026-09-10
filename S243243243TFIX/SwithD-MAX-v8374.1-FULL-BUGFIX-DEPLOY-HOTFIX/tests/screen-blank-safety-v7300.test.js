export const testMeta=Object.freeze({id:'screen-blank-safety-v7300',area:'screens',version:'6000.0'});
import assert from 'node:assert/strict';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {WebTarget} from '../src/targets/web/generator.js';
import {RenderBuildStore} from '../src/platform/render-build-store.js';

export function testScreenBlankSafetyV7300(){
  const source=`app PreviewSafety {
    state { email = "" }
    page "/login" Login {
      view {
        heading "Visible without JS boot" level 1
        input "Email" bind email
      }
    }
  }`;
  const compiler=new Compiler(),result=compiler.compile(new SourceFile('app.swith',source));
  assert.equal(result.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
  const html=new WebTarget(compiler.extensionHost.registry).generate(result.ir)['index.html'];
  assert.match(html,/class="sw-page active"[^>]*data-route="\/login"/,'the first generated page must be visible before runtime boot');
  assert.match(html,/const SW_SESSION=\{get\(key\)\{try\{/,'session storage access must be guarded');
  assert.doesNotMatch(html,/let SW_TOKEN=sessionStorage\.getItem/,'an unavailable sessionStorage must not abort application boot');
  assert.match(html,/document\.documentElement\.dataset\.swithBoot='ready'/);

  const preview=new RenderBuildStore({historyLimit:8}),good=preview.update(html,{routes:[{route:'/login',name:'Login'}],diagnostics:[]});
  assert.equal(good.ok,true);assert.ok(good.buildId);assert.equal(good.pageCount,1);assert.ok(good.appBytes>0);
  const before=preview.snapshot();assert.equal(before.status,'ready');assert.equal(before.pageCount,1);

  const structurallyBlank='<!doctype html><html><head><style>.sw-page{display:none}</style></head><body><div id="sw-app"></div><div id="sw-toast"></div><script>window.x=1</script></body></html>';
  const rejected=preview.update(structurallyBlank,{routes:[{route:'/login',name:'Login'}],diagnostics:[]});
  assert.equal(rejected.ok,false);assert.equal(rejected.status,'screen-error');assert.equal(preview.snapshot().buildId,before.buildId,'structurally blank output must never replace last-good screen build');
  assert.ok(preview.snapshot().renderErrors.some(x=>x.code==='SWITH_SCREEN_EMPTY_APP'));
  assert.match(preview.applicationDocument(),/Visible without JS boot/,'last-good screen document must remain renderable after a rejected build');

  const compileRejected=preview.update(html,{routes:[{route:'/login',name:'Login'}],diagnostics:[{level:'error',code:'TEST',message:'broken'}]});
  assert.equal(compileRejected.ok,false);assert.equal(preview.snapshot().buildId,before.buildId,'compile errors must preserve last-good screen build');
}
