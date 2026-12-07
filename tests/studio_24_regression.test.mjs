import test from 'node:test';
import assert from 'node:assert/strict';
import { rankCanvasActions } from '../src/canvas/editing/commandSearch.ts';
import { ActionRegistry } from '../src/canvas/editing/ActionRegistry.ts';
import { moveToolPin, readRecentTools, DEFAULT_TOOL_PINS } from '../src/canvas/ui/toolbarPins.ts';
import { buildMinimapProjection } from '../src/canvas/viewport/MinimapProjection.ts';
import { computeFitToContentCamera } from '../src/canvas/viewport/FitToContent.ts';
import { createBaseElementProps } from '../src/canvas/elements/BaseElement.ts';
import { LocalSceneStorage } from '../src/canvas/persistence/LocalSceneStorage.ts';
import { AutosaveManager } from '../src/canvas/persistence/AutosaveManager.ts';
import { localBoardsService } from '../src/services/localBoardsService.ts';
import { callGeminiChatCompletionRaw } from '../src/canvas/ai/geminiByokClient.ts';
import { callCompatChatCompletionRaw } from '../src/canvas/ai/openAiCompatByokClient.ts';
import { callGroqChatCompletionRaw, setGroqApiKey } from '../src/canvas/ai/groqByokClient.ts';

const el = (extra={}) => ({...createBaseElementProps({ id:'a', type:'rectangle', x:0, y:0, width:100, height:50, ...extra }), ...extra});
const scene = (title, files={}) => ({elements:[el({text:title})],files,appState:{canvasTitle:title, theme:'dark'}});
const ok = () => ({ok:true,backend:'localstorage',savedAt:Date.now()});
const actions = [{id:'tool_pencil',label:'Narzędzie: Ołówek',shortcut:'1',category:'Narzędzia',keywords:['Rysowanie'],perform(){}},{id:'tool_pen',label:'Narzędzie: Pióro',shortcut:'2',category:'Narzędzia',keywords:['Rysowanie'],perform(){}},{id:'tool_connector',label:'Narzędzie: Łącznik',shortcut:'⇧A',category:'Narzędzia',keywords:['Inteligentny łącznik'],perform(){}}];

