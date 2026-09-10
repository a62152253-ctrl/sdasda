import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/preferences.js',{area:'ide',capabilities:['diagnostics','v3200-contract']});
const KEY='swith.studio.v6.preferences';
const defaults={left:236,right:0.36,bottom:210,font:14,wrap:false,minimap:true,autoCompile:true,tabSize:2};
export function loadPreferences(){try{return{...defaults,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return{...defaults}}}
export function savePreferences(patch){const next={...loadPreferences(),...patch};try{localStorage.setItem(KEY,JSON.stringify(next))}catch{}return next}
export function applyPreferences(prefs=loadPreferences()){
  const root=document.documentElement,w=Math.max(900,window.innerWidth||1440);
  root.style.setProperty('--left-w',`${Math.max(190,Math.min(460,Number(prefs.left)||260))}px`);
  const right=Number(prefs.right)>1?Number(prefs.right)/w:Number(prefs.right)||.39;root.style.setProperty('--right-w',`${Math.max(300,Math.min(w*.62,w*right))}px`);
  root.style.setProperty('--bottom-h',`${Math.max(110,Math.min(620,Number(prefs.bottom)||240))}px`);
  root.style.setProperty('--editor-size',`${Math.max(12,Math.min(22,Number(prefs.font)||14))}px`);
  return prefs;
}
