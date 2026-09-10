import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/mobile/generator.js',area:'targets',role:'generator',version:'3200.0.0'});
import {Target} from '../target.js';
import {collect} from '../../ir/query.js';
import {WebTarget} from '../web/generator.js';
export class MobileTarget extends Target {
  constructor(registry=null){super('mobile');this.registry=registry}
  generate(ir){const blocks=collect(ir,'block').filter(x=>x.name==='android'||x.name==='ios'||x.head?.[0]==='mobile'),capabilities=[...new Set([...scan(ir),...(this.registry?[...this.registry.mobileApis.keys()]:[])])],web=new WebTarget(this.registry).generate(ir)['index.html'];return {
    'mobile.manifest.json':JSON.stringify({runtime:'swith-mobile-capacitor-v3200',declared:blocks.map(x=>x.head||x.name),capabilities,extensions:ir.extensions?.extensions||[]},null,2),
    'package.json':JSON.stringify({name:'swith-mobile-build',private:true,type:'module',scripts:{sync:'cap sync',android:'cap open android',ios:'cap open ios',runAndroid:'cap run android',runIos:'cap run ios'},dependencies:{'@capacitor/core':'^7.0.0','@capacitor/cli':'^7.0.0','@capacitor/android':'^7.0.0','@capacitor/ios':'^7.0.0'}},null,2),
    'capacitor.config.json':JSON.stringify({appId:'dev.swith.generated',appName:'Swith App',webDir:'www',server:{androidScheme:'https'}},null,2),
    'www/index.html':web,
    'src/swith-mobile-bridge.js':bridge(capabilities),
    'README.md':`# Swith Mobile target\n\nThis is a real Capacitor scaffold generated from the same Swith project.\n\n1. npm install\n2. npx cap add android   (or ios)\n3. npm run sync\n4. npm run android / npm run ios\n\nNative toolchains (Android SDK/Xcode) are external prerequisites.\n`
  }}
}
function scan(ir){const s=JSON.stringify(ir);return ['camera','location','notifications','biometric','files','contacts','share','vibrate'].filter(x=>s.includes(x))}
function bridge(cap){return `export const capabilities=${JSON.stringify(cap)};\nexport async function deviceInfo(){return {platform:navigator.userAgent,online:navigator.onLine,language:navigator.language}}\nexport async function share(data){if(navigator.share)return navigator.share(data);throw new Error('Web Share API unavailable')}\nexport async function vibrate(ms=50){return navigator.vibrate?.(ms)??false}\nexport async function locationCurrent(){return new Promise((resolve,reject)=>navigator.geolocation?.getCurrentPosition(x=>resolve({lat:x.coords.latitude,lng:x.coords.longitude,accuracy:x.coords.accuracy}),reject)||reject(new Error('Geolocation unavailable')))}\n`}
