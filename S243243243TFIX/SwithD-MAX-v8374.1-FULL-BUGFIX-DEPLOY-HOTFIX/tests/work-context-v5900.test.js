export const testMeta=Object.freeze({id:'work-context-v5900',area:'studio',version:'5900.0'});
import assert from 'node:assert/strict';
import {WorkContextEngine} from '../studio/js/work-context.js';

export function testWorkContextV5900(){
  const engine=new WorkContextEngine();
  let c=engine.infer({source:'database MainDB { model User { id uuid } }\nquery users = select User',cursor:50,surface:'code'});
  assert.equal(c.primary,'data','database/model/query work should foreground Data intent');
  c=engine.infer({source:'function buildDistribution() { return true }',cursor:12,surface:'code',target:{selectedText:'buildDistribution()',symbol:'buildDistribution',symbolKind:'function',file:'app.swith'}});
  assert.equal(c.primary,'dist','exact DIST target must outweigh generic function classification');
  c=engine.infer({source:'workflow AuthFlow { retry 3 }',cursor:20,surface:'workflow',diagnostics:[{level:'error',code:'SWITH_PARSE_ERROR',message:'Expected node'}]});
  assert.equal(c.primary,'workflow','compile errors should preserve the user task context instead of forcing Debug');
  c=engine.infer({source:'page "/" Home {}',cursor:5,surface:'code',runtimeMessage:'Runtime process exited: spawn EADDRINUSE port busy'});
  assert.equal(c.primary,'debug','process/runtime failures should strongly route to Debug');
  engine.record('build production dist',{surface:'dist'});engine.record('inspect artifact manifest',{surface:'dist'});c=engine.infer({source:'',cursor:0,surface:'code'});
  assert.ok(c.ranked.find(x=>x.intent==='dist').score>0,'recent DIST work history must remain an intent signal');
}
