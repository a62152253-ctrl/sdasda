export const testMeta=Object.freeze({id:'terminal-v6',area:'terminal',version:'3200.0'});
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {ok} from './assert.js';import {executeTerminalCommand} from '../src/cli/terminal-service.js';
export async function testTerminalV6(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v6-')),file=path.join(root,'app.swith');fs.writeFileSync(path.join(root,'package.json'),'{}');
  const source=`app V6 { database MainDB { model User { id uuid primary auto email email unique index } } server function me() { require auth return MainDB.User.findById(auth.user.id) } page "/" Home { view { heading "Home" } } }`;
  fs.writeFileSync(file,source);
  let r=await executeTerminalCommand('swith explain text.lower',{projectRoot:root,file,source});ok(r.ok&&r.lines.join('\n').includes('String operation'),'explain must show inline docs');
  r=await executeTerminalCommand('swith optimize',{projectRoot:root,file,source});ok(r.ok&&r.lines[0]==='Swith Optimizer','optimizer command must run');
  r=await executeTerminalCommand('swith security',{projectRoot:root,file,source});ok(r.lines[0].startsWith('Swith Security'),'security scan must run');
  r=await executeTerminalCommand('swith graph',{projectRoot:root,file,source});ok(r.lines.some(x=>x.includes('PAGE'))&&r.lines.some(x=>x.includes('DATABASE')),'graph must expose architecture');
  r=await executeTerminalCommand('swith targets',{projectRoot:root,file,source});ok(r.lines.some(x=>x.includes('Core targets')),'targets must be inspectable');
  fs.rmSync(root,{recursive:true,force:true});
}
