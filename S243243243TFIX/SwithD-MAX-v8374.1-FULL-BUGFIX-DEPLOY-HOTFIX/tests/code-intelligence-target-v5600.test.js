export const testMeta=Object.freeze({id:'code-intelligence-target-v5600',area:'knowledge',version:'5600.0'});
import assert from 'node:assert/strict';
import {SourceFile} from '../src/core/source.js';
import {compileSource} from '../src/compiler/pipeline.js';
import {createAnalysisTarget,expandAnalysisRange,sourceFingerprint} from '../studio/js/editor-core.js';
import {resolveAnalysisTarget} from '../src/knowledge/code-intelligence.js';

export function testCodeIntelligenceTargetV5600(){
  const chained='auth.service.createSession<User>(\n  user.id\n)';
  const chainRange=expandAnalysisRange(chained,chained.indexOf('createSession'),chained.indexOf('createSession')+'createSession'.length);
  assert.equal(chainRange.text,chained,'chained multiline call must be one exact target');
  assert.equal(chainRange.token,'auth.service.createSession');
  assert.equal(chainRange.symbol,'createSession');
  assert.equal(chainRange.symbolKind,'call');

  const source=`app TargetApp {
  server function createSession(email: string) {
    return email
  }
  server function register(email: string) {
    return createSession(email)
  }
}`;
  const call=source.lastIndexOf('createSession'),target=createAnalysisTarget(source,{projectId:'target-app',projectRevision:7,file:'app.swith',fileRevision:12,editorInstanceId:'split-right',selectionStart:call,selectionEnd:call+'createSession'.length,cursorOffset:call+3,targetId:'target-1'});
  assert.equal(target.selectedText,'createSession(email)');
  assert.equal(target.sourceFingerprint,sourceFingerprint(source));
  assert.equal(Object.isFrozen(target),true);
  const compiled=compileSource(new SourceFile('app.swith',source)),snapshot={revision:7,model:{functions:[{name:'createSession'},{name:'register'}],pages:[],models:[],workflows:[],visuals:[],state:[]}},resolved=resolveAnalysisTarget(snapshot,target,source,{projectId:'target-app',file:'app.swith',compileResult:compiled});
  assert.equal(resolved.target.id,'target-1');
  assert.equal(resolved.target.selectedText,'createSession(email)');
  assert.equal(resolved.target.symbol,'createSession');
  assert.equal(resolved.target.definition.location.line,2);
  assert.ok(resolved.target.references.length>=2,'definition and use must both resolve');
  assert.equal(resolved.related.functions[0].name,'createSession');

  assert.throws(()=>resolveAnalysisTarget({...snapshot,revision:8},target,source,{projectId:'target-app'}),error=>error.code==='SWITH_ANALYSIS_TARGET_STALE'&&error.currentRevision===8);
  assert.throws(()=>resolveAnalysisTarget(snapshot,{...target,selectedText:'register()'},source,{projectId:'target-app'}),error=>error.code==='SWITH_ANALYSIS_RANGE_MISMATCH');
  const changed=source.replace('return email','return email.trim()');
  assert.throws(()=>resolveAnalysisTarget(snapshot,target,changed,{projectId:'target-app'}),error=>error.code==='SWITH_ANALYSIS_BUFFER_CHANGED');
}
