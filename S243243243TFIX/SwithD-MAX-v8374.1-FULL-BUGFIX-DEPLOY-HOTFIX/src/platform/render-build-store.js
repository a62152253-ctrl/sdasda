import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/render-build-store.js',area:'platform',role:'immutable-render-store',version:'7300.0.0',capabilities:['screen-builds','last-good-render','immutable-builds','frozen-documents']});
import crypto from 'node:crypto';

const hash=v=>crypto.createHash('sha256').update(String(v||'')).digest('hex').slice(0,16);
const stripLegacyLiveBridge=html=>String(html||'')
  .replace(/<script id=["']swith-preview-bridge["']>[\s\S]*?<\/script>/gi,'')
  .replace(/<script[^>]*>[\s\S]*?new\s+EventSource\s*\(\s*["']\/__swith\/preview\/events["'][\s\S]*?<\/script>/gi,'');
const extract=(html,re,fallback='')=>String(html||'').match(re)?.[1]??fallback;
function parts(html){
  const clean=stripLegacyLiveBridge(html),hasRoot=/id=["']sw-app["']/i.test(clean),app=extract(clean,/<div id=["']sw-app["'][^>]*>([\s\S]*?)<\/div>\s*<div id=["']sw-toast["']/i),css=extract(clean,/<style[^>]*>([\s\S]*?)<\/style>/i),script=extract(clean,/<script[^>]*>([\s\S]*?)<\/script>/i),pageCount=(app.match(/<section[^>]+class=["'][^"']*\bsw-page\b[^"']*["']/gi)||[]).length,plain=String(app||'').replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/\s+/g,' ').trim(),visualControls=(app.match(/<(?:input|textarea|select|button|img|svg|canvas|video|audio|table|iframe|progress|meter)\b/gi)||[]).length,meaningful=plain.length>0||visualControls>0;
  return {html:clean,app,css,script,pageCount,hasRoot,appBytes:Buffer.byteLength(app),contentBytes:Buffer.byteLength(plain),visualControls,meaningful,viewHash:hash(app+'\n'+css),runtimeHash:hash(script)};
}
function structuralErrors(build,routes=[]){
  const issues=[];
  if(!build.hasRoot)issues.push({code:'SWITH_SCREEN_ROOT_MISSING',message:'Generated document has no #sw-app root.'});
  if(!String(build.app||'').trim())issues.push({code:'SWITH_SCREEN_EMPTY_APP',message:'Generated application root is empty.'});
  if((routes||[]).length>0&&build.pageCount===0)issues.push({code:'SWITH_SCREEN_PAGES_MISSING',message:`Compiler reported ${routes.length} route(s), but generated render contains no page surface.`});
  if(build.pageCount>0&&!build.meaningful)issues.push({code:'SWITH_SCREEN_EMPTY_PAGES',message:'Generated page surfaces contain no visible text or interactive/media content.'});
  return issues;
}

export class RenderBuildStore{
  constructor({historyLimit=48}={}){this.current=null;this.lastGood=null;this.sequence=0;this.status='idle';this.compileErrors=[];this.renderErrors=[];this.historyLimit=Math.max(6,Math.min(192,Number(historyLimit)||48));this.builds=new Map();this.lastAttempt=null}
  update(html,{routes=[],compileMs=0,diagnostics=[]}={}){
    const errors=(diagnostics||[]).filter(x=>(x.level||x.severity||'error')==='error');
    if(errors.length){this.status='compile-error';this.compileErrors=errors.slice(0,200);this.renderErrors=[];this.lastAttempt={ok:false,kind:'compile',at:new Date().toISOString(),errors:this.compileErrors.length,lastGoodBuild:this.lastGood?.buildId||null};return {ok:false,status:this.status,lastGoodBuild:this.lastGood?.buildId||null,errors:this.compileErrors}}
    const next=parts(html),structure=structuralErrors(next,routes);
    if(structure.length){this.status='screen-error';this.renderErrors=structure;this.compileErrors=[];this.lastAttempt={ok:false,kind:'screen',at:new Date().toISOString(),errors:structure.length,lastGoodBuild:this.lastGood?.buildId||null};return {ok:false,status:this.status,errors:structure,lastGoodBuild:this.lastGood?.buildId||null}}
    const buildId=`r${Date.now().toString(36)}-${(++this.sequence).toString(36)}`;
    this.current=Object.freeze({...next,buildId,routes:Object.freeze(routes.map(x=>Object.freeze({...x}))),compileMs,generatedAt:new Date().toISOString(),mode:'snapshot'});this.lastGood=this.current;this.lastAttempt={ok:true,buildId,at:this.current.generatedAt};this.builds.set(buildId,this.current);while(this.builds.size>this.historyLimit)this.builds.delete(this.builds.keys().next().value);this.status='ready';this.compileErrors=[];this.renderErrors=[];
    return {ok:true,status:'ready',buildId,mode:'snapshot',pageCount:next.pageCount,appBytes:next.appBytes,contentBytes:next.contentBytes,visualControls:next.visualControls};
  }
  applicationDocument(build=null){const b=build?this.builds.get(String(build)):this.lastGood;return b?.html||'<!doctype html><meta charset="utf-8"><title>Swith App</title><body><main>Application is waiting for a successful build.</main></body>'}
  snapshotDocument(build=null,route='/'){const b=build?this.builds.get(String(build)):this.lastGood;if(!b)return null;const target=String(route||'/'),safeRoute=JSON.stringify(target).replace(/<\/script/gi,'<\\/script');let html=stripLegacyLiveBridge(b.html).replace(/<html([^>]*)>/i,`<html$1 data-swith-snapshot="${b.buildId}" data-swith-build="${b.buildId}">`);const freeze=`<style id="swith-snapshot-freeze">html{background:#eef1f5}body{pointer-events:none;user-select:none}*,*::before,*::after{animation-play-state:paused!important;transition:none!important}input,textarea,select{caret-color:transparent!important}</style><script id="swith-snapshot-route">(()=>{const route=${safeRoute};const activate=()=>{try{location.hash='#'+encodeURIComponent(route)}catch{};try{window.go?.(route,true)}catch{};for(const p of document.querySelectorAll('.sw-page'))p.classList.toggle('active',String(p.dataset.route||'/')===route);document.documentElement.dataset.swithSnapshotRoute=route};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(activate,0),{once:true});else setTimeout(activate,0)})();</script>`;return html.includes('</body>')?html.replace('</body>',freeze+'</body>'):html+freeze}
  snapshot(){return {status:this.status,buildId:this.lastGood?.buildId||null,mode:'snapshot',live:false,routes:this.lastGood?.routes||[],pageCount:this.lastGood?.pageCount||0,appBytes:this.lastGood?.appBytes||0,contentBytes:this.lastGood?.contentBytes||0,visualControls:this.lastGood?.visualControls||0,compileMs:this.lastGood?.compileMs||0,generatedAt:this.lastGood?.generatedAt||null,compileErrors:this.compileErrors,renderErrors:this.renderErrors,retainedBuilds:this.builds.size,lastAttempt:this.lastAttempt}}
  reset(reason='reset'){this.current=null;this.lastGood=null;this.builds.clear();this.status='idle';this.compileErrors=[];this.renderErrors=[];this.lastAttempt={ok:false,kind:'reset',reason,at:new Date().toISOString(),lastGoodBuild:null};return this.snapshot()}
}
