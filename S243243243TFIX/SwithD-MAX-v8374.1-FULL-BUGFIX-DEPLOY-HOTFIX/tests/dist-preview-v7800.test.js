import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildDistManifest} from '../src/distribution/v2/manifest.js';
import {ArtifactGraph} from '../src/distribution/v2/artifact-graph.js';
import {BuildCache} from '../src/distribution/v2/cache.js';
import {inventory,verifyInventory} from '../src/distribution/v2/integrity.js';
import {buildCapturePlan} from '../src/screenshots/v2/capture-plan.js';
import {diffRGBA} from '../src/screenshots/v2/visual-diff.js';
import {SnapshotRenderer} from '../src/screenshots/v2/renderer.js';
import {DistPolicyEngine} from '../src/distribution/v2/policy-engine.js';
const here=path.dirname(fileURLToPath(import.meta.url));
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'dist-preview-v7800',area:'dist-preview',version:'7800.0.0'};
export async function testDistPreviewV7800(){
  const files=[{path:'public/index.html',bytes:100,sha256:'a'},{path:'server/server.mjs',bytes:200,sha256:'b'}],m=buildDistManifest({version:'7800.0.0',files,entrypoints:['server/server.mjs']});assert(m.stats.files===2&&m.releaseId.length===24,'dist manifest');
  const g=new ArtifactGraph(),a=g.add('public/index.html',{bytes:100}),b=g.add('server/server.mjs',{bytes:200});g.link(b,a);assert(g.why('server/server.mjs').dependencies.length===1,'artifact graph');
  const plan=buildCapturePlan([{name:'Dashboard',route:'/dashboard',states:['default','loading','error']}],{viewports:['phone','desktop'],themes:['light','dark']});assert(plan.length===12,'capture matrix');
  const x=new Uint8Array(16),y=new Uint8Array(16);y[0]=255;assert(diffRGBA(x,y,{width:2,height:2,threshold:10}).changed===1,'visual diff');
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'swith-dist-'));
  try{
    fs.writeFileSync(path.join(tmp,'a.txt'),'hello');const inv=inventory(tmp);assert(verifyInventory(tmp,inv).ok,'integrity self-check');
    const cache=new BuildCache(path.join(tmp,'.cache'),{maxEntries:2}),key=cache.key(['a',1]);cache.put(key,[{name:'x.txt',data:'x'}],{kind:'test'});assert(cache.get(key),'build cache');
    const policy=new DistPolicyEngine();assert(policy.policies.length>=300,'dist policy catalog');
    const scenario=JSON.parse(fs.readFileSync(path.join(here,'dist-v7800/scenarios.json'),'utf8'));assert(scenario.scenarios.length===2500,'dist scenario corpus');
    assert(policy.validateArtifact({path:'../escape.js',kind:'javascript',bytes:10,sha256:'x'},{target:'web'}).some(z=>z.code),'policy engine failed');
    const renderer=new SnapshotRenderer({adapter:{capture:async({document,viewport,fullPage})=>Buffer.from(`${viewport.width}x${viewport.height}:${fullPage}:${document.includes('swithSnapshotReady')}`)}});
    const shot=await renderer.capture({html:'<main>Dashboard</main>',screen:'Dashboard',state:'loading',theme:'dark',viewport:'desktop',revision:42},{fullPage:true});assert(shot.bytes.length>0&&shot.sha256.length===64,'snapshot renderer');
    const errDoc=renderer.document({screen:'Dashboard',viewport:'phone',error:new Error('boom')});assert(errDoc.includes('Render error')&&errDoc.includes('data-swith-error-state'),'error snapshot');
  } finally {fs.rmSync(tmp,{recursive:true,force:true})}
}
