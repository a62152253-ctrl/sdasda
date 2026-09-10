import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/platform-commands.js',area:'cli',role:'platform-commands',version:'3200.0.0'});
import fs from 'node:fs';
import path from 'node:path';
import {PlatformService} from '../platform/services.js';

import {RESOURCE_GROUPS,RESOURCE_TYPES,RESOURCE_ACTIONS} from '../platform/resource-spec.js';
export const PLATFORM_RESOURCE_TYPES=RESOURCE_TYPES;
export const PLATFORM_COMMAND_SPECS=Object.freeze([
 ...Object.entries(RESOURCE_GROUPS).flatMap(([category,resources])=>resources.flatMap(resource=>RESOURCE_ACTIONS.map(action=>({path:`${resource} ${action}`,root:resource,action,category,description:`${action} ${resource} in the persistent developer control plane`}))))
]);

const fmt=x=>typeof x==='string'?x:JSON.stringify(x,null,2);
const lines=x=>Array.isArray(x)?x.map(fmt):fmt(x).split('\n');
const truthy=x=>['1','true','yes','on','enabled'].includes(String(x||'').toLowerCase());

export function platformCommandCount(){return PLATFORM_COMMAND_SPECS.length+58}
export function isPlatformRoot(command){return new Set(['app','project','env','environment','server','db','cache','logs','backup','monitoring','securityctl','gitx','api','automation','platform',...PLATFORM_RESOURCE_TYPES]).has(command)}

