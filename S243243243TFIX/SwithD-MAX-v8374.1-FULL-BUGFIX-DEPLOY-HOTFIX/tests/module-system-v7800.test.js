import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {Compiler} from '../src/compiler/compiler.js';
import {loadProjectSourceBundle} from '../src/compiler/project-bundle.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'module-system-v7800',area:'modules',version:'7800.0.0'};
function write(root,file,text){const p=path.join(root,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,text)}
function compile(root){const source=loadProjectSourceBundle(root,{primary:path.join(root,'app.swith')});return new Compiler({projectRoot:root,cache:false}).compile(source,{cache:false})}
export async function testModuleSystemV7800(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-mod-v7800-'));fs.mkdirSync(path.join(root,'.swith'),{recursive:true});
  try{
    write(root,'a.swith','export function foo(): int { return 1 }\n');
    write(root,'app.swith','import { foo } from "./a.swith"\napp Demo { function run(): int { return foo() } }\n');
    let result=compile(root);
    assert(result.maturity.modules.files===2&&result.maturity.modules.edges===1,'project module graph should include both files and import edge');
    assert(!result.diagnostics.some(x=>String(x.code||'').startsWith('SWMOD')),'valid named import should not produce module diagnostics');

    write(root,'app.swith','import { missing } from "./a.swith"\napp Demo {}\n');result=compile(root);
    assert(result.diagnostics.some(x=>x.code==='SWMOD420'),'missing named export should be diagnosed');

    write(root,'app.swith','import { nope } from "./does-not-exist.swith"\napp Demo {}\n');result=compile(root);
    assert(result.diagnostics.some(x=>x.code==='SWMOD404'),'missing module should be diagnosed');

    write(root,'a.swith','import { b } from "./b.swith"\nexport function a(): int { return 1 }\n');
    write(root,'b.swith','import { a } from "./a.swith"\nexport function b(): int { return 2 }\n');
    write(root,'app.swith','import { a } from "./a.swith"\napp Demo {}\n');result=compile(root);
    assert(result.maturity.modules.cycles.length>0,'module cycle should be represented in graph');
    assert(result.maturity.modules.diagnostics.some(x=>x.code==='SWMOD200'),'module cycle should emit warning diagnostic');
  } finally {fs.rmSync(root,{recursive:true,force:true})}
}
