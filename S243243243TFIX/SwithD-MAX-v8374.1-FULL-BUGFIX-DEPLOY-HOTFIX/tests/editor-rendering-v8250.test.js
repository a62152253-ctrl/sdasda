import assert from 'node:assert/strict';
import fs from 'node:fs';
import {highlight,highlightCached,createHighlightCache} from '../studio/js/syntax.js';

export default async function testEditorRenderingV8250(){
  const samples=['const x = 1','first\nsecond','line with <tag> & value',''];
  for(const source of samples){
    const html=highlight(source);
    const cached=highlightCached(source,createHighlightCache());
    assert.equal(cached,html,'cached and direct highlighting must be identical');
    assert.equal(html.endsWith('\n'),source.endsWith('\n'),'highlighter must not invent a trailing newline');
  }
  const editor=fs.readFileSync('studio/js/editor.js','utf8');
  assert.match(editor,/metrics\(\)/,'editor must derive geometry from computed styles');
  assert.doesNotMatch(editor,/\(line-1\)\*20/,'cursor/current-line geometry must not hardcode 20px rows');
  assert.doesNotMatch(editor,/line\*20-this\.code\.scrollTop/,'caret geometry must follow actual line height');
  const css=fs.readFileSync('studio/css/v8240-editor-readability.css','utf8');
  assert.match(css,/--editor-line-height:/,'editor CSS must expose a line-height metric');
  assert.match(css,/line-height:var\(--editor-line-height\)/,'gutter and source layers must share line height');
}
