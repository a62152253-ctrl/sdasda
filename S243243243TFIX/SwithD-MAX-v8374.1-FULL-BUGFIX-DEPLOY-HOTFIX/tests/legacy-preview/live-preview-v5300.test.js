export const testMeta=Object.freeze({id:'live-preview-v5300',area:'studio',version:'5300.0'});
import assert from 'node:assert/strict';
import {PreviewService} from '../src/platform/preview-service.js';

const html=(body='A',script='console.log("runtime")')=>`<!doctype html><html><head><style>.x{color:red}</style></head><body><div id="sw-app"><section class="sw-page" data-route="/">${body}</section></div><div id="sw-toast"></div><script>${script}</script></body></html>`;
export function testLivePreviewV5300(){
  const p=new PreviewService();
  const first=p.update(html('A'),{routes:[{route:'/',name:'Home'}],compileMs:12,diagnostics:[]});assert.equal(first.ok,true);assert.equal(first.mode,'reload');const firstId=first.buildId;
  const doc=p.document();assert.match(doc,/swith-preview-bridge/);assert.match(doc,/swith-generated-style/);assert.match(doc,new RegExp(firstId));
  const soft=p.update(html('B'),{routes:[{route:'/',name:'Home'}],compileMs:8,diagnostics:[]});assert.equal(soft.mode,'soft','view-only change should hot patch without resetting runtime');assert.notEqual(soft.buildId,firstId);assert.match(p.fragment(soft.buildId).app,/B/);
  const soft2=p.update(html('B2'),{routes:[{route:'/',name:'Home'}],compileMs:7,diagnostics:[]});assert.equal(soft2.mode,'soft');assert.match(p.fragment(soft.buildId).app,/B/,'previous HMR fragment must remain retrievable after a newer build');assert.match(p.fragment(soft2.buildId).app,/B2/);
  const deployed=p.applicationDocument();assert.match(deployed,/B2/);assert.doesNotMatch(deployed,/swith-preview-bridge/,'app-only deploy document must not expose preview bridge');
  const failed=p.update(html('BROKEN','different runtime'),{diagnostics:[{level:'error',code:'X',message:'broken'}]});assert.equal(failed.ok,false);assert.equal(p.snapshot().buildId,soft2.buildId,'compile error must preserve last successful preview');assert.match(p.document(),/B2/);assert.doesNotMatch(p.document(),/BROKEN/);
  const reload=p.update(html('C','console.log("changed runtime")'),{diagnostics:[]});assert.equal(reload.mode,'reload','runtime changes should use controlled reload');
  const ev=p.clientEvent({type:'runtime.error',data:{message:'boom'},href:'http://preview/'});assert.equal(ev.type,'runtime.error');assert.equal(p.snapshot().events.at(-1).data.message,'boom');
  const restarted=p.restart();assert.equal(restarted.status,'ready');
}
