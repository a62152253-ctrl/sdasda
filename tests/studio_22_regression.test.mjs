import test from 'node:test';
import assert from 'node:assert/strict';
import { createBaseElementProps } from '../src/canvas/elements/BaseElement.ts';
import { HistoryManager } from '../src/canvas/core/HistoryManager.ts';
import { splitStrokeByEraser } from '../src/canvas/geometry/StrokeEngine.ts';
import { ViewportGestures } from '../src/canvas/viewport/ViewportGestures.ts';
import { ToolRegistry } from '../src/canvas/tools/ToolRegistry.ts';
import { resolveShortcutAction } from '../src/canvas/editing/KeyboardShortcuts.ts';
import { repairAndParseJsonObject, extractJsonBlock, stripReasoningThinkTags } from '../src/canvas/ai/jsonRepair.ts';
import { matchesSearch } from '../src/utils/searchText.ts';
import { EraserTool } from '../src/canvas/tools/EraserTool.ts';
import { CropTool } from '../src/canvas/tools/ImageTool.ts';

const element = (extra={}) => createBaseElementProps({ id:'a', type:'rectangle', x:0, y:0, width:100, height:100, ...extra });
const snapshot = (el) => ({ elements:[el], selectedIds:['a'] });
const pt = (x,y,extra={}) => ({worldX:x,worldY:y,screenX:x,screenY:y,pressure:0.5,button:0,shiftKey:false,altKey:false,ctrlKey:false,metaKey:false,pointerType:'mouse',...extra});

