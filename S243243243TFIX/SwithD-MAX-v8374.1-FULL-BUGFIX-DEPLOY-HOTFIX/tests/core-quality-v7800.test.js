import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {safePath} from '../src/security/v2/path.js';
import {inspectOutboundUrl} from '../src/security/v2/ssrf.js';
import {escapeHtml,safeHeaderValue,redactSecrets} from '../src/security/v2/encoding.js';
import {parseVersion,compareVersions,satisfies} from '../src/packages/semver.js';
import {diffSchemas} from '../src/migrations2/schema-diff.js';
import {SourceMapIndex} from '../src/debug/source-map.js';
import {BreakpointStore} from '../src/debug/breakpoints.js';
import {createDefaultOptimizerV2} from '../src/optimizer/v2/pipeline.js';
import {benchmark,checkBudget} from '../src/profiling/benchmark.js';
import {TestRunnerV2} from '../src/testing/v2/runner.js';

const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'core-quality-v7800',area:'core-quality-security-tooling',version:'7800.0.0'};

export async function testCoreQualityV7800(){
  assert(escapeHtml(`<script>"x"&'</script>`).includes('&lt;script&gt;'),'html escaping');
  assert(!safeHeaderValue('x\r\nInjected: yes').includes('\n'),'header injection cleanup');
  const redacted=redactSecrets({token:'a',nested:{password:'b',safe:1}});
  assert(redacted.token==='[REDACTED]'&&redacted.nested.password==='[REDACTED]'&&redacted.nested.safe===1,'secret redaction');

  for(const blocked of ['http://127.0.0.1','https://10.0.0.1','https://169.254.169.254','https://[::1]','file:///etc/passwd']){
    assert(!inspectOutboundUrl(blocked,{allowHttp:true}).ok,`SSRF URL allowed: ${blocked}`);
  }
  assert(inspectOutboundUrl('https://example.com').ok,'public HTTPS blocked');

  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'swith-sec-'));
  try{
    fs.mkdirSync(path.join(tmp,'safe'));fs.writeFileSync(path.join(tmp,'safe','a.txt'),'x');
    assert(safePath(tmp,'safe/a.txt',{mustExist:true}).endsWith('a.txt'),'safe path rejected');
    let escaped=false;try{safePath(tmp,'../outside')}catch(e){escaped=e.code==='SWSEC_PATH_ESCAPE'}assert(escaped,'path traversal allowed');
    if(process.platform!=='win32'){
      const outside=fs.mkdtempSync(path.join(os.tmpdir(),'swith-out-'));fs.writeFileSync(path.join(outside,'secret'),'x');
      try{fs.symlinkSync(outside,path.join(tmp,'safe','link'),'dir');let symlink=false;try{safePath(tmp,'safe/link/secret',{mustExist:true})}catch(e){symlink=e.code==='SWSEC_SYMLINK_ESCAPE'}assert(symlink,'symlink escape allowed')}finally{fs.rmSync(outside,{recursive:true,force:true})}
    }
  } finally {fs.rmSync(tmp,{recursive:true,force:true})}

  assert(parseVersion('1.2.3-alpha.1+build'),'semver parse');
  assert(compareVersions('1.2.3','1.2.3-rc.1')>0,'semver prerelease ordering');
  assert(satisfies('1.9.0','^1.2.0')&&!satisfies('2.0.0','^1.2.0'),'caret range');
  assert(satisfies('1.2.9','~1.2.0')&&!satisfies('1.3.0','~1.2.0'),'tilde range');

  const schema=diffSchemas({tables:[{name:'users',columns:[{name:'email',type:'TEXT',nullable:true}]}]},{tables:[{name:'users',columns:[{name:'email',type:'TEXT',nullable:false},{name:'name',type:'TEXT',nullable:true}]}]});
  assert(schema.operations.length===2&&schema.dangerous.some(x=>x.kind==='alterColumn'),'migration narrowing not marked dangerous');

  const sm=new SourceMapIndex().add({generatedLine:10,generatedColumn:2,source:'a.swith',sourceLine:3,sourceColumn:4});
  const index=new SourceMapIndex();index.add(sm);index.add({generatedLine:20,source:'a.swith',sourceLine:8});index.finalize();
  assert(index.original(10,2)?.sourceLine===3&&index.generatedFor('a.swith',8)?.generatedLine===20,'source map lookup');
  const bp=new BreakpointStore().add({file:'a.swith',line:8,condition:'count >= 2'});const store=new BreakpointStore();store.items.set(bp.id,bp);
  assert(store.match('a.swith',8,1,{count:1}).length===0&&store.match('a.swith',8,1,{count:2}).length===1,'conditional breakpoint');

  const program={kind:'Program',body:[{kind:'Let',name:'x',value:{kind:'Binary',op:'+',left:{kind:'Literal',value:2},right:{kind:'Literal',value:3}}},{kind:'Return',value:{kind:'Literal',value:7}},{kind:'ExpressionStatement',expression:{kind:'Literal',value:'dead'}}]};
  const optimized=createDefaultOptimizerV2().run(program);
  assert(optimized.totalChanges>=1&&optimized.program.body[0].value.kind==='Literal'&&optimized.program.body[0].value.value===5,'optimizer constant fold');

  const perf=await benchmark('noop',()=>1,{warmup:1,iterations:5});assert(perf.samples.length===5&&checkBudget(perf,{max:100}).ok,'benchmark/budget');

  const runner=new TestRunnerV2({timeoutMs:100,concurrency:2,retries:1});
  let attempts=0;runner.suite('resilience',({test})=>{test('retry',()=>{attempts++;if(attempts===1)throw new Error('once')});test('async',async()=>{await Promise.resolve()})});
  const result=await runner.run();assert(result.failed===0&&result.passed===2&&attempts===2,'test runner retry/concurrency');
}
