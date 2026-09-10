export const testMeta=Object.freeze({id:'general-purpose-language-v7600',area:'language',version:'7600.0.0'});
import {ok,eq} from './assert.js';
import {GENERAL_PURPOSE_LANGUAGE_COUNT,GENERAL_PURPOSE_LANGUAGE_FAMILIES,GENERAL_PURPOSE_CANONICAL_COUNT} from '../src/language/general-purpose-library.js';
import {DAILY_LANGUAGE_COUNT} from '../src/language/daily-library.js';
import {commandInfo,searchLanguage,languageStats} from '../src/language/catalog.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {SwithInterpreter} from '../src/runtime/interpreter.js';
import {createDailyStdlib} from '../src/stdlib/daily.js';

export async function testGeneralPurposeLanguageV7600(){
  eq(GENERAL_PURPOSE_LANGUAGE_COUNT,7000,'v7600 should add exactly 7000 general-purpose daily entries');
  ok(GENERAL_PURPOSE_LANGUAGE_FAMILIES.length>=45,'general-purpose library should cover many deep daily families');
  ok(GENERAL_PURPOSE_CANONICAL_COUNT>=3500,'thousands of entries should be canonical operations rather than only name variants');
  const stats=languageStats();
  ok(stats.dailyUse.entries>=DAILY_LANGUAGE_COUNT+GENERAL_PURPOSE_LANGUAGE_COUNT,'later releases may extend the daily surface but must preserve the full v7600 8500-entry layer');
  eq(stats.dailyUse.generalPurposeEntries,7000,'stats should distinguish the v7600 general-purpose layer');
  for(const label of ['array.map','array.mapSafe','map.get','result.ok','http.json','query.where','dom.query','css.gridTemplateColumns','path.join','assert.equal']){
    ok(commandInfo(label),`${label} should be discoverable`);
    ok(searchLanguage(label,{limit:20}).some(x=>x.label===label),`${label} should rank in search results`);
  }
  const roots=createDailyStdlib().roots;
  const asyncDouble=async x=>x*2;
  eq(JSON.stringify(await roots.array.mapSafe([1,2,3],asyncDouble)),JSON.stringify([2,4,6]),'runtime variants should execute real daily operations');
  eq(roots.string.trimOrDefault('  hello  ','fallback'),'hello','string fallback variant should execute');
  eq(roots.map.getOrDefault(new Map([['a',4]]),'a',0),4,'map helpers should execute');
  ok(roots.result.ok(9).ok,'result helpers should execute');

  const source=`app LogicDemo {
    function calc(status: string): number {
      let xs = [1, 2, 3, 4]
      xs[1] += 10
      let user = { score: 1 }
      user.score += 4
      let total = user.score
      foreach x in xs {
        if x == 3 { continue }
        total += x
        if total > 20 { break }
      }
      switch status {
        case "double" { total *= 2 }
        case "zero" { total = 0 }
        default { total += 1 }
      }
      if 12 in xs { total += 3 }
      if 99 notin xs { total += 2 }
      total++
      total--
      return total
    }
  }`;
  const compiler=new Compiler({projectRoot:process.cwd()});
  const result=compiler.compile(new SourceFile('logic-v7600.swith',source));
  const errors=result.diagnostics.filter(x=>(x.level||x.severity||'error')==='error');
  eq(errors.length,0,`v7600 normal logic should compile: ${errors.map(x=>x.message).join('; ')}`);
  const interpreter=new SwithInterpreter(result.ir,{roots});
  eq(await interpreter.call('calc',['double']),49,'index/member assignment, compound assignment, control flow and membership operators should execute together');
  eq(await interpreter.call('calc',['zero']),5,'switch should select the correct case without fallthrough');

  const longBody=Array.from({length:4000},()=>`      total += 1`).join('\n');
  const longSource=`app LongLogic { function run(): number { let total = 0\n${longBody}\n      return total } }`;
  const longResult=compiler.compile(new SourceFile('long-logic-4000.swith',longSource));
  eq(longResult.diagnostics.filter(x=>(x.level||x.severity||'error')==='error').length,0,'a developer must be able to keep thousands of ordinary logic statements in one file when they choose');
  const longInterpreter=new SwithInterpreter(longResult.ir,{roots});
  eq(await longInterpreter.call('run'),4000,'4000 lines of ordinary logic should execute, not just parse');
}
