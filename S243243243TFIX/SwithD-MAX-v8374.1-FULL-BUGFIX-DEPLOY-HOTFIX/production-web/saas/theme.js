const KEY='swith.ui.settings.v5500';
export const DEFAULT_UI_SETTINGS=Object.freeze({
  theme:'dark',density:'comfortable',motion:'full',contrast:'balanced',
  guideAlwaysOn:true,guideAutoRefresh:true,guideAutoOpenCritical:true,guidePulse:true,
  editorDoubleClickIntelligence:true,screenRenderOnDemand:true,screenKeepHistory:true,
  compactTopbar:false,showSystemStatus:true
});
let initialized=false;
export function readUiSettings(){try{return {...DEFAULT_UI_SETTINGS,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return {...DEFAULT_UI_SETTINGS}}}
export function resolveTheme(settings=readUiSettings()){const pref=settings.theme||'dark';if(pref==='system')return window.matchMedia?.('(prefers-color-scheme: light)')?.matches?'light':'dark';return pref==='light'?'light':'dark'}
function updateThemeControls(settings=readUiSettings()){const effective=resolveTheme(settings),next=effective==='light'?'dark':'light';document.querySelectorAll('[data-theme-toggle]').forEach(button=>{button.setAttribute('aria-label',`Switch to ${next} mode`);button.setAttribute('title',`Switch to ${next} mode`);button.setAttribute('aria-pressed',effective==='dark'?'true':'false');const icon=button.querySelector('[data-theme-icon]');if(icon)icon.textContent=effective==='dark'?'☀':'☾';const label=button.querySelector('[data-theme-label]');if(label)label.textContent=effective==='dark'?'Light':'Dark'})}
export function writeUiSettings(patch={}){const next={...readUiSettings(),...patch};localStorage.setItem(KEY,JSON.stringify(next));applyUiSettings(next);window.dispatchEvent(new CustomEvent('swith:ui-settings',{detail:next}));return next}
export function applyUiSettings(settings=readUiSettings()){
  const root=document.documentElement,body=document.body,effective=resolveTheme(settings);
  root.dataset.theme=effective;root.dataset.themePreference=settings.theme||'dark';root.style.colorScheme=effective;
  root.dataset.density=settings.density||'comfortable';root.dataset.motion=settings.motion||'full';root.dataset.contrast=settings.contrast||'balanced';
  if(body){body.dataset.compactTopbar=settings.compactTopbar?'true':'false';body.dataset.systemStatus=settings.showSystemStatus===false?'hidden':'visible'}
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=effective==='light'?'#f7f7f5':'#080b10';
  updateThemeControls(settings);return settings;
}
export function initTheme(){const s=applyUiSettings();if(initialized)return s;initialized=true;
  document.addEventListener('click',event=>{const button=event.target.closest?.('[data-theme-toggle]');if(!button)return;const current=readUiSettings(),effective=resolveTheme(current);writeUiSettings({theme:effective==='light'?'dark':'light'})});
  window.matchMedia?.('(prefers-color-scheme: light)')?.addEventListener?.('change',()=>{const current=readUiSettings();if(current.theme==='system')applyUiSettings(current)});
  window.addEventListener('storage',event=>{if(event.key===KEY)applyUiSettings(readUiSettings())});
  return s;
}
