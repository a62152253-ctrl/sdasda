export const testMeta=Object.freeze({id:'intent-analysis-ux-v8290',area:'studio',version:'8290.0.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateIntentCode,intentPlan} from '../studio/js/intent-to-code.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
export function testIntentAnalysisUxV8290(){
 const prompt='/login\ninput email + password\nbutton Login\nif user clicks button then login to dashboard';
 const plan=intentPlan(prompt);assert.equal(plan.route,'/login');assert.deepEqual(plan.fields,['email','password']);assert.equal(plan.auth,true);assert.equal(plan.destination,'/dashboard');
 const generated=generateIntentCode(prompt);assert.match(generated.code,/button "Login" -> auth\.login "\/dashboard"/);assert.match(generated.code,/page "\/dashboard" Dashboard/);
 const r=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('intent-login.swith',generated.code));assert.equal(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'generated login must compile cleanly');
 const ide=fs.readFileSync('studio/ide.html','utf8'),main=fs.readFileSync('studio/js/main.js','utf8'),editor=fs.readFileSync('studio/js/editor.js','utf8'),intel=fs.readFileSync('studio/js/studio-surfaces.js','utf8');
 assert.match(ide,/id="writeToCodeButton"/);assert.match(ide,/id="editorAnalysisState"/);assert.match(main,/generateIntentCode/);assert.match(editor,/ANALYZING YOUR CODE/);assert.match(intel,/Explain why/);assert.match(intel,/Fix \/ Apply fix/);
}
