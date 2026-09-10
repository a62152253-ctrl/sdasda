import {registerStudioModule} from '../js/studio-registry.js';
registerStudioModule('saas/project-data.js',{area:'saas',capabilities:['parallel-loading','partial-failure','project-intelligence'],version:'7300.0.0'});
import {get} from './api.js';
const safe=async(label,promise)=>{try{return {label,ok:true,value:await promise}}catch(error){return {label,ok:false,value:[],error}}};
export async function loadProjectData(slug){const q=encodeURIComponent(slug),started=performance.now();const entries=await Promise.all([
 safe('environments',get(`/__swith/platform/environments?project=${q}`).then(x=>x.items||[])),
 safe('versions',get(`/__swith/platform/projects/${q}/versions`).then(x=>x.items||[])),
 safe('backups',get(`/__swith/platform/backups?project=${q}`).then(x=>x.items||[])),
 safe('members',get(`/__swith/v2/projects/${q}/members`).then(x=>x.items||[])),
 safe('invitations',get(`/__swith/v2/projects/${q}/invitations`).then(x=>x.items||[])),
 safe('doctor',get(`/__swith/platform/doctor?project=${q}`))]);
 const data=Object.fromEntries(entries.map(x=>[x.label,x.value]));data.errors=entries.filter(x=>!x.ok).map(x=>({resource:x.label,message:x.error.message}));data.partial=data.errors.length>0;data.loadedAt=Date.now();data.durationMs=Math.round((performance.now()-started)*100)/100;return data}
export async function loadWorkspaceOps(){return {artifacts:[],errors:[],partial:false}}
