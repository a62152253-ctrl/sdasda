export const testMeta=Object.freeze({id:'architecture-v1000',area:'architecture',version:'3200.0'});
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {planArchitecture} from '../src/architecture/planner.js';
export function testArchitectureV1000(){const src=`app Huge {
 capacity users 5000000
 multiTenant strict
 cache Hot for 1m { tags tenant }
 queue Jobs { retries 5 deadLetter DLQ }
 worker W { concurrency 20 }
 observability full
 idempotency required
 database MainDB { mode scalable model User { id uuid primary tenantId uuid index } }
 server function createUser(name: string) { require auth idempotent required return true }
 page "/" Home { view { heading "Hi" } }
}`;const r=new Compiler({projectRoot:process.cwd()}).compile(new SourceFile('huge.swith',src));const p=planArchitecture(r.ir);eq(p.expectedUsers,5000000);eq(p.tier,'massive');ok(p.apiMin>=8);ok(p.dbPool>=400);ok(p.defaults.backpressure===true)}
