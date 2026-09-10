import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
const pkg=JSON.parse(fs.readFileSync(path.resolve(root,'..','package.json'),'utf8'));
const releaseVersion=String(pkg.version||'unknown');
let files=fs.readdirSync(root).filter(x=>x.endsWith('.test.js')).sort((a,b)=>a.localeCompare(b));
const shardTotal=Math.max(1,Number(process.env.SWITH_TEST_SHARD_TOTAL||1));
const shardIndex=Math.max(0,Number(process.env.SWITH_TEST_SHARD_INDEX||0));
if(shardTotal>1){
  if(shardIndex>=shardTotal)throw new Error(`SWITH_TEST_SHARD_INDEX ${shardIndex} must be < SWITH_TEST_SHARD_TOTAL ${shardTotal}`);
  files=files.filter((_,index)=>index%shardTotal===shardIndex);
  console.log(`Swith test shard ${shardIndex+1}/${shardTotal} · ${files.length} suite(s)`);
}
const timeoutMs=Math.max(5000,Number(process.env.SWITH_TEST_TIMEOUT_MS||120000));
const childRunner=path.join(root,'run-one-isolated.mjs');
let failed=0,passed=0,skipped=0,totalMs=0;
const results=[];

for(const file of files){
  const started=performance.now();
  const child=spawnSync(process.execPath,[childRunner,file,releaseVersion],{
    cwd:path.resolve(root,'..'),
    env:{...process.env,SWITH_TEST_ISOLATED:'1'},
    encoding:'utf8',
    timeout:timeoutMs,
    maxBuffer:16*1024*1024,
    windowsHide:true
  });
  const wallMs=performance.now()-started;
  totalMs+=wallMs;
  const combined=`${child.stdout||''}\n${child.stderr||''}`;
  const marker=[...combined.matchAll(/__SWITH_TEST_RESULT__(\{.*\})/g)].at(-1)?.[1];
  let result=null;
  try{if(marker)result=JSON.parse(marker)}catch{}

  if(child.error?.code==='ETIMEDOUT'||child.signal==='SIGTERM'&&!result){
    failed++;
    const meta={id:file.replace('.test.js',''),area:'unknown',version:'unknown'};
    result={...meta,file,ok:false,durationMs:wallMs,error:`Timed out after ${timeoutMs}ms`};
    results.push(result);
    console.error(`FAIL ${meta.id} ${wallMs.toFixed(1)}ms\n${result.error}`);
    continue;
  }
  if(!result){
    failed++;
    const meta={id:file.replace('.test.js',''),area:'unknown',version:'unknown'};
    const detail=(combined.trim()||`child exited with code ${child.status}`).slice(-12000);
    result={...meta,file,ok:false,durationMs:wallMs,error:detail};
    results.push(result);
    console.error(`FAIL ${meta.id} ${wallMs.toFixed(1)}ms\n${detail}`);
    continue;
  }
  const meta=result.meta||{id:file.replace('.test.js',''),area:'legacy',version:'unknown'};
  const normalized={...meta,file,ok:Boolean(result.ok),skip:Boolean(result.skip),durationMs:Number(result.durationMs||wallMs),wallMs,error:result.error||null};
  results.push(normalized);
  if(result.skip){
    skipped++;
    if(result.reason)console.warn(`SKIP ${meta.id} · ${result.reason}`);
    continue;
  }
  if(result.ok&&child.status===0){
    passed++;
    console.log(`PASS ${meta.id} ${normalized.durationMs.toFixed(1)}ms`);
  }else{
    failed++;
    const detail=result.error||combined.trim()||`child exited with code ${child.status}`;
    console.error(`FAIL ${meta.id} ${normalized.durationMs.toFixed(1)}ms\n${detail}`);
  }
}

const executed=passed+failed;
console.log(`${passed}/${executed} passed${skipped?` · ${skipped} skipped`:''} · ${totalMs.toFixed(1)}ms isolated wall time`);
if(process.env.SWITH_TEST_JSON){
  fs.writeFileSync(path.resolve(process.env.SWITH_TEST_JSON),JSON.stringify({version:releaseVersion,passed,failed,skipped,total:executed,durationMs:totalMs,results},null,2));
}
if(failed)process.exitCode=1;
