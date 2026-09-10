import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ok,match} from './assert.js';

export const testMeta={id:'frontend-complexity-v5700',area:'studio-ux',version:'5700.0.0'};
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');

export async function testFrontendComplexityV5700(){
  const ide=read('studio/ide.html');
  const main=read('studio/js/main.js');
  const adaptive=read('studio/js/adaptive-ui.js');
  const workContext=read('studio/js/work-context.js');
  const surfaces=read('studio/js/studio-surfaces.js');
  const ops=read('studio/js/surfaces/ops-surface.js');
  const css=read('studio/css/adaptive.css');
  for(const mode of ['build','screens','data','run','debug','dist','collaborate'])match(ide,`data-studio-mode="${mode}"`,`missing ${mode} top-level mode`);
  for(const surface of ['code','workflow','visual'])match(ide,`data-surface-mode="${surface}"`,`missing ${surface} build surface`);
  ok(!/function bindLayout\(\)\{[^}]*showBottom\('terminal'\)/.test(main),'Studio must not force terminal open on boot');
  match(main,'adaptiveUi.reportDiagnostics','compiler diagnostics must feed adaptive exposure');
  match(main,'adaptiveUi.reportRuntimeError','runtime failure must feed adaptive exposure');
  match(adaptive,"staying in your ${modeLabel[this.mode]||this.mode} context",'compile errors should preserve the user work context instead of hijacking it');
  match(adaptive,"processFailure?'terminal':'problems'",'Terminal should be foregrounded only for process/tooling-style runtime failures');
  match(workContext,"kind:'exact-target'",'work context must use immutable exact-target evidence');
  match(workContext,"kind:'recent-work'",'work context must use recent semantic work history');
  match(workContext,"kind:'active-surface'",'work context must use current surface as one signal rather than the only signal');
  match(surfaces,"const buildModes=['code','workflow','visual']",'surface switcher should keep the build triad primary');
  match(surfaces,"swith:surface-changed",'surface changes must publish context to the attention router');
  for(const area of ['health','run','debug','dist'])match(ops,`data-ops-area=\\"${area}\\"`.replaceAll('\\',''),'ops surface must classify its cards');
  match(css,'body[data-studio-mode="run"] .ops-card:not','run mode should progressively disclose ops cards');
  match(css,'body[data-bottom-visible="false"] .bottom-panel','bottom tools should support zero-clutter state');
  const rail=(ide.match(/class="activity-item/g)||[]).length;
  ok(rail<=9,`tool rail should stay compact, got ${rail} activity items`);
}
