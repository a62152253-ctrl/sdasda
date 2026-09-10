export const testMeta=Object.freeze({id:'self-healing-analysis-v8310',area:'studio-analysis-dist',version:'8310.0.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {contextIntelligence} from '../src/knowledge/context-engine.js';

export function testSelfHealingAnalysisV8310(){
 const health=fs.readFileSync('src/platform/project-health.js','utf8');
 const api=fs.readFileSync('src/platform/swith2-api.js','utf8');
 const client=fs.readFileSync('studio/js/swith2-client.js','utf8');
 const surfaces=fs.readFileSync('studio/js/studio-surfaces.js','utf8');
 const editor=fs.readFileSync('studio/js/editor.js','utf8');
 const ide=fs.readFileSync('studio/ide.html','utf8');
 const ops=fs.readFileSync('studio/js/surfaces/ops-surface.js','utf8');
 assert.match(health,/planFix\(ref,problemId/);
 assert.match(health,/dryRun:true/);
 assert.match(health,/requiresConfirmation:true/);
 assert.match(api,/\/__swith\/v2\/helper\/fix-plan/);
 assert.match(client,/helperFixPlan/);
 assert.match(surfaces,/SWITH SELF-HEALING · PATCH PREFLIGHT/);
 assert.match(surfaces,/Apply patch & analyze again/);
 assert.match(ide,/id="analysisFixButton"/);
 assert.match(editor,/swith:fix-request/);
 assert.match(ops,/data-dist-verify/);
 assert.match(ops,/Fix it for me/);
 const analysis=contextIntelligence.analyze({revision:7,source:'style { theme { primary: "#fff" } class "input:focus" { minHeight: 48 } }',model:{revision:7,pages:[],models:[],functions:[],workflows:[],visuals:[],problems:[]}});
 const codes=new Set(analysis.problems.map(x=>x.code));
 assert.ok(codes.has('STYLE_GLOBAL_CLASS_UNSUPPORTED'));
 assert.ok(codes.has('STYLE_PSEUDO_CLASS_CLASSNAME'));
 assert.ok(codes.has('STYLE_PROPERTY_NAMING'));
}
