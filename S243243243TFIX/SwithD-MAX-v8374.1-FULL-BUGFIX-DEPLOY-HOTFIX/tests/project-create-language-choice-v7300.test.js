export const testMeta=Object.freeze({id:'project-create-language-choice-v7300',area:'project-creation',version:'7300.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const read=url=>fs.readFileSync(fileURLToPath(url),'utf8');
export function testProjectCreateLanguageChoiceV7300(){
  const ui=read(new URL('../studio/saas/project-engine-ui.js',import.meta.url)),css=read(new URL('../studio/platform.css',import.meta.url)),profiles=read(new URL('../src/platform/language-profile-registry.js',import.meta.url));
  for(const id of ['swith','web','php','node','typescript','react','python','other'])assert.match(profiles,new RegExp(`profile\\('${id}'`));
  assert.match(profiles,/Full|complete Project Intelligence Core/i);assert.match(profiles,/Typed AST and Swith type inference/);assert.match(profiles,/Semantic Kernel/);
  assert.match(ui,/Choose stack|languageProfile|FULL INTELLIGENCE|COMPATIBLE/i);assert.match(ui,/Limited semantic|limitations|Swith/i);assert.match(ui,/Describe|description|idea/i);assert.match(ui,/Configure/i);assert.match(ui,/Review/i);
  assert.match(css,/engine-stack-grid/);assert.match(css,/engine-stack-card/);assert.match(css,/create-v7300/);
}
