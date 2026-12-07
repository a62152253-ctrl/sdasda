import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWorkspaceArtifactPair, getElementWorkspaceLink, parseWorkspaceUri, refreshWorkspaceElementFromObject } from '../src/canvas/workspace/WorkspaceCanvasBridge.ts';
import { inferAiTargetFromPrompt } from '../src/core/context/inferWorkspaceTarget.ts';
import { workspaceService } from '../src/services/workspaceService.ts';
const base = {id:'doc-1', title:'Example', projectId:null, version:1};
const fixtures = [
 ['ide',{activeFilePath:'src/Login.tsx',files:{'src/Login.tsx':{language:'tsx',content:'export const Login = () => <form />;'}}}],
 ['note',{blocks:[{type:'paragraph',content:'Sample note'}]}],
 ['keep',{items:[{title:'Idea',body:'Remember details',archived:false}]}],
 ['database',{properties:[],records:[]}],
 ['project',{goal:'Launch',status:'active',checklist:[{text:'Build',done:false}]}],
];
for(const [kind,data] of fixtures) test(`${kind}: linked artifact and adjacent inert explanation`,()=>{
 const obj={...base,kind,data};
 const [left,right]=buildWorkspaceArtifactPair(obj,{x:10,y:20,explanation:'<script>alert(1)</script>\nDescription'});
 assert.equal(getElementWorkspaceLink(left).objectId,base.id);
 assert.equal(parseWorkspaceUri(left.link).kind,kind);
 assert.equal(right.customData.workspaceExplanationFor,left.id);
 assert.equal(right.x,left.x+left.width+32);
 assert.equal(right.y,left.y);
 assert.ok(right.customData.frontendCode.html.includes('&lt;script&gt;'));
 assert.ok(!right.customData.frontendCode.html.includes('<script>'));
 if(kind==='ide') assert.equal(parseWorkspaceUri(left.link).filePath,'src/Login.tsx');
 const updated=refreshWorkspaceElementFromObject(left,{...obj,version:2,title:'Updated'});
 assert.equal(updated.id,left.id); assert.equal(getElementWorkspaceLink(updated).lastSyncedVersion,2);
});
test('login code routes to IDE, database diagram stays on canvas',()=>{
 assert.equal(inferAiTargetFromPrompt('Napisz login i code'),'ide');
 assert.equal(inferAiTargetFromPrompt('Stwórz diagram bazy danych'),'canvas');
 assert.equal(inferAiTargetFromPrompt('Utwórz notatkę'),'note');
});
test('malformed workspace URI does not throw',()=>assert.equal(parseWorkspaceUri('workspace://ide/%zz'),null));
test('storage quota failure is not reported as document creation',async()=>{
 const prev=globalThis.localStorage;
 globalThis.localStorage={getItem:()=>null,setItem:()=>{throw new Error('QuotaExceeded');}};
 try { await assert.rejects(workspaceService.createObject({kind:'note',title:'Test',data:{blocks:[]}},true),/QuotaExceeded/); }
 finally { if(prev===undefined)delete globalThis.localStorage;else globalThis.localStorage=prev; }
});
