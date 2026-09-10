import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/commands/dev.js',area:'cli',role:'local-runtime',version:'8374.0.0',capabilities:['studio','screens','local-runtime','dist']});
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Compiler} from '../../compiler/compiler.js';
import {resolveProjectRoot,resolveSourceFile,projectFiles,discoverSourceFiles,workspaceMetadata} from '../project.js';
import {loadProjectSourceBundle} from '../../compiler/project-bundle.js';
import {catalog,listInstalled} from '../../extensions/manager.js';
import {executeTerminalCommand} from '../terminal-service.js';
import {languageSnapshot,languageSearch,commandInfo,languageStats} from '../../language/service.js';
import {STARTER_SOURCE} from '../../language/scaffold.js';
import {formatSwith} from '../../language/format.js';
import {DevRuntime} from '../../runtime/dev-runtime.js';
import {runSourceTests} from '../../runtime/test-runner.js';
import {PlatformService} from '../../platform/services.js';
import {platformCommandCount} from '../platform-commands.js';
import {SaasService} from '../../platform/saas-service.js';
import {SaasHttpApi} from '../../platform/http-api.js';
import {Swith2HttpApi} from '../../platform/swith2-api.js';
import {AccountService} from '../../platform/account-service.js';
import {CollaborationService} from '../../platform/collaboration-service.js';
import {ProjectCreationEngine} from '../../platform/project-engine.js';
import {ProjectHealthService} from '../../platform/project-health.js';
import {HttpRateLimiter,applySecurityHeaders,parseCookies,clientIp,sessionCookieName} from '../../platform/http-security.js';
import {gitStatus,gitHistory,gitStage,gitUnstage,gitCommit,gitBranches,gitCreateBranch,gitCheckout,gitDiff,environmentFiles} from '../dev-tools.js';
import {runPreflight,printPreflight} from '../run-preflight.js';
import {IntegrationService} from '../../platform/integrations/service.js';
import {ScreenService} from '../../platform/screen-service.js';
import {DistBuilder} from '../../distribution/dist-builder.js';
import {OperationLedger} from '../../platform/operation-ledger.js';
import {RepositoryService} from '../../platform/repository-service.js';
import {collect} from '../../ir/query.js';
import {WebTarget} from '../../targets/web/generator.js';
import {SWITH_VERSION} from '../../core/version.js';
import {languageProfile,languageProfiles} from '../../platform/language-profile-registry.js';
import {safeInside,realInside,safeProjectPath,atomicWriteText} from '../workspace-fs.js';

const MIME={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ico':'image/x-icon'};
const json=(res,data,status=200)=>{res.statusCode=status;res.setHeader('content-type','application/json; charset=utf-8');res.setHeader('cache-control','no-store');res.end(JSON.stringify(data))};
const envInt=(name,fallback,{min=1,max=Number.MAX_SAFE_INTEGER}={})=>{const n=Number(process.env[name]);return Number.isFinite(n)?Math.min(max,Math.max(min,Math.trunc(n))):fallback};
const readBody=async(req,max=envInt('SWITH_MAX_BODY_BYTES',4_000_000,{min:1024,max:128*1024*1024}))=>{const declared=Number(req.headers['content-length']);if(Number.isFinite(declared)&&declared>max){const error=new Error('Request too large');error.code='SWITH_REQUEST_TOO_LARGE';error.status=413;throw error}const chunks=[];let bytes=0;for await(const chunk of req){const data=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);bytes+=data.length;if(bytes>max){const error=new Error('Request too large');error.code='SWITH_REQUEST_TOO_LARGE';error.status=413;throw error}chunks.push(data)}return Buffer.concat(chunks,bytes).toString('utf8')};
const readJsonBody=async req=>{const raw=await readBody(req);if(!raw.trim())return {};try{return JSON.parse(raw)}catch(cause){const error=new Error('Invalid JSON request body');error.code='SWITH_INVALID_JSON';error.status=400;error.cause=cause;throw error}};
const stamp=()=>new Date().toISOString().replace(/[:.]/g,'-');
const boundedInt=(value,fallback,{min=0,max=Number.MAX_SAFE_INTEGER}={})=>{const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,Math.trunc(n))):fallback};
const decodePath=value=>{try{return decodeURIComponent(String(value??''))}catch{throw Object.assign(new Error('Malformed URL encoding'),{status:400,code:'INVALID_PATH_ENCODING'})}};
const addScriptNonce=(html,nonce)=>String(html).replace(/<script(?![^>]*\bsrc=)(?![^>]*\bnonce=)([^>]*)>/gi,`<script nonce="${nonce}"$1>`);

const cleanExportName=value=>String(value||'').trim().replace(/[<>:"/\\|?*\x00-\x1F]+/g,'-').replace(/\s+/g,' ').replace(/[. ]+$/g,'').slice(0,120)||'swith-dist';
const existingUserFolder=(...candidates)=>candidates.find(x=>x&&fs.existsSync(x))||candidates.find(Boolean)||os.homedir();
const userFolders=()=>{
  const home=os.homedir(),oneDrive=process.env.OneDrive||process.env.OneDriveConsumer||null;
  const downloads=existingUserFolder(path.join(home,'Downloads'),process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'Downloads'));
  const desktop=existingUserFolder(oneDrive&&path.join(oneDrive,'Desktop'),path.join(home,'Desktop'),process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'Desktop'));
  const documents=existingUserFolder(oneDrive&&path.join(oneDrive,'Documents'),path.join(home,'Documents'),process.env.USERPROFILE&&path.join(process.env.USERPROFILE,'Documents'));
  return {home,downloads,desktop,documents};
};
const listProjectDirectories=(root,{limit=10000,maxDepth=32}={})=>{
  const out=[],skip=new Set(['node_modules','.git','dist','.swith']);
  const walk=(dir,depth)=>{
    if(depth>maxDepth||out.length>=limit)return;
    let entries=[];try{entries=fs.readdirSync(dir,{withFileTypes:true})}catch{return}
    for(const entry of entries){
      if(out.length>=limit)break;
      if(!entry.isDirectory()||skip.has(entry.name))continue;
      const abs=path.join(dir,entry.name),rel=path.relative(root,abs).replaceAll('\\','/');
      if(!rel||rel.startsWith('..'))continue;
      out.push(rel);walk(abs,depth+1);
    }
  };
  walk(root,0);return out.sort((a,b)=>a.localeCompare(b));
};

