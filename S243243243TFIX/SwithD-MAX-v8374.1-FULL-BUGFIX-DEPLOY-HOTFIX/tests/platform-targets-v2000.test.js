export const testMeta=Object.freeze({id:'platform-targets-v2000',area:'platform',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';

export function testPlatformTargetsV2000(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-platform-v2000-')),out=path.join(root,'dist');
  const src=`app Cross { page "/" Home { view { heading "Cross" } } web { pwa true } mobile { android true ios true } desktop { windows true } }`;
  const c=new Compiler({projectRoot:root}),r=c.compile(new SourceFile('app.swith',src));
  eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0);const m=c.build(r,out);
  for(const t of ['web','server','database','mobile','desktop','infra'])ok(m.targets.includes(t),`missing ${t}`);
  for(const f of ['mobile/package.json','mobile/capacitor.config.json','mobile/www/index.html','desktop/package.json','desktop/main.mjs','desktop/preload.mjs','desktop/web/index.html','infra/Dockerfile','infra/compose.yml'])ok(fs.existsSync(path.join(out,f)),`missing ${f}`);
  ok(fs.readFileSync(path.join(out,'mobile/www/index.html'),'utf8').includes('Cross'));
  ok(fs.readFileSync(path.join(out,'desktop/main.mjs'),'utf8').includes('BrowserWindow'));
  fs.rmSync(root,{recursive:true,force:true});
}
