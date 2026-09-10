import {SourceFile} from '../src/core/source.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SwithInterpreter} from '../src/runtime/interpreter.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'language-control-v7800',area:'language-runtime',version:'7800.0.0'};
export async function testLanguageControlV7800(){
  const source=`function math(): int {
    let a: int = 2 ** 3;
    let b: int = (5 << 1) | 1;
    assert a === 8, "power failed";
    assert b === 11, "bitwise failed";
    let total: int = 0;
    for value in [1, 2, 3] {
      total += value;
    }
    let i: int = 0;
    do {
      i++;
    } while i < 3;
    try {
      assert total === 6;
    } finally {
      total += i;
    }
    return total;
  }
  function catches(): int {
    let value: int = 0;
    try {
      assert false, "boom";
    } catch (error) {
      value = 4;
    } finally {
      value += 1;
    }
    return value;
  }`;
  const compiler=new Compiler({projectRoot:process.cwd(),cache:false});
  const result=compiler.compile(new SourceFile('control.swith',source),{cache:false});
  const errors=result.diagnostics.filter(x=>(x.level||'error')==='error');assert(errors.length===0,`compile failed: ${errors.map(x=>x.message).join('; ')}`);
  const runtime=new SwithInterpreter(result.ir);
  assert(await runtime.call('math')===9,'for/do/finally execution failed');
  assert(await runtime.call('catches')===5,'catch/finally execution failed');
}
