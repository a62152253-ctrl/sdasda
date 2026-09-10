export const testMeta=Object.freeze({id:'daily-language-v7500',area:'language',version:'7500.0.0'});
import {ok,eq} from './assert.js';
import {DAILY_LANGUAGE_COUNT,DAILY_LANGUAGE_FAMILIES} from '../src/language/daily-library.js';
import {commandInfo,searchLanguage,languageStats} from '../src/language/catalog.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {WebTarget} from '../src/targets/web/generator.js';
import {SwithInterpreter} from '../src/runtime/interpreter.js';
import {createDailyStdlib} from '../src/stdlib/daily.js';

export async function testDailyLanguageV7500(){
  eq(DAILY_LANGUAGE_COUNT,1500,'daily language library must contain exactly 1500 entries');
  ok(DAILY_LANGUAGE_FAMILIES.length>=20,'daily library should be organized into deep families instead of one flat command dump');
  const expected=['div','h1','button','css.display','dom.query','array.map','string.trim','object.get','math.clamp','validate.email'];
  for(const label of expected){
    ok(commandInfo(label),`daily command ${label} must be discoverable`);
    ok(searchLanguage(label,{limit:12}).some(x=>x.label===label),`daily command ${label} must be searchable`);
  }
  const stats=languageStats();
  eq(stats.dailyUse.baseEntries,1500,'language stats should preserve the original v7500 daily layer');
  ok(stats.dailyUse.entries>=1500,'language stats should expose the expanded daily/general-purpose layer');

  const source=`app DailyDemo {
    page "/" Home {
      view {
        div id "shell" class "card" {
          style {
            display "grid"
            gap 12
            padding 16
            border-radius 12
          }
          h1 "Hello Swith"
          span "Daily primitives"
          label "Email"
          input "Email" type email name "email" placeholder "you@example.com" bind email required
          button "Save" primary -> toast "Saved"
        }
      }
    }
  }`;
  const compiler=new Compiler({projectRoot:process.cwd()});
  const result=compiler.compile(new SourceFile('daily-primitives.swith',source));
  eq(result.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'daily primitive source should compile without errors');
  const html=new WebTarget(compiler.extensionHost.registry).generate(result.ir)['index.html'];
  ok(html.includes('<div')&&html.includes('id="shell"')&&html.includes('card'),'div should render as a real HTML element with attributes');
  ok(html.includes('display:grid')&&html.includes('gap:12px')&&html.includes('padding:16px')&&html.includes('border-radius:12px'),'style block should compile into daily CSS properties');
  ok(/<h1[^>]*>Hello Swith<\/h1>/.test(html),'h1 should render as a real heading');
  ok(/<span[^>]*>Daily primitives<\/span>/.test(html),'span should render as a real HTML span');
  ok(/<label[^>]*>Email<\/label>/.test(html),'label should render as a real HTML label');
  ok(html.includes('placeholder="you@example.com"')&&html.includes('data-bind="email"'),'existing Swith input semantics should remain executable');
  ok(html.includes('data-action="toast"')&&html.includes('Saved'),'existing Swith button actions should remain executable');

  const runtimeSource=`app DailyRuntime {
    function double(x: number): number {
      return x * 2
    }
    function calc(): number {
      let xs = [1, 2, 3]
      let ys = array.map(xs, double)
      return array.sum(ys)
    }
  }`;
  const runtimeResult=compiler.compile(new SourceFile('daily-runtime.swith',runtimeSource));
  eq(runtimeResult.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'daily runtime stdlib example should compile');
  const interpreter=new SwithInterpreter(runtimeResult.ir,{roots:createDailyStdlib().roots});
  eq(await interpreter.call('calc'),12,'daily array helpers must work with async Swith callbacks');
}
