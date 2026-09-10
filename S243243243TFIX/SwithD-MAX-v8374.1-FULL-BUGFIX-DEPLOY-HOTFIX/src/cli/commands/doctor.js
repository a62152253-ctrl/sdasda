import {registerModule,moduleRegistrySnapshot,moduleHealth} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/commands/doctor.js',area:'cli',role:'doctor',version:'7300.0.0',capabilities:['environment','filesystem','modules','extensions','distribution-integrity','windows-launcher']});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {resolveProjectRoot,resolveSourceFile,projectStats} from '../project.js';
import {listInstalled,catalog} from '../../extensions/manager.js';
import {ExtensionHost} from '../../extensions/host.js';
import {SWITH_VERSION} from '../../core/version.js';
import {sqliteCompatibilityInfo} from '../../compat/sqlite-sync.js';

function writeCheck(root){let ok=true,detail='yes';try{const d=path.join(root,'.swith');fs.mkdirSync(d,{recursive:true});const p=path.join(d,`.doctor-${process.pid}`);fs.writeFileSync(p,'ok',{flag:'wx'});fs.rmSync(p,{force:true})}catch(e){ok=false;detail=e.message}return {ok,detail}}
function envCheck(){const env=process.env.APP_ENV||'development';return {env,authRequired:process.env.SWITH_REQUIRE_AUTH==='1',mode:process.env.SWITH_MODE||'LOCAL'}}
function memoryDetail(){const free=Math.round(os.freemem()/1024/1024),total=Math.round(os.totalmem()/1024/1024);return `${free} MB free / ${total} MB total`}
function safeStats(root){try{return projectStats(root)}catch{return {files:0,sourceFiles:0,bytes:0,primary:null}}}
export async function probePort(port=4173,host='127.0.0.1'){return await new Promise(resolve=>{const s=net.createConnection({port,host});const done=available=>{s.destroy();resolve(available)};s.once('connect',()=>done(false));s.once('error',()=>done(true));s.setTimeout(400,()=>done(true))})}

export function doctorInfo(file=null,opts={}){
  const root=resolveProjectRoot(file,opts);let sourceFile=null,sourceError=null;try{sourceFile=resolveSourceFile(file,opts)}catch(e){sourceError=e.message}
  const nodeParts=String(process.versions.node||'0.0.0').split('.').map(Number),nodeOk=nodeParts[0]>18||(nodeParts[0]===18&&(nodeParts[1]||0)>=17),sqliteInfo=sqliteCompatibilityInfo(),write=writeCheck(root),installed=listInstalled(root),host=new ExtensionHost(root).load(),modules=moduleRegistrySnapshot(),moduleState=moduleHealth({requiredAreas:['cli','core']}),env=envCheck(),stats=safeStats(root),requiredFiles=['package.json','START-SWITH.cmd','swith.cmd','src/cli/main.js','studio/app.html','studio/ide.html'],distributionRoot=fs.existsSync(path.join(root,'src','cli','main.js'))||fs.existsSync(path.join(root,'studio','app.html')),missingFiles=distributionRoot?requiredFiles.filter(rel=>!fs.existsSync(path.join(root,rel))):[];
  const checks=[
    {name:'Node.js >= 18.17',ok:nodeOk,detail:process.version,group:'runtime'},
    {name:'SQLite runtime',ok:sqliteInfo.backend!=='missing',detail:sqliteInfo.native?'native node:sqlite':sqliteInfo.backend==='missing'?'no compatible SQLite backend':`${sqliteInfo.backend}${sqliteInfo.command?' via '+sqliteInfo.command:''}`,group:'runtime'},
    {name:'Project root',ok:fs.existsSync(root),detail:root,group:'project'},
    {name:'Distribution integrity',ok:missingFiles.length===0,detail:!distributionRoot?'project workspace · distribution check not required':missingFiles.length?`missing: ${missingFiles.join(', ')}`:`${requiredFiles.length}/${requiredFiles.length} required launcher/runtime files present`,group:'project'},
    {name:'Source file',ok:!!sourceFile,detail:sourceFile||sourceError,group:'project'},
    {name:'Project writable',ok:write.ok,detail:write.detail,group:'project'},
    {name:'Project inventory',ok:stats.sourceFiles>0,detail:`${stats.files} tracked files / ${stats.sourceFiles} source files`,group:'project'},
    {name:'Extension host',ok:host.failures.length===0,detail:host.failures.length?host.failures.map(x=>`${x.name}: ${x.error}`).join('; '):'healthy',group:'extensions'},
    {name:'Extension catalog',ok:catalog().length>0,detail:`${catalog().length} bundled`,group:'extensions'},
    {name:'Module registry',ok:moduleState.ok&&modules.count>0,detail:`${modules.count} loaded across ${Object.keys(modules.byArea).length} areas`,group:'architecture'},
    {name:'Memory headroom',ok:os.freemem()>128*1024*1024,detail:memoryDetail(),group:'runtime'},
    {name:'Production auth policy',ok:env.env==='development'||env.authRequired,detail:env.env==='development'?'development profile':env.authRequired?'required':'SWITH_REQUIRE_AUTH should be 1',group:'security'}
  ];
  return {ok:checks.every(x=>x.ok),root,sourceFile,installed,checks,platform:process.platform,node:process.version,arch:process.arch,env,project:stats,modules:{count:modules.count,byArea:modules.byArea},extensionFailures:host.failures};
}
export function doctor(file=null,opts={}){const r=doctorInfo(file,opts);if(opts.json){console.log(JSON.stringify(r,null,2));return r.ok?0:1}console.log(`Swith Doctor v${SWITH_VERSION.split('.')[0]} · ${r.ok?'HEALTHY':'ISSUES FOUND'}`);let group='';for(const x of r.checks){if(x.group!==group){group=x.group;console.log(`\n[${group}]`)}console.log(`${x.ok?'✓':'✗'} ${x.name}: ${x.detail}`)}console.log(`\nExtensions: ${r.installed.length?r.installed.map(x=>`${x.name}@${x.version}`).join(', '):'none'}`);return r.ok?0:1}
