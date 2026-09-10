export const testMeta=Object.freeze({id:'screens-render-store-v7300',area:'screens',version:'7300.0'});
import assert from 'node:assert/strict';
import {RenderBuildStore} from '../src/platform/render-build-store.js';
import {ScreenService} from '../src/platform/screen-service.js';

const html=(body='A',script='console.log("runtime")')=>`<!doctype html><html><head><style>.x{color:red}</style></head><body><div id="sw-app"><section class="sw-page" data-route="/"><main>${body}</main></section><section class="sw-page" data-route="/dashboard"><button data-swith-node="n-dashboard" data-action="openPanel">Dashboard</button></section></div><div id="sw-toast"></div><script>${script}</script></body></html>`;

export function testScreensRenderStoreV7300(){
  const store=new RenderBuildStore();
  const first=store.update(html('A'),{routes:[{route:'/',name:'Home'},{route:'/dashboard',name:'Dashboard'}],compileMs:12,diagnostics:[]});
  assert.equal(first.ok,true);assert.equal(first.mode,'snapshot');const firstId=first.buildId;
  const frozen=store.snapshotDocument(firstId,'/dashboard');assert.match(frozen,/data-swith-snapshot=/);assert.match(frozen,/swith-snapshot-freeze/);assert.doesNotMatch(frozen,/new\s+EventSource/);
  const second=store.update(html('B'),{routes:[{route:'/',name:'Home'},{route:'/dashboard',name:'Dashboard'}],compileMs:8,diagnostics:[]});
  assert.notEqual(second.buildId,firstId);assert.match(store.applicationDocument(firstId),/>A</);assert.match(store.applicationDocument(second.buildId),/>B</,'immutable history must retain both builds');
  const failed=store.update(html('BROKEN'),{diagnostics:[{level:'error',code:'X',message:'broken'}]});assert.equal(failed.ok,false);assert.equal(store.snapshot().buildId,second.buildId,'compile error must preserve last-good screen build');

  const screens=new ScreenService();
  const intelligence={revision:42,screenGraph:[{id:'screen-dashboard',name:'Dashboard',route:'/dashboard',nodeId:'n-dashboard',states:['loading','empty']}],symbols:[{id:'symbol-dashboard',nodeId:'n-dashboard',name:'DashboardButton',file:'pages/dashboard.swith'}],graph:{edges:[]}};
  const built=screens.update(html('C'),{routes:[{route:'/',name:'Home'},{route:'/dashboard',name:'Dashboard'}],intelligence,revision:42});assert.equal(built.ok,true);
  const catalog=screens.catalog();const dashboard=catalog.find(x=>x.route==='/dashboard');assert.ok(dashboard);assert.deepEqual(dashboard.states,['default','loading','empty']);
  const matrix=screens.matrix({screen:dashboard.id});assert.equal(matrix.length,5);assert.ok(matrix.some(x=>x.id==='ultrawide'));
  const map=screens.interactionMap({screen:dashboard.id});assert.equal(map.elements[0].sourceSymbol.name,'DashboardButton');
  const exact=screens.inspect({screen:dashboard.id,nodeId:'n-dashboard'});assert.equal(exact.exactTarget,true);assert.equal(exact.symbol.file,'pages/dashboard.swith');
}
