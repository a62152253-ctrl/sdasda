export const testMeta=Object.freeze({id:'git-tools-v5900',area:'studio',version:'5900.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {gitStatus,gitBranches,gitCreateBranch,gitCheckout,gitDiff,gitStage} from '../src/cli/dev-tools.js';
const git=(cwd,args)=>spawnSync('git',args,{cwd,encoding:'utf8'});
export function testGitToolsV5900(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-git-'));
  try{
    if(git(root,['--version']).status!==0)return;
    assert.equal(git(root,['init','-b','main']).status,0);git(root,['config','user.email','test@swith.local']);git(root,['config','user.name','Swith Test']);
    fs.writeFileSync(path.join(root,'app.swith'),'app Git { page "/" Home { text "A" } }\n');git(root,['add','app.swith']);git(root,['commit','-m','initial']);
    assert.equal(gitStatus(root).branch,'main');
    const created=gitCreateBranch(root,'feature/work-context');assert.equal(created.status.branch,'feature/work-context');assert.ok(gitBranches(root).some(x=>x.name==='feature/work-context'&&x.current));
    fs.writeFileSync(path.join(root,'app.swith'),'app Git { page "/" Home { text "B" } }\n');const diff=gitDiff(root,'app.swith');assert.match(diff.diff,/text \\"B\\"|text \"B\"/);assert.ok(gitStatus(root).changes.some(x=>x.path==='app.swith'));
    gitStage(root,['app.swith']);assert.match(gitDiff(root,'app.swith',{staged:true}).diff,/text/);git(root,['commit','-m','feature change']);
    gitCheckout(root,'main');assert.equal(gitStatus(root).branch,'main');
    assert.throws(()=>gitCreateBranch(root,'bad branch name'),e=>e?.status===422);
  }finally{fs.rmSync(root,{recursive:true,force:true})}
}
