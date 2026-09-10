import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/terminal-service.js',area:'cli',role:'terminal-service',version:'3200.0.0'});
import fs from 'node:fs';
import path from 'node:path';
import {Compiler} from '../compiler/compiler.js';
import {SourceFile} from '../core/source.js';
import {ExtensionHost} from '../extensions/host.js';
import {catalog,installExtension,uninstallExtension,listInstalled,setExtensionEnabled,extensionInfo} from '../extensions/manager.js';
import {doctorInfo} from './commands/doctor.js';
import {projectFiles,resolveSourceFile} from './project.js';
import {LANGUAGE_CATALOG,LANGUAGE_CATEGORIES,searchLanguage,commandInfo} from '../language/catalog.js';
import {formatSwith} from '../language/format.js';
import {STARTER_SOURCE,insertIntoApp,scaffold,generateFeature} from '../language/scaffold.js';
import {DevRuntime} from '../runtime/dev-runtime.js';
import {runSourceTests} from '../runtime/test-runner.js';
import {executePlatformCommand,isPlatformRoot,platformCommandCount} from './platform-commands.js';
import {ProgramSyncEngine} from '../program/sync-engine.js';
import {knowledgeGraph,knowledgeSearchSections,guideForGoal,recommendedGoals,helperState} from '../knowledge/index.js';
import {PlatformService} from '../platform/services.js';
import {RepositoryService} from '../platform/repository-service.js';
import {SWITH_VERSION} from '../core/version.js';
import {languageSnapshot} from '../language/service.js';

const HELP=[
  'Swith Terminal · integrated project shell',
  '',
  'Project',
  '  swith doctor                  Diagnose toolchain/project',
  '  swith check                   Compile + diagnostics',
  '  swith build [--out dist]      Build all targets',
  '  swith format                  Format current editor buffer',
  '  swith stats                   Project/language statistics',
  '  swith graph                   Architecture graph',
  '  swith targets                 Build/runtime targets',
  '  swith optimize                Static optimization analysis',
  '  swith security                Security baseline scan',
  '  swith test                    Execute source test blocks + expect assertions',
  '  swith program status|history  Canonical Code/Workflow/Visual model',
  '  swith workflow list|validate  Inspect real Workflow program',
  '  swith visual list|validate    Inspect Visual program',
  '  swith knowledge search <q>    Search unified Knowledge Graph',
  '  swith guide <goal>            Project-aware App Guide',
  '  swith helper                  Context-aware project helper',
  '  swith repo info|status         Native Swith Repository',
  '  swith branch list|create|switch|rename|delete|compare',
  '  swith commit <message>         Semantic Code/Workflow/Visual/DB commit',
  '  swith history · swith diff     Native semantic history/diff',
  '  swith cr list|create|view|approve|merge',
  '  swith issue list|create|close  Repository work items',
  '  swith pipeline list|run        Real Build/Test/Security pipeline',
  '  swith release list|create      Releases from verified commits',
  '  swith package list|publish     Native Swith package registry',
  '  swith routes                  List routes',
  '  swith models                  List database models/tables',
  '  swith symbols                 List top-level symbols',
  '  swith files                   List project files',
  '',
  'Generate',
  '  swith new page <Name>',
  '  swith new component <Name>',
  '  swith new model <Name>',
  '  swith new server <Name>',
  '  swith new worker|queue|socket|schedule|api|role|service <Name>',
  '  swith generate login|register|dashboard|auth|mobile|saas',
  '  swith generate search|chat|marketplace|upload|offline|security',
  '  swith generate team|support|booking|invoice|analytics|billing',
  '  swith generate crud <Model>',
  '  swith starter                 Restore rich starter source',
  '',
  'Language',
  '  swith commands [query]        Search language catalog',
  '  swith categories              List command categories',
  '  swith explain <command>       Inline language documentation',
  '  swith find <query>            Search Swith standard library',
  '',
  'Extensions',
  '  swith install <extension>',
  '  swith uninstall <extension>',
  '  swith extensions',
  '  swith catalog',
  '  swith extension <name>',
  '  swith enable|disable <extension>',
  '',
  'Utility',
  '  swith pwd · swith version · clear',
  '',
  'Generator commands edit the current Studio buffer and remain unsaved until Ctrl+S.'
];

