export const testMeta=Object.freeze({id:'extensions',area:'extensions',version:'3200.0'});
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {ok,eq} from './assert.js';import {installExtension,uninstallExtension,listInstalled} from '../src/extensions/manager.js';import {ExtensionHost} from '../src/extensions/host.js';import {Compiler} from '../src/compiler/compiler.js';import {SourceFile} from '../src/core/source.js';import {WebTarget} from '../src/targets/web/generator.js';import {SwithRuntime} from '../src/runtime/runtime.js';
export async function testExtensions(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-ext-'));fs.writeFileSync(path.join(root,'package.json'),'{}');
 installExtension('3d',root);installExtension('switch',root);installExtension('novalite-plus',root);eq(listInstalled(root).length,3);
 const host=new ExtensionHost(root).load();ok(host.registry.commands.has('animate3d'));ok(host.registry.commands.has('switch'));ok(host.registry.types.has('vector3'));eq(host.registry.editorPanels.filter(x=>x.extension==='3d').length,5);ok(host.registry.buildTargets.has('scene3d'));ok(host.registry.novaliteDrivers.has('memory-plus'));
 const src=new SourceFile('demo.swith',`app Demo {
 page "/" Home {
  view {
   heading "Hi"
   SceneView World
  }
 }
 scene World { camera Main light Sun mesh Hero }
 switch Home
}`);const c=new Compiler({projectRoot:root,extensionHost:host}),r=c.compile(src);eq(r.diagnostics.filter(x=>(x.level||'error')==='error').length,0);ok(r.ir.extensionData['3d'].scenes.length===1);ok(r.ir.extensionData.navigation.intents.some(x=>x.command==='switch'));
 const html=new WebTarget(host.registry).generate(r.ir)['index.html'];ok(html.includes('SceneView'));
 const out=path.join(root,'dist');const m=c.build(r,out);ok(m.targets.includes('scene3d'));ok(m.targets.includes('novalite-plus'));ok(fs.existsSync(path.join(out,'scene3d','scene.manifest.json')));
 const runtime=new SwithRuntime({extensionHost:host});ok(runtime.hasCapability('3d.scenegraph'));const driver=runtime.createNovaLiteDriver('memory-plus');await driver.connect();ok(driver.connected===true);await driver.close();
 uninstallExtension('3d',root);const h2=new ExtensionHost(root).load();ok(!h2.registry.commands.has('animate3d'));ok(h2.registry.commands.has('switch'));ok(h2.registry.novaliteDrivers.has('memory-plus'));fs.rmSync(root,{recursive:true,force:true});
}
