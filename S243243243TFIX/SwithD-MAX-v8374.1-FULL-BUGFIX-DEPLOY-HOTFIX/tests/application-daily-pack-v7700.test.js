export const testMeta=Object.freeze({id:'application-daily-pack-v7700',area:'language',version:'7700.0.0'});
import {ok,eq} from './assert.js';
import {APPLICATION_DAILY_COUNT,APPLICATION_DAILY_FAMILIES,APPLICATION_DAILY_LABELS} from '../src/language/application-daily-pack.js';
import {APPLICATION_DAILY_NEW_COUNT,APPLICATION_DAILY_OVERLAP_COUNT,commandInfo,searchLanguage,languageStats} from '../src/language/catalog.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {WebTarget} from '../src/targets/web/generator.js';

export async function testApplicationDailyPackV7700(){
  eq(APPLICATION_DAILY_COUNT,1500,'curated application pack must contain exactly the supplied 1500 names');
  eq(new Set(APPLICATION_DAILY_LABELS).size,1500,'curated application pack labels must be unique');
  eq(APPLICATION_DAILY_FAMILIES.length,58,'1500 commands should retain their concrete namespaces/families');
  eq(APPLICATION_DAILY_NEW_COUNT,1001,'v7600 diff should add exactly the genuinely missing exact names');
  eq(APPLICATION_DAILY_OVERLAP_COUNT,499,'existing exact names should be promoted rather than duplicated by the new pack');
  for(const label of APPLICATION_DAILY_LABELS){const info=commandInfo(label);ok(info&&info.curated&&info.applicationDaily,`all supplied names must be supported and promoted: ${label}`)}

  for(const label of ['ui.page','ui.card','input.email','form.autosave','state.undo','http.inspect','api.openapi','db.savepoint','auth.passkey','query.inspect']){
    const info=commandInfo(label);ok(info,`${label} should be part of the language surface`);ok(info.curated&&info.applicationDaily,`${label} should be marked curated daily-use`);
    eq(searchLanguage(label,{limit:5})[0]?.label,label,`${label} should win exact autocomplete/search`);
  }
  const stats=languageStats();
  eq(stats.version,'7700.0','language stats should report v7700');
  eq(stats.dailyUse.curatedApplicationEntries,1500,'stats should expose the curated pack');
  eq(stats.dailyUse.curatedApplicationNewEntries,1001,'stats should expose real additions rather than fake duplicate inflation');
  eq(stats.dailyUse.curatedApplicationOverlap,499,'stats should expose promoted overlap');

  const source=`app CuratedDemo {
    page "/" Home {
      view {
        ui.card {
          text.heading "Account"
          input.email "Email" bind email placeholder "you@example.com"
          media.badge "PRO"
          notify.success "Ready"
        }
      }
    }
    function mapStillWorks(): number {
      let values = [1, 2, 3]
      return array.sum(array.map(values, number.int))
    }
  }`;
  const compiler=new Compiler({projectRoot:process.cwd()});
  const result=compiler.compile(new SourceFile('curated-application.swith',source));
  eq(result.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'dotted semantic commands and normal dotted member calls should coexist');
  const html=new WebTarget(compiler.extensionHost.registry).generate(result.ir)['index.html'];
  ok(html.includes('sw-card'),'ui.card should compile to a real card surface');
  ok(/<h2[^>]*>Account<\/h2>/.test(html),'text.heading should render as a heading');
  ok(html.includes('type="email"')&&html.includes('data-bind="email"'),'input.email should render a real typed input');
  ok(html.includes('sw-badge')&&html.includes('PRO'),'media.badge should render through the semantic alias layer');
  ok(html.includes('sw-inline-toast')&&html.includes('Ready'),'notify.success command syntax should produce a visible notification surface');
}
