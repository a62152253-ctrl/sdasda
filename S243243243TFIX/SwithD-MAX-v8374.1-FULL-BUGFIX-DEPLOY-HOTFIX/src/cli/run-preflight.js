import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/run-preflight.js',area:'cli',role:'run-preflight',version:'6800.0.0',capabilities:['compiler','runtime','environment','storage','dependencies','port-fallback','owned-port']});
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import {Compiler} from '../compiler/compiler.js';
import {SourceFile} from '../core/source.js';
import {ProgramSyncEngine} from '../program/sync-engine.js';

const checkPort=port=>new Promise(resolve=>{
  const s=net.createServer();
  const done=value=>{s.removeAllListeners();resolve(value)};
  s.once('error',()=>done(false));
  s.once('listening',()=>s.close(()=>done(true)));
  s.listen(port,'127.0.0.1');
});
const envKeys=root=>{
  const file=path.join(root,'.env');
  if(!fs.existsSync(file))return [];
  return fs.readFileSync(file,'utf8').split(/\r?\n/).map(x=>x.match(/^\s*([A-Z0-9_]+)\s*=/i)?.[1]).filter(Boolean);
};
function dependencyInfo(root){
  const file=path.join(root,'package.json');
  if(!fs.existsSync(file))return {hasPackage:false,count:0,names:[],needsInstall:false,detail:'No project npm dependencies declared'};
  try{
    const pkg=JSON.parse(fs.readFileSync(file,'utf8'));
    const sections=['dependencies','devDependencies','optionalDependencies'];
    const names=[...new Set(sections.flatMap(key=>Object.keys(pkg?.[key]||{})))];
    const hasModules=fs.existsSync(path.join(root,'node_modules'));
    return {hasPackage:true,count:names.length,names,needsInstall:names.length>0&&!hasModules,detail:names.length===0?'package.json has zero npm dependencies':hasModules?`node_modules present · ${names.length} dependency package(s)`:`${names.length} dependency package(s) declared; run npm install`};
  }catch(error){
    return {hasPackage:true,count:0,names:[],needsInstall:true,invalid:true,detail:`Invalid package.json: ${error.message}`};
  }
}
async function resolvePort(preferredPort,maxPortScan){
  const start=Number(preferredPort)||4173,limit=Math.max(0,Number(maxPortScan)||0);
  for(let offset=0;offset<=limit;offset++){
    const candidate=start+offset;
    if(await checkPort(candidate))return {ok:true,port:candidate,fallback:offset>0,scanned:offset+1};
  }
  return {ok:false,port:start,fallback:false,scanned:limit+1};
}

export async function runPreflight({projectRoot,sourceFile,preferredPort=4173,maxPortScan=20,portAlreadyBound=false}={}){
  const root=path.resolve(projectRoot),source=fs.existsSync(sourceFile)?fs.readFileSync(sourceFile,'utf8'):'',checks=[];
  const add=(name,ok,detail,severity=ok?'ok':'error',meta={})=>checks.push({name,ok,detail,severity,...meta});
  add('Project',fs.existsSync(sourceFile),fs.existsSync(sourceFile)?path.relative(root,sourceFile):'app.swith missing');
  let result=null,model=null;
  try{
    const compiler=new Compiler({projectRoot:root});
    result=compiler.compile(new SourceFile(sourceFile,source));
    const diagnostics=result.diagnostics||[],errors=diagnostics.filter(x=>(x.level||'error')==='error'),warnings=diagnostics.filter(x=>(x.level||'error')==='warning');
    add('Diagnostics',!errors.length,`${errors.length} errors · ${warnings.length} warnings`);
    try{model=new ProgramSyncEngine(root).snapshot().model}catch{}
    add('Runtime',!errors.length,!errors.length?'IR ready':'blocked by diagnostics');
  }catch(e){add('Compiler',false,e.message)}

  const keys=envKeys(root),usesDb=Boolean(model?.models?.length);
  if(keys.length)add('Environment',true,`${keys.length} variables loaded`);
  else if(usesDb)add('Environment',true,'Local NovaLite fallback active · production environment not configured','info');
  else add('Environment',true,'No environment variables required');

  const swithDir=path.join(root,'.swith');
  try{fs.mkdirSync(swithDir,{recursive:true});fs.accessSync(swithDir,fs.constants.W_OK);add('Storage',true,'.swith writable')}catch(e){add('Storage',false,e.message)}

  const deps=dependencyInfo(root);
  add('Dependencies',!deps.needsInstall,deps.detail,deps.needsInstall?'warning':'ok',{count:deps.count});

  let portResult;
  if(portAlreadyBound){
    const port=Number(preferredPort)||4173;
    portResult={ok:true,port,fallback:false,scanned:0,owned:true};
    add('Port',true,`127.0.0.1:${port} · server listening`,'ok',{owned:true});
  }else{
    portResult=await resolvePort(preferredPort,maxPortScan);
    add('Port',portResult.ok,portResult.ok?`127.0.0.1:${portResult.port}${portResult.fallback?' · fallback from '+preferredPort:''}`:`No free port in ${preferredPort}-${Number(preferredPort)+Number(maxPortScan)}`,'error',{fallback:portResult.fallback});
  }

  const errors=checks.filter(x=>!x.ok&&x.severity==='error'),warnings=checks.filter(x=>x.severity==='warning');
  return {ok:!errors.length,project:path.basename(root),projectRoot:root,sourceFile,port:portResult.port,portFallback:Boolean(portResult.fallback),checks,errors,warnings,dependencies:deps,model:{pages:model?.pages?.length||0,models:model?.models?.length||0,workflows:model?.workflows?.length||0,visuals:model?.visuals?.length||0}};
}
export function printPreflight(p){
  return [
    'SWITH 2.0',
    `Project       ${p.project}`,
    `Runtime       ${p.ok?'OK':'BLOCKED'}`,
    `Diagnostics   ${p.checks.find(x=>x.name==='Diagnostics')?.detail||'n/a'}`,
    `Database      ${p.model.models?'configured':'not required'}`,
    `Dependencies  ${p.dependencies?.count||0} external npm package(s)`,
    `Port          ${p.port}${p.portFallback?' (automatic fallback)':''}`,
    'Hot Reload    ON',
    ...p.checks.filter(x=>!x.ok||x.severity==='warning').map(x=>`${x.severity==='warning'?'WARN':'ERROR'} ${x.name}: ${x.detail}`),
    `http://127.0.0.1:${p.port}`
  ];
}
