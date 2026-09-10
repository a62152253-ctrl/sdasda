import assert from 'node:assert/strict';
import fs from 'node:fs';

export const testMeta=Object.freeze({id:'total-ide-hardening-v8270',area:'studio-workbench',version:'8280.0.0'});
export default async function testTotalIdeHardeningV8270(){
  const ide=fs.readFileSync('studio/ide.html','utf8');
  const main=fs.readFileSync('studio/js/main.js','utf8');
  const panels=fs.readFileSync('studio/js/panels.js','utf8');
  const terminal=fs.readFileSync('studio/js/terminal.js','utf8');
  const editor=fs.readFileSync('studio/js/editor.js','utf8');
  const screens=fs.readFileSync('studio/js/screens.js','utf8');
  const palette=fs.readFileSync('studio/js/palette.js','utf8');
  const css=fs.readFileSync('studio/css/v8280-total-ide-hardening.css','utf8');
  const onboarding=fs.readFileSync('studio/onboarding.html','utf8');
  const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));

  assert.match(pkg.version,/^(?:8(?:2[89][0-9]|3[0-9]{2}))\.0\.0$/);
  assert.match(onboarding,/SET UP YOUR WORKSPACE · v8280/,'onboarding release identity must match the running build');
  assert.match(ide,/v8280-total-ide-hardening\.css/);
  assert.ok(ide.lastIndexOf('v8280-total-ide-hardening.css')>ide.lastIndexOf('v8260-editor-stability.css'),'v8280 CSS must be the final IDE hardening layer');
  assert.doesNotMatch(panels,/preview\.buildId/,'live profiler must not reference an undefined preview object');
  assert.match(panels,/screenStatus\.buildId/,'profiler must use the actual screen status snapshot');
  assert.match(main,/function clearActiveBottom\(\)/,'bottom Clear needs panel-aware behavior');
  assert.doesNotMatch(main,/target\.innerHTML=''/,'Clear must not destructively blank derived panels');
  assert.match(main,/function toggleBottomMaximize\(\)/,'bottom maximize must preserve/restore state');
  assert.match(main,/bottomRestoreHeight/,'bottom maximize must remember the previous height');
  assert.match(main,/addEventListener\('pointerdown'/,'splitters must support pointer capture rather than mouse-only dragging');
  assert.match(main,/addEventListener\('keydown'/,'splitters must have keyboard resizing');
  assert.match(ide,/role="separator"[^>]*tabindex="0"/,'splitters must be keyboard focusable separators');
  assert.match(terminal,/\['check','build','format'\]\.includes\(verb\)/,'terminal compile refresh must use the exact command verb');
  assert.match(editor,/replace\(new RegExp\(escaped,'gi'\),\(\)=>replacement\)/,'Replace All must keep replacement text literal');
  assert.match(screens,/X-Swith-Render-Probe/,'Screen Explorer must verify a render response before replacing the visible frame');
  assert.match(screens,/dataset\.renderState='error'/,'Screen Explorer must preserve a visible failure state');
  assert.match(palette,/previousFocus/,'Command Palette must restore focus on close');
  assert.match(palette,/palette-empty/,'Command Palette needs an explicit empty-result state');
  assert.match(css,/\.left-sidebar\.mobile-open/,'Explorer must remain reachable on narrow windows');
  assert.match(css,/@media\(max-width:980px\)[\s\S]*\.right-dock\{position:fixed/,'Context dock must become a responsive drawer instead of disappearing');
}
