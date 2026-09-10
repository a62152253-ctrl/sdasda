export const testMeta=Object.freeze({id:'visual-snapshots-multifile-v7200',area:'language-platform',version:'7200.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {Compiler} from '../src/compiler/compiler.js';
import {loadProjectSourceBundle} from '../src/compiler/project-bundle.js';
import {RenderBuildStore} from '../src/platform/render-build-store.js';
import {WebTarget} from '../src/targets/web/generator.js';
import {collect} from '../src/ir/query.js';

export function testVisualSnapshotsMultifileV7200(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v7200-'));
  try{
    fs.mkdirSync(path.join(root,'pages'),{recursive:true});fs.mkdirSync(path.join(root,'data'),{recursive:true});
    fs.writeFileSync(path.join(root,'app.swith'),'app MultiFile { meta { architecture multi-file } }\n');
    fs.writeFileSync(path.join(root,'pages','login.swith'),'page "/login" Login { view { heading "Login" input "Email" bind email button "Sign in" primary } }\n');
    fs.writeFileSync(path.join(root,'pages','dashboard.swith'),'page "/dashboard" Dashboard { view { heading "Dashboard" card { text "Panel body" } } }\n');
    fs.writeFileSync(path.join(root,'data','models.swith'),'database MainDB { model User { id uuid primary auto email email unique } }\n');
    const bundle=loadProjectSourceBundle(root,{primary:path.join(root,'app.swith')});
    assert.equal(bundle.project.fileCount,4);assert.equal(bundle.path,'swith://project');
    const compiler=new Compiler({projectRoot:root}),result=compiler.compile(bundle),errors=result.diagnostics.filter(x=>(x.level||'error')==='error');assert.equal(errors.length,0,JSON.stringify(errors));
    const pages=collect(result.ir,'page');assert.deepEqual(new Set(pages.map(x=>x.route)),new Set(['/login','/dashboard']));
    const html=new WebTarget(compiler.extensionHost.registry).generate(result.ir)['index.html'],views=new RenderBuildStore(),routes=pages.map(x=>({route:x.route,name:x.name||x.route})),built=views.update(html,{routes,diagnostics:[]});assert.equal(built.ok,true);
    const snap=views.snapshotDocument(built.buildId,'/dashboard');assert.match(snap,/data-swith-snapshot=/);assert.match(snap,/Panel body/);assert.match(snap,/swith-snapshot-route/);assert.doesNotMatch(snap,/EventSource\('\/__swith\/preview\/events'\)/);assert.doesNotMatch(snap,/swith-preview-bridge/);
  }finally{fs.rmSync(root,{recursive:true,force:true})}
}
