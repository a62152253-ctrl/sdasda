import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/project-health.js',area:'platform',role:'project-health',version:'4000.0.0'});
import fs from 'node:fs';
import path from 'node:path';
import {ProgramSyncEngine} from '../program/sync-engine.js';
import {contextIntelligence} from '../knowledge/context-engine.js';

const now=()=>new Date().toISOString();
const slug=v=>String(v||'page').replace(/[^A-Za-z0-9_-]+/g,'_').toLowerCase();

const compilerErrors=result=>(result?.result?.diagnostics||result?.diagnostics||[]).filter(x=>(x.level||x.severity||'error')==='error');
const lineStart=(source,line)=>{let pos=0;for(let n=1;n<Math.max(1,Number(line)||1);n++){const next=source.indexOf('\n',pos);if(next<0)return source.length;pos=next+1}return pos};
const lineEnd=(source,start)=>{const n=source.indexOf('\n',start);return n<0?source.length:n};
const snippetAround=(source,pos,radius=220)=>source.slice(Math.max(0,pos-radius),Math.min(source.length,pos+radius));
const lineColumnAt=(source,pos)=>{const before=source.slice(0,Math.max(0,pos)),line=before.split('\n').length,last=before.lastIndexOf('\n');return {line,column:pos-(last<0?-1:last)}};
const extraClosingBrace=source=>{let depth=0,quote=null,escape=false,lineComment=false,blockComment=false;for(let i=0;i<source.length;i++){const c=source[i],n=source[i+1];if(lineComment){if(c==='\n')lineComment=false;continue}if(blockComment){if(c==='*'&&n==='/'){blockComment=false;i++}continue}if(quote){if(escape){escape=false;continue}if(c==='\\'){escape=true;continue}if(c===quote)quote=null;continue}if(c==='/'&&n==='/'){lineComment=true;i++;continue}if(c==='/'&&n==='*'){blockComment=true;i++;continue}if(c==='"'||c==="'"){quote=c;continue}if(c==='{')depth++;else if(c==='}'){if(depth===0)return i;depth--}}return -1};
function syntaxRepair(engine,snap,problem){
  const code=String(problem.code||''),source=String(snap.source||''),span=problem.span||{},line=Math.max(1,Number(span.line||span.start?.line||1)),column=Math.max(1,Number(span.column||span.start?.column||1)),start=lineStart(source,line),end=lineEnd(source,start),candidates=[];
  const add=(label,next,pos=start)=>{if(next!==source)candidates.push({label,next,pos})};
  if(code==='SWITH012'){
    let pos=start+column-1;if(source[pos]!=='}'){const structural=extraClosingBrace(source),local=source.indexOf('}',start);if(structural>=0)pos=structural;else if(local>=0&&local<=end)pos=local}
    if(source[pos]==='}')add('Remove unmatched closing brace',source.slice(0,pos)+source.slice(pos+1),pos);
  }
  if(code==='SWITH013'||code==='SWITH018')add('Add missing closing brace',source.replace(/\s*$/,'')+'\n}\n',source.length);
  if(code==='SWITH011'||code==='SWITH016'){
    let prevEnd=Math.max(0,start-1);while(prevEnd>0&&/[\r\n]/.test(source[prevEnd]))prevEnd--;let prevStart=source.lastIndexOf('\n',prevEnd)+1;const raw=source.slice(prevStart,prevEnd+1),trim=raw.trimEnd();
    if(trim&&!trim.endsWith('{')){const pos=prevStart+trim.length;add('Insert opening brace after block declaration',source.slice(0,pos)+' {'+source.slice(pos),pos)}
    add('Open block before current statement',source.slice(0,start)+'{\n'+source.slice(start),start);
  }
  if(code==='SWITH019'){const from=source.indexOf(' from ',start);if(from>=0&&from<=end)add('Close import specifier list',source.slice(0,from)+' }'+source.slice(from),from)}
  const baseline=compilerErrors(engine.compile(source)),ranked=candidates.map(c=>{const compiled=engine.compile(c.next),errors=compilerErrors(compiled),targetLeft=errors.some(x=>x.code===code);return {...c,errors,targetLeft,score:errors.length+(targetLeft?1000:0)}}).sort((a,b)=>a.score-b.score);
  const best=ranked[0];if(!best)return null;const improved=best.errors.length<baseline.length&&!best.targetLeft;
  const actual=lineColumnAt(source,best.pos),file=String(span.file||'').startsWith('swith://')?'app.swith':(span.file||'app.swith');return {next:best.next,label:best.label,line:actual.line,column:actual.column,pos:best.pos,beforeErrors:baseline.length,afterErrors:best.errors.length,targetRemoved:!best.targetLeft,safe:improved,preview:{file,before:snippetAround(source,best.pos),after:snippetAround(best.next,best.pos)}};
}
const safeEnv=root=>{
  const file=path.join(root,'.env');
  if(!fs.existsSync(file))return new Set();
  return new Set(fs.readFileSync(file,'utf8').split(/\r?\n/).map(x=>x.match(/^\s*([A-Z0-9_]+)\s*=/i)?.[1]).filter(Boolean));
};

