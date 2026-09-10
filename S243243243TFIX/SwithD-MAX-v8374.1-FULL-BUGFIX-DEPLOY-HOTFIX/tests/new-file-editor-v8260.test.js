import assert from 'node:assert/strict';
import fs from 'node:fs';

export const testMeta={id:'new-file-editor-v8260',area:'studio',version:'8260.0.0'};
export default async function testNewFileEditorV8260(){
  const main=fs.readFileSync('studio/js/main.js','utf8');
  const editor=fs.readFileSync('studio/js/editor.js','utf8');
  const ide=fs.readFileSync('studio/ide.html','utf8');
  const css=fs.readFileSync('studio/css/v8260-editor-stability.css','utf8');
  const dev=fs.readFileSync('src/cli/commands/dev.js','utf8');
  const tree=fs.readFileSync('studio/js/tree.js','utf8');

  assert.match(ide,/v8260-editor-stability\.css/,'v8260 editor stability layer must remain loaded');
  assert.ok(ide.indexOf('v8260-editor-stability.css') < ide.indexOf('v8280-total-ide-hardening.css'),'v8280 final hardening must load after v8260 editor stability');
  assert.match(ide,/placeholder="Start typing…"/,'new/empty file editor needs a visible typing affordance');
  assert.match(ide,/editor-empty-hint/,'empty source hint should be compact, not a blank full-screen state');
  assert.match(css,/\[hidden\]\{display:none!important\}/,'hidden overlays must never be resurrected by authored display rules');
  assert.match(css,/\.editor-empty-hint\{inset:auto/,'empty-file help must not cover the full editor');
  assert.match(css,/textarea\.syntax-ready/,'transparent source text is allowed only after syntax rendering is verified');
  assert.match(editor,/classList\.toggle\('syntax-ready',highlighted\)/,'editor must explicitly enter verified syntax mode');
  assert.match(editor,/typeof active\?\.source!=='string'/,'editor load must normalize missing/null source safely');
  assert.match(main,/setBuffer\(created,typeof r\.source==='string'\?r\.source:''/,'created file must be loaded immediately from create response');
  assert.match(main,/async function ensureCodeSurface\(\)/,'file opening needs a Code-surface recovery guard');
  assert.match(main,/if\(kind==='file'\)await ensureCodeSurface\(\)/,'new file creation must switch to Code before opening the editor');
  assert.match(main,/await ensureCodeSurface\(\);if\(!state\.buffers\.has\(path\)\)/,'opening any Explorer file must reveal Code before loading it');
  assert.ok(main.indexOf("editor.load(created") < main.indexOf('await refreshProject()'),'new file must open before the expensive project refresh');
  assert.match(dev,/kind:'file'.*source,bytes:/s,'create-file API must return the created source to the Studio');
  assert.match(main,/showStudioFatal/,'Studio needs a visible frontend error boundary instead of a black screen');
  assert.match(tree,/folderState\.set\(p,false\)/,'Collapse All must persist collapsed state even for folders never toggled before');
}
