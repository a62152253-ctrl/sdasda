import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SourceFile} from '../src/core/source.js';
import {Lexer} from '../src/lexer/lexer.js';
import {Parser} from '../src/parser/parser.js';
import {AstIndex} from '../src/ast/index.js';
import {validateAst} from '../src/ast/validate-v2.js';
import {IncrementalParser} from '../src/parser/incremental.js';
import {TypeVariable,ConstraintSet} from '../src/types/v2/constraints.js';
import {ConstraintSolver} from '../src/types/v2/solver.js';
import {primitive,generic} from '../src/types/v2/type-node.js';
import {ModuleGraph} from '../src/modules/graph.js';
import {SwithHeaders} from '../src/webapi/headers.js';
import {SwithResponse} from '../src/webapi/response.js';
import {Semaphore} from '../src/runtime/concurrency/semaphore.js';
import {Channel} from '../src/runtime/concurrency/channel.js';
import {planMigration} from '../src/migrations2/planner.js';
import {MigrationRunner} from '../src/migrations2/runner.js';
import {DependencyResolver} from '../src/packages/resolver.js';
import {PackageManager} from '../src/packages/manager.js';
import {SwithRuntime} from '../src/runtime/runtime.js';
import {ErrorRegistry} from '../src/errors/v2/registry.js';
import {serializeError} from '../src/errors/v2/error.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'core-maturity-v7800',area:'compiler-runtime',version:'7800.0.0'};

export async function testCoreMaturityV7800(){
  const moduleSource=`import { User as AccountUser, Order } from "./models.swith"\nexport function hello(x: int): int { return x }\n`;
  const moduleLex=new Lexer(new SourceFile('module.swith',moduleSource)).run();
  assert(moduleLex.errors.length===0,'module syntax lexer');
  const moduleParse=new Parser(moduleLex.tokens).parse();
  assert(!moduleParse.diagnostics.some(x=>x.level==='error'),'module import/export parser');
  assert(moduleParse.ast.body[0]?.kind==='Import'&&moduleParse.ast.body[1]?.kind==='Export','module AST nodes missing');

  const dir=path.join(root,'torture-v7800');
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  assert(manifest.totalLines>540000,'torture corpus too small');
  assert(manifest.cases===25000,'unexpected torture case count');
  for(const item of manifest.files){
    const file=path.join(dir,item.file),text=fs.readFileSync(file,'utf8');
    assert(text.split(/\n/).length>10000,`small corpus file ${item.file}`);
    assert(crypto.createHash('sha256').update(text).digest('hex')===item.sha256,`corpus hash mismatch ${item.file}`);
    const src=new SourceFile(item.file,text),lx=new Lexer(src,{maxTokens:500000}).run();
    assert(lx.errors.length===0,`lexer errors ${item.file}`);
    const ps=new Parser(lx.tokens,{maxStatements:300000}).parse();
    assert(!ps.diagnostics.some(x=>x.level==='error'),`parse errors ${item.file}`);
    assert(validateAst(ps.ast).ok,`invalid AST ${item.file}`);
    assert(new AstIndex(ps.ast).arena.nodes.length>1000,`AST index too small ${item.file}`);
  }

  const inc=new IncrementalParser();
  inc.parse('x.swith','function a(): int {\n return 1\n}\n');
  const b=inc.parse('x.swith','function a(): int {\n return 2\n}\n');
  assert(b.diff.changed.length+b.diff.added.length>0,'incremental AST diff missing');

  const v=new TypeVariable('T'),cs=new ConstraintSet();
  cs.equal(v,primitive('int'));cs.iterable(generic('Array',primitive('int')),v);
  const solved=new ConstraintSolver().solve(cs);
  assert(solved.ok&&String(v)==='int','constraint solver failed');

  const g=new ModuleGraph();g.addEdge('a.swith','b.swith');g.addEdge('b.swith','c.swith');
  assert(g.transitive('a.swith').length===2,'module transitive graph failed');

  const h=new SwithHeaders({A:'1'});h.append('a','2');assert(h.get('A')==='1, 2','headers semantics failed');
  const response=SwithResponse.json({ok:true});assert(response.ok&&(await response.json()).ok,'response json failed');

  const sem=new Semaphore(1),release=await sem.acquire();let acquired=false;
  const waiter=sem.acquire().then(r=>{acquired=true;r()});await Promise.resolve();assert(!acquired,'semaphore exceeded capacity');release();await waiter;assert(acquired,'semaphore did not wake waiter');
  const ch=new Channel(1);await ch.send(7);assert((await ch.receive()).value===7,'channel failed');ch.close();

  const plan=planMigration({tables:[]},{tables:[{name:'users',columns:[{name:'id',type:'INTEGER',nullable:false}]}]},{name:'users'});
  assert(plan.ok&&plan.steps.length===1,'migration planner failed');
  const statements=[];
  const runner=new MigrationRunner({execute:async sql=>statements.push(sql),transaction:async fn=>fn()});
  const migration=await runner.apply(plan);
  assert(migration.ok&&statements.length===1&&runner.pending([plan]).length===0,'migration runner failed');

  const resolver=new DependencyResolver({a:[{version:'1.0.0',dependencies:{b:'^1.0.0'}}],b:[{version:'1.2.0',dependencies:{}}]});
  const deps=resolver.resolve({a:'^1.0.0'});assert(deps.ok&&deps.packages.get('b').version==='1.2.0','package resolver failed');
  const pkgRoot=fs.mkdtempSync(path.join(os.tmpdir(),'swith-pkg-'));
  try{
    fs.writeFileSync(path.join(pkgRoot,'swith.package.json'),JSON.stringify({name:'demo-app',version:'1.0.0',dependencies:{a:'^1.0.0'}}));
    const pm=new PackageManager({root:pkgRoot,registryIndex:{a:[{version:'1.0.0',dependencies:{}}]}});
    const install=pm.install();assert(install.ok&&pm.verify().ok,'package manager install/lock integrity failed');
  } finally {fs.rmSync(pkgRoot,{recursive:true,force:true})}

  const er=new ErrorRegistry().define('SWTEST',{kind:'TestError',message:'test failure',retryable:true});const structured=er.create('SWTEST',null,{context:{token:'secret',safe:'ok'}});const serialized=serializeError(structured);assert(serialized.code==='SWTEST'&&serialized.context.token==='[REDACTED]'&&serialized.context.safe==='ok','structured error/redaction failed');

  const runtime=new SwithRuntime();
  assert(runtime.web?.Headers===SwithHeaders&&runtime.concurrency?.Semaphore===Semaphore,'runtime did not expose v7800 Web API/concurrency');
  const rr=await runtime.web.fetch('data:application/json,%7B%22ok%22%3Atrue%7D');
  assert(rr.ok&&(await rr.json()).ok,'runtime Web API fetch failed');
}