export function splitCommandLine(input){
  const out=[];let cur='',quote=null,escape=false;
  for(const ch of String(input||'').trim()){
    if(escape){cur+=ch;escape=false;continue}
    if(ch==='\\'){escape=true;continue}
    if(quote){if(ch===quote)quote=null;else cur+=ch;continue}
    if(ch==='"'||ch==="'"){quote=ch;continue}
    if(/\s/.test(ch)){if(cur){out.push(cur);cur=''}}else cur+=ch
  }
  if(cur)out.push(cur);return out;
}
function parse(tokens){const opts={},pos=[];for(let i=0;i<tokens.length;i++){const t=tokens[i];if(t.startsWith('--')){const k=t.slice(2),n=tokens[i+1];opts[k]=n&&!n.startsWith('--')?tokens[++i]:true}else pos.push(t)}return {pos,opts}}
function diagLines(diags){return (diags||[]).map(d=>`${String(d.level||'error').toUpperCase()} ${d.code||''} ${d.message||String(d)}`.replace(/\s+/g,' ').trim())}
function compileBuffer({projectRoot,file,source}){const sourceFile=file||resolveSourceFile(null,{project:projectRoot});const text=source??fs.readFileSync(sourceFile,'utf8');const compiler=new Compiler({projectRoot});const result=compiler.compile(new SourceFile(sourceFile,text));return {compiler,result,sourceFile,text}}
function captureConsole(fn){const lines=[],old={log:console.log,error:console.error,warn:console.warn};console.log=(...x)=>lines.push(x.map(formatValue).join(' '));console.error=(...x)=>lines.push(x.map(formatValue).join(' '));console.warn=(...x)=>lines.push(x.map(formatValue).join(' '));try{const code=fn();return {code:code??0,lines}}finally{Object.assign(console,old)}}
function formatValue(x){if(typeof x==='string')return x;try{return JSON.stringify(x,null,2)}catch{return String(x)}}
function closest(name,items){return [...items].map(x=>({x,d:distance(name,x)})).sort((a,b)=>a.d-b.d).slice(0,3).filter(x=>x.d<=Math.max(3,Math.floor(name.length/2))).map(x=>x.x)}
function distance(a,b){a=String(a);b=String(b);const m=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=0;i<=a.length;i++)m[i][0]=i;for(let j=0;j<=b.length;j++)m[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return m[a.length][b.length]}
function flattenIR(nodes,out=[]){for(const n of nodes||[]){out.push(n);flattenIR(n.body,out)}return out}
function databaseDataNodes(ir){const out=[];const walk=(nodes,inDatabase=false)=>{for(const n of nodes||[]){const inside=inDatabase||n.op==='database';if(inside&&(n.op==='model'||n.op==='table'))out.push(n);walk(n.body,inside)}};walk(ir?.body||[]);return out}
function symbolLines(ir){return flattenIR(ir.body).filter(n=>['app','page','database','table','model','function'].includes(n.op)).map(n=>`${n.op.padEnd(10)} ${n.name||n.route||'(anonymous)'}`)}
function applyGenerated(result,current,snippet,label){if(!snippet)throw new Error(`Unknown generator '${label}'`);result.source=insertIntoApp(current,snippet);result.editorChanged=true;result.refresh=true;result.lines=[`✓ Generated ${label}`,`  Added ${snippet.split('\n').length} lines to the current editor buffer.`,`  Press Ctrl+S to persist.`];return result}

