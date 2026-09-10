export const testMeta=Object.freeze({id:'invisible-convenience-v8340',area:'studio-convenience',version:'8340.0.0'});
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {CONVENIENCE_FEATURES,ConvenienceEngine} from '../studio/js/convenience-engine.js';

export function testInvisibleConvenienceV8340(){
 assert.equal(CONVENIENCE_FEATURES.length,50,'v8340 must ship exactly 50 opt-out convenience helpers');
 assert.equal(new Set(CONVENIENCE_FEATURES.map(x=>x.id)).size,50,'feature IDs must be unique');
 assert.ok(CONVENIENCE_FEATURES.every(x=>x.default===true),'all convenience helpers should default ON');
 const engine=new ConvenienceEngine({});
 assert.ok(engine.requiredExtensions('app Demo { scene Main { camera MainCamera } }').includes('3d'));
 assert.ok(engine.requiredExtensions('button "Go" -> switch Dashboard').includes('switch'));
 assert.ok(engine.requiredExtensions('app Demo { entity User { field name } }').includes('game')===false,'generic entity must not falsely install game extension');
 assert.ok(engine.requiredExtensions('service Users { function list }').includes('cloud')===false,'generic service must not falsely install cloud extension');
 const screens=fs.readFileSync('studio/js/screens.js','utf8');
 assert.match(screens,/swith:screen-selected/);assert.match(screens,/source:'status'/);assert.match(screens,/routeNearMatch/);assert.match(screens,/autoCapture/);
 const main=fs.readFileSync('studio/js/main.js','utf8');
 assert.match(main,/ensureExtensionsForSource/);assert.match(main,/swith:reveal-explorer-file/);assert.match(main,/ConvenienceEngine/);
 const ide=fs.readFileSync('studio/ide.html','utf8');
 assert.match(ide,/convenienceFeatureList/);assert.match(ide,/v8340-convenience\.css/);assert.doesNotMatch(ide,/Search files, symbols, commands, extensions/);
 const css=fs.readFileSync('studio/css/v8340-convenience.css','utf8');
 assert.match(css,/data-extension-management/);assert.match(css,/\.titlebar/);assert.match(css,/convenience-row/);
 const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));assert.match(pkg.version,/^8(?:34[0-9]|3[5-9][0-9])\.0\.0$/);
}