export class ProjectHealthService{
  constructor(platform,collaboration=null){this.platform=platform;this.store=platform.store||null;this.collaboration=collaboration}

  inspect(ref){
    const p=this.platform.current(ref),engine=new ProgramSyncEngine(p.root_path),snap=engine.snapshot(),env=safeEnv(p.root_path),backups=(this.platform.backups?.(p.id)||this.platform.listBackups?.(p.id)||[]),context=contextIntelligence.analyze(snap,{}),problems=mergeProblems([...(snap.model.problems||[]),...(context.problems||[])]),db=this.store?.db||null;
    const table=name=>{try{return Boolean(db?.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name))}catch{return false}};
    const repo=table('swith_repositories')?db.prepare('SELECT * FROM swith_repositories WHERE project_id=?').get(p.id):null,branch=repo&&table('swith_repo_branches')?db.prepare('SELECT * FROM swith_repo_branches WHERE repository_id=? AND name=?').get(repo.id,repo.current_branch):null,pipeline=repo&&table('swith_pipeline_runs')?db.prepare('SELECT * FROM swith_pipeline_runs WHERE repository_id=? ORDER BY id DESC LIMIT 1').get(repo.id):null,openCrs=repo&&table('swith_change_requests')?Number(db.prepare("SELECT COUNT(*) n FROM swith_change_requests WHERE repository_id=? AND status NOT IN ('merged','closed')").get(repo.id)?.n||0):0,unresolvedOps=table('operation_ledger')?db.prepare("SELECT * FROM operation_ledger WHERE project_id=? AND status IN ('failed','blocked','running','queued') ORDER BY id DESC LIMIT 30").all(p.id):[];
    if(!env.has('DATABASE_URL')&&snap.model.models?.length)problems.push({id:'env-database-url',category:'Missing Dependency',severity:'warning',title:'DATABASE_URL is not configured',message:'The project uses Database models but a durable database target is not configured.',why:'A packaged server build may need an external durable database target.',canBreak:'Server startup or migrations can fail outside the local runtime.',recommendedFix:'Add DATABASE_URL for the target runtime environment.',fix:null});
    if(!backups.length)problems.push({id:'backup-missing',category:'Architecture Warning',severity:'info',title:'No project backup exists',message:'Create a snapshot before production changes.',recommendedFix:'Create a full backup.',fix:{type:'backup.create'}});
    for(const op of unresolvedOps.filter(x=>['failed','blocked'].includes(x.status)).slice(0,5))problems.push({id:`operation-${op.operation_id}`,category:'Operation',severity:op.status==='blocked'?'warning':'error',title:`${op.kind} ${op.status}`,message:op.error_message||op.message||'Operation needs attention.',recommendedFix:'Open Operation Center and review the failing preflight or retry after correcting the blocker.',operationId:op.operation_id});
    const compilerOk=!snap.model.diagnostics?.some(x=>x.level==='error'),databaseOk=!problems.some(x=>x.id==='env-database-url'),distManifest=path.join(p.root_path,'dist','DIST_MANIFEST.json'),distReady=fs.existsSync(distManifest),rules=branch?(()=>{try{return JSON.parse(branch.rules_json||'{}')}catch{return {}}})():{},distBlockers=[];if(!compilerOk)distBlockers.push('Compile errors');if(!databaseOk)distBlockers.push('Database environment missing');if(rules.requiredPipeline&&pipeline?.status!=='success')distBlockers.push('Protected branch requires a successful pipeline');if(rules.requiredChangeRequest&&openCrs===0&&repo?.current_branch===repo?.default_branch)distBlockers.push('Protected branch requires a Change Request for changes');
    const readiness={build:{status:compilerOk?'ready':'blocked',blockers:compilerOk?[]:['Compile errors'],evidence:{revision:snap.revision,pages:snap.summary.pages}},run:{status:compilerOk?'ready':'blocked',blockers:compilerOk?[]:['No executable build'],evidence:{runtime:'local'}},data:{status:databaseOk?'ready':'attention',blockers:databaseOk?[]:['DATABASE_URL missing for production'],evidence:{models:snap.summary.models}},debug:{status:problems.some(x=>x.severity==='error')?'attention':'ready',blockers:[],evidence:{problems:problems.length}},dist:{status:distBlockers.length?'blocked':distReady?'ready':'attention',blockers:distBlockers,evidence:{artifact:distReady?'dist/DIST_MANIFEST.json':null,pipeline:pipeline?.status||'not-run'}},collaborate:{status:repo?'ready':'attention',blockers:repo?[]:['Native repository not initialized'],evidence:{repository:repo?.repo_uid||null,openChangeRequests:openCrs}}};
    const score=typeof snap.model.health==='number'?snap.model.health:(snap.model.health?.score??Math.max(0,100-problems.reduce((n,x)=>n+(x.severity==='error'?25:x.severity==='warning'?10:2),0)));
    return {project:{id:p.id,slug:p.slug,name:p.name},checkedAt:now(),score,status:score>=90?'healthy':score>=70?'attention':'unhealthy',summary:snap.summary,context:{score:context.score,status:context.status,counts:context.counts},readiness,repository:repo?{id:repo.id,uid:repo.repo_uid,currentBranch:repo.current_branch,defaultBranch:repo.default_branch,pipeline:pipeline?.status||null,openChangeRequests:openCrs}:null,operations:{unresolved:unresolvedOps.length,items:unresolvedOps.slice(0,10)},checks:{compiler:{ok:compilerOk,diagnostics:snap.model.diagnostics||[]},runtime:{ok:compilerOk},database:{ok:databaseOk},environment:{ok:env.size>0||!snap.model.models?.length,keys:[...env]},dist:{ok:distReady,manifest:distReady?distManifest:null},backups:{ok:backups.length>0,count:backups.length},repository:{ok:Boolean(repo),uid:repo?.repo_uid||null},pipeline:{ok:!rules.requiredPipeline||pipeline?.status==='success',status:pipeline?.status||'not-run'}},problems};
  }

  planFix(ref,problemId,{baseRevision=null}={}){
    const p=this.platform.current(ref),engine=new ProgramSyncEngine(p.root_path),health=this.inspect(p.id),problem=health.problems.find(x=>x.id===problemId||x.code===problemId);
    if(!problem)throw Object.assign(new Error('Problem not found'),{status:404,code:'HEALTH_PROBLEM_NOT_FOUND'});
    const snap=engine.snapshot();
    if(baseRevision!=null&&Number(baseRevision)!==Number(snap.revision))throw Object.assign(new Error(`Program changed from revision ${baseRevision} to ${snap.revision}`),{status:409,code:'SYNC_CONFLICT',currentRevision:snap.revision});
    const common={ok:true,dryRun:true,code:problem.code||problem.id,problem:{id:problem.id,code:problem.code,category:problem.category,severity:problem.severity,message:problem.message},baseRevision:snap.revision,risk:'low',requiresConfirmation:true};
    if(/^SWITH0(?:11|12|13|16|18|19)$/.test(String(problem.code||''))){const repair=syntaxRepair(engine,snap,problem);if(repair)return {...common,kind:'syntax-source',risk:repair.safe?'low':'review',safe:repair.safe,canApply:repair.safe,title:`Repair ${problem.code}`,summary:repair.safe?`${repair.label} at ${repair.preview.file}:${repair.line}:${repair.column}. Swith proved the candidate reduces compiler errors and removes this diagnostic.`:`Swith found a candidate for ${problem.code}, but compiler preflight could not prove it safe.`,location:{file:repair.preview.file,line:repair.line,column:repair.column},confidence:repair.safe?'high':'review',changes:[{area:'Code',target:`${repair.preview.file}:${repair.line}:${repair.column}`,operation:repair.label,before:problem.message||problem.code,after:repair.safe?'Target diagnostic removed by compiler preflight':'Candidate requires review'}],preview:repair.preview,validation:[`Compiler errors: ${repair.beforeErrors} → ${repair.afterErrors}`,repair.targetRemoved?`${problem.code} removed in preflight`:`${problem.code} still present in candidate`,'Exact revision guard enabled','Project will be fully analyzed again after apply'],repair};}
    if(problem.fix?.type==='backup.create')return {...common,kind:'backup',title:'Create recovery backup',summary:'Create a full project backup before production changes.',changes:[{area:'Project',target:'backup',operation:'create',before:'No backup snapshot',after:'Recovery snapshot available'}],validation:['No source files changed','Backup can be restored later']};
    if((problem.fix?.type==='source.insert'||problem.fix?.kind==='insert-command')&&problem.fix?.page&&(problem.fix?.text||problem.fix?.command)){
      const page=snap.model.pages.find(x=>x.name===problem.fix.page);if(!page)throw new Error('Target page not found');
      const needle=`page ${JSON.stringify(page.route)} ${page.name} {`,at=snap.source.indexOf(needle);if(at<0)throw new Error('Target page source not found');
      const pos=at+needle.length,text=problem.fix.text||problem.fix.command,next=`${snap.source.slice(0,pos)}\n    ${text}${snap.source.slice(pos)}`,compiled=engine.compile(next),errors=compiled.result.diagnostics.filter(x=>x.level==='error');
      return {...common,kind:'source',title:`Fix ${problem.code||problem.id}`,summary:problem.recommendedFix||problem.message,changes:[{area:'Code',target:'app.swith',operation:'insert',page:page.name,route:page.route,before:'',after:text}],preview:{file:'app.swith',before:snap.source.slice(Math.max(0,pos-180),Math.min(snap.source.length,pos+220)),after:next.slice(Math.max(0,pos-180),Math.min(next.length,pos+220))},validation:[errors.length?`${errors.length} compiler error(s) would remain`:'Compiler preflight: 0 new errors','Revision guard enabled'],safe:errors.length===0};
    }
    if(problem.code==='DB_FOREIGN_KEY_INDEX'&&problem.model&&problem.field)return {...common,kind:'database',title:`Index ${problem.model}.${problem.field}`,summary:'Add an index to the relation-like field.',changes:[{area:'Database',target:`${problem.model}.${problem.field}`,operation:'set indexed',before:'indexed: false',after:'indexed: true'}],validation:['Schema patch uses Program Sync Engine','Revision guard enabled'],safe:true};
    if(problem.fix?.kind==='visual-state.ensure'&&problem.page){const state=String(problem.fix.state||'error');return {...common,kind:'visual',title:`Add ${state} state to ${problem.page}`,summary:`Create a deterministic ${state} UI state without replacing the page.`,changes:[{area:'Visual',target:problem.page,operation:'component.add',before:`No ${state} state`,after:`${state==='loading'?'progress':'alert'} component (${state})`}],validation:['Existing Visual components are preserved','Revision guard enabled'],safe:true};}
    return {...common,kind:'review',risk:'review',safe:false,canApply:false,title:`Review ${problem.code||problem.id}`,summary:problem.recommendedFix||problem.message,changes:[{area:problem.category||'Project',target:problem.page||problem.model||problem.workflow||'project',operation:'assisted review',before:problem.message||'Issue detected',after:problem.recommendedFix||'Open the affected surface and apply a project-specific repair.'}],validation:['No project files will be changed until Swith can prove the patch is deterministic','Open App Guide / Tutorial for the affected capability']};
  }

  fix(ref,problemId,{baseRevision=null}={}){
    const p=this.platform.current(ref),engine=new ProgramSyncEngine(p.root_path),health=this.inspect(p.id),problem=health.problems.find(x=>x.id===problemId||x.code===problemId);
    if(!problem)throw Object.assign(new Error('Problem not found'),{status:404,code:'HEALTH_PROBLEM_NOT_FOUND'});
    if(/^SWITH0(?:11|12|13|16|18|19)$/.test(String(problem.code||''))){const snap=engine.snapshot();if(baseRevision!=null&&Number(baseRevision)!==Number(snap.revision))throw Object.assign(new Error(`Program changed from revision ${baseRevision} to ${snap.revision}`),{status:409,code:'SYNC_CONFLICT',currentRevision:snap.revision});const repair=syntaxRepair(engine,snap,problem);if(!repair?.safe)throw Object.assign(new Error('Swith could not prove this syntax repair safe'),{status:409,code:'FIX_NOT_DETERMINISTIC'});return {ok:true,action:'syntax-source',message:`${repair.label} at line ${repair.line}`,snapshot:engine.applyCode(repair.next,{baseRevision})};}
    if(problem.fix?.type==='backup.create')return {ok:true,action:'backup',result:this.platform.backup(p.id,{kind:'health-fix'})};
    if((problem.fix?.type==='source.insert'||problem.fix?.kind==='insert-command')&&problem.fix?.page&&(problem.fix?.text||problem.fix?.command)){
      const snap=engine.snapshot(),page=snap.model.pages.find(x=>x.name===problem.fix.page);
      if(!page)throw new Error('Target page not found');
      const needle=`page ${JSON.stringify(page.route)} ${page.name} {`,at=snap.source.indexOf(needle);
      if(at<0)throw new Error('Target page source not found');
      const pos=at+needle.length,text=problem.fix.text||problem.fix.command,next=`${snap.source.slice(0,pos)}\n    ${text}${snap.source.slice(pos)}`;
      return {ok:true,action:'source',snapshot:engine.applyCode(next,{baseRevision})};
    }
    if(problem.code==='DB_FOREIGN_KEY_INDEX'&&problem.model&&problem.field)return {ok:true,action:'database',snapshot:engine.applyDatabase({type:'field.index',model:problem.model,name:problem.field,indexed:true},{baseRevision})};
    if(problem.fix?.kind==='visual-state.ensure'&&problem.page){
      const snap=engine.snapshot(),page=snap.model.pages.find(x=>x.name===problem.page||x.route===problem.page);if(!page)throw Object.assign(new Error('Target page not found'),{status:404,code:'FIX_PAGE_NOT_FOUND'});
      const current=(snap.model.visuals||[]).find(v=>v.page===page.name||v.route===page.route),state=String(problem.fix.state||'error'),component=state==='loading'?{id:`${slug(page.name)}_loading_state`,type:'progress',name:'LoadingState',props:{label:'Loading…',state:'loading',role:'status'}}:{id:`${slug(page.name)}_error_state`,type:'alert',name:'ErrorState',props:{text:'Something went wrong. Try again.',variant:'danger',state:'error',role:'alert'}};
      const snapshot=current?engine.applyVisual(current.name,{type:'component.add',component},{baseRevision}):engine.replaceVisual({name:`${slug(page.name)}States`,page:page.name,route:page.route,components:[component]},{baseRevision});
      return {ok:true,action:'visual',snapshot,message:`Added ${state} state to ${page.name}`};
    }
    throw Object.assign(new Error('This problem has no automatic safe fix'),{status:409,code:'FIX_NOT_AVAILABLE'});
  }
}

function mergeProblems(items){const out=[],seen=new Set();for(const p of items||[]){const key=[p.code||p.id,p.page,p.model,p.workflow,p.field].join(':');if(seen.has(key))continue;seen.add(key);out.push(p)}return out}