export async function executeTerminalCommand(line,{projectRoot,file=null,source=null,platform=null,repositories=null,session=null}={}){
  const original=String(line||'').trim();if(!original)return {ok:true,code:0,lines:[]};
  let tokens=splitCommandLine(original);if(['swith','switch','nova'].includes(tokens[0]?.toLowerCase()))tokens=tokens.slice(1);
  const {pos,opts}=parse(tokens),command=(pos.shift()||'help').toLowerCase(),arg=pos[0]||null;
  const current=typeof source==='string'?source:fs.readFileSync(file||resolveSourceFile(null,{project:projectRoot}),'utf8');
  const result={ok:true,code:0,lines:[],refresh:false,editorChanged:false,command:original};
  const withRepo=async fn=>{let owned=null,pf=platform,rs=repositories;try{if(!pf){owned=pf=new PlatformService(projectRoot)}if(!rs)rs=new RepositoryService(pf);const repo=rs.forProject(null,{workspaceId:session?.workspace_id||null,userId:session?.user_id||null});return await fn(rs,repo,pf)}finally{owned?.close?.()}};
  try{
    if(command==='help'||command==='?'){result.lines=HELP;return result}
    if(command==='clear'||command==='cls')return {...result,clear:true};
    if(command==='pwd'){result.lines=[projectRoot];return result}
    if(command==='version'||command==='--version'||command==='-v'){const lang=languageSnapshot(null,{includeCatalog:false});result.lines=[`Swith 2.0 Platform v${SWITH_VERSION.split('.')[0]} DEVELOPER PLATFORM`,`Node ${process.version}`,`Language core: ${lang.corePrimitiveCount} primitives · ${lang.capabilityFamilies.familyCount} capability families`,`Compatibility/stdlib catalog: ${lang.catalog.entryCount} discoverable entries`,`Terminal compatibility surface: ${platformCommandCount()} operations`];return result}
    if(command==='repo'||command==='repository')return withRepo(async(rs,repo)=>{const sub=(pos.shift()||'info').toLowerCase();if(['info','status','show'].includes(sub)){const o=rs.overview(repo.id);result.lines=[`SWITH REPOSITORY ${repo.repo_uid}`,`${repo.name} · ${repo.visibility}`,`Branch: ${repo.current_branch} (default ${repo.default_branch})`,`Head: ${o.head?.commit_hash?.slice(0,10)||'(no commits)'}`,`Change Requests: ${o.changeRequests.filter(x=>x.status!=='merged'&&x.status!=='closed').length}`,`Open issues: ${o.issues.filter(x=>x.status==='open').length}`,`Pipeline: ${o.pipeline?.status||'not run'}`,`Security: ${o.security.ok?'ready':'blocked'}`];return result}if(sub==='init'||sub==='create'){result.lines=[`✓ Repository ${repo.repo_uid} ready`,`Default branch: ${repo.default_branch}`];return result}throw new Error(`Usage: swith repo info|status|init`)})
    if(command==='status')return withRepo(async(rs,repo)=>{const o=rs.overview(repo.id),head=o.head;result.lines=[`On branch ${repo.current_branch}`,head?`HEAD ${head.commit_hash.slice(0,10)} ${head.message}`:'No commits yet',`Program revision: ${rs.snapshot(repo.id).revision}`,`Security: ${o.security.ok?'PASS':'BLOCKED'}`,`Pipeline: ${o.pipeline?.status||'not run'}`];return result})
    if(command==='branch')return withRepo(async(rs,repo)=>{const sub=(pos.shift()||'list').toLowerCase();if(sub==='list'){result.lines=rs.branches(repo.id).map(x=>`${x.current?'*':' '} ${x.name}${x.protected?' [protected]':''} ${x.head_commit_hash?x.head_commit_hash.slice(0,10):'(empty)'}`);return result}if(sub==='create'){const name=pos.shift();if(!name)throw new Error('Usage: swith branch create <name> [--from branch]');const b=rs.createBranch(repo.id,name,{from:opts.from,userId:session?.user_id});result.lines=[`✓ Created ${b.name} from ${opts.from||repo.current_branch}`];return result}if(['switch','checkout'].includes(sub)){const name=pos.shift();if(!name)throw new Error('Usage: swith branch switch <name>');const x=rs.checkout(repo.id,name);result.refresh=true;result.lines=[`✓ Switched to ${x.current_branch}`,x.branch.head_commit_hash?`Restored ${x.branch.head_commit_hash.slice(0,10)}`:'Branch has no snapshot yet'];return result}if(sub==='rename'){const name=pos.shift(),next=pos.shift();if(!name||!next)throw new Error('Usage: swith branch rename <name> <new-name>');const b=rs.renameBranch(repo.id,name,next,{userId:session?.user_id});result.lines=[`✓ Renamed ${name} → ${b.name}`];return result}if(sub==='delete'){const name=pos.shift();if(!name)throw new Error('Usage: swith branch delete <name> [--force]');const x=rs.deleteBranch(repo.id,name,{userId:session?.user_id,force:opts.force===true});result.lines=[`✓ Deleted ${x.name}`];return result}if(sub==='compare'){const from=pos.shift(),to=pos.shift();if(!from||!to)throw new Error('Usage: swith branch compare <from> <to>');const x=rs.compareBranches(repo.id,from,to),d=x.semantic;result.lines=[`${from} → ${to}`,`Code: ${d.code.changed?'changed':'unchanged'}`,`Workflow Δ ${d.workflows.count}`,`Visual Δ ${d.visuals.count}`,`Database Δ ${d.database.count}`];return result}if(sub==='protect'){const name=pos.shift()||repo.current_branch,b=rs.setBranchRules(repo.id,name,{protected:true,requiredChangeRequest:opts.cr!==false,requiredApprovals:Number(opts.approvals)||1,requiredPipeline:opts.pipeline!==false,blockForcePush:true,preventDeletion:true},session?.user_id);result.lines=[`✓ Protected ${b.name}`,`Approvals: ${b.rules.requiredApprovals||0}`,`Pipeline required: ${Boolean(b.rules.requiredPipeline)}`];return result}throw new Error('Usage: swith branch list|create|switch|rename|delete|compare|protect')})
    if(command==='commit')return withRepo(async(rs,repo)=>{const message=pos.join(' ').trim();if(!message)throw new Error('Usage: swith commit <message>');const c=rs.commit(repo.id,message,{userId:session?.user_id});result.lines=[`✓ ${c.commit_hash.slice(0,10)} ${c.message}`,`Code: ${c.semanticDiff.code.changed?'changed':'unchanged'}`,`Workflow: +${c.semanticDiff.workflows.added.length} -${c.semanticDiff.workflows.removed.length} ~${c.semanticDiff.workflows.changed.length}`,`Visual: +${c.semanticDiff.visuals.added.length} -${c.semanticDiff.visuals.removed.length} ~${c.semanticDiff.visuals.changed.length}`,`Database: +${c.semanticDiff.database.added.length} -${c.semanticDiff.database.removed.length} ~${c.semanticDiff.database.changed.length}`];return result})
    if(command==='history')return withRepo(async(rs,repo)=>{const rows=rs.history(repo.id,{branch:opts.branch,limit:Number(opts.limit)||30});result.lines=rows.length?rows.map(x=>`${x.commit_hash.slice(0,10)} ${x.branch_name.padEnd(18)} ${x.message}`):['(no native Swith commits)'];return result})
    if(command==='diff')return withRepo(async(rs,repo)=>{const d=rs.diff(repo.id,{from:opts.from,to:opts.to});result.lines=[`Semantic diff ${d.from?.slice(0,10)||'∅'} → ${d.to?.slice(0,10)||'working'}`,`Code: ${d.semantic.code.changed?'changed':'unchanged'}`,`Pages: +${d.semantic.pages.added.length} -${d.semantic.pages.removed.length} ~${d.semantic.pages.changed.length}`,`Workflow: +${d.semantic.workflows.added.length} -${d.semantic.workflows.removed.length} ~${d.semantic.workflows.changed.length}`,`Visual: +${d.semantic.visuals.added.length} -${d.semantic.visuals.removed.length} ~${d.semantic.visuals.changed.length}`,`Database: +${d.semantic.database.added.length} -${d.semantic.database.removed.length} ~${d.semantic.database.changed.length}`];return result})
    if(command==='cr')return withRepo(async(rs,repo)=>{const sub=(pos.shift()||'list').toLowerCase();if(sub==='list'){const xs=rs.changeRequests(repo.id);result.lines=xs.length?xs.map(x=>`#${x.number} ${x.status.toUpperCase().padEnd(18)} ${x.source_branch} → ${x.target_branch} · ${x.title}`):['(no Change Requests)'];return result}if(sub==='create'){const sourceBranch=opts.source||pos.shift()||repo.current_branch,targetBranch=opts.target||repo.default_branch,title=opts.title||pos.join(' ')||`Merge ${sourceBranch} into ${targetBranch}`,x=rs.createChangeRequest(repo.id,{title,description:opts.description||'',sourceBranch,targetBranch,userId:session?.user_id});result.lines=[`✓ Change Request #${x.number}`,`${x.source_branch} → ${x.target_branch}`,`Required approvals: ${x.required_approvals}`];return result}const number=Number(pos.shift());if(!number)throw new Error(`Usage: swith cr ${sub} <number>`);if(sub==='view'){const x=rs.getChangeRequest(repo.id,number);if(!x)throw new Error(`Change Request #${number} not found`);result.lines=[`CR #${x.number} · ${x.status}`,x.title,`${x.source_branch} → ${x.target_branch}`,`Approvals ${x.approvals}/${x.required_approvals}`,`Pipeline ${x.pipeline?.status||'not run'}`,`Ready ${x.ready?'yes':'no'}`];return result}if(sub==='approve'){const x=rs.review(repo.id,number,{userId:session?.user_id,state:'approved',body:opts.body||''});result.lines=[`✓ Approved CR #${number}`,`Approvals ${x.approvals}/${x.required_approvals}`];return result}if(sub==='request-changes'){rs.review(repo.id,number,{userId:session?.user_id,state:'changes_requested',body:pos.join(' ')||opts.body||'Changes requested'});result.lines=[`✓ Changes requested on CR #${number}`];return result}if(sub==='merge'){const x=rs.merge(repo.id,number,{userId:session?.user_id,strategy:opts.strategy||'merge'});result.refresh=true;result.lines=[`✓ Merged CR #${number}`,`Commit ${x.commit.commit_hash.slice(0,10)}`];return result}throw new Error('Usage: swith cr list|create|view|approve|request-changes|merge')})
    if(command==='issue')return withRepo(async(rs,repo)=>{const sub=(pos.shift()||'list').toLowerCase();if(sub==='list'){const xs=rs.issues(repo.id,{status:opts.status});result.lines=xs.length?xs.map(x=>`#${x.number} ${x.status.padEnd(7)} ${x.priority.padEnd(8)} [${x.type}] ${x.title}`):['(no issues)'];return result}if(sub==='create'){const title=pos.join(' ')||opts.title;if(!title)throw new Error('Usage: swith issue create <title>');const x=rs.createIssue(repo.id,{title,body:opts.body||'',type:opts.type||'task',priority:opts.priority||'normal',userId:session?.user_id});result.lines=[`✓ Issue #${x.number} created`,x.title];return result}if(['close','reopen'].includes(sub)){const n=Number(pos.shift());const x=rs.updateIssue(repo.id,n,{status:sub==='close'?'closed':'open'});result.lines=[`✓ Issue #${x.number} ${x.status}`];return result}throw new Error('Usage: swith issue list|create|close|reopen')})
    if(command==='pipeline')return withRepo(async(rs,repo)=>{const sub=(pos.shift()||'list').toLowerCase();if(sub==='list'){const xs=rs.pipelines(repo.id);result.lines=xs.length?xs.map(x=>`#${x.id} ${x.status.padEnd(8)} ${x.branch_name} ${x.commit_hash?.slice(0,10)||'(working)'}`):['(no pipeline runs)'];return result}if(sub==='run'){const x=await rs.runPipeline(repo.id,{branch:opts.branch||repo.current_branch,userId:session?.user_id});result.ok=x.status==='success';result.code=result.ok?0:1;result.lines=[`${result.ok?'✓':'✗'} Pipeline #${x.id} ${x.status}`,...x.jobs.map(j=>`${j.status==='success'?'✓':'✗'} ${j.name} · ${j.durationMs}ms`)];return result}throw new Error('Usage: swith pipeline list|run')})
    if(command==='release')return withRepo(async(rs,repo)=>{const sub=(pos.shift()||'list').toLowerCase();if(sub==='list'){const xs=rs.releases(repo.id);result.lines=xs.length?xs.map(x=>`${x.version.padEnd(12)} ${x.status.padEnd(9)} ${x.commit_hash.slice(0,10)} ${x.title}`):['(no releases)'];return result}if(['create','publish'].includes(sub)){const version=pos.shift()||opts.version;if(!version)throw new Error(`Usage: swith release ${sub} <version>`);const x=rs.createRelease(repo.id,{version,title:opts.title,changelog:opts.changelog||'',userId:session?.user_id,publish:sub==='publish'});result.lines=[`✓ Release ${x.version} ${x.status}`,`Commit ${x.commit_hash.slice(0,10)}`,`Checksum ${x.checksum.slice(0,12)}…`];return result}throw new Error('Usage: swith release list|create|publish')})
    if(command==='package')return withRepo(async(rs,repo)=>{const sub=(pos.shift()||'list').toLowerCase();if(sub==='list'){const xs=rs.packages(repo.id);result.lines=xs.length?xs.map(x=>`${x.name}@${x.version} [${x.package_type}]`):['(no native packages)'];return result}if(sub==='publish'){const name=pos.shift(),version=pos.shift();if(!name||!version)throw new Error('Usage: swith package publish <name> <version>');const x=rs.publishPackage(repo.id,{name,version,type:opts.type||'swith',manifest:{description:opts.description||'',entry:opts.entry||'app.swith'},userId:session?.user_id});result.lines=[`✓ Published ${x.name}@${x.version}`,`Checksum ${x.checksum.slice(0,12)}…`];return result}throw new Error('Usage: swith package list|publish')})
    if(command==='program'){
      const engine=new ProgramSyncEngine(projectRoot),sub=(pos.shift()||'status').toLowerCase(),snap=engine.snapshot();
      if(sub==='history'){result.lines=[`Program history · revision ${snap.revision}`,...engine.history().slice(0,50).map(x=>`r${x.revision} ${x.source} ${x.at} ${String(x.hash||'').slice(0,10)}`)];return result}
      result.lines=[`SWITH PROGRAM · revision ${snap.revision}`,`Hash: ${snap.hash}`,`Pages: ${snap.model.pages.length}`,`Models: ${snap.model.models.length}`,`Workflows: ${snap.model.workflows.length}`,`Visuals: ${snap.model.visuals.length}`,`Problems: ${snap.model.problems.length}`,`Health: ${snap.model.health}/100`];return result
    }
    if(command==='workflow'&&['list','validate','show'].includes(String(pos[0]||'list').toLowerCase())){
      const engine=new ProgramSyncEngine(projectRoot),sub=(pos.shift()||'list').toLowerCase(),snap=engine.snapshot(),items=snap.model.workflows;
      if(sub==='show'){const name=pos.join(' '),x=items.find(w=>w.name===name);if(!x)throw new Error(`Workflow '${name}' not found`);result.lines=[JSON.stringify(x,null,2)];return result}
      if(sub==='validate'){const problems=snap.model.problems.filter(x=>x.source==='workflow'||x.category==='Broken Flow');result.ok=!problems.some(x=>x.severity==='error');result.code=result.ok?0:1;result.lines=[`Workflow validation · ${items.length} flow(s)`,...(problems.length?problems.map(x=>`${x.severity.toUpperCase()} ${x.code||''} ${x.message}`):['✓ All workflows structurally valid'])];return result}
      result.lines=items.length?items.map(w=>`${w.name.padEnd(24)} ${w.nodes.length} nodes · ${w.edges.length} edges`):['(no workflows)'];return result
    }
    if(command==='visual'){
      const engine=new ProgramSyncEngine(projectRoot),sub=(pos.shift()||'list').toLowerCase(),snap=engine.snapshot(),items=snap.model.visuals;
      if(sub==='show'){const name=pos.join(' '),x=items.find(v=>v.name===name);if(!x)throw new Error(`Visual '${name}' not found`);result.lines=[JSON.stringify(x,null,2)];return result}
      if(sub==='validate'){const problems=snap.model.problems.filter(x=>x.source==='visual');result.ok=!problems.some(x=>x.severity==='error');result.code=result.ok?0:1;result.lines=[`Visual validation · ${items.length} view(s)`,...(problems.length?problems.map(x=>`${x.severity.toUpperCase()} ${x.code||''} ${x.message}`):['✓ All visual trees valid'])];return result}
      result.lines=items.length?items.map(v=>`${v.name.padEnd(24)} ${v.page||'-'} · ${v.route||'-'} · ${(v.root||[]).length} root component(s)`):['(no visuals)'];return result
    }
    if(command==='knowledge'){
      const sub=(pos.shift()||'stats').toLowerCase();if(sub==='stats'){const st=knowledgeGraph.stats();result.lines=[`Swith Knowledge Graph`,...Object.entries(st).map(([k,v])=>`${k}: ${Array.isArray(v)?v.length:v}`)];return result}if(sub==='show'){const label=pos.join(' '),x=knowledgeGraph.entry(label);if(!x)throw new Error(`Knowledge entry '${label}' not found`);result.lines=[JSON.stringify(x,null,2)];return result}const q=(sub==='search'?pos: [sub,...pos]).join(' '),x=knowledgeSearchSections(q,{limit:20});result.lines=[`Knowledge search · ${q}`,...Object.entries(x).filter(([,v])=>Array.isArray(v)).flatMap(([k,v])=>v.slice(0,8).map(i=>`${k.toUpperCase().padEnd(12)} ${i.entry?.label||i.label||i.title||''} ${i.entry?.detail||i.detail||''}`))];return result
    }
    if(command==='guide'){
      const snap=new ProgramSyncEngine(projectRoot).snapshot(),goal=(pos.shift()||'authentication').toLowerCase(),g=guideForGoal(snap.model,goal);result.lines=[`APP GUIDE · ${g.title}`,`Progress ${g.progress.done}/${g.progress.total} · ${g.progress.percent}%`,...g.steps.map(x=>`${x.complete?'✓':'○'} ${x.indexHuman}. ${x.title}`),...(g.next?[`NEXT: ${g.next.title}`]:['✓ Goal complete']),`Recommended next goals: ${recommendedGoals(snap.model).map(x=>x.goal).join(', ')}`];return result
    }
    if(command==='helper'){
      const snap=new ProgramSyncEngine(projectRoot).snapshot(),h=helperState(snap.model,{query:pos.join(' ')});result.lines=['SWITH HELPER',`Health: ${h.project.health}/100 · ${h.project.problems} problem(s)`,...(h.focus?[`${h.focus.problem.category}: ${h.focus.problem.message}`,`Recommended: ${h.focus.proposal.title}`]:['✓ No project problem currently needs attention']),...(h.search||[]).slice(0,8).map(x=>`KNOWLEDGE ${x.label} — ${x.detail}`)];return result
    }
    if(isPlatformRoot(command)){const r=await executePlatformCommand(command,pos,opts,projectRoot);return {...result,...r,ok:r.ok!==false,code:r.code||0}}
    if(command==='files'||command==='ls'){result.lines=projectFiles(projectRoot).map(x=>`  ${x}`);if(!result.lines.length)result.lines=['(no project files)'];return result}
    if(command==='doctor'){
      const d=doctorInfo(file,{project:projectRoot});result.ok=d.ok;result.code=d.ok?0:1;result.lines=[`Swith Doctor · ${d.ok?'HEALTHY':'ISSUES FOUND'}`,...d.checks.map(x=>`${x.ok?'✓':'✗'} ${x.name}: ${x.detail}`),`Extensions: ${d.installed.length?d.installed.map(x=>`${x.name}@${x.version}`).join(', '):'none'}`];return result
    }
    if(command==='commands'||command==='language'){
      const query=pos.join(' '),matches=searchLanguage(query).slice(0,80),lang=languageSnapshot(null,{includeCatalog:false});result.lines=[`Swith Language · ${lang.corePrimitiveCount} core primitives · ${lang.capabilityFamilies.familyCount} capability families · catalog search${query?` · query: ${query}`:''}`,...matches.map(x=>`${x.label.padEnd(28)} ${x.category.padEnd(18)} ${x.detail}`)];if(matches.length===80)result.lines.push('… refine the query to see more');return result
    }
    if(command==='categories'){result.lines=LANGUAGE_CATEGORIES.map(c=>`${c.padEnd(20)} ${LANGUAGE_CATALOG.filter(x=>x.category===c).length} catalog entries`);return result}
    if(command==='explain'||command==='find'){
      const query=pos.join(' ').trim();if(!query)throw new Error(`Usage: swith ${command} <command or query>`);
      const exact=commandInfo(query),matches=exact?[exact]:searchLanguage(query).slice(0,24);if(!matches.length){result.ok=false;result.code=1;result.lines=[`No Swith API entries match '${query}'.`];return result}
      result.lines=matches.flatMap(x=>[`${x.label}  [${x.category}]`, `  ${x.detail}`, `  ${String(x.snippet||x.label).split('\n')[0]}`]);return result
    }
    if(command==='catalog'){
      const installed=new Set(listInstalled(projectRoot).map(x=>x.name));result.lines=catalog().map(x=>`${installed.has(x.name)?'●':'○'} ${x.name.padEnd(14)} ${x.version.padEnd(8)} ${x.description||''}`);return result
    }
    if(command==='extensions'||command==='list-extensions'){
      const xs=listInstalled(projectRoot);result.lines=xs.length?xs.map(x=>`${x.enabled===false?'○':'●'} ${x.name}@${x.version} ${x.enabled===false?'disabled':'enabled'}`):['(none installed)'];return result
    }
    if(command==='install'){
      if(!arg)throw new Error('Usage: swith install <extension>');const r=installExtension(arg,projectRoot,{from:opts.from||null});result.lines=[`✓ Installed ${r.manifest.name}@${r.manifest.version}`,`  ${r.manifest.description||''}`,`  Hot-loaded on next compile. Core rebuild: not required.`];result.refresh=true;return result
    }
    if(command==='uninstall'||command==='remove'){
      if(!arg)throw new Error('Usage: swith uninstall <extension>');const ok=uninstallExtension(arg,projectRoot);result.ok=ok;result.code=ok?0:1;result.lines=[ok?`✓ Uninstalled ${arg}`:`Extension '${arg}' is not installed`];result.refresh=true;return result
    }
    if(command==='enable'||command==='disable'){
      if(!arg)throw new Error(`Usage: swith ${command} <extension>`);const x=setExtensionEnabled(arg,projectRoot,command==='enable');result.lines=[`✓ ${x.name} ${command==='enable'?'enabled':'disabled'}`];result.refresh=true;return result
    }
    if(command==='extension'){
      if(!arg)throw new Error('Usage: swith extension <name>');const x=extensionInfo(arg,projectRoot);if(!x)throw new Error(`Unknown extension '${arg}'`);const clean={...x};delete clean._dir;result.lines=[JSON.stringify(clean,null,2)];return result
    }
    if(command==='starter'||command==='reset-starter'){result.source=STARTER_SOURCE;result.editorChanged=true;result.refresh=true;result.lines=['✓ Swith v2000 starter loaded into editor.','  Press Ctrl+S to save it.'];return result}
    if(command==='format'||command==='fmt'){result.source=formatSwith(current);result.editorChanged=result.source!==current;result.refresh=true;result.lines=[result.editorChanged?'✓ Formatted current editor buffer':'✓ Already formatted'];return result}
    if(command==='new'){
      const kind=(pos.shift()||'').toLowerCase(),name=pos.join(' ')||null;const snippet=scaffold(kind,name);return applyGenerated(result,current,snippet,`${kind} ${name||''}`.trim())
    }
    if(command==='generate'||command==='gen'){
      const feature=(pos.shift()||'').toLowerCase(),featureArg=pos.join(' ')||null;const snippet=generateFeature(feature,featureArg);return applyGenerated(result,current,snippet,`${feature}${featureArg?` ${featureArg}`:''}`)
    }
    if(command==='security'&&String(pos[0]||'').toLowerCase()==='repo')return withRepo(async(rs,repo)=>{const x=rs.security(repo.id);result.ok=x.ok;result.code=x.ok?0:1;result.lines=[`Swith Repository Security · ${x.ok?'READY':'BLOCKED'}`,`Push protection: ${x.pushProtection?'on':'off'}`,...(x.findings.length?x.findings.map(f=>`${f.severity.toUpperCase().padEnd(8)} ${f.code} ${f.message}`):['✓ No source secret findings']),`Dependencies: ${x.dependency.status} · ${x.dependency.message}`];return result});
    if(['routes','models','symbols','stats','graph','targets','optimize','security','test'].includes(command)){
      const {result:r}=compileBuffer({projectRoot,file,source:current}),nodes=flattenIR(r.ir.body);
      if(command==='routes'){const routes=nodes.filter(n=>n.op==='page').map(n=>`${n.route.padEnd(24)} ${n.head?.[2]||''}`);result.lines=routes.length?routes:['(no routes)'];return result}
      if(command==='models'){const models=databaseDataNodes(r.ir).map(n=>`${n.op.padEnd(8)} ${n.name}`);result.lines=models.length?models:['(no NovaLite models/tables)'];return result}
      if(command==='symbols'){result.lines=symbolLines(r.ir);return result}
      if(command==='graph'){
        const pages=nodes.filter(n=>n.op==='page'),funcs=nodes.filter(n=>n.op==='function'),dbs=nodes.filter(n=>n.op==='database'),models=databaseDataNodes(r.ir);
        result.lines=['SWITH ARCHITECTURE GRAPH',...dbs.map(d=>`  DATABASE  ${d.name}`),...models.map(m=>`    └─ ${m.op.toUpperCase()} ${m.name}`),...funcs.map(f=>`  ${f.server?'SERVER':'SHARED'} FUNCTION ${f.name}`),...pages.map(p=>`  PAGE      ${p.route}`),`  TARGETS   web · server · novalite · mobile · desktop · infra`];return result
      }
      if(command==='targets'){
        const host=new ExtensionHost(projectRoot).load();result.lines=['Core targets: web, server, database, mobile, desktop, infra',`Extension targets: ${[...host.registry.buildTargets.keys()].join(', ')||'(none)'}`,`Runtime capabilities: ${[...host.registry.runtimeCapabilities.keys()].join(', ')||'(none)'}`];return result
      }
      if(command==='optimize'){
        const suggestions=[];const allCount=(current.match(/\.all\(\)/g)||[]).length,unbounded=(current.match(/\.where\([^\n]+\)(?![^\n]*(?:take|limit|paginate))/g)||[]).length;
        if(allCount)suggestions.push(`${allCount} .all() call(s): prefer take()/paginate() on growing datasets.`);if(unbounded)suggestions.push(`${unbounded} potentially unbounded where() query(s): add take/limit/paginate.`);if(current.length>120000)suggestions.push('Large entry source: consider modules to improve incremental compilation.');if(!/index\b/.test(current)&&nodes.some(n=>n.op==='model'))suggestions.push('No explicit secondary indexes detected; profile common filters before production.');
        result.lines=['Swith Optimizer',`IR nodes: ${nodes.length}`,`Source bytes: ${Buffer.byteLength(current)}`,`Suggestions: ${suggestions.length}`,...(suggestions.length?suggestions.map((x,i)=>`  ${i+1}. ${x}`):['  ✓ No obvious static optimization issues.'])];return result
      }
      if(command==='security'){
        const findings=[];if(/(?:api[_-]?key|secret|password)\s*=\s*["'][^"']{8,}["']/i.test(current))findings.push(['HIGH','Possible hardcoded secret/password literal.']);if(/server function[^{]+\{(?:(?!require auth)[\s\S])*?\}/m.test(current))findings.push(['MED','At least one server function may lack `require auth`; verify guest endpoints intentionally.']);if(/http:\/\//i.test(current))findings.push(['MED','Plain HTTP endpoint found; production should normally use HTTPS.']);if(/MainDB\.[A-Za-z0-9_]+\.all\(\)/.test(current))findings.push(['LOW','Unbounded database .all() may enable resource exhaustion at scale.']);
        const score=Math.max(0,100-findings.reduce((n,[sev])=>n+(sev==='HIGH'?30:sev==='MED'?15:5),0));result.ok=!findings.some(x=>x[0]==='HIGH');result.code=result.ok?0:1;result.lines=[`Swith Security · score ${score}/100`,...(findings.length?findings.map(([sev,msg])=>`${sev.padEnd(5)} ${msg}`):['✓ No baseline findings in source scan.']),'Note: this is a static baseline scan, not a penetration test.'];return result
      }
      if(command==='test'){
        const errors=r.diagnostics.filter(x=>(x.level||'error')==='error');if(errors.length){result.ok=false;result.code=1;result.lines=[...diagLines(r.diagnostics),'✗ Tests cannot run until compilation succeeds.'];return result}
        const testFile=path.join(projectRoot,'.swith','test.sqlite');fs.rmSync(testFile,{force:true});const runtime=await new DevRuntime(r.ir,{projectRoot,dbFile:testFile}).start();try{const ctx=runtime.context(null),run=await runSourceTests(r.ir,{ctx,roots:{...ctx}});result.ok=run.ok;result.code=run.ok?0:1;result.lines=[`Swith Tests · ${run.passed}/${run.total} passed`,...run.results.map(x=>`${x.ok?'✓':'✗'} ${x.name} · ${x.durationMs.toFixed(2)}ms${x.error?` · ${x.error}`:''}`)];return result}finally{await runtime.close();fs.rmSync(testFile,{force:true})}
      }
      const errors=r.diagnostics.filter(x=>(x.level||'error')==='error').length;result.lines=[`Lines: ${current.split('\n').length}`,`Bytes: ${Buffer.byteLength(current)}`,`IR nodes: ${nodes.length}`,`Routes: ${nodes.filter(n=>n.op==='page').length}`,`Server functions: ${nodes.filter(n=>n.op==='function'&&n.server).length}`,`Models/tables: ${databaseDataNodes(r.ir).length}`,`Diagnostics: ${errors} errors / ${r.diagnostics.length-errors} warnings`,`Extensions: ${r.extensions.extensions.length}`,`Compatibility catalog: ${LANGUAGE_CATALOG.length} entries (not a language-size KPI)`];return result
    }
    if(command==='check'||command==='compile'||command==='run'){
      const {result:r}=compileBuffer({projectRoot,file,source:current});const errors=r.diagnostics.filter(x=>(x.level||'error')==='error'),warnings=r.diagnostics.length-errors.length;result.ok=!errors.length;result.code=errors.length?1:0;result.lines=[...diagLines(r.diagnostics),`${command==='run'?'Run/compile':'Swith check'}: ${errors.length} error(s), ${warnings} warning(s), ${r.extensions.extensions.length} extension(s)`];if(!r.diagnostics.length)result.lines.unshift('✓ No diagnostics');result.refresh=true;return result
    }
    if(command==='build'){
      const {compiler,result:r}=compileBuffer({projectRoot,file,source:current});const errors=r.diagnostics.filter(x=>(x.level||'error')==='error');if(errors.length){result.ok=false;result.code=1;result.lines=[...diagLines(r.diagnostics),'Build aborted because diagnostics contain errors.'];return result}const out=path.resolve(projectRoot,String(opts.out||'dist'));const m=compiler.build(r,out);result.lines=[`✓ Build complete`,`Targets: ${m.targets.join(', ')}`,`Extensions: ${m.extensions.map(x=>x.name).join(', ')||'(none)'}`,`Files: ${m.files.length+3}`,`Output: ${out}`];return result
    }
    if(command==='clean'){
      const out=path.resolve(projectRoot,String(opts.out||'dist'));if(out===path.resolve(projectRoot))throw new Error('Refusing to clean project root');fs.rmSync(out,{recursive:true,force:true});result.lines=[`✓ Cleaned ${out}`];return result
    }
    const host=new ExtensionHost(projectRoot).load(),ext=host.registry.terminalCommands.get(command);
    if(ext){const c=captureConsole(()=>ext.handler({args:pos,opts,projectRoot,host}));result.code=c.code;result.ok=c.code===0;result.lines=c.lines.length?c.lines:[`${command}: done`];return result}
    const builtins=['help','doctor','repo','repository','status','branch','commit','history','diff','cr','issue','pipeline','release','package','program','workflow','visual','knowledge','guide','helper','check','run','build','clean','format','stats','routes','models','symbols','graph','targets','optimize','security','test','commands','categories','explain','find','new','generate','starter','install','uninstall','extensions','extension','enable','disable','catalog','files','pwd','version'];const candidates=[...builtins,...host.registry.terminalCommands.keys()];const suggestions=closest(command,candidates);throw new Error(`Unknown Swith command '${command}'.${suggestions.length?` Did you mean: ${suggestions.join(', ')}?`:''}`)
  }catch(error){return {...result,ok:false,code:1,lines:[`✗ ${error?.message||String(error)}`]}}
}
