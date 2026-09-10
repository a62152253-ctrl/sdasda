import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/test-runner.js',area:'runtime',role:'test-runner',version:'3200.0.0'});
import {SwithInterpreter} from './interpreter.js';
export async function runSourceTests(ir,{ctx={},roots={}}={}){const tests=[];walk(ir?.body||[],n=>{if(n.op==='block'&&String(n.head?.[0]||'')==='test')tests.push(n)});const interpreter=new SwithInterpreter(ir,{roots});const results=[];for(const t of tests){const name=normalizeName(t);const started=performance.now();try{await interpreter.run(t.body||[],ctx);results.push({name,ok:true,durationMs:performance.now()-started})}catch(e){results.push({name,ok:false,durationMs:performance.now()-started,error:e.message,code:e.code||'SWITH_TEST_FAILED'})}}return {ok:results.every(x=>x.ok),total:results.length,passed:results.filter(x=>x.ok).length,failed:results.filter(x=>!x.ok).length,results}}
function walk(nodes,fn){for(const n of nodes||[]){fn(n);walk(n.body,fn);walk(n.alternate,fn);walk(n.catchBody,fn)}}
function normalizeName(t){const raw=t.name||t.head?.slice(1).join(' ')||'test';return String(raw).replace(/^['"]|['"]$/g,'')}
