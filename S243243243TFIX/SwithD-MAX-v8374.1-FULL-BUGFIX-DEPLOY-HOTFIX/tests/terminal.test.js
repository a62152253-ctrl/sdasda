export const testMeta=Object.freeze({id:'terminal',area:'terminal',version:'3200.0'});
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {ok} from './assert.js';import {executeTerminalCommand} from '../src/cli/terminal-service.js';
export async function testTerminal(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-term-')),file=path.join(root,'app.swith');fs.writeFileSync(path.join(root,'package.json'),'{}');const source=`app TerminalDemo { page "/" Home { view { heading "Terminal" } } }\n`;fs.writeFileSync(file,source);
  let r=await executeTerminalCommand('swith doctor',{projectRoot:root,file,source});ok(r.ok,'doctor should pass');
  r=await executeTerminalCommand('switch install switch',{projectRoot:root,file,source});ok(r.ok&&r.refresh,'switch alias install should work');
  r=await executeTerminalCommand('swith install 3d',{projectRoot:root,file,source});ok(r.ok&&r.lines.join(' ').includes('Installed 3d'));
  r=await executeTerminalCommand('swith extensions',{projectRoot:root,file,source});ok(r.lines.some(x=>x.includes('3d@'))&&r.lines.some(x=>x.includes('switch@')));
  const with3d=`app TerminalDemo { page "/" Home { view { heading "Terminal" } } scene Demo { camera Main light Sun mesh Hero } }`;
  r=await executeTerminalCommand('swith check',{projectRoot:root,file,source:with3d});ok(r.ok,'check with extension syntax should pass');
  r=await executeTerminalCommand('swith build --out terminal-dist',{projectRoot:root,file,source:with3d});ok(r.ok&&fs.existsSync(path.join(root,'terminal-dist','scene3d','scene.manifest.json')),'build target should be generated');
  r=await executeTerminalCommand('swith scene-info',{projectRoot:root,file,source:with3d});ok(r.ok&&r.lines.join('\n').includes('3d-scene'),'extension terminal command should run');
  r=await executeTerminalCommand('swith uninstall 3d',{projectRoot:root,file,source:with3d});ok(r.ok&&r.refresh);
  fs.rmSync(root,{recursive:true,force:true});
}
