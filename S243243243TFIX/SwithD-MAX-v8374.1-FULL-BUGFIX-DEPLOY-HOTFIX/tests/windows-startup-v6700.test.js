export const testMeta=Object.freeze({id:'windows-startup-v6700',area:'startup',version:'6700.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {runPreflight} from '../src/cli/run-preflight.js';
import {doctorInfo} from '../src/cli/commands/doctor.js';
import {SWITH_VERSION,STUDIO_VERSION} from '../src/core/version.js';

export async function testWindowsStartupV6700(){
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),start=fs.readFileSync(path.join(root,'START-SWITH.cmd'),'utf8'),cli=fs.readFileSync(path.join(root,'swith.cmd'),'utf8'),runner=fs.readFileSync(path.join(root,'tests','run.js'),'utf8'),dev=fs.readFileSync(path.join(root,'src','cli','commands','dev.js'),'utf8'),pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  assert.match(start,/SWITH_RELEASE=8280/);
  assert.match(start,/opened directly inside ZIP\/RAR/i);
  assert.match(start,/recover_archive/);
  assert.match(start,/Expand-Archive/);
  assert.match(start,/Swith-2-v%SWITH_RELEASE%\*\.zip/);
  assert.match(start,/ProgramFiles%\\nodejs\\node\.exe/);
  assert.match(start,/LOCALAPPDATA%\\Programs\\nodejs\\node\.exe/);
  assert.doesNotMatch(start,/--strict-port/,'default launcher must allow automatic port fallback');
  assert.match(start,/dev --port 4173 --open/);
  assert.match(cli,/Do not run the command directly inside ZIP\/RAR/);
  assert.match(cli,/Node\.js 22\+/);
  assert.match(runner,/fileURLToPath\(import\.meta\.url\)/,'test runner must be Windows path-safe');
  assert.equal(pkg.scripts['test:json'],'node scripts/run-tests-json.mjs','test:json must not use POSIX-only VAR=value syntax');
  assert.match(dev,/SIGINT/);assert.match(dev,/SIGTERM/);assert.match(dev,/Shutdown complete/);
  assert.equal(SWITH_VERSION,'8374.0.0');assert.equal(STUDIO_VERSION,'8374.0');

  const project=fs.mkdtempSync(path.join(os.tmpdir(),'swith-startup-v6700-'));
  try{
    fs.writeFileSync(path.join(project,'app.swith'),'app Startup { page "/" Home { view { heading "Ready" } } }');
    fs.writeFileSync(path.join(project,'package.json'),JSON.stringify({name:'startup-test',version:'1.0.0',type:'module'},null,2));
    const pre=await runPreflight({projectRoot:project,sourceFile:path.join(project,'app.swith'),preferredPort:43123,maxPortScan:3});
    assert.equal(pre.dependencies.count,0);assert.equal(pre.dependencies.needsInstall,false);assert.ok(pre.checks.find(x=>x.name==='Dependencies')?.ok,'zero-dependency project must not request npm install');
    const projectDoctor=doctorInfo(path.join(project,'app.swith'),{project});assert.ok(projectDoctor.checks.find(x=>x.name==='Distribution integrity')?.ok,'normal user projects must not be rejected for missing Swith distribution files');

    const occupied=net.createServer();await new Promise((resolve,reject)=>occupied.once('error',reject).listen(0,'127.0.0.1',resolve));
    const port=occupied.address().port,next=await runPreflight({projectRoot:project,sourceFile:path.join(project,'app.swith'),preferredPort:port,maxPortScan:5});
    assert.equal(next.port,port+1,'preflight must move to next free port');assert.equal(next.portFallback,true);
    const owned=await runPreflight({projectRoot:project,sourceFile:path.join(project,'app.swith'),preferredPort:port,portAlreadyBound:true});assert.equal(owned.port,port);assert.ok(owned.checks.find(x=>x.name==='Port')?.owned,'already-bound dev server port should be accepted as owned');
    await new Promise(resolve=>occupied.close(resolve));
  }finally{fs.rmSync(project,{recursive:true,force:true})}
}
