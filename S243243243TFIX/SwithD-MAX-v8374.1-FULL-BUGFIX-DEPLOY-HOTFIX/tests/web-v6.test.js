export const testMeta=Object.freeze({id:'web-v6',area:'web',version:'3200.0'});
import {ok,eq} from './assert.js';
import {Compiler} from '../src/compiler/compiler.js';
import {SourceFile} from '../src/core/source.js';
import {WebTarget} from '../src/targets/web/generator.js';

export function testWebV6(){
  const source=`app UiLab {
    state { seats = 4 }
    page "/" Home { view {
      column {
        callout "Swith v6" "Native renderer"
        filterBar
        dateRangePicker "Window"
        numberStepper "Seats" bind seats value 4
        passwordStrength 4
        dropZone "Assets"
        stepper "Plan,Build,Ship"
        kanban "Roadmap"
        propertyGrid "Runtime"
        dataGrid "Users"
        notificationCenter "Build complete"
        heatmap "Activity"
        richText "Release notes"
        fileTree "src"
        splitButton "Build DIST" -> toast "DIST ready"
      }
    } }
    page "/other" Other { view { heading "Other" } }
  }`;
  const compiler=new Compiler({projectRoot:process.cwd()}),result=compiler.compile(new SourceFile('ui-v6.swith',source));
  eq(result.diagnostics.filter(x=>(x.level||'error')==='error').length,0,'v6 UI source must compile');
  const html=new WebTarget(compiler.extensionHost.registry).generate(result.ir)['index.html'];
  for(const cls of ['sw-callout','sw-filter-bar','sw-date-range','sw-stepper','sw-password-strength','sw-drop-zone','sw-steps','sw-kanban','sw-property-grid','sw-data-grid','sw-notification-center','sw-heatmap','sw-rich-text','sw-tree','sw-split-button'])ok(html.includes(cls),`missing renderer ${cls}`);
  ok(html.includes('history.pushState'),'generated app navigation must create browser history');
  ok(html.includes("type==='swith:history'"),'generated runtime must accept Studio history commands');
  ok(html.includes('data-route="/other"'),'second screen route must render');
}
