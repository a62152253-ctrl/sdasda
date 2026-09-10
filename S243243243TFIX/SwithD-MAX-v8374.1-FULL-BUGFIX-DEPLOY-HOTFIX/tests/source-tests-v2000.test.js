export const testMeta=Object.freeze({id:'source-tests-v2000',area:'source',version:'3200.0'});
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';
import {runSourceTests} from '../src/runtime/test-runner.js';

export async function testSourceTestsV2000(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swith-tests-v2000-'));
  const src=`app T {
    test "math works" {
      let x = 2 + 2
      expect x == 4
    }
    test "boolean works" {
      expect true
    }
  }`;
  const r=new Compiler({projectRoot:dir}).compile(new SourceFile('test.swith',src));
  const result=await runSourceTests(r.ir);
  eq(result.failed,0);eq(result.passed,2);ok(result.results.every(x=>x.ok));
  fs.rmSync(dir,{recursive:true,force:true});
}
