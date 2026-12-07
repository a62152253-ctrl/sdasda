import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEFAULT_TOOL_PINS, MAX_TOOL_PINS, readToolPins, toggleToolPin } from '../src/canvas/ui/toolbarPins.ts';
const source = fs.readFileSync('src/canvas/ui/FloatingToolbar.tsx','utf8');
const valid = [...source.matchAll(/\{ id: '([a-z0-9_-]+)', label:/g)].map(m=>m[1]);
const all = [...fs.readFileSync('src/canvas/core/types.ts','utf8').match(/export type ToolId =([\s\S]*?);/)[1].matchAll(/'([a-z0-9_-]+)'/g)].map(m=>m[1]);
test('all 41 tools remain discoverable and unique',()=>{
 assert.equal(valid.length,41);assert.deepEqual([...new Set(valid)].sort(),[...all].sort());
});
test('fresh, corrupt and wrong-shaped storage restore 5 defaults',()=>{
 assert.equal(MAX_TOOL_PINS,5);assert.deepEqual(DEFAULT_TOOL_PINS,['select','hand','rectangle','arrow','pencil']);
 for(const raw of [null,'{bad','{}','null','"text"']) assert.deepEqual(readToolPins(raw,valid),DEFAULT_TOOL_PINS);
});
test('saved pins remove duplicates and unknown values and cap at five',()=>{
 assert.deepEqual(readToolPins(JSON.stringify(['invalid','select','select',null,'text','note','line','brush','eraser']),valid),['select','text','note','line','brush']);
 assert.deepEqual(readToolPins('[]',valid),[]);
});
test('pins can be replaced without silently evicting others',()=>{
 const original=[...DEFAULT_TOOL_PINS];assert.deepEqual(toggleToolPin(original,'text',valid),original);
 const removed=toggleToolPin(original,'hand',valid);assert.equal(removed.length,4);
 const added=toggleToolPin(removed,'text',valid);assert.deepEqual(added,['select','rectangle','arrow','pencil','text']);
 assert.deepEqual(readToolPins(JSON.stringify(added),valid),added);assert.deepEqual(original,DEFAULT_TOOL_PINS);
 assert.deepEqual(toggleToolPin(removed,'unknown',valid),removed);
});
