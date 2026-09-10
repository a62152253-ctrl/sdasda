import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';

export const testMeta={id:'editor-readability-v8240',area:'studio',version:'8240.0'};
export default async function testEditorReadability(){
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
  const ide=fs.readFileSync(path.join(root,'studio','ide.html'),'utf8');
  const css=fs.readFileSync(path.join(root,'studio','css','v8240-editor-readability.css'),'utf8');
  const editor=fs.readFileSync(path.join(root,'studio','js','editor.js'),'utf8');
  const prefs=fs.readFileSync(path.join(root,'studio','js','preferences.js'),'utf8');
  const ext3d=fs.readFileSync(path.join(root,'extensions','catalog','3d','extension.cjs'),'utf8');
  assert.match(ide,/v8240-editor-readability\.css/);
  assert.match(css,/plain-fallback/);
  assert.match(editor,/syntax highlighting failed/);
  assert.match(editor,/plain-fallback/);
  assert.match(prefs,/font:14/);
  assert.ok(Math.max(...ext3d.split('\n').map(x=>x.length))<500,'3D extension should not contain unreadably giant source lines');
}
