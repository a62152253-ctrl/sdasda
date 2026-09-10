export const testMeta=Object.freeze({id:'generator',area:'generator',version:'3200.0'});
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {ok} from './assert.js';
import {executeTerminalCommand} from '../src/cli/terminal-service.js';

export async function testGenerator(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-gen-')),file=path.join(root,'app.swith');
  fs.writeFileSync(path.join(root,'package.json'),'{}');
  let source='app Gen {\n  page "/" Home { view { heading "Home" } }\n}\n';fs.writeFileSync(file,source);
  let r=await executeTerminalCommand('swith generate crud Invoice',{projectRoot:root,file,source});
  ok(r.ok&&r.editorChanged&&r.source.includes('model Invoice')&&r.source.includes('page "/invoices" InvoiceList'),'CRUD generation must edit current buffer');
  source=r.source;
  r=await executeTerminalCommand('swith new worker Reports',{projectRoot:root,file,source});
  ok(r.ok&&r.source.includes('worker Reports'),'worker generator must work');
  r=await executeTerminalCommand('swith format',{projectRoot:root,file,source:r.source});
  ok(r.ok&&typeof r.source==='string','formatter must return editor source');
  r=await executeTerminalCommand('swith commands database',{projectRoot:root,file,source:r.source});
  ok(r.ok&&r.lines.some(x=>x.includes('NovaLite database')),'language search must work in terminal');
  fs.rmSync(root,{recursive:true,force:true});
}