test('command search ranks exact labels, supports Polish text, shortcuts, categories and multiple terms',()=>{
  assert.equal(rankCanvasActions(actions,'olowek')[0].id,'tool_pencil');
  assert.equal(rankCanvasActions(actions,'shift+a')[0].id,'tool_connector');
  assert.deepEqual(rankCanvasActions(actions,'rysowanie pioro').map(a=>a.id),['tool_pen']);
  assert.deepEqual(rankCanvasActions(actions,'unknown'),[]);
  assert.equal(rankCanvasActions(actions,'tool connector')[0].id,'tool_connector');
  const r=new ActionRegistry();r.registerMany(actions);assert.equal(r.search('lacznik')[0].id,'tool_connector');
});
test('pin reordering is bounded and recent history rejects duplicates and unavailable tools',()=>{
  const ids=[...DEFAULT_TOOL_PINS,'line','text','note'];
  assert.deepEqual(moveToolPin(DEFAULT_TOOL_PINS,'hand',-1,ids),['hand','select','rectangle','arrow','pencil']);
  assert.deepEqual(moveToolPin(DEFAULT_TOOL_PINS,'select',-1,ids),DEFAULT_TOOL_PINS);
  assert.deepEqual(readRecentTools('["text","text","line","invalid","note"]',ids),['text','line','note']);
  assert.deepEqual(readRecentTools('invalid',ids),[]);
});
test('minimap world viewport uses pixel scroll divided by zoom',()=>{
  const p=buildMinimapProjection([el()],[],{scrollX:-400,scrollY:200,zoom:2},800,600);
  assert.ok(Math.abs((p.viewportRect.x/p.scale+p.worldBounds.minX)-200)<=1/p.scale);
  assert.ok(Math.abs((p.viewportRect.y/p.scale+p.worldBounds.minY)-(-100))<=1/p.scale);
});
test('fit excludes hidden/deleted geometry and handles single zero dimension elements',()=>{
  const camera=computeFitToContentCamera([el({x:1000,width:0}),el({x:100000,layerHidden:true}),el({x:-50000,isDeleted:true})],800,600);
  assert.ok(Math.abs(1000*camera.zoom+camera.scrollX-400)<1e-8);
  assert.ok(Math.abs(25*camera.zoom+camera.scrollY-300)<1e-8);
});
function installStorage(){
  const before=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const store=new Map();let rejectWrites=false;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>store.get(k)??null,setItem(k,v){if(rejectWrites){const e=new Error('QuotaExceededError');e.name='QuotaExceededError';throw e;}store.set(k,String(v));},removeItem:k=>store.delete(k),key:i=>[...store.keys()][i]??null,get length(){return store.size;}}});
  return {store,setFail:v=>{rejectWrites=v;},restore(){if(before)Object.defineProperty(globalThis,'localStorage',before);else delete globalThis.localStorage;}};
}
test('local board writes fail explicitly on quota and cannot replace malformed storage',()=>{
  const ls=installStorage();try{
    const board=localBoardsService.createBoard({title:'Original',elements:[],files:{}});
    ls.setFail(true);assert.throws(()=>localBoardsService.updateBoard(board.id,{title:'Lost'}),/Nie udało się/);assert.equal(localBoardsService.getBoard(board.id).title,'Original');
    ls.setFail(false);ls.store.set('excalicanvas_local_boards_v1','not valid json');
    assert.throws(()=>localBoardsService.createBoard({title:'New',elements:[],files:{}}));assert.equal(ls.store.get('excalicanvas_local_boards_v1'),'not valid json');
  }finally{ls.restore();}
});
test('recovery WAL retains attachments, title, theme and coalesces full snapshots',async()=>{
  const ls=installStorage();try{
    const storage=new LocalSceneStorage();
    const file={id:'img',mimeType:'image/png',dataURL:'data:image/png;base64,abc',width:1,height:1,createdAt:1};
    await storage.appendWalEntry('doc',{kind:'replace',elements:[el({text:'old'})]});
    await storage.appendWalEntry('doc',{kind:'replace',elements:[el({text:'new'})],files:{img:file},appState:{theme:'dark'},canvasTitle:'New'});
    assert.equal((await storage.readWalEntries('doc')).length,1);
    const recovered=await new LocalSceneStorage().recoverWithWal('doc');
    assert.equal(recovered.scene.elements[0].text,'new');assert.deepEqual(recovered.scene.files.img,file);assert.equal(recovered.scene.appState.canvasTitle,'New');assert.equal(recovered.scene.appState.theme,'dark');
    await storage.save('doc',recovered.scene);assert.equal((await storage.readWalEntries('doc')).length,0);
  }finally{ls.restore();}
});
test('recovery prefers newest emergency WAL over stale in-memory journal',async()=>{
  const ls=installStorage();try{
    const storage=new LocalSceneStorage();await storage.appendWalEntry('doc',{kind:'replace',elements:[el({text:'old'})]});
    const time=Date.now()+100;
    ls.store.set('excalicanvas_wal_doc',JSON.stringify([{key:'doc',seq:time,timestamp:time,kind:'replace',elements:[el({text:'latest'})]}]));
    assert.equal((await storage.recoverWithWal('doc')).scene.elements[0].text,'latest');
  }finally{ls.restore();}
});
test('autosave serializes in-flight saves and retains newer dirty revision',async()=>{
  const events=[];let release,start;const firstStarted=new Promise(r=>start=r);const blocker=new Promise(r=>release=r);
  const storage={async appendWalEntry(k,e){events.push('wal:'+e.canvasTitle);return ok();},async save(k,s){events.push('save:'+s.appState.canvasTitle);if(s.appState.canvasTitle==='old'){start();await blocker;}return ok();},async remove(){events.push('remove');}};
  const autosave=new AutosaveManager(storage);
  autosave.scheduleLocalSave('doc',scene('old'),10000);const first=autosave.flushNow();await firstStarted;
  autosave.scheduleLocalSave('doc',scene('new'),10000);const second=autosave.flushNow();release();await first;
  assert.ok(autosave.isDirty());await second;
  assert.deepEqual(events,['wal:old','save:old','wal:new','save:new']);assert.equal(autosave.getStatus().state,'saved');assert.equal(autosave.isDirty(),false);autosave.dispose();
});
test('clearing an acknowledged draft does not mark a subsequent edit as saved or remove it',async()=>{
  const events=[];const storage={async appendWalEntry(k,e){events.push('wal:'+e.canvasTitle);return ok();},async save(k,s){events.push('save:'+s.appState.canvasTitle);return ok();},async remove(){events.push('remove');}};
  const autosave=new AutosaveManager(storage);autosave.scheduleLocalSave('doc',scene('old'),10000);
  const clearing=autosave.clearLocalDraft('doc');autosave.scheduleLocalSave('doc',scene('new'),10000);await clearing;
  assert.ok(autosave.isDirty());await autosave.flushNow();assert.deepEqual(events,['remove','wal:new','save:new']);autosave.dispose();
});
function hangingBody(init){return new Response(new ReadableStream({start(controller){init.signal.addEventListener('abort',()=>controller.error(new DOMException('Aborted','AbortError')),{once:true});}}),{status:200});}
const messages=[{role:'user',content:'test'}];
test('Gemini times out during response body, not only headers; external cancellation still works',async()=>{
  const old=globalThis.fetch;globalThis.fetch=async (url,init)=>hangingBody(init);
  try{await assert.rejects(callGeminiChatCompletionRaw({model:'gemini-2.5-flash',messages,apiKey:'AIza-test',timeoutMs:20}),/timeout/i);
    const ctrl=new AbortController();const promise=callGeminiChatCompletionRaw({model:'gemini-2.5-flash',messages,apiKey:'AIza-test',signal:ctrl.signal,timeoutMs:1000});setTimeout(()=>ctrl.abort(),10);await assert.rejects(promise,{name:'AbortError'});
  }finally{globalThis.fetch=old;}
});
test('OpenAI-compatible and Anthropic clients timeout while reading body',async()=>{
  const old=globalThis.fetch;globalThis.fetch=async (url,init)=>hangingBody(init);
  try{for(const provider of ['openai','anthropic'])await assert.rejects(callCompatChatCompletionRaw(provider,{model:'test-model',messages,apiKey:'test-key',timeoutMs:20}),/timeout/i);}finally{globalThis.fetch=old;}
});
test('Groq timeout also includes body read',async()=>{
  const old=globalThis.fetch;globalThis.fetch=async (url,init)=>hangingBody(init);setGroqApiKey('gsk_test_key');
  try{await assert.rejects(callGroqChatCompletionRaw({modelId:'test',messages,timeoutMs:20}),/timeout/i);}finally{globalThis.fetch=old;setGroqApiKey('');}
});
test('Gemini plain-text HTTP errors retain real provider status',async()=>{
  const old=globalThis.fetch;globalThis.fetch=async()=>new Response('Service overloaded',{status:503});
  try{await assert.rejects(callGeminiChatCompletionRaw({model:'gemini-2.5-flash',messages,apiKey:'AIza-test'}),/Service overloaded/);}finally{globalThis.fetch=old;}
});