export function dev(file=null,opts={}){
  let sourceFile=resolveSourceFile(file,opts),root=path.resolve(resolveProjectRoot(sourceFile,opts)),workspaceMeta=workspaceMetadata(root),activeProfile=languageProfile(workspaceMeta.languageProfile);const controlRoot=root;let port=Number(opts.port||4173);let compiler,result,lastAttemptCompiler=null,lastAttemptResult=null,revision=0;
  const nativeWorkspace=()=>activeProfile.kind==='swith';
  const compatibilityReason=()=>`${activeProfile.label} is open as a Compatible Workspace. Editor, files, search, Git and terminal remain available; Swith Typed AST, Semantic Kernel, Screens, Trace, semantic refactors and native DIST require Swith source.`;
  const limitedScreens=()=>({ok:false,status:'limited',mode:'screens',live:false,buildId:null,screens:[],viewports:{},themes:[],features:{states:false,history:false,responsiveMatrix:false,interactionMap:false,exactTarget:false,visualDiff:false},reason:compatibilityReason(),profile:activeProfile.id});
  const screenService=new ScreenService();
  const compileText=(text)=>{const nextCompiler=new Compiler({projectRoot:root}),rel=path.relative(root,sourceFile).replaceAll('\\','/');lastAttemptCompiler=nextCompiler;if(!nativeWorkspace()){compiler=nextCompiler;const nextResult={source:{path:rel,text:String(text??''),project:{root,primary:rel,files:projectFiles(root,{limit:10000,maxDepth:32}).map(path=>({path})),fileCount:projectFiles(root,{limit:10000,maxDepth:32}).length,sourceGraphVersion:0}},ir:{body:[]},diagnostics:[],extensions:nextCompiler.extensionHost.snapshot(),intelligence:null,compatibility:true,profile:activeProfile.id};lastAttemptResult=nextResult;return nextResult}const bundle=loadProjectSourceBundle(root,{primary:sourceFile,overrides:{[rel]:text},limit:20000,maxDepth:48,maxBytes:128*1024*1024}),nextResult=nextCompiler.compile(bundle,{revision:++revision}),errors=(nextResult.diagnostics||[]).filter(x=>(x.level||'error')==='error');lastAttemptCompiler=nextCompiler;lastAttemptResult=nextResult;if(!result||errors.length===0){compiler=nextCompiler;result=nextResult}return nextResult};
  const readSource=()=>fs.existsSync(sourceFile)?fs.readFileSync(sourceFile,'utf8'):'';
  const renderCandidate=(r,attemptCompiler,{compileMs=0}={})=>{
    if(!nativeWorkspace()){const screens=limitedScreens();return {html:'',diagnostics:[],routes:[],screens,accepted:false,compatibility:true}}
    const diagnostics=(r?.diagnostics||[]).map(x=>({level:x.level||'error',code:x.code||'',message:x.message||String(x),span:x.span||null})),pages=collect(r?.ir,'page'),routes=pages.map(x=>({route:x.route||x.head?.[1]||'/',name:x.head?.find((part,i)=>i>1&&!String(part).startsWith('"'))||x.route||'Page'}));
    let html='';
    try{html=new WebTarget(attemptCompiler.extensionHost.registry).generate(r.ir)['index.html']}catch(error){diagnostics.push({level:'error',code:'SWITH_PREVIEW_GENERATE_FAILED',message:error.message||String(error),span:null})}
    const screens=screenService.update(html,{routes,diagnostics,compileMs,intelligence:r?.intelligence,revision:r?.intelligence?.revision}),hasErrors=diagnostics.some(x=>(x.level||'error')==='error'),accepted=!hasErrors&&screens.ok;
    return {html,diagnostics,routes,screens,accepted};
  };
  const initialResult=compileText(readSource()),initialBuilt=renderCandidate(initialResult,lastAttemptCompiler||compiler);
  let liveRuntime=null;
  const bootRuntime=async()=>{if(liveRuntime)await liveRuntime.close().catch(()=>{});if(!result?.ir)throw Object.assign(new Error('No executable Swith Program Model is available'),{status:409,code:'SWITH_RUNTIME_NO_EXECUTABLE_BUILD'});liveRuntime=await new DevRuntime(result.ir,{projectRoot:root}).start();return liveRuntime};
  let runtimeReady=initialBuilt.accepted?bootRuntime():Promise.resolve(null);
  const runtime=async()=>{const value=await runtimeReady;if(!value)throw Object.assign(new Error('Runtime is blocked until the current project has a successful executable build'),{status:409,code:'SWITH_RUNTIME_NO_EXECUTABLE_BUILD'});return value};
  const reloadRuntime=()=>{runtimeReady=bootRuntime();return runtimeReady};
  const bearer=req=>String(req.headers.authorization||'').replace(/^Bearer\s+/i,'').trim()||null;
  const __dirname=path.dirname(fileURLToPath(import.meta.url)),studio=path.resolve(__dirname,'../../../studio');let historyDir=path.join(root,'.swith','history');
  fs.mkdirSync(historyDir,{recursive:true});
  const platform=new PlatformService(controlRoot);
  const saas=new SaasService(platform.store);
  const integrations=new IntegrationService(platform.store,saas);
  const requestLimit=envInt('SWITH_RATE_LIMIT_PER_MINUTE',180,{min:10,max:100000}),authLimit=envInt('SWITH_AUTH_RATE_LIMIT_PER_MINUTE',20,{min:3,max:1000}),editorFileMax=envInt('SWITH_MAX_EDITOR_FILE_BYTES',2_000_000,{min:64*1024,max:64*1024*1024});
  const limiter=new HttpRateLimiter({windowMs:60_000,limit:requestLimit});
  const saasApi=new SaasHttpApi({saas,platform,integrations,readBody,json,limiter,authLimit});
  const account=new AccountService(platform.store,saas),collaboration=new CollaborationService(platform.store,saas),health=new ProjectHealthService(platform,collaboration),ledger=new OperationLedger(platform.store),repositories=new RepositoryService(platform,{ledger}),projectEngine=new ProjectCreationEngine(platform.store,platform,saas,{repositories});
  const swith2Api=new Swith2HttpApi({saas,account,platform,collaboration,projectEngine,health,repositories,ledger,readBody,json,limiter,authLimit,getRoot:()=>root,onProgramChanged:async()=>{const compiled=await compilePayload(readSource());if(compiled.executable?.accepted)await reloadRuntime();return compiled},capabilityContext:async()=>{const rt=await runtime();return {runtime:rt,db:rt.db,cache:rt.cache,queue:rt.queue,events:rt.events,metrics:rt.metrics,tracer:rt.tracer,git:{status:()=>gitStatus(root),history:input=>gitHistory(root,input||{}),stage:input=>gitStage(root,input?.files||[]),unstage:input=>gitUnstage(root,input?.files||[]),commit:input=>gitCommit(root,input?.message)}}}});
  const requestSession=req=>saas.session(parseCookies(req)[sessionCookieName()]||null);
  const authRequired=()=>process.env.SWITH_REQUIRE_AUTH==='1'||Number(platform.store.db.prepare('SELECT COUNT(*) n FROM users').get()?.n||0)>0;
  const authorizeControlWrite=req=>{if(!authRequired())return null;const session=requestSession(req);if(!session)return {status:401,error:'Authentication required'};const csrf=String(req.headers['x-csrf-token']||'');if(!csrf||csrf!==session.csrf_token)return {status:403,error:'Invalid CSRF token'};return {session}};
  const isProtectedControlMutation=(pathname,method)=>!['GET','HEAD','OPTIONS'].includes(method)&&(pathname==='/__swith/terminal'||pathname==='/__swith/save'||pathname==='/__swith/restore'||pathname==='/__swith/file'||pathname==='/__swith/compile'||pathname==='/__nova/compile'||pathname==='/__swith/workspace/language'||pathname==='/__swith/profiler/clear'||pathname==='/__swith/tests/run'||pathname.startsWith('/__swith/files/')||pathname.startsWith('/__swith/git/')||pathname.startsWith('/__swith/debugger/')||['/__swith/db/insert','/__swith/db/update','/__swith/db/delete'].includes(pathname));
  const scopedProjectRef=(req,ref=null)=>{const session=requestSession(req);if(!session)return ref;const project=platform.current(ref),allowed=saas.projects(session.workspace_id).some(x=>Number(x.id)===Number(project.id));if(!allowed){const e=new Error('Project is outside the active workspace');e.status=403;e.code='PROJECT_ACCESS_DENIED';throw e}return project.id};
  const currentProject=()=>platform.listProjects().find(p=>path.resolve(p.root_path)===path.resolve(root))||platform.current();
  const requireCurrentProjectAccess=req=>{if(!authRequired())return null;const session=requestSession(req);if(!session)throw Object.assign(new Error('Authentication required'),{status:401,code:'AUTH_REQUIRED'});const project=currentProject(),allowed=saas.projects(session.workspace_id).some(x=>Number(x.id)===Number(project.id));if(!allowed)throw Object.assign(new Error('The active project is outside your workspace'),{status:403,code:'PROJECT_ACCESS_DENIED'});return {session,project}};
  const isPublicControlRoute=(pathname,method)=>
    (method==='GET'&&['/__swith/saas/bootstrap','/__swith/saas/status'].includes(pathname))||
    (method==='POST'&&['/__swith/saas/register','/__swith/saas/login','/__swith/v2/account/verify','/__swith/v2/account/password-reset/request','/__swith/v2/account/password-reset','/__swith/auth/register','/__swith/auth/login','/__swith/auth/logout'].includes(pathname))||
    (method==='POST'&&/^\/__swith\/integrations\/github\/\d+\/webhook$/.test(pathname));
  const needsCurrentProjectAccess=pathname=>pathname==='/__nova/compile'||(pathname.startsWith('/__swith/')&&!pathname.startsWith('/__swith/saas/')&&!pathname.startsWith('/__swith/v2/')&&!pathname.startsWith('/__swith/platform/')&&!pathname.startsWith('/__swith/auth/')&&!/^\/__swith\/integrations\/github\/\d+\/webhook$/.test(pathname));
  const switchWorkspace=async(ref)=>{
    const p=platform.current(ref),nextRoot=path.resolve(p.root_path);workspaceMeta=workspaceMetadata(nextRoot);activeProfile=languageProfile(workspaceMeta.languageProfile);const nextSource=resolveSourceFile(null,{project:nextRoot});
    if(liveRuntime)await liveRuntime.close().catch(()=>{});liveRuntime=null;runtimeReady=Promise.resolve(null);
    root=nextRoot;sourceFile=nextSource;historyDir=path.join(root,'.swith','history');fs.mkdirSync(historyDir,{recursive:true});
    compiler=null;result=null;lastAttemptCompiler=null;lastAttemptResult=null;screenService.reset('workspace-switch');
    const compiled=await compilePayload(readSource());if(compiled.executable?.accepted)await reloadRuntime();
    platform.store.audit(p.id,'workspace.activate','project',p.id,{root:nextRoot,executable:Boolean(compiled.executable?.accepted)});
    return {project:p,projectRoot:root,sourceFile,relativeFile:path.relative(root,sourceFile).replaceAll('\\','/'),executable:Boolean(compiled.executable?.accepted),screens:compiled.screens,workspaceProfile:activeProfile,intelligenceTier:nativeWorkspace()?'full':'compatibility'};
  };

  const extensionSnapshot=()=>new Compiler({projectRoot:root}).extensionHost.snapshot();
  const projectLanguageSnapshot=()=>nativeWorkspace()?{...languageSnapshot((compiler||new Compiler({projectRoot:root})).extensionHost.registry,{includeCatalog:false}),bootstrapCommands:languageSearch('',{limit:320}),workspaceProfile:activeProfile.id,intelligenceTier:'full'}:{version:SWITH_VERSION,workspaceProfile:activeProfile.id,intelligenceTier:'compatibility',label:activeProfile.label,corePrimitiveCount:0,capabilityFamilies:{familyCount:0,families:[]},catalog:{entryCount:0},bootstrapCommands:[],limitations:activeProfile.limitations};
  const projectPayload=()=>{const platformProject=platform.listProjects().find(p=>path.resolve(p.root_path)===path.resolve(root))||null,files=projectFiles(root,{limit:10000,maxDepth:32}),directories=listProjectDirectories(root,{limit:10000,maxDepth:32}),nativeSources=nativeWorkspace()?discoverSourceFiles(root,{limit:5000,maxDepth:32}).map(x=>x.relative):files;return {
    version:'8374.0.0',projectRoot:root,sourceFile,relativeFile:path.relative(root,sourceFile).replaceAll('\\','/'),source:readSource(),starterSource:nativeWorkspace()?STARTER_SOURCE:'',platformProject,workspaceProfile:activeProfile,workspaceMeta,availableLanguageProfiles:languageProfiles(),intelligenceTier:nativeWorkspace()?'full':'compatibility',compatibility:!nativeWorkspace(),compatibilityReason:!nativeWorkspace()?compatibilityReason():null,
    files,directories,sourceGraph:{files:nativeSources,count:nativeSources.length,mode:nativeWorkspace()?'swith-workspace':'compatibility-workspace'},extensions:listInstalled(root),catalog:catalog().map(({_dir,...x})=>x),extensionSnapshot:extensionSnapshot(),language:projectLanguageSnapshot()
  }};
  let compileOperation=0;
  const compilePayload=async(text)=>{
    const operationId=++compileOperation,previousCompiler=compiler,previousResult=result,r=compileText(text),attemptCompiler=lastAttemptCompiler||compiler;
    const built=renderCandidate(r,attemptCompiler),{html,diagnostics,screens,accepted}=built;
    // A compile-successful but structurally invalid Screen build is not an executable revision.
    // Keep every runtime-facing consumer pinned to the previous known-good IR until the full build contract passes.
    if(!accepted&&r===result&&previousResult){compiler=previousCompiler;result=previousResult}
    return {html,ir:r.ir,extensions:r.extensions,diagnostics,screens,compatibility:!nativeWorkspace(),workspaceProfile:activeProfile.id,operationId,executable:{accepted,usingLastGood:!accepted&&Boolean(previousResult),revisionSource:accepted?'candidate':'last-good',diagnostics:(result?.diagnostics||[]).length},project:{relativeFile:path.relative(root,sourceFile).replaceAll('\\','/'),sourceGraph:r.source?.project||null}}
  };
  const saveHistory=(previous)=>{if(!previous.trim())return null;const name=`${path.basename(sourceFile)}.${stamp()}.bak`;const p=path.join(historyDir,name);atomicWriteText(p,previous,{encoding:'utf8'});const all=fs.readdirSync(historyDir).filter(x=>x.endsWith('.bak')).sort().reverse();for(const old of all.slice(30))fs.rmSync(path.join(historyDir,old),{force:true});return name};
  const history=()=>fs.readdirSync(historyDir).filter(x=>x.endsWith('.bak')).sort().reverse().slice(0,30).map(name=>({name,bytes:fs.statSync(path.join(historyDir,name)).size}));

  const distPrefsFile=path.join(root,'.swith','dist-export.json');
  const readDistPrefs=()=>{try{return JSON.parse(fs.readFileSync(distPrefsFile,'utf8'))}catch{return {destination:'downloads',output:null}}};
  const writeDistPrefs=prefs=>{fs.mkdirSync(path.dirname(distPrefsFile),{recursive:true});atomicWriteText(distPrefsFile,JSON.stringify({...prefs,updatedAt:new Date().toISOString()},null,2)+'\n',{encoding:'utf8'})};
  const distTargets=()=>{
    const folders=userFolders(),projectName=cleanExportName(path.basename(root));
    return [
      {id:'downloads',label:'Downloads',base:folders.downloads,defaultOutput:path.join(folders.downloads,`${projectName}-dist`)},
      {id:'desktop',label:'Desktop',base:folders.desktop,defaultOutput:path.join(folders.desktop,`${projectName}-dist`)},
      {id:'documents',label:'Documents',base:folders.documents,defaultOutput:path.join(folders.documents,`${projectName}-dist`)},
      {id:'project',label:'Project folder (legacy)',base:root,defaultOutput:path.join(root,'dist'),legacy:true}
    ].map(x=>({...x,base:path.resolve(x.base),defaultOutput:path.resolve(x.defaultOutput)}));
  };
  const resolveDistOutput=(input={})=>{
    const destination=String(input.destination||readDistPrefs().destination||'downloads').toLowerCase();
    const known=distTargets().find(x=>x.id===destination);
    if(destination==='custom'){
      const home=path.resolve(os.homedir()),raw=String(input.customPath||'').trim();
      if(!raw)throw Object.assign(new Error('Choose a custom folder first.'),{code:'DIST_CUSTOM_PATH_REQUIRED'});
      const base=path.resolve(raw);
      if(!safeInside(home,base))throw Object.assign(new Error(`Custom DIST folders are limited to your user profile for safety: ${home}`),{code:'DIST_CUSTOM_PATH_OUTSIDE_HOME'});
      const folder=cleanExportName(input.folderName||`${path.basename(root)}-dist`);
      return {destination:'custom',base,output:path.join(base,folder)};
    }
    if(!known)throw Object.assign(new Error(`Unknown DIST destination '${destination}'`),{code:'DIST_DESTINATION_UNKNOWN'});
    if(destination==='project')return {destination,base:known.base,output:known.defaultOutput};
    const folder=cleanExportName(input.folderName||`${path.basename(root)}-dist`);
    return {destination,base:known.base,output:path.join(known.base,folder)};
  };
  const currentDistOutput=()=>{
    const prefs=readDistPrefs();
    if(prefs.output)return path.resolve(prefs.output);
    return resolveDistOutput({destination:prefs.destination||'downloads'}).output;
  };
  const openLocalFolder=target=>{
    const absolute=path.resolve(target),home=path.resolve(os.homedir());
    const allowed=safeInside(home,absolute)||safeInside(root,absolute);
    if(!allowed)throw Object.assign(new Error('Refusing to open a folder outside the user profile/project.'),{code:'DIST_OPEN_PATH_FORBIDDEN'});
    fs.mkdirSync(absolute,{recursive:true});
    const [cmd,args]=process.platform==='win32'?['explorer.exe',[absolute]]:process.platform==='darwin'?['open',[absolute]]:['xdg-open',[absolute]];
    const child=spawn(cmd,args,{detached:true,stdio:'ignore'});child.unref();
    return absolute;
  };

  const server=http.createServer(async(req,res)=>{
    try{
      const scriptNonce=crypto.randomBytes(18).toString('base64url');
      applySecurityHeaders(req,res,{scriptNonce});
      const u=new URL(req.url||'/',`http://${req.headers.host||'localhost'}`),pathname=u.pathname,method=String(req.method||'GET').toUpperCase();
      const controlLike=pathname.startsWith('/__swith/')||pathname==='/__nova/compile';
      if(controlLike&&!limiter.take(`control:${clientIp(req)}`,requestLimit)){res.setHeader('retry-after','60');return json(res,{ok:false,error:'RATE_LIMIT',message:'Too many control-plane requests. Try again shortly.'},429)}
      const publicControlRoute=isPublicControlRoute(pathname,method);
      if(authRequired()&&controlLike&&!publicControlRoute&&!requestSession(req))return json(res,{ok:false,error:'Authentication required',code:'AUTH_REQUIRED'},401);
      if(authRequired()&&needsCurrentProjectAccess(pathname)&&!publicControlRoute){try{requireCurrentProjectAccess(req)}catch(e){return json(res,{ok:false,error:e.code||'PROJECT_ACCESS_DENIED',message:e.message},e.status||403)}}
      if(req.method==='POST'&&pathname.match(/^\/__swith\/integrations\/github\/\d+\/webhook$/)){try{const id=pathname.split('/')[4],raw=await readBody(req);return json(res,integrations.receiveGitHubWebhook(id,req.headers,raw),202)}catch(e){return json(res,{ok:false,error:e.code||'GITHUB_WEBHOOK_ERROR',message:e.message},e.status||400)}}
      if(req.method==='GET'&&pathname==='/__swith/screens/status')return json(res,nativeWorkspace()?screenService.status():limitedScreens());
      if(req.method==='GET'&&pathname==='/__swith/screens/render'){if(!nativeWorkspace())return json(res,{ok:false,error:'SWITH_SCREENS_NATIVE_ONLY',message:compatibilityReason()},409);const doc=screenService.render({build:u.searchParams.get('build'),screen:u.searchParams.get('screen'),route:u.searchParams.get('route'),state:u.searchParams.get('state')||'default',viewport:u.searchParams.get('viewport')||'desktop',theme:u.searchParams.get('theme')||'light'});if(!doc){res.statusCode=404;res.end('screen snapshot not found');return}res.statusCode=200;res.setHeader('content-type','text/html; charset=utf-8');res.setHeader('cache-control','no-store');res.setHeader('x-swith-screen-snapshot','1');res.end(addScriptNonce(doc,scriptNonce));return}
      if(req.method==='GET'&&pathname==='/__swith/screens/matrix')return json(res,{items:screenService.matrix({build:u.searchParams.get('build'),screen:u.searchParams.get('screen'),route:u.searchParams.get('route'),state:u.searchParams.get('state')||'default',theme:u.searchParams.get('theme')||'light'})});
      if(req.method==='GET'&&pathname==='/__swith/screens/history')return json(res,{items:screenService.history({screen:u.searchParams.get('screen'),route:u.searchParams.get('route')})});
      if(req.method==='GET'&&pathname==='/__swith/screens/compare'){const value=screenService.compare({fromBuild:u.searchParams.get('from'),toBuild:u.searchParams.get('to'),screen:u.searchParams.get('screen'),route:u.searchParams.get('route')});return value?json(res,value):json(res,{ok:false,error:'SCREEN_COMPARE_NOT_FOUND'},404)}
      if(req.method==='GET'&&pathname==='/__swith/screens/interactions'){const value=screenService.interactionMap({build:u.searchParams.get('build'),screen:u.searchParams.get('screen'),route:u.searchParams.get('route')});return value?json(res,value):json(res,{ok:false,error:'SCREEN_NOT_FOUND'},404)}
      if(req.method==='GET'&&pathname==='/__swith/screens/inspect'){const value=screenService.inspect({build:u.searchParams.get('build'),screen:u.searchParams.get('screen'),route:u.searchParams.get('route'),elementId:u.searchParams.get('element'),nodeId:u.searchParams.get('node')});return value?json(res,value):json(res,{ok:false,error:'SCREEN_TARGET_NOT_FOUND'},404)}
      if(req.method==='GET'&&pathname==='/__swith/dist/targets'){
        const prefs=readDistPrefs();return json(res,{ok:true,platform:process.platform,home:os.homedir(),targets:distTargets(),selected:prefs.destination||'downloads',output:prefs.output||null});
      }
      if(req.method==='GET'&&pathname==='/__swith/dist/status'){
        if(!nativeWorkspace())return json(res,{ok:false,status:'limited',profile:activeProfile.id,reason:'Swith-native DIST is unavailable for this compatibility workspace. Use the stack build toolchain from Terminal.'});
        const builder=new DistBuilder({projectRoot:root,registry:compiler?.extensionHost?.registry}),output=currentDistOutput(),inspection=builder.inspect(output),prefs=readDistPrefs();
        return json(res,{...inspection,destination:prefs.destination||'downloads',output,external:!safeInside(root,output),targets:distTargets()});
      }
      if(req.method==='POST'&&pathname==='/__swith/dist/build'){
        if(!nativeWorkspace())return json(res,{ok:false,error:'SWITH_DIST_NATIVE_ONLY',message:'Native DIST requires a Swith workspace. Use the selected stack build command in Terminal.'},409);
        const auth=authorizeControlWrite(req);if(auth?.error)return json(res,{ok:false,error:auth.error},auth.status);if(!result?.ir)return json(res,{ok:false,error:'DIST_NO_EXECUTABLE_PROGRAM'},409);
        let d={};try{d=await readJsonBody(req)}catch(e){return json(res,{ok:false,error:e.code||'DIST_INVALID_REQUEST',message:e.message},e.status||400)}
        try{
          const target=resolveDistOutput(d);fs.mkdirSync(target.base,{recursive:true});
          const builder=new DistBuilder({projectRoot:root,registry:compiler.extensionHost.registry}),manifest=builder.build(result,target.output,{clean:d.clean!==false,mode:'production'});
          writeDistPrefs({destination:target.destination,output:target.output,folderName:path.basename(target.output),base:target.base});
          return json(res,{ok:true,manifest,inspection:builder.inspect(target.output),destination:target.destination,output:target.output,external:!safeInside(root,target.output),targets:distTargets()});
        }catch(e){return json(res,{ok:false,error:e.code||'DIST_BUILD_FAILED',message:e.message},400)}
      }
      if(req.method==='POST'&&pathname==='/__swith/dist/verify'){
        if(!nativeWorkspace())return json(res,{ok:false,error:'SWITH_DIST_NATIVE_ONLY',message:'DIST verification is available for Swith-native workspaces.'},409);
        const auth=authorizeControlWrite(req);if(auth?.error)return json(res,{ok:false,error:auth.error},auth.status);
        let d={};try{d=await readJsonBody(req)}catch(e){return json(res,{ok:false,error:e.code||'DIST_VERIFY_INVALID_REQUEST',message:e.message},e.status||400)}
        try{const output=d.path?path.resolve(String(d.path)):currentDistOutput(),builder=new DistBuilder({projectRoot:root,registry:compiler?.extensionHost?.registry}),inspection=builder.inspect(output);return json(res,{ok:inspection.ok,inspection,output,verifiedAt:new Date().toISOString()},inspection.ok?200:409)}catch(e){return json(res,{ok:false,error:e.code||'DIST_VERIFY_FAILED',message:e.message},400)}
      }
      if(req.method==='POST'&&pathname==='/__swith/dist/open'){
        const auth=authorizeControlWrite(req);if(auth?.error)return json(res,{ok:false,error:auth.error},auth.status);
        let d={};try{d=await readJsonBody(req)}catch(e){return json(res,{ok:false,error:e.code||'DIST_OPEN_INVALID_REQUEST',message:e.message},e.status||400)}
        try{const target=d.path?path.resolve(String(d.path)):currentDistOutput();return json(res,{ok:true,path:openLocalFolder(target)})}catch(e){return json(res,{ok:false,error:e.code||'DIST_OPEN_FAILED',message:e.message},400)}
      }
      if(await swith2Api.handle(req,res,u))return;
      if(await saasApi.handle(req,res,u))return;
      if(isProtectedControlMutation(pathname,req.method)){const auth=authorizeControlWrite(req);if(auth?.error)return json(res,{ok:false,error:auth.error,code:auth.status===401?'AUTH_REQUIRED':'CSRF_FAILED'},auth.status)}
      if(pathname.startsWith('/__swith/platform/')&&req.method!=='GET'){const auth=authorizeControlWrite(req);if(auth?.error)return json(res,{ok:false,error:auth.error},auth.status)}
      if(req.method==='POST'&&pathname==='/__swith/workspace/language'){
        const d=await readJsonBody(req),requested=String(d.languageProfile||'').toLowerCase(),known=languageProfiles().find(x=>x.id===requested);if(!known)return json(res,{ok:false,error:'UNKNOWN_LANGUAGE_PROFILE'},400);
        const metaFile=path.join(root,'.swith','workspace.json');fs.mkdirSync(path.dirname(metaFile),{recursive:true});const previous=workspaceMetadata(root),nextMeta={...previous,kind:'SwithWorkspace',version:1,languageProfile:known.id,intelligence:known.kind==='swith'?'full':'compatibility',configured:true,needsLanguageChoice:false,selectedAt:new Date().toISOString()};delete nextMeta.inferred;atomicWriteText(metaFile,JSON.stringify(nextMeta,null,2)+'\n');workspaceMeta=workspaceMetadata(root);activeProfile=known;
        if(known.kind==='swith'&&!discoverSourceFiles(root,{limit:1,maxDepth:8}).length){const starter=path.join(root,'app.swith');if(!fs.existsSync(starter))atomicWriteText(starter,STARTER_SOURCE)}
        try{sourceFile=resolveSourceFile(null,{project:root})}catch(e){return json(res,{ok:false,error:'WORKSPACE_PRIMARY_FILE_MISSING',message:e.message},409)}
        compiler=null;result=null;lastAttemptCompiler=null;lastAttemptResult=null;screenService.reset('language-profile-change');if(liveRuntime){await liveRuntime.close().catch(()=>{});liveRuntime=null}const initial=compileText(readSource()),built=renderCandidate(initial,lastAttemptCompiler||compiler);runtimeReady=built.accepted?bootRuntime():Promise.resolve(null);platform.store.audit(platform.current().id,'workspace.language.select','project',platform.current().id,{languageProfile:known.id,intelligence:known.kind==='swith'?'full':'compatibility'});return json(res,{ok:true,workspaceMeta,workspaceProfile:known,relativeFile:path.relative(root,sourceFile).replaceAll('\\','/'),compatibility:known.kind!=='swith'});
      }
      if(req.method==='GET'&&pathname==='/__swith/platform/dashboard'){const ss=requestSession(req);if(!ss)return json(res,{...platform.dashboard(),commandCount:platformCommandCount(),workspace:platform.current()});const wid=Number(ss.workspace_id),count=table=>Number(platform.store.db.prepare(`SELECT COUNT(*) n FROM ${table} t JOIN workspace_projects wp ON wp.project_id=t.project_id WHERE wp.workspace_id=?`).get(wid)?.n||0),projects=saas.projects(wid),current=projects.find(x=>path.resolve(x.root_path)===path.resolve(root))||null,recentAudit=platform.store.db.prepare('SELECT a.*,p.slug project_slug FROM audit_logs a LEFT JOIN projects p ON p.id=a.project_id JOIN workspace_projects wp ON wp.project_id=a.project_id WHERE wp.workspace_id=? ORDER BY a.created_at DESC LIMIT 12').all(wid);return json(res,{projects:projects.length,backups:count('backups'),resources:count('runtime_resources'),monitors:count('monitors'),jobs:count('automation_jobs'),recentAudit,commandCount:platformCommandCount(),workspace:current})}
      if(req.method==='GET'&&pathname==='/__swith/platform/projects'){const ss=requestSession(req);return json(res,{items:ss?saas.projects(ss.workspace_id):platform.listProjects()});}
      if(req.method==='GET'&&pathname==='/__swith/platform/workspace'){try{const project=platform.current(scopedProjectRef(req,currentProject().id));return json(res,{projectRoot:root,sourceFile,project})}catch(e){return json(res,{ok:false,error:e.code||'PROJECT_ACCESS_DENIED',message:e.message},e.status||403)}}
      if(req.method==='POST'&&pathname==='/__swith/platform/workspace'){const d=await readJsonBody(req);try{return json(res,{ok:true,...await switchWorkspace(scopedProjectRef(req,d.project||null))})}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='POST'&&pathname==='/__swith/platform/projects'){const d=await readJsonBody(req);try{const project=platform.createProject(d.name,{slug:d.slug,rootPath:d.rootPath,description:d.description||'',languageProfile:d.languageProfile||'swith'}),ss=requestSession(req);if(ss)saas.attachProject(ss.workspace_id,project.id);return json(res,{ok:true,project},201)}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='POST'&&pathname==='/__swith/platform/project-import'){const d=await readJsonBody(req);try{const project=platform.importProject(d.rootPath,{name:d.name,slug:d.slug,description:d.description||'Imported project'}),ss=requestSession(req);if(ss)saas.attachProject(ss.workspace_id,project.id);return json(res,{ok:true,project},201)}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='POST'&&pathname==='/__swith/platform/project-export'){const d=await readJsonBody(req);try{return json(res,{ok:true,export:platform.exportProject(scopedProjectRef(req,d.project||null))})}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='PATCH'&&pathname.startsWith('/__swith/platform/projects/')){const ref=decodePath(pathname.split('/').pop());const d=await readJsonBody(req);try{return json(res,{ok:true,project:platform.updateProject(scopedProjectRef(req,ref),d)})}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='DELETE'&&pathname.startsWith('/__swith/platform/projects/')){const ref=decodePath(pathname.split('/').pop());try{return json(res,{ok:true,...platform.deleteProject(scopedProjectRef(req,ref))})}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='POST'&&pathname.match(/^\/__swith\/platform\/projects\/[^/]+\/version$/)){const ref=decodePath(pathname.split('/')[4]);const d=await readJsonBody(req);try{return json(res,{ok:true,version:platform.versionProject(scopedProjectRef(req,ref),d.note||'Studio snapshot')})}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='GET'&&pathname.match(/^\/__swith\/platform\/projects\/[^/]+\/versions$/)){const ref=decodePath(pathname.split('/')[4]);try{return json(res,{items:platform.listVersions(scopedProjectRef(req,ref))})}catch(e){return json(res,{ok:false,error:e.message},404)}}
      if(req.method==='GET'&&pathname==='/__swith/platform/environments'){try{return json(res,{items:platform.environments(scopedProjectRef(req,u.searchParams.get('project')||null))})}catch(e){return json(res,{ok:false,error:e.message},404)}}
      if(req.method==='GET'&&pathname==='/__swith/platform/backups'){try{return json(res,{items:platform.listBackups(scopedProjectRef(req,u.searchParams.get('project')||null))})}catch(e){return json(res,{ok:false,error:e.message},404)}}
      if(req.method==='POST'&&pathname==='/__swith/platform/backup'){const d=await readJsonBody(req);try{return json(res,{ok:true,backup:platform.backup(scopedProjectRef(req,d.project||null),{kind:d.kind||'full'})})}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='POST'&&pathname==='/__swith/platform/backup/restore'){const d=await readJsonBody(req);try{const projectRef=scopedProjectRef(req,d.project||null),restored=platform.restoreBackup(projectRef,d.id||d.path);if(path.resolve(platform.current(projectRef).root_path)===path.resolve(root)){const compiled=await compilePayload(readSource());if(compiled.executable?.accepted)await reloadRuntime()}return json(res,{ok:true,...restored})}catch(e){return json(res,{ok:false,error:e.message,code:e.code||'SWITH_BACKUP_RESTORE_FAILED'},400)}}
      if(req.method==='GET'&&pathname==='/__swith/platform/doctor'){try{return json(res,platform.doctor(scopedProjectRef(req,u.searchParams.get('project')||null)))}catch(e){return json(res,{ok:false,error:e.message},400)}}
      if(req.method==='GET'&&pathname==='/__swith/platform/audit'){try{const projectId=scopedProjectRef(req,u.searchParams.get('project')||null),limit=boundedInt(u.searchParams.get('limit'),50,{min:1,max:200});return json(res,{items:platform.store.db.prepare('SELECT * FROM audit_logs WHERE project_id=? ORDER BY created_at DESC LIMIT ?').all(Number(platform.current(projectId).id),limit)})}catch(e){return json(res,{ok:false,error:e.code||'AUDIT_ACCESS_DENIED',message:e.message},e.status||403)}}

      if(req.method==='GET'&&pathname==='/__swith/git/status')return json(res,gitStatus(root));
      if(req.method==='GET'&&pathname==='/__swith/git/history')return json(res,{items:gitHistory(root,{limit:u.searchParams.get('limit')||30})});
      if(req.method==='GET'&&pathname==='/__swith/git/branches')return json(res,{items:gitBranches(root)});
      if(req.method==='GET'&&pathname==='/__swith/git/diff'){try{return json(res,gitDiff(root,u.searchParams.get('file'),{staged:u.searchParams.get('staged')==='1'}))}catch(e){return json(res,{ok:false,error:e.message,code:e.code||'GIT_DIFF_FAILED'},e.status||400)}}
      if(req.method==='GET'&&pathname==='/__swith/environment-manager')return json(res,{files:environmentFiles(root),environments:platform.environments(scopedProjectRef(req,u.searchParams.get('project')||null))});
      if(pathname.startsWith('/__swith/git/')&&req.method==='POST'){const auth=authorizeControlWrite(req);if(auth?.error)return json(res,{ok:false,error:auth.error},auth.status);const d=await readJsonBody(req);try{if(pathname==='/__swith/git/stage')return json(res,{ok:true,status:gitStage(root,d.files)});if(pathname==='/__swith/git/unstage')return json(res,{ok:true,status:gitUnstage(root,d.files)});if(pathname==='/__swith/git/commit')return json(res,gitCommit(root,d.message));if(pathname==='/__swith/git/branch')return json(res,gitCreateBranch(root,d.name,{checkout:d.checkout!==false}));if(pathname==='/__swith/git/checkout')return json(res,gitCheckout(root,d.name));return json(res,{ok:false,error:'Unknown Git operation'},404)}catch(e){return json(res,{ok:false,error:e.message},e.status||400)}}

      if(req.method==='GET'&&pathname==='/__swith/runtime'){if(!nativeWorkspace())return json(res,{status:'unavailable',mode:'compatibility',profile:activeProfile.id,reason:compatibilityReason(),requests:[],sessions:0,queue:{pending:0}});const r=await runtime();return json(res,await r.status());}
      if(req.method==='GET'&&pathname==='/__swith/runtime/requests'){const r=await runtime();return json(res,{items:(await r.status()).requests});}
      if(req.method==='GET'&&pathname==='/__swith/logs'){const r=await runtime(),status=await r.status(),level=String(u.searchParams.get('level')||'');return json(res,{items:level?status.logs.filter(x=>x.level===level):status.logs});}
      if(req.method==='GET'&&pathname==='/__swith/debugger'){if(!nativeWorkspace())return json(res,{status:'unavailable',mode:'compatibility',reason:compatibilityReason(),breakpoints:[],callStack:[],watches:[]});const r=await runtime();return json(res,r.debuggerStatus());}
      if(req.method==='POST'&&pathname==='/__swith/debugger/breakpoints'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,breakpoint:r.addBreakpoint(d)},201);}
      if(req.method==='DELETE'&&pathname.startsWith('/__swith/debugger/breakpoints/')){const r=await runtime(),id=decodePath(pathname.slice('/__swith/debugger/breakpoints/'.length));return json(res,{ok:true,removed:r.removeBreakpoint(id)});}
      if(req.method==='POST'&&pathname==='/__swith/debugger/resume'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,state:r.debuggerResume(String(d.mode||'continue'))});}
      if(req.method==='POST'&&pathname==='/__swith/debugger/watch'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,watches:r.debuggerAddWatch(d.expression)});}
      if(req.method==='DELETE'&&pathname==='/__swith/debugger/watch'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,watches:r.debuggerRemoveWatch(d.expression)});}
      if(req.method==='GET'&&pathname==='/__swith/profiler'){if(!nativeWorkspace())return json(res,{status:'unavailable',mode:'compatibility',reason:compatibilityReason(),samples:[],slow:[],totals:{samples:0,totalMs:0}});const r=await runtime();return json(res,r.profilerSnapshot({limit:boundedInt(u.searchParams.get('limit'),300,{min:1,max:2000})}));}
      if(req.method==='POST'&&pathname==='/__swith/profiler/clear'){const r=await runtime();return json(res,r.profilerClear());}
      if(req.method==='POST'&&pathname==='/__swith/tests/run'){const r=await runtime(),ctx=r.context(null,{kind:'studio-test'}),run=await runSourceTests(result.ir,{ctx,roots:{...ctx}});return json(res,run,run.ok?200:422);}
      if(req.method==='GET'&&pathname==='/__swith/events'){const r=await runtime();res.statusCode=200;res.setHeader('content-type','text/event-stream; charset=utf-8');res.setHeader('cache-control','no-cache');res.setHeader('connection','keep-alive');res.write(': swith realtime connected\n\n');const off=r.events.onAny((name,payload,meta)=>{try{res.write(`event: ${String(name).replace(/[^A-Za-z0-9_.:-]/g,'_')}\ndata: ${JSON.stringify({payload,meta,at:new Date().toISOString()})}\n\n`)}catch{}});req.on('close',off);return;}
      if(req.method==='GET'&&pathname==='/__swith/db/tables'){const r=await runtime();return json(res,{items:await r.tables()});}
      if(req.method==='GET'&&pathname==='/__swith/db/rows'){const r=await runtime(),table=String(u.searchParams.get('table')||''),limit=boundedInt(u.searchParams.get('limit'),100,{min:1,max:500}),offset=boundedInt(u.searchParams.get('offset'),0,{min:0,max:10_000_000});return json(res,{table,items:await r.rows(table,{limit,offset})});}
      if(req.method==='POST'&&pathname==='/__swith/db/query'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,...await r.queryRows(String(d.table||''),d)});}
      if(req.method==='POST'&&pathname==='/__swith/db/insert'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,value:await r.insert(String(d.table||''),d.row||{})});}
      if(req.method==='POST'&&pathname==='/__swith/db/update'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,value:await r.update(String(d.table||''),d.id,d.patch||{})});}
      if(req.method==='POST'&&pathname==='/__swith/db/delete'){const r=await runtime(),d=await readJsonBody(req);return json(res,{ok:true,value:await r.remove(String(d.table||''),d.id)});}
      if(req.method==='POST'&&pathname==='/__swith/auth/register'){const key=clientIp(req);if(!limiter.take(`runtime-auth:${key}:register`,Math.min(12,authLimit))){res.setHeader('retry-after','60');return json(res,{ok:false,error:'RATE_LIMIT',message:'Too many registration attempts'},429)}const r=await runtime(),d=await readJsonBody(req);try{return json(res,{ok:true,...await r.register(d,{key})})}catch(e){return json(res,{ok:false,error:e.code||'SWITH_AUTH',message:e.message},e.status||400)}}
      if(req.method==='POST'&&pathname==='/__swith/auth/login'){const key=clientIp(req);if(!limiter.take(`runtime-auth:${key}:login`,authLimit)){res.setHeader('retry-after','60');return json(res,{ok:false,error:'RATE_LIMIT',message:'Too many login attempts'},429)}const r=await runtime(),d=await readJsonBody(req);try{return json(res,{ok:true,...await r.login(d,{key})})}catch(e){return json(res,{ok:false,error:e.code||'SWITH_AUTH',message:e.message},e.status||400)}}
      if(req.method==='POST'&&pathname==='/__swith/auth/logout'){const r=await runtime();return json(res,{ok:true,revoked:r.logout(bearer(req))});}
      if(req.method==='POST'&&pathname.startsWith('/__swith/rpc/')){const r=await runtime(),name=decodePath(pathname.slice('/__swith/rpc/'.length)),d=await readJsonBody(req);try{return json(res,{ok:true,value:await r.invoke(name,Array.isArray(d.args)?d.args:[],{token:bearer(req),request:{method:req.method,url:req.url,headers:req.headers,ip:clientIp(req)}})})}catch(e){return json(res,{ok:false,error:e.code||'SWITH_RPC',message:e.message},e.status||500)}}
      if(req.method==='POST'&&pathname.startsWith('/__swith/runtime/capability/')){const r=await runtime(),name=decodePath(pathname.slice('/__swith/runtime/capability/'.length)),d=await readJsonBody(req);try{return json(res,{ok:true,value:await r.invokeCapability(name,d.input??d,{token:bearer(req),request:{method:req.method,url:req.url,headers:req.headers,ip:clientIp(req)}})})}catch(e){return json(res,{ok:false,error:e.code||'SWITH_CAPABILITY',message:e.message,details:e.details||null},e.status||500)}}
      if(req.method==='GET'&&pathname==='/__swith/project')return json(res,projectPayload());
      if(req.method==='GET'&&pathname==='/__swith/extensions')return json(res,extensionSnapshot());
      if(req.method==='GET'&&pathname==='/__swith/catalog')return json(res,catalog().map(({_dir,...x})=>x));
      if(req.method==='GET'&&pathname==='/__swith/language')return json(res,projectLanguageSnapshot());
      if(req.method==='GET'&&pathname==='/__swith/language/search'){const q=u.searchParams.get('q')||'',category=u.searchParams.get('category')||null,kind=u.searchParams.get('kind')||null,limit=Math.max(1,Math.min(250,Number(u.searchParams.get('limit'))||80));return json(res,{query:q,category,kind,items:languageSearch(q,{category,kind,limit}),stats:languageStats()})}
      if(req.method==='GET'&&pathname.startsWith('/__swith/language/entry/')){const label=decodePath(pathname.slice('/__swith/language/entry/'.length)),entry=commandInfo(label);return entry?json(res,{entry}):json(res,{ok:false,error:'Language entry not found'},404)}
      if(req.method==='GET'&&pathname==='/__swith/history')return json(res,history());
      if(req.method==='GET'&&pathname==='/__swith/search'){
        const q=String(u.searchParams.get('q')||'').trim();if(q.length<2)return json(res,{query:q,items:[]});
        const needle=q.toLowerCase(),items=[],textExt=new Set(['.swith','.nova','.js','.cjs','.mjs','.json','.md','.txt','.css','.html','.yml','.yaml','.toml']);
        for(const rel of projectFiles(root,{limit:900})){
          if(items.length>=160)break;const target=path.resolve(root,rel);if(!safeInside(root,target)||!realInside(root,target)||!fs.existsSync(target)||!fs.statSync(target).isFile())continue;
          if(!textExt.has(path.extname(target).toLowerCase())||fs.statSync(target).size>1_000_000)continue;
          let text='';try{text=fs.readFileSync(target,'utf8')}catch{continue}const lines=text.split(/\r?\n/);
          for(let i=0;i<lines.length&&items.length<160;i++){const at=lines[i].toLowerCase().indexOf(needle);if(at<0)continue;items.push({path:rel.replaceAll('\\','/'),line:i+1,column:at+1,snippet:lines[i].trim().slice(0,220)})}
        }
        return json(res,{query:q,items});
      }

      if(req.method==='POST'&&pathname==='/__swith/files/create'){
        let d={};try{d=await readJsonBody(req)}catch(e){return json(res,{ok:false,error:e.code||'FS_INVALID_REQUEST',message:e.message},e.status||400)}
        let rel=String(d.path||'').trim().replaceAll('\\','/');const kind=String(d.kind||'file').toLowerCase();
        if(!rel)return json(res,{ok:false,error:'FS_PATH_REQUIRED',message:'Choose a file or folder name.'},400);
        if(kind==='file'&&!path.extname(rel)&&nativeWorkspace())rel+='.swith';
        const safe=safeProjectPath(root,rel);if(!safe)return json(res,{ok:false,error:'FS_PATH_FORBIDDEN'},403);const target=safe.target;
        if(fs.existsSync(target))return json(res,{ok:false,error:'FS_ALREADY_EXISTS',message:`${rel} already exists.`},409);
        if(kind==='folder'){fs.mkdirSync(target,{recursive:true});return json(res,{ok:true,kind,path:path.relative(root,target).replaceAll('\\','/'),project:projectPayload()})}
        fs.mkdirSync(path.dirname(target),{recursive:true});let source;if(typeof d.source==='string')source=d.source;else if(!nativeWorkspace())source='';else if(path.extname(rel).toLowerCase()!=='.swith')source=`// ${path.basename(rel)}\n`;else{const raw=path.basename(rel,path.extname(rel)).replace(/[^A-Za-z0-9_]+/g,' ').trim(),name=(raw||'Module').split(/\s+/).filter(Boolean).map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join('')||'Module',moduleName=/^[A-Za-z_]/.test(name)?name:`Module${name}`;source=`module ${moduleName} {\n  // Start building here.\n}\n`}if(Buffer.byteLength(source)>editorFileMax)return json(res,{ok:false,error:'FS_FILE_TOO_LARGE',maxBytes:editorFileMax},413);atomicWriteText(target,source);
        return json(res,{ok:true,kind:'file',path:path.relative(root,target).replaceAll('\\','/'),source,bytes:Buffer.byteLength(source),project:projectPayload()});
      }
      if(req.method==='POST'&&pathname==='/__swith/files/rename'){
        let d={};try{d=await readJsonBody(req)}catch(e){return json(res,{ok:false,error:e.code||'FS_INVALID_REQUEST',message:e.message},e.status||400)}
        const fromRel=String(d.from||'').trim().replaceAll('\\','/'),toRel=String(d.to||'').trim().replaceAll('\\','/');
        if(!fromRel||!toRel)return json(res,{ok:false,error:'FS_PATH_REQUIRED'},400);
        const fromSafe=safeProjectPath(root,fromRel),toSafe=safeProjectPath(root,toRel);if(!fromSafe||!toSafe)return json(res,{ok:false,error:'FS_PATH_FORBIDDEN'},403);const from=fromSafe.target,to=toSafe.target;
        if(!fs.existsSync(from))return json(res,{ok:false,error:'FS_NOT_FOUND'},404);if(fs.existsSync(to))return json(res,{ok:false,error:'FS_ALREADY_EXISTS'},409);
        const sourceWasInside=path.resolve(sourceFile)===from||safeInside(from,sourceFile);
        fs.mkdirSync(path.dirname(to),{recursive:true});fs.renameSync(from,to);
        if(sourceWasInside){const suffix=path.relative(from,sourceFile);sourceFile=path.resolve(to,suffix);if(!fs.existsSync(sourceFile)||!fs.statSync(sourceFile).isFile())return json(res,{ok:false,error:'FS_PRIMARY_FILE_RENAME_FAILED'},500)}
        return json(res,{ok:true,from:fromRel,to:path.relative(root,to).replaceAll('\\','/'),primary:path.relative(root,sourceFile).replaceAll('\\','/'),project:projectPayload()});
      }
      if(req.method==='POST'&&pathname==='/__swith/files/delete'){
        let d={};try{d=await readJsonBody(req)}catch(e){return json(res,{ok:false,error:e.code||'FS_INVALID_REQUEST',message:e.message},e.status||400)}
        const rel=String(d.path||'').trim().replaceAll('\\','/'),safe=safeProjectPath(root,rel);if(!safe||safe.target===root)return json(res,{ok:false,error:'FS_PATH_FORBIDDEN'},403);const target=safe.target;
        if(!fs.existsSync(target))return json(res,{ok:false,error:'FS_NOT_FOUND'},404);
        if(path.resolve(target)===path.resolve(sourceFile)||safeInside(target,sourceFile))return json(res,{ok:false,error:'FS_PRIMARY_FILE_DELETE_FORBIDDEN',message:'Choose another primary file before deleting the workspace entry file or its parent folder.'},409);
        fs.rmSync(target,{recursive:Boolean(d.recursive),force:false});return json(res,{ok:true,path:rel,project:projectPayload()});
      }
      if(req.method==='GET'&&pathname==='/__swith/file'){
        const rel=String(u.searchParams.get('path')||''),safe=safeProjectPath(root,rel);if(!safe||!fs.existsSync(safe.target)||!fs.statSync(safe.target).isFile())return json(res,{ok:false,error:'file not found'},404);const target=safe.target;if(fs.statSync(target).size>editorFileMax)return json(res,{ok:false,error:'file too large for Studio editor',maxBytes:editorFileMax},413);return json(res,{ok:true,path:path.relative(root,target).replaceAll('\\','/'),source:fs.readFileSync(target,'utf8')});
      }
      if(req.method==='POST'&&(pathname==='/__swith/compile'||pathname==='/__nova/compile')){const body=await readBody(req);let text=body;try{const d=JSON.parse(body);if(typeof d.source==='string')text=d.source}catch{}return json(res,await compilePayload(text))}
      if(req.method==='POST'&&pathname==='/__swith/format'){const body=await readBody(req);let data={};try{data=JSON.parse(body)}catch{data={source:body}};if(typeof data.source!=='string')return json(res,{ok:false,error:'source must be a string'},400);return json(res,{ok:true,source:formatSwith(data.source)})}
      if(req.method==='POST'&&pathname==='/__swith/file'){
        const body=await readBody(req);let data={};try{data=JSON.parse(body)}catch{};const rel=String(data.path||''),safe=safeProjectPath(root,rel);if(!safe)return json(res,{ok:false,error:'file is outside project root or reserved by Swith'},403);const target=safe.target;if(typeof data.source!=='string')return json(res,{ok:false,error:'source must be a string'},400);if(Buffer.byteLength(data.source)>editorFileMax)return json(res,{ok:false,error:'file too large for Studio editor',maxBytes:editorFileMax},413);atomicWriteText(target,data.source);return json(res,{ok:true,path:path.relative(root,target).replaceAll('\\','/'),bytes:Buffer.byteLength(data.source)});
      }
      if(req.method==='POST'&&pathname==='/__swith/save'){
        const body=await readBody(req);let data;try{data=JSON.parse(body)}catch{data={source:body}}
        if(typeof data.source!=='string')return json(res,{ok:false,error:'source must be a string'},400);if(Buffer.byteLength(data.source)>editorFileMax)return json(res,{ok:false,error:'source file is too large for Studio editor',maxBytes:editorFileMax},413);if(!safeInside(root,sourceFile))return json(res,{ok:false,error:'source file is outside project root'},403);
        const previous=readSource();const backup=previous!==data.source?saveHistory(previous):null;atomicWriteText(sourceFile,data.source);const compiled=await compilePayload(data.source),accepted=Boolean(compiled.executable?.accepted);if(accepted)await reloadRuntime();return json(res,{ok:true,saved:true,executable:accepted,usingLastGood:!accepted,file:path.relative(root,sourceFile).replaceAll('\\','/'),bytes:Buffer.byteLength(data.source),backup,diagnostics:compiled.diagnostics,screens:compiled.screens,compile:compiled})
      }
      if(req.method==='POST'&&pathname==='/__swith/restore'){
        const body=await readBody(req);let data={};try{data=JSON.parse(body)}catch{};const candidate=path.resolve(historyDir,String(data.name||''));if(!safeInside(historyDir,candidate)||!fs.existsSync(candidate))return json(res,{ok:false,error:'history snapshot not found'},404);const previous=readSource();saveHistory(previous);const restored=fs.readFileSync(candidate,'utf8');atomicWriteText(sourceFile,restored);const compiled=await compilePayload(restored),accepted=Boolean(compiled.executable?.accepted);if(accepted)await reloadRuntime();return json(res,{ok:true,restored:true,executable:accepted,usingLastGood:!accepted,source:restored,file:path.relative(root,sourceFile).replaceAll('\\','/'),diagnostics:compiled.diagnostics,screens:compiled.screens,compile:compiled})
      }
      if(req.method==='POST'&&pathname==='/__swith/terminal'){
        const body=await readBody(req);let data={};try{data=JSON.parse(body)}catch{return json(res,{ok:false,code:1,lines:['✗ Invalid terminal request']},400)}
        let terminalFile=sourceFile;if(data.file){const candidate=path.resolve(root,String(data.file));if(safeInside(root,candidate)&&realInside(root,candidate)&&fs.existsSync(candidate)&&/\.(swith|nova)$/i.test(candidate))terminalFile=candidate}
        const session=requestSession(req),p=platform.current(),requestId=String(req.headers['x-request-id']||req.headers['idempotency-key']||'')||null;
        const executed=await ledger.run({kind:'terminal.command',targetType:'project',targetId:p.id,projectId:p.id,workspaceId:session?.workspace_id||null,userId:session?.user_id||null,requestId,input:{commandName:String(data.command||'').trim().split(/\s+/).slice(0,3).join(' '),file:data.file||null}},async()=>executeTerminalCommand(data.command,{projectRoot:root,file:terminalFile,source:typeof data.source==='string'?data.source:null,platform,repositories,session}));
        const r=executed.result;if(r.refresh){const compiled=await compilePayload(typeof r.source==='string'?r.source:(typeof data.source==='string'?data.source:readSource()));if(compiled.executable?.accepted)await reloadRuntime();else r.runtimePreserved=true}return json(res,{...r,operation:executed.operation,extensions:extensionSnapshot(),language:projectLanguageSnapshot()})
      }
      if(pathname.startsWith('/__swith/extension/')){
        const parts=pathname.split('/').filter(Boolean),name=parts[2],rel=parts.slice(3).join('/');
        if(!name||!rel){res.statusCode=404;res.end('extension asset not found');return}
        const base=path.join(root,'.swith','extensions','packages',name),asset=path.resolve(base,rel);
        if(!safeInside(base,asset)||!realInside(base,asset)||!fs.existsSync(asset)||!fs.statSync(asset).isFile()){res.statusCode=404;res.end('extension asset not found');return}const ext=path.extname(asset).toLowerCase();res.setHeader('content-type',MIME[ext]||'application/octet-stream');res.end(fs.readFileSync(asset));return
      }
      let rel=pathname==='/'?'index.html':pathname.replace(/^\//,'');
      if(['/app','/repositories','/projects','/issues','/change-requests','/pipelines','/dist','/packages','/organizations','/search','/profile','/tutorial','/monitoring','/team','/usage','/integrations','/notifications','/settings','/account','/activity'].includes(pathname)||pathname.startsWith('/project/')||pathname.startsWith('/repository/'))rel='app.html';
      if(['/login','/register'].includes(pathname))rel='auth.html';
      if(pathname==='/account-recovery')rel='account-recovery.html';
      if(pathname==='/onboarding')rel='onboarding.html';
      if(pathname==='/ide'||pathname==='/studio')rel='ide.html';
      const p=path.resolve(studio,rel);if(!safeInside(studio,p)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.statusCode=404;res.end('not found');return}const contentType=MIME[path.extname(p).toLowerCase()]||'application/octet-stream';res.setHeader('content-type',contentType);res.setHeader('cache-control','no-store');const content=fs.readFileSync(p);res.end(path.extname(p).toLowerCase()==='.html'?addScriptNonce(content.toString('utf8'),scriptNonce):content);
    }catch(e){json(res,{ok:false,error:e?.code||'SWITH_SERVER_ERROR',message:e?.message||String(e),stack:opts.debug&&process.env.APP_ENV!=='production'?e?.stack:undefined},Number(e?.status)||500)}
  });

  let shuttingDown=false;
  const closeResources=async()=>{try{if(liveRuntime)await liveRuntime.close()}catch{};try{platform.close()}catch{}};
  const shutdown=async signal=>{if(shuttingDown)return;shuttingDown=true;console.log(`\n[SWITH] ${signal} received · stopping runtimes and closing workspace cleanly…`);try{if(liveRuntime)await liveRuntime.close()}catch{};if(server.listening)server.close(()=>{void closeResources().then(()=>console.log('[SWITH] Shutdown complete.'))});else await closeResources();setTimeout(()=>{if(server.listening){console.error('[SWITH] Graceful shutdown timed out.');process.exitCode=1;try{server.closeAllConnections?.()}catch{};try{server.close()}catch{}}},5000).unref?.()};
  process.once('SIGINT',()=>{void shutdown('SIGINT')});
  process.once('SIGTERM',()=>{void shutdown('SIGTERM')});
  server.on('close',()=>{if(!shuttingDown)void closeResources()});
  const listenHost=String(opts.host||process.env.SWITH_HOST||'127.0.0.1');
  const listen=()=>server.listen(port,listenHost);
  server.on('error',e=>{if(e.code==='EADDRINUSE'&&opts['strict-port']!==true&&port<Number(opts.port||4173)+20){port++;console.warn(`Port busy, trying ${port}…`);setTimeout(listen,30)}else{console.error(`Swith dev failed: ${e.message}`);process.exitCode=1}});
  server.on('listening',async()=>{const displayHost=['0.0.0.0','::'].includes(listenHost)?'localhost':listenHost;const url=`http://${displayHost}:${port}`;try{const pre=await runPreflight({projectRoot:root,sourceFile,preferredPort:port,portAlreadyBound:true});for(const line of printPreflight({...pre,port}))console.log(line)}catch(e){console.warn(`Preflight warning: ${e.message}`)}console.log(`Swith 2.0 Platform v${SWITH_VERSION.split('.')[0]} DEVELOPER PLATFORM: ${url}`);console.log(`Project: ${root}`);console.log(`Source: ${path.relative(root,sourceFile)}`);{const lang=projectLanguageSnapshot();if(nativeWorkspace())console.log(`Language: ${lang.corePrimitiveCount} primitives · ${lang.capabilityFamilies.familyCount} capability families · ${lang.catalog.entryCount} compatibility/stdlib entries`);else console.log(`Workspace: ${activeProfile.label} · COMPATIBILITY MODE · semantic Swith features limited`);}console.log(`Integrated Terminal: ready`);console.log(`History snapshots: ${historyDir}`);if(opts.open===true||opts.open==='true')openBrowser(url)});
  listen();return 0;
}
function openBrowser(url){try{let child;if(process.platform==='win32'){const command=process.env.ComSpec||'cmd.exe';child=spawn(command,['/d','/s','/c',`start "" "${url}"`],{detached:true,stdio:'ignore',windowsHide:true})}else if(process.platform==='darwin')child=spawn('open',[url],{detached:true,stdio:'ignore'});else child=spawn('xdg-open',[url],{detached:true,stdio:'ignore'});child.unref();return true}catch(error){console.warn(`[SWITH] Browser auto-open failed: ${error.message}. Open ${url} manually.`);return false}}