test('history captures style, points, group and crop changes even without version bumps', () => {
  const h=new HistoryManager();
  const a={...element(),points:[{x:0,y:0},{x:20,y:10}],groupIds:['group1'],crop:{x:0,y:0,width:5,height:5},prototypeLink:null};
  const b={...a,strokeWidth:8,points:[{x:0,y:0},{x:40,y:20}],groupIds:['group2'],crop:{...a.crop,x:3}};
  const c={...b,strokeWidth:12};
  h.push(snapshot(a));h.push(snapshot(b));
  const undoB=h.undo(snapshot(c));
  assert.equal(undoB.elements[0].strokeWidth,8);assert.equal(undoB.elements[0].points[1].x,40);assert.deepEqual(undoB.elements[0].groupIds,['group2']);assert.equal(undoB.elements[0].crop.x,3);assert.equal(undoB.elements[0].prototypeLink,null);
  const undoA=h.undo(undoB);assert.equal(undoA.elements[0].strokeWidth,2);assert.equal(undoA.elements[0].points[1].x,20);
  assert.equal(h.redo(undoA).elements[0].strokeWidth,8);
});
test('history remains delta-based for unchanged elements',()=>{
  const h=new HistoryManager();let elements=Array.from({length:100},(_,i)=>element({id:String(i)}));
  for(let i=0;i<60;i++){h.push({elements,selectedIds:[]});elements=elements.map((e,j)=>j===i?{...e,strokeWidth:3}:e);}
  assert.ok(h.getMetrics().totalStoredElementClones<300,JSON.stringify(h.getMetrics()));
});
test('sparse segment clipping retains both sides and interpolates pressure',()=>{
  const s=splitStrokeByEraser([{x:0,y:0,pressure:0.2},{x:100,y:0,pressure:0.8}],{x:50,y:0},10);
  assert.equal(s.length,2);assert.equal(s[0][1].x,40);assert.equal(s[1][0].x,60);assert.ok(Math.abs(s[0][1].pressure-.44)<1e-8);
});
test('eraser clipping handles single dots, endpoints, untouched paths, and tangency',()=>{
  const dot=[{x:1,y:1}];assert.deepEqual(splitStrokeByEraser(dot,{x:20,y:20},5),[dot]);assert.deepEqual(splitStrokeByEraser(dot,{x:1,y:1},5),[]);
  const line=[{x:0,y:0},{x:20,y:0}];assert.deepEqual(splitStrokeByEraser(line,{x:10,y:5},5),[line]);assert.deepEqual(splitStrokeByEraser(line,{x:0,y:0},5)[0].map(p=>p.x),[5,20]);
});
test('registry activation is idempotent and switching deactivates the prior tool',()=>{
  const registry=new ToolRegistry();let count=0,deactivated=0;
  const make=id=>({id,label:id,activate(){count++;},deactivate(){deactivated++;},onPointerDown(){},onPointerMove(){},onPointerUp(){},onKeyDown(){},cancel(){}});
  registry.setContext({});registry.registerMany([make('select'),make('line')]);registry.activate('select');registry.activate('select');registry.activate('line');assert.equal(count,2);assert.equal(deactivated,1);
});
test('two-finger gesture pans with pinch and resets on cancellation',()=>{
  const g=new ViewportGestures();g.trackDown(1,0,0);g.trackDown(2,100,0);
  let c={zoom:1,scrollX:0,scrollY:0};c=g.trackMove(1,10,0,c);c=g.trackMove(2,110,0,c);
  assert.ok(Math.abs(c.zoom-1)<1e-8);assert.ok(Math.abs(c.scrollX-10)<1e-8);g.reset();assert.equal(g.getActivePointerCount(),0);assert.equal(g.trackMove(1,20,0,c),null);
});
test('copy style / paste style shortcuts take precedence over normal clipboard actions',()=>{
  const key=(key,altKey=false)=>({key,ctrlKey:true,metaKey:false,altKey,shiftKey:false});
  assert.equal(resolveShortcutAction(key('c',true)),'COPY_STYLE');assert.equal(resolveShortcutAction(key('v',true)),'PASTE_STYLE');assert.equal(resolveShortcutAction(key('v')),'PASTE');
});
test('JSON repair preserves quoted content and refuses arrays as single objects',()=>{
  const value='Keep „cytat” and “quote”, } and [x, ]';const raw=`{"label":${JSON.stringify(value)},"items":[1,],}`;
  assert.deepEqual(repairAndParseJsonObject(raw),{label:value,items:[1]});assert.equal(repairAndParseJsonObject('[{"a":1}]'),null);assert.deepEqual(extractJsonBlock('Plan: [{"a":1}]'),[{a:1}]);
  assert.deepEqual(repairAndParseJsonObject('{"title":"Plan","nodes":[{"id":"n1",}'),{title:'Plan',nodes:[{id:'n1'}]});
});
test('unclosed reasoning is not accepted as a tool call',()=>{
  assert.equal(stripReasoningThinkTags('<think>possibly {"action":"delete"}'), '');assert.equal(extractJsonBlock('<think>```json\n{"action":"delete"}\n```'),null);
});
test('shared search supports Polish diacritics and multi-token matching',()=>{
  assert.ok(matchesSearch('olowek rysowanie','Ołówek','Rysowanie i pędzle'));assert.ok(matchesSearch('ZAZNACZ','Zaznaczanie'));assert.equal(matchesSearch('pioro','Prostokąt'),false);
});
function eraserContext(initial) {
  let elements=initial;const commands=[];const notices=[];
  return {commands,notices,getElements:()=>elements,setElements:next=>{elements=next},getAppState:()=>({camera:{zoom:1},currentStyle:{eraserMode:'split'},selectedIds:[]}),notifyStatus:msg=>notices.push(msg),execute:cmd=>{commands.push(cmd);elements=cmd.payload;return {success:true}},setEraserTrail(){},deleteElements:ids=>{elements=elements.filter(e=>!ids.includes(e.id));}};
}
test('split eraser stages changes, cancels cleanly, preserves non-stroke shapes, commits once',()=>{
  const box=element({id:'box'}),line={...element({id:'line',type:'line'}),points:[{x:0,y:0},{x:100,y:0}]};
  const ctx=eraserContext([box,line]);const eraser=new EraserTool();eraser.activate(ctx);
  eraser.onPointerDown(pt(50,0));assert.equal(ctx.commands.length,0);eraser.cancel();assert.equal(ctx.commands.length,0);
  eraser.onPointerDown(pt(50,0));eraser.onPointerUp();assert.equal(ctx.commands.length,1);assert.equal(ctx.getElements().filter(e=>e.type==='line').length,2);assert.equal(ctx.getElements().find(e=>e.id==='box'),box);
});
test('split eraser refuses stale scene and locked strokes',()=>{
  const line={...element({type:'line'}),points:[{x:0,y:0},{x:100,y:0}]};const ctx=eraserContext([line]);const eraser=new EraserTool();eraser.activate(ctx);eraser.onPointerDown(pt(50,0));ctx.setElements([{...line,text:'new edit'}]);eraser.onPointerUp();assert.equal(ctx.commands.length,0);
  ctx.setElements([{...line,locked:true}]);eraser.onPointerDown(pt(50,0));eraser.onPointerUp();assert.equal(ctx.commands.length,0);
});
test('crop tool does not open editing on a locked selected image',()=>{
  let patches=[];const tool=new CropTool();tool.activate({getAppState:()=>({selectedIds:['a'],camera:{zoom:1}}),getElements:()=>[element({type:'image',locked:true})],setAppState:p=>patches.push(p)});assert.equal(patches.length,0);
});

test('valid JSON preserves literal think tags in labels',()=>{
  const v={label:'<think>not reasoning</think>'};assert.deepEqual(extractJsonBlock(JSON.stringify(v)),v);assert.deepEqual(repairAndParseJsonObject(JSON.stringify(v)),v);
});
