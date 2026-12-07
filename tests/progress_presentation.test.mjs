import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizePipelineProgress } from '../src/canvas/ai/pipeline/progressPresentation.ts';
const event = (statuses, percent = 50) => ({stages: Array.from({length:16}, (_,i)=>({stage:i+1,status:statuses[i]??'pending'})),percent});
test('phase grouping covers all 16 stages without gaps',()=>{
 const p=summarizePipelineProgress(event(Array(16).fill('completed')));
 assert.equal(p.completed,16); assert.equal(p.skipped,0); assert.equal(p.phases.length,5);
 assert.deepEqual(p.phases.flatMap(x=>Array.from({length:x.to-x.from+1},(_,i)=>x.from+i)),Array.from({length:16},(_,i)=>i+1));
 assert.ok(p.phases.every(x=>x.status==='completed'));
});
test('skipped stages never inflate completed count',()=>{
 const p=summarizePipelineProgress(event(['skipped','skipped','completed','running']));
 assert.equal(p.skipped,2); assert.equal(p.completed,1); assert.equal(p.phases[0].status,'skipped'); assert.equal(p.phases[1].status,'running');
});
test('failure and cancellation override partial completion',()=>{
 const p=summarizePipelineProgress(event(['completed','failed','cancelled','running']));
 assert.equal(p.phases[0].status,'failed'); assert.equal(p.phases[1].status,'cancelled');
});
test('invalid percent is bounded without inventing progress',()=>{
 for(const [input,expected] of [[-5,0],[150,100],[NaN,0],[0,0]]) assert.equal(summarizePipelineProgress(event([],input)).percent,expected);
});