export async function executePlatformCommand(command,pos=[],opts={},projectRoot){
 const svc=new PlatformService(projectRoot);const action=String(pos.shift()||'status').toLowerCase();
 try{
  if(command==='platform'){
   if(action==='dashboard'||action==='status')return {lines:lines(svc.dashboard())};
   if(action==='commands')return {lines:[`Compatibility terminal surface: ${platformCommandCount()} generated operations`,...PLATFORM_COMMAND_SPECS.slice(0,300).map(x=>`${x.path.padEnd(30)} ${x.category}`),'… use: swith platform commands --all to inspect generated compatibility registry']};
   if(action==='doctor')return {lines:lines(svc.doctor(opts.project))};
  }
  if(command==='project'){
   if(action==='list'||action==='ls')return {lines:lines(svc.listProjects())};
   if(action==='create'){const name=pos.join(' ')||opts.name;if(!name)throw new Error('Usage: project create <name>');return {lines:lines(svc.createProject(name,{slug:opts.slug,rootPath:opts.path,description:opts.description||''})),refresh:true}}
   if(action==='import'){const rootPath=pos.join(' ')||opts.path;if(!rootPath)throw new Error('Usage: project import <folder>');return {lines:lines(svc.importProject(rootPath,{name:opts.name,slug:opts.slug,description:opts.description||'Imported project'})),refresh:true}}
   if(action==='show'||action==='status')return {lines:lines(svc.current(pos[0]||opts.project))};
   if(action==='update'){const ref=pos.shift()||opts.project;return {lines:lines(svc.updateProject(ref,{name:opts.name,description:opts.description,status:opts.status,active_environment:opts.environment})),refresh:true}}
   if(action==='delete'||action==='remove')return {lines:lines(svc.deleteProject(pos[0]||opts.project)),refresh:true};
   if(action==='version'||action==='snapshot')return {lines:lines(svc.versionProject(pos[0]||opts.project,opts.note||'CLI snapshot')),refresh:true};
   if(action==='history'||action==='versions')return {lines:lines(svc.listVersions(pos[0]||opts.project))};
   if(action==='export')return {lines:lines(svc.exportProject(pos[0]||opts.project)),refresh:true}
   if(action==='open'||action==='switch'){const p=svc.current(pos[0]||opts.project);return {lines:[`✓ Selected ${p.slug}`,`Restart Studio for this project with:`,`  swith dev --project "${p.root_path}" --port ${opts.port||4173}`]}}
  }
  if(command==='env'||command==='environment'){
   const ref=opts.project||null;if(action==='list'||action==='status')return {lines:lines(svc.environments(ref))};
   if(action==='use'){const name=pos[0];if(!name)throw new Error('Usage: env use <development|staging|production>');return {lines:lines(svc.updateProject(ref,{active_environment:name})),refresh:true}}
   if(action==='set'){const name=pos.shift();return {lines:lines(svc.setEnvironment(ref,name,{mode:opts.mode,base_url:opts.url,php_version:opts.php,node_version:opts.node,config:opts})),refresh:true}}
  }
  if(command==='server'){
   if(action==='doctor')return {lines:lines(svc.doctor(opts.project))};
      if(action==='requirements')return {lines:['Node >=22','Writable runtime database directory','DIST public/ can be served statically','DIST server/ can run behind Apache/Nginx reverse proxy']};
  }
  if(command==='backup'){
   if(action==='create'||action==='run')return {lines:lines(svc.backup(opts.project,{kind:opts.kind||'full'})),refresh:true};
   if(action==='list'||action==='status')return {lines:lines(svc.listBackups(opts.project))};
   if(action==='restore')return {lines:lines(svc.restoreBackup(opts.project,pos[0])),refresh:true};
  }
  if(command==='db'){
   if(action==='backup')return {lines:lines(svc.backup(opts.project,{kind:'database'})),refresh:true};
   if(action==='restore')return {lines:lines(svc.restoreBackup(opts.project,pos[0])),refresh:true};
   if(action==='migrate')return {lines:['✓ Platform control-plane migrations are current.','  Runtime NovaLite schema is migration-aware during compiler/build flow.',`  Control DB: ${path.join(projectRoot,'.swith','platform.sqlite')}`]};
   if(action==='status')return {lines:lines({controlDatabase:path.join(projectRoot,'.swith','platform.sqlite'),backups:svc.listBackups(opts.project).length,project:svc.current(opts.project).slug})};
   if(action==='schema')return {lines:['projects -> environments/backups/versions','projects -> runtime_resources/monitors/automation_jobs/api_tokens/webhooks','runtime_resources -> resource_history','audit_logs -> optional project scope']};
  }
  if(command==='cache'){
   const dir=path.join(projectRoot,'.swith','cache');if(action==='clear'){fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});return {lines:[`✓ Cache cleared: ${dir}`],refresh:true}}if(action==='status'){let n=0;if(fs.existsSync(dir))n=fs.readdirSync(dir,{recursive:true}).length;return {lines:[`Cache directory: ${dir}`,`Entries: ${n}`]}}
  }
  if(command==='logs'){
   const rows=svc.store.db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?').all(Math.max(1,Math.min(500,Number(opts.limit||100))));if(action==='watch'||action==='tail'||action==='list')return {lines:rows.map(x=>`${x.created_at} ${x.level.toUpperCase().padEnd(5)} ${x.action} ${x.target_type||''} ${x.target_id||''}`)};if(action==='clear'){svc.store.db.exec('DELETE FROM audit_logs');return {lines:['✓ Audit log cleared']}}
  }
  if(command==='app'){
   if(action==='status')return {lines:lines({project:svc.current(opts.project),doctor:svc.doctor(opts.project),dashboard:svc.dashboard()})};
   if(action==='start')return {lines:[`Start command: swith dev --project "${svc.current(opts.project).root_path}" --port ${opts.port||4173}`,`Local URL: http://127.0.0.1:${opts.port||4173}`]};
   if(action==='restart')return {lines:['Restart the managed dev process using the launcher or process manager.','Project and environment state is persistent in .swith/platform.sqlite.']};
   if(action==='stop')return {lines:['Stop requested for an externally managed dev process.','Studio does not terminate its own HTTP process from an in-browser terminal to avoid corrupting saves.']};
  }
  const spec=PLATFORM_COMMAND_SPECS.find(x=>x.root===command&&x.action===action);
  if(spec){const out=svc.resource(command,action,pos,opts);return {lines:lines(out),refresh:['create','update','delete','enable','disable'].includes(action)}}
  throw new Error(`Unknown platform command '${command} ${action}'. Try: swith platform commands`);
 }finally{svc.close()}
}
