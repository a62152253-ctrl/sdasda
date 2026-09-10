import {parseType,t,typeKey} from '../src/types/v3/index.js';
import {isAssignable,inferTypeParameters} from '../src/types/v3/relations.js';
import {typeCheckV3} from '../src/types/v3/checker.js';
import {SourceFile} from '../src/core/source.js';
import {Lexer} from '../src/lexer/lexer.js';
import {Parser} from '../src/parser/parser.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'type-system-v7800',area:'types',version:'7800.0.0'};
const parse=s=>new Parser(new Lexer(new SourceFile('types-v3.swith',s)).run().tokens).parse().ast;
export async function testTypeSystemV7800(){
  const nested=parseType('Map<String, List<Int?>>');assert(nested.kind==='generic'&&nested.args[1].args[0].kind==='union','nested generic nullable parse');
  const fn=parseType('(value: Int, name: String) -> Result<String, Error>');assert(fn.kind==='function'&&fn.params.length===2&&fn.returnType.kind==='generic','function type parse');
  const record=parseType('{ id: Int, email?: String, roles: String[] }');assert(record.kind==='record'&&record.fields.email.kind==='union'&&record.fields.roles.name==='Array','record optional/array parse');
  assert(isAssignable(parseType('{id:Int,name:String}'),parseType('{id:Number}')),'structural record width subtype');
  assert(!isAssignable(parseType('{id:String}'),parseType('{id:Int}')),'invalid field subtype accepted');
  assert(isAssignable(parseType('Int'),parseType('Number'))&&!isAssignable(parseType('Number'),parseType('Int')),'numeric widening');
  const T=t.parameter('T'),sig=t.fn([{name:'value',type:T}],T),inf=inferTypeParameters(sig,[parseType('String')]);assert(inf.ok&&typeKey(inf.returnType)==='string','generic inference');

  const good=parse(`function add(a: int, b: int): int {\n return a + b\n}\nfunction run(): int {\n let x: int = add(2, 3)\n return x\n}`);
  const goodResult=typeCheckV3(good,{strictNulls:true});assert(goodResult.ok,`good program type errors: ${goodResult.diagnostics.map(x=>x.message).join('; ')}`);assert(goodResult.stats.calls>=1&&goodResult.stats.functions>=2,'type stats incomplete');
  const bad=parse(`function wrong(a: int): string {\n let x: int = a + 1\n return x\n}`);
  const badResult=typeCheckV3(bad);assert(!badResult.ok&&badResult.diagnostics.some(x=>x.code==='SWTY306'),'return mismatch not diagnosed');
  const nullable=parse(`function f(): int {\n let x: int? = null\n if x != null {\n  return x\n }\n return 0\n}`);
  const narrowed=typeCheckV3(nullable);assert(!narrowed.diagnostics.some(x=>x.code==='SWTY306'),'null narrowing failed');
}
