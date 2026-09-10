export const testMeta=Object.freeze({id:'server-codegen-v2000',area:'server',version:'3200.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {eq,ok} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';

export function testServerCodegenV2000(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-codegen-v2000-'));
  try{
    const src=`app Codegen {
      database MainDB { model Project { id uuid primary auto name string } }
      server function demo(name: string) {
        first = await MainDB.Project.findOne({ name: name })
        if first {
          updated = await MainDB.Project.update(first.id, { name: name })
          return updated
        }
        created = await MainDB.Project.add({ name: name })
        return created
      }
      page "/" Home { view { heading "Codegen" } }
    }`;
    const c=new Compiler({projectRoot:root}),r=c.compile(new SourceFile('app.swith',src));
    eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
    const out=path.join(root,'dist');c.build(r,out);
    const handler=path.join(out,'server','rpc-handlers.mjs');
    const check=spawnSync(process.execPath,['--check',handler],{encoding:'utf8'});
    ok(check.status===0,check.stderr||'generated RPC handlers must be valid JavaScript');
    const js=fs.readFileSync(handler,'utf8');
    ok(js.includes('let first, updated, created;'),'implicit Swith locals must be declared in generated functions');
  } finally {fs.rmSync(root,{recursive:true,force:true})}
}
