export const testMeta=Object.freeze({id:'debugger-safety-v5900',area:'runtime',version:'5900.0'});
import assert from 'node:assert/strict';
import {RuntimeDebugger} from '../src/runtime/debugger.js';

export function testDebuggerSafetyV5900(){
  const dbg=new RuntimeDebugger(),scope={get:key=>({count:4,name:'Swith',ready:true})[key]};
  const valid=dbg.addBreakpoint({op:'call',condition:'count >= 4'});
  assert.equal(dbg.matches({op:'call'},{scope})?.id,valid.id,'supported true condition should match');
  dbg.removeBreakpoint(valid.id);
  const strict=dbg.addBreakpoint({op:'call',condition:'name === "Swith"'});
  assert.equal(dbg.matches({op:'call'},{scope})?.id,strict.id,'strict equality condition should work');
  dbg.removeBreakpoint(strict.id);
  dbg.addBreakpoint({op:'call',condition:'count + 1 > 4'});
  assert.equal(dbg.matches({op:'call'},{scope}),null,'unsupported conditional syntax must fail closed instead of pausing unexpectedly');
  dbg.addWatch('count');dbg.addWatch('ready');assert.deepEqual(dbg.status().watches,['count','ready']);dbg.removeWatch('count');assert.deepEqual(dbg.status().watches,['ready']);
  dbg.enterFunction('outer');dbg.enterFunction('inner');const state=dbg.stepOut();assert.equal(state.callStack.length,2);assert.equal(dbg.mode,'stepOut');assert.equal(dbg.targetDepth,2);
}
