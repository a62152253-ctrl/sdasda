#!/usr/bin/env node
import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/main.js',area:'cli',role:'main',version:'4000.0.0'});
import fs from 'node:fs';
import {parseArgs} from './args.js';
import {check} from './commands/check.js';
import {build} from './commands/build.js';
import {dev} from './commands/dev.js';
import {install,uninstall,extensions,info,enable,showCatalog} from './commands/extensions.js';
import {doctor} from './commands/doctor.js';
import {init} from './commands/init.js';
import {clean} from './commands/clean.js';
import {help} from './help.js';
import {ExtensionHost} from '../extensions/host.js';
import {resolveProjectRoot,resolveSourceFile} from './project.js';
import {executeTerminalCommand} from './terminal-service.js';
import {isPlatformRoot} from './platform-commands.js';
import {SWITH_VERSION} from '../core/version.js';
import {atomicWriteText} from './workspace-fs.js';

const parsed=parseArgs(process.argv.slice(2));const {command,subject,file,positionals,opts}=parsed;let code=0;
const integrated=new Set(['format','fmt','stats','routes','models','symbols','graph','targets','optimize','security','test','commands','language','categories','explain','find','new','generate','gen','starter','reset-starter','files','pwd','app','project','env','environment','server','db','cache','logs','backup','platform','service','process','task','script','dependency','package','module','workspace','profile','feature','flag','secret','artifact','container','image','volume','network','gateway','route','certificate','dns','cdn','worker','schema','table','index','migration','replica','shard','query','datasource','pipeline','snapshot','seed','connection','monitor','alert','metric','trace','logstream','dashboard','slo','incident','probe','errorgroup','policy','role','permission','token','apikey','firewall','ratelimit','allowlist','blocklist','scanner','finding','audit','workflow','job','schedule','trigger','hook','webhook','queue','consumer','event','rule','action','pipelinejob','team','member','invite','review','comment','approval','branchrule','ownership','note','milestone','ticket','session','endpoint','request','collection','environmentvar','mock','contract','schemaapi','client','credential','headerpreset','testcase','scenario','runtime','node','healthcheck','program','visual','knowledge','guide','helper']);
try{
 if(command==='check')code=check(file,opts);
 else if(command==='build'||command==='dist')code=build(file,opts);
 else if(command==='dev'||command==='run'||command==='start')code=dev(file,opts);
 else if(command==='doctor')code=doctor(file,opts);
 else if(command==='init')code=init(subject,opts);
 else if(command==='clean')code=clean(opts);
 else if(command==='install')code=install(subject,opts);
 else if(command==='uninstall'||command==='remove')code=uninstall(subject,opts);
 else if(command==='extensions'||command==='list-extensions')code=extensions(opts);
 else if(command==='extension')code=info(subject,opts);
 else if(command==='enable')code=enable(subject,opts,true);
 else if(command==='disable')code=enable(subject,opts,false);
 else if(command==='catalog')code=showCatalog();
 else if(command==='version'||command==='--version'||command==='-v'){console.log(`Swith 2.0 Platform v${SWITH_VERSION.split('.')[0]} · ${SWITH_VERSION}`);code=0}
 else if(integrated.has(command)||isPlatformRoot(command)){
   const root=resolveProjectRoot(opts.project||process.cwd(),opts);let sourceFile=null,source='';try{sourceFile=resolveSourceFile(file,opts);source=fs.readFileSync(sourceFile,'utf8')}catch{}
   const line=['swith',command,subject,...positionals].filter(Boolean).join(' ');const r=await executeTerminalCommand(line,{projectRoot:root,file:sourceFile,source});for(const x of r.lines||[])console.log(x);if(r.editorChanged&&sourceFile&&typeof r.source==='string'){atomicWriteText(sourceFile,r.source);console.log(`Saved ${sourceFile}`)}code=r.code||0;
 }
 else {const root=resolveProjectRoot(opts.project||process.cwd(),opts),host=new ExtensionHost(root).load(),ext=host.registry.terminalCommands.get(command);if(ext){code=ext.handler({args:[subject,...positionals].filter(Boolean),opts,projectRoot:root,host})??0}else{help();if(command!=='help')code=1}}
}catch(e){console.error(e?.message||e);code=1}
if(!['dev','run','start'].includes(command))process.exitCode=code;
