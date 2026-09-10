export const testMeta=Object.freeze({id:'self-healing-text-to-code-v8320',area:'studio-analysis-intent',version:'8320.0.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ProjectHealthService} from '../src/platform/project-health.js';
import {generateIntentCode,intentPlan,normalizeIntent} from '../studio/js/intent-to-code.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';

export function testSelfHealingTextToCodeV8320(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v8320-'));
 fs.writeFileSync(path.join(root,'app.swith'),'app Demo {\n  page "/" Home {\n    view {\n      heading "Hi"\n    }\n  }\n}\n}\n');
 const platform={store:null,current:()=>({id:1,slug:'demo',name:'Demo',root_path:root}),backups:()=>[]};
 const health=new ProjectHealthService(platform),plan=health.planFix(1,'SWITH012');
 assert.equal(plan.safe,true);assert.equal(plan.location.file,'app.swith');assert.equal(plan.location.line,8);assert.match(plan.validation.join(' '),/1 → 0/);assert.match(plan.validation.join(' '),/SWITH012 removed/);
 const fixed=health.fix(1,'SWITH012',{baseRevision:plan.baseRevision});assert.equal(fixed.snapshot.model.diagnostics.filter(x=>x.level==='error').length,0);
 const prompt='logun to dashbord add tho dashbord sidebar with notif abt new client add tho client dashbord + admin and user, requests, forms, profile';
 assert.match(normalizeIntent(prompt),/login/);assert.match(normalizeIntent(prompt),/dashboard/);
 const intent=intentPlan(prompt);assert.deepEqual(new Set(intent.roles),new Set(['admin','user','client']));assert.ok(intent.screens.includes('/admin/dashboard'));assert.ok(intent.screens.includes('/client/dashboard'));assert.ok(intent.wantsNewClientNotification);
 const generated=generateIntentCode(prompt);for(const route of ['/login','/admin/dashboard','/client/dashboard','/requests','/forms','/profile','/notifications'])assert.ok(generated.screens.includes(route),route);
 assert.match(generated.code,/callout "New client"/);assert.match(generated.code,/sidebar \{/);const out=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('intent-v8320.swith',generated.code));assert.equal(out.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
 const main=fs.readFileSync('studio/js/main.js','utf8'),surfaces=fs.readFileSync('studio/js/studio-surfaces.js','utf8');assert.match(main,/INTENT GRAPH/);assert.match(surfaces,/COMPILER PROVEN/);assert.match(surfaces,/Go to exact line/);
}
