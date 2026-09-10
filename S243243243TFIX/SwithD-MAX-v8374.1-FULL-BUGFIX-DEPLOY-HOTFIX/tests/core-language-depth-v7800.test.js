import {SourceFile} from '../src/core/source.js';
import {Lexer} from '../src/lexer/lexer.js';
import {Parser} from '../src/parser/parser.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SwithInterpreter} from '../src/runtime/interpreter.js';
import {parseTypeExpression} from '../src/types/v2/type-parser.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'core-language-depth-v7800',area:'language-core',version:'7800.0.0'};
export async function testCoreLanguageDepthV7800(){
  const source=`app Demo {
    function choose(flag: bool): int {
      let transform = x => x + 1
      let base = flag ? 4 : 8
      return transform(base)
    }
  }`;
  const compiler=new Compiler({projectRoot:process.cwd(),cache:false});
  const result=compiler.compile(new SourceFile('depth.swith',source),{cache:false});
  const errors=result.diagnostics.filter(x=>(x.level||x.severity||'error')==='error');
  assert(errors.length===0,`lambda/conditional source should compile: ${errors.map(x=>x.message).join('; ')}`);
  assert(result.maturity?.astValidation?.ok,'AST v2 validation should pass');
  assert(result.maturity?.cfg?.blocks>0,'CFG should be produced');
  assert(result.maturity?.typeSystem?.constraints>=1,'type constraints should be produced');
  const runtime=new SwithInterpreter(result.ir);
  assert(await runtime.call('choose',[true])===5,'lambda/conditional true branch failed');
  assert(await runtime.call('choose',[false])===9,'lambda/conditional false branch failed');

  const typed=`function identity(value: Map<String,List<Int>>?): Map<String,List<Int>>? { return value }`;
  const lx=new Lexer(new SourceFile('types.swith',typed)).run(),parsed=new Parser(lx.tokens).parse();
  assert(lx.errors.length===0&&!parsed.diagnostics.some(x=>x.level==='error'),'nested generic type syntax should parse');
  const fn=parsed.ast.body[0];
  assert(fn.params[0].type==='Map<String,List<Int>>?','parameter nested generic type should be preserved');
  assert(fn.returnType==='Map<String,List<Int>>?','return nested generic type should be preserved');

  for(const expression of ['String|Null','Map<String,List<Int>>?','Int[]','{id:Int,name:String}','(Int,String)->Bool','Readable&Serializable']){
    const type=parseTypeExpression(expression);assert(type&&String(type).length>0,`type parser failed for ${expression}`);
  }
}
