export const testMeta=Object.freeze({id:'project-creator-theme-v7400',area:'studio-ui',version:'7400.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const read=url=>fs.readFileSync(fileURLToPath(url),'utf8');
export function testProjectCreatorThemeV7400(){
 const ui=read(new URL('../studio/saas/project-engine-ui.js',import.meta.url)),css=read(new URL('../studio/platform.css',import.meta.url)),theme=read(new URL('../studio/saas/theme.js',import.meta.url)),modal=read(new URL('../studio/saas/ui.js',import.meta.url)),ide=read(new URL('../studio/ide.html',import.meta.url)),studioCss=read(new URL('../studio/style.css',import.meta.url)),lightCss=read(new URL('../studio/css/theme-light.css',import.meta.url)),main=read(new URL('../studio/js/main.js',import.meta.url)),manifest=JSON.parse(read(new URL('../PROJECT_MANIFEST.json',import.meta.url)));
 assert.match(ui,/project-creation-modal/);assert.match(ui,/engine-stage-footer/);assert.match(ui,/engine-modal-chrome/);assert.match(ui,/intelligencePanel/);assert.match(ui,/catalogRequest/);
 assert.match(css,/overflow-x:hidden!important/);assert.match(css,/global light-mode hardening/);assert.match(css,/engine-start-layout/);assert.match(css,/html\[data-theme="light"\] \.creation-engine-shell/);assert.match(css,/100dvh/);
 assert.match(theme,/resolveTheme/);assert.match(theme,/themePreference/);assert.match(theme,/storage/);assert.match(theme,/effective==='light'/);
 assert.match(modal,/className=''/);assert.match(modal,/modal-open/);assert.match(modal,/project-creation-overlay/);assert.match(modal,/event\.key==='Escape'/);assert.match(modal,/focusable/);
 assert.match(ide,/color-scheme\" content=\"dark light/);assert.match(ide,/swith\.ui\.settings\.v5500/);assert.match(ide,/data-theme-toggle/);assert.match(studioCss,/theme-light\.css/);assert.match(lightCss,/html\[data-theme=\"light\"\]/);assert.match(main,/initTheme/);
 assert.equal(manifest.version,'8374.0.0');assert.equal(manifest.platform.deployments,false);assert.equal(manifest.screens.live_preview_product_surface,false);assert.equal(manifest.themes.studio_ide,true);
}
