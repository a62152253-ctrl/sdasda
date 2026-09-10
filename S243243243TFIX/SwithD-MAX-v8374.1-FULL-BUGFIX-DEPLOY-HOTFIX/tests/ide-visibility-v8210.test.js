import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
function assert(ok,msg){if(!ok)throw new Error(msg)}
export const testMeta=Object.freeze({id:'ide-visibility-v8210',area:'frontend',version:'8210.0.0'});
export async function testIdeVisibilityV8210(){
  const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'..');
  const ide=fs.readFileSync(path.join(root,'studio','ide.html'),'utf8'),css=fs.readFileSync(path.join(root,'studio','css','v8210-ide-visibility.css'),'utf8');
  assert(ide.includes('/css/v8210-ide-visibility.css'),'v8210 IDE visibility layer is not loaded');
  assert(ide.includes('data-ide-visibility-revision="8210.0"'),'IDE visibility revision marker is missing');
  for(const label of ['Screens','Context','Inspector','Outline','Extension Panels'])assert(ide.includes(`>${label}</button>`),`Missing right dock tab label: ${label}`);
  assert(css.includes('grid-template-rows:46px auto 32px minmax(0,auto) 36px minmax(220px,1fr) auto 27px'),'Screen Explorer must explicitly define all eight rows');
  assert(css.includes('.preview-runtime-overlay[hidden]{display:none!important}'),'Runtime overlay hidden state must remain functional');
  assert(css.includes('inset:auto 12px 12px 12px!important'),'Runtime overlay must be compact instead of covering the full frame');
  assert(css.includes('.right-tabs button[data-right]{'),'Readable right-dock navigation override is missing');
}
