import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {TypeRegistry} from '../src/types/registry.js';
import {isNullable,stripNullable} from '../src/types/null-safety.js';
import {safeProjectPath,atomicWriteText} from '../src/cli/workspace-fs.js';
import {TestRunnerV2} from '../src/testing/v2/runner.js';
import {SwithInterpreter} from '../src/runtime/interpreter.js';

export const testMeta={id:'core-hardening-v8000',area:'compiler+types+workspace',version:'8000.0.0'};

export async function testCoreHardeningV8000(){
  const compiler=new Compiler({projectRoot:process.cwd(),cache:false});
  for(const [source,needle] of [
    ['app X { function x(){ let a=(1+2 } }',"Expected ')'"],
    ['app X { function x(){ let a=[1,2 } }',"Expected ']'"],
    ['app X { function x(){ let a=true ? 1 } }',"Expected ':'"]
  ]){
    const result=compiler.compile(new SourceFile('malformed.swith',source),{cache:false});
    assert.ok(result.diagnostics.some(x=>String(x.message).includes(needle)),`missing parser diagnostic for ${needle}`);
  }



  for(const [source,code] of [
    ['app X { break }','SWITH221'],
    ['app X { continue }','SWITH222'],
    ['app X { return 1 }','SWITH220']
  ]){
    const flow=compiler.compile(new SourceFile('flow.swith',source),{cache:false});
    assert.ok(flow.diagnostics.some(x=>x.code===code),`missing control-flow diagnostic ${code}`);
  }

  const valueBlock=compiler.compile(new SourceFile('value-block.swith','app X { cache CachedValue(id) for 30s { return id } }'),{cache:false});
  assert.equal(valueBlock.diagnostics.some(x=>x.code==='SWITH220'),false,'value-producing blocks may return values');

  const shortSource=`app X { function boom(){ throw "boom" } function andCase(){ return false && boom() } function orCase(){ return true || boom() } function nullishCase(){ return 5 ?? boom() } }`;
  const shortResult=compiler.compile(new SourceFile('short.swith',shortSource),{cache:false});
  assert.equal(shortResult.diagnostics.filter(x=>(x.level||'error')==='error').length,0);
  const interpreter=new SwithInterpreter(shortResult.ir);
  assert.equal(await interpreter.call('andCase'),false,'&& must short-circuit');
  assert.equal(await interpreter.call('orCase'),true,'|| must short-circuit');
  assert.equal(await interpreter.call('nullishCase'),5,'?? must short-circuit');

  const unionSource=`app X { function f(): String|Null { let x: String|Null = "ok" return x } }`;
  const unionResult=compiler.compile(new SourceFile('union.swith',unionSource),{cache:false});
  assert.equal(unionResult.diagnostics.filter(x=>['SWITH301','SWITH304'].includes(x.code)).length,0,'union should not produce false unknown/incompatible diagnostics');
  const reg=new TypeRegistry();
  const nullable=reg.get('String|Null');
  assert.equal(isNullable(nullable),true,'union containing null must be nullable');
  assert.equal(String(stripNullable(nullable)),'string','stripNullable must remove null from a union');


  const runner=new TestRunnerV2({timeoutMs:80});
  runner.suite('hooks',({test,afterEach})=>{afterEach(()=>{throw new Error('cleanup failed')});test('isolates afterEach',async()=>true)});
  const hookRun=await runner.run();
  assert.equal(hookRun.failed,1,'afterEach failure must become a structured failure instead of crashing the runner');
  assert.equal(hookRun.failures[0].hook,'afterEach');

  const timeoutRunner=new TestRunnerV2({timeoutMs:20});
  let sawAbort=false;
  timeoutRunner.suite('timeout',({test})=>test('signal',async({signal})=>{await new Promise(resolve=>{signal.addEventListener('abort',()=>{sawAbort=true;resolve()},{once:true})});}));
  const timeoutRun=await timeoutRunner.run();
  assert.equal(timeoutRun.failed,1);
  assert.equal(timeoutRun.failures[0].error.code,'SWTEST_TIMEOUT');
  assert.equal(sawAbort,true,'timed out tests should receive an abort signal');

  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v8000-fs-'));
  const outside=fs.mkdtempSync(path.join(os.tmpdir(),'swith-v8000-outside-'));
  try{
    fs.mkdirSync(path.join(root,'.swith'),{recursive:true});
    assert.equal(safeProjectPath(root,'.swith/workspace.json'),null,'reserved .swith metadata must not be editor-writable');
    const regular=safeProjectPath(root,'src/example.swith');
    assert.ok(regular&&regular.target.endsWith(path.join('src','example.swith')),'normal project path should be accepted');
    atomicWriteText(regular.target,'app Example {}\n');
    assert.equal(fs.readFileSync(regular.target,'utf8'),'app Example {}\n');
    if(process.platform!=='win32'){
      fs.symlinkSync(outside,path.join(root,'escape'),'dir');
      assert.equal(safeProjectPath(root,'escape/pwn.swith'),null,'symlink escape must be rejected');
    }
  } finally {
    fs.rmSync(root,{recursive:true,force:true});
    fs.rmSync(outside,{recursive:true,force:true});
  }
}
