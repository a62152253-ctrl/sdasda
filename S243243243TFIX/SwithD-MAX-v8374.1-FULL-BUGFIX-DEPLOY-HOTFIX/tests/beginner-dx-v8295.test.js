export const testMeta=Object.freeze({id:'beginner-dx-v8295',area:'studio',version:'8295.0.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateIntentCode} from '../studio/js/intent-to-code.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
export function testBeginnerDxV8295(){
 const cases=[
  ['/login\ninput email + password\nbutton Login\nif user clicks button then login to dashboard',/auth\.login "\/dashboard"/],
  ['/dashboard\nheading Dashboard\nshow metrics and projects table',/table "Projects"/],
  ['/profile\ninput name + email\nbutton Save changes',/page "\/profile" Profile/]
 ];
 for(const [prompt,pattern] of cases){const generated=generateIntentCode(prompt);assert.equal(generated.ok,true);assert.match(generated.code,pattern);const out=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('beginner.swith',generated.code));assert.equal(out.diagnostics.filter(x=>(x.level||'error')==='error').length,0,`generated ${prompt.split('\n')[0]} must compile`)}
 const ide=fs.readFileSync('studio/ide.html','utf8'),editor=fs.readFileSync('studio/js/editor.js','utf8'),main=fs.readFileSync('studio/js/main.js','utf8'),css=fs.readFileSync('studio/css/v8295-dx-polish.css','utf8');
 assert.match(ide,/id="analyzeCodeButton"/);assert.match(ide,/id="writeCodePreviewCode"/);assert.match(ide,/id="analysisExplainButton"/);assert.match(ide,/id="emptyWriteCode"/);
 assert.match(editor,/paintAnalysisPhases/);assert.match(editor,/Open Problems|analysisProblemsButton/);assert.match(main,/Current source saved to Local History/);assert.match(css,/write-code-workspace/);assert.match(css,/analysis-phases/);
}
