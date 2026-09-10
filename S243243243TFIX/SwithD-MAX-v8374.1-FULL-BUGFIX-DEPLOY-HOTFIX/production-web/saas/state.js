import {registerStudioModule} from '../js/studio-registry.js';
registerStudioModule('saas/state.js',{area:'saas',capabilities:['observable-state','selectors','workspace-reset']});
const defaults=()=>({bootstrap:null,user:null,workspace:null,membership:null,projects:[],selectedProject:null,projectData:null,audit:[],artifacts:[],team:[],usage:null,integrations:[],apiKeys:[],sessions:[],notifications:[],tutorial:[],route:'dashboard',projectTab:'overview',projectView:localStorage.getItem('swith.projects.view')||'grid',projectFilter:'',projectStatus:'all',projectSort:'updated',projectScope:'all',projectFolder:'',projectHubItems:[],projectFolders:[],projectSavedViews:[],tutorialLesson:localStorage.getItem('swith.tutorial.lesson')||'language-basics',loading:new Set(),errors:new Map(),lastSyncAt:null});
export const state=defaults();const listeners=new Set();
export function updateState(patch,reason='update'){Object.assign(state,typeof patch==='function'?patch(state):patch);state.lastSyncAt=Date.now();for(const fn of [...listeners])fn(state,reason);return state}
export function subscribe(fn,{signal}={}){listeners.add(fn);const off=()=>listeners.delete(fn);if(signal){if(signal.aborted)off();else signal.addEventListener('abort',off,{once:true})}return off}
export function setBootstrap(b){return updateState({bootstrap:b,user:b.user,workspace:b.workspace,membership:b.membership,projects:b.projects||[],notifications:b.notifications||[],usage:b.usage||null,tutorialLesson:state.tutorialLesson||'language-basics'},'bootstrap')}
export function setProjectView(view){localStorage.setItem('swith.projects.view',view);return updateState({projectView:view},'project-view')}
export function selectProject(slug){const project=state.projects.find(x=>x.slug===slug)||null;return updateState({selectedProject:project,projectData:null},'project-select')}
export function resetWorkspaceData(){return updateState({selectedProject:null,projectData:null,audit:[],artifacts:[],team:[],integrations:[],apiKeys:[],sessions:[]},'workspace-reset')}
export const can=permission=>Boolean(state.membership?.permissions?.includes?.('*')||state.membership?.permissions?.includes?.(permission)||['owner','admin'].includes(state.membership?.role));
export const unreadNotifications=()=>state.notifications.filter(x=>!x.read_at).length;
