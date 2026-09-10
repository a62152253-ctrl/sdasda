import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'knowledge/helper.js',area:'knowledge',role:'swith-helper',version:'8330.0.0'});
import {searchKnowledge} from './search.js';
import {guideForGoal,recommendedGoals,projectStage} from './guide.js';
import {helperAutopilot} from './automation.js';
import {contextIntelligence} from './context-engine.js';
import {suggestBuildIntents} from './guide-planner.js';
import {projectAutopilot} from './autopilot.js';
import {capabilityForProblem,capabilityRecommendations} from './capability-provider.js';

function proposal(problem){
 if(problem.fix?.kind==='insert-command'||problem.fix?.type==='source.insert')return {kind:'source-fix',title:`Add ${problem.fix.command||problem.fix.text}`,description:`Insert the missing protection into ${problem.fix.page}`,patch:problem.fix,safe:true};
 if(problem.category==='Broken Flow')return {kind:'workflow-review',title:'Repair workflow path',description:problem.message,patch:{code:problem.code,workflow:problem.workflow,edge:problem.edge,node:problem.node},safe:false};
 if(problem.code==='DB_FOREIGN_KEY_INDEX')return {kind:'source-fix',title:`Index ${problem.model}.${problem.field}`,description:'Add an index to a relation-like field before data volume grows.',patch:{kind:'model-index',model:problem.model,field:problem.field},safe:true};
 if(problem.fix)return {kind:'source-fix',title:'Apply project-specific repair',description:problem.message,patch:problem.fix,safe:Boolean(problem.fix.safe)};
 return {kind:'explain',title:`Review ${problem.category}`,description:problem.message,patch:null,safe:false};
}

function contextDigest(model){
 const categories={};for(const p of model.problems||[])categories[p.category]=(categories[p.category]||0)+1;
 const score=typeof model.health==='number'?model.health:model.health?.score??100;
 return {stage:projectStage(model),revision:model.revision,health:{score,status:score>=90?'healthy':score>=70?'attention':'unhealthy'},pages:model.pages.length,models:model.models.length,functions:model.functions.length,workflows:model.workflows.length,visuals:model.visuals.length,categories,capabilities:model.capabilities?.length||0};
}

function lineInfoFromOffset(source,offset){
 const safe=Math.max(0,Math.min(String(source||'').length,Number(offset)||0)),before=String(source||'').slice(0,safe),line=before.split('\n').length,column=safe-(before.lastIndexOf('\n')+1)+1;
 return {line,column};
}
function sourceLine(source,line){return String(source||'').split(/\r?\n/)[Math.max(0,(Number(line)||1)-1)]||''}
function problemLocation(problem,source){
 const start=problem.range?.start||problem.span?.start||problem.location?.start||{};
 let line=Number(problem.line||start.line||0),column=Number(problem.column||start.column||0);
 if(!line&&Number.isFinite(problem.offset)){const x=lineInfoFromOffset(source,problem.offset);line=x.line;column=x.column}
 return {file:problem.file||problem.location?.file||problem.sourceFile||'app.swith',line:line||null,column:column||null};
}
function nearbySource(source,line,radius=2){
 if(!line)return [];
 const rows=String(source||'').split(/\r?\n/),from=Math.max(1,line-radius),to=Math.min(rows.length,line+radius),out=[];
 for(let n=from;n<=to;n++)out.push({line:n,text:rows[n-1]||'',active:n===line});
 return out;
}
function entityEvidence(problem,model){
 const out=[];
 if(problem.page){const p=(model.pages||[]).find(x=>x.name===problem.page||x.route===problem.page);if(p)out.push({kind:'page',label:`Page ${p.name}`,detail:p.route||'route unknown'})}
 if(problem.model){const m=(model.models||[]).find(x=>x.name===problem.model);if(m)out.push({kind:'model',label:`Model ${m.name}`,detail:`${(m.fields||m.columns||[]).length} fields`})}
 if(problem.workflow){const w=(model.workflows||[]).find(x=>x.name===problem.workflow);if(w)out.push({kind:'workflow',label:`Workflow ${w.name}`,detail:`${(w.nodes||[]).length} nodes · ${(w.edges||[]).length} edges`})}
 if(problem.field)out.push({kind:'field',label:`Field ${problem.field}`,detail:problem.model?`inside ${problem.model}`:'detected in project'});
 return out;
}
function projectInventory(model){
 return {
  pages:(model.pages||[]).map(x=>({name:x.name,route:x.route,protected:(x.commands||[]).some(c=>/auth\s+require|require\s+auth/i.test(`${c.command||''} ${(c.args||[]).join(' ')}`))})),
  models:(model.models||[]).map(x=>({name:x.name,fields:(x.fields||x.columns||[]).map(f=>f.name)})),
  workflows:(model.workflows||[]).map(x=>({name:x.name,nodes:(x.nodes||[]).length,edges:(x.edges||[]).length})),
  visuals:(model.visuals||[]).map(x=>x.name||x.page||x.route).filter(Boolean),
  functions:(model.functions||[]).map(x=>x.name),
  capabilities:(model.capabilities||[]).slice(0,40)
 };
}
function fixSteps(problem,loc,proposalData){
 const target=loc.line?`${loc.file}:${loc.line}${loc.column?`:${loc.column}`:''}`:loc.file;
 const steps=[{title:'Open exact project target',detail:target}];
 if(problem.fix?.kind==='insert-command')steps.push({title:'Insert the missing command',detail:`Add ${problem.fix.command} inside ${problem.fix.page||'the affected block'}.`});
 else if(problem.code==='DB_FOREIGN_KEY_INDEX')steps.push({title:'Change the detected model',detail:`Add an index to ${problem.model}.${problem.field}; do not touch unrelated models.`});
 else if(problem.category==='Broken Flow')steps.push({title:'Repair only the affected path',detail:`Inspect ${problem.workflow||'the detected workflow'} and reconnect/configure the broken node or edge.`});
 else if(problem.fix)steps.push({title:'Apply the analyzer candidate',detail:'Use the exact candidate patch produced for this diagnostic, not a generic template.'});
 else steps.push({title:'Edit the affected construct',detail:proposalData.description||problem.message});
 steps.push({title:'Re-run the same analysis snapshot',detail:`Verify that ${problem.code||'the finding'} disappears and no new compiler/semantic issue is introduced.`});
 return steps;
}
function why(problem){
 if(problem.code==='AUTH_PUBLIC_USER')return 'This exact page reads authenticated user/session state, but the current route does not contain the required auth guard.';
 if(problem.code?.startsWith('FLOW_'))return 'The current Workflow graph contains a missing, ambiguous, unreachable or terminal path. This refers to the workflow that exists in this project, not a generic workflow rule.';
 if(problem.code==='DB_FOREIGN_KEY_INDEX')return `The detected field ${problem.model||''}.${problem.field||''} is relation-like and is currently missing an index in this project.`;
 if(problem.code==='ENV_MISSING')return 'The current project references configuration that is absent from the selected environment.';
 if(problem.code?.startsWith('STYLE_'))return 'The analyzer found this styling pattern in the current Swith source and matched it against the styling syntax supported by this workspace.';
 if(problem.code?.startsWith('SWITH0'))return 'The compiler reached this exact source location and could not build a valid syntax tree from the current code.';
 return 'This finding comes from the current project snapshot: source, Program Model, Workflow/Visual state and configuration are correlated before Swith explains it.';
}
function risk(problem){
 if(problem.category==='Security Problem')return 'This exact project path can expose authenticated data or allow access without the intended guard.';
 if(problem.category==='Performance Problem')return 'The detected query/model pattern can become slower as this project gains data.';
 if(problem.category==='Broken Flow')return 'A user can hit a dead end or fail to reach the destination represented by the current workflow.';
 if(problem.category==='Missing Dependency')return 'The current run/build/DIST can fail when this missing dependency is required.';
 if(problem.category==='Syntax Error')return 'The affected source cannot compile until this exact syntax defect is removed.';
 return 'The current code can behave differently from the architecture Swith inferred from this project.';
}
export function explainProblem(problem,snapshotOrModel=null){
 if(!problem)return null;
 const snapshot=snapshotOrModel?.model?snapshotOrModel:{model:snapshotOrModel||{},source:''},model=snapshot.model||{},source=snapshot.source||'',loc=problemLocation(problem,source),entities=entityEvidence(problem,model),proposalData=proposal(problem),snippet=nearbySource(source,loc.line,2),caps=capabilityForProblem(problem,{model,limit:6});
 return {
  title:problem.category,what:problem.message,why:why(problem),whatCanBreak:risk(problem),recommended:proposalData,knowledgeQuery:problem.knowledge||problem.code,confidence:problem.source==='compiler'?.99:problem.category==='Security Problem'?.95:.88,
  inYourCode:{location:loc,entities,snippet,currentLine:loc.line?sourceLine(source,loc.line):'',sourceRevision:model.revision??snapshot.revision??0},
  fixPlan:fixSteps(problem,loc,proposalData),
  usableHere:caps.map(c=>({name:c.name,summary:c.summary||'',runnable:c.support?.runnable!==false,level:c.support?.level||c.implementation?.class||c.risk||'unknown'}))
 };
}

export function helperState(snapshotOrModel,{selectedProblem=null,query='',runtime=null,distribution=null}={}){
 const snapshot=snapshotOrModel?.model?snapshotOrModel:{model:snapshotOrModel,revision:snapshotOrModel?.revision??0,source:''},model=snapshot.model||{},context=contextIntelligence.analyze(snapshot,{runtime,distribution}),problems=[...context.problems].sort((a,b)=>b.priority-a.priority),problem=selectedProblem?problems.find(x=>x.code===selectedProblem||x.id===selectedProblem):problems[0]||null,legacy=helperAutopilot(model),autopilot=projectAutopilot.plan(snapshot,{runtime,distribution}),intents=suggestBuildIntents(model,{limit:12}),inventory=projectInventory(model);
 const relevantGoals=recommendedGoals(model);
 return {
  project:{...contextDigest(model),contextScore:context.score,contextStatus:context.status},inventory,
  focus:problem?{problem,proposal:proposal(problem),explanation:explainProblem(problem,snapshot),knowledge:searchKnowledge(problem.knowledge||problem.message,{limit:6}).map(x=>x.entry),capabilities:capabilityForProblem(problem,{model,limit:6}),guide:problem.category==='Security Problem'?guideForGoal(model,'authentication'):problem.category==='Broken Flow'?guideForGoal(model,'dashboard'):null,actions:problem.actions||[]}:null,
  search:query?searchKnowledge(query,{limit:20}).map(x=>x.entry):[],capabilitySearch:query?capabilityRecommendations({query,model,limit:12,preferSafe:true}):[],recommendedGoals:relevantGoals,suggestedIntents:intents.filter(x=>relevantGoals.some(g=>String(x.intent).includes(g.goal))||x.progress.done>0).slice(0,8),autopilot:autopilot.actions,autopilotSummary:autopilot.summary,legacyAutopilot:legacy,context,
  summary:problem?`Swith is focused on ${problem.code||problem.category} in your current project. It will explain the detected code first, then only the fixes/capabilities relevant to that target.`:autopilot.actions.length?`Swith found ${autopilot.actions.length} project-specific actions from what is actually present in Code, Workflow, Visual, Data and Runtime.`:'No actionable project gap is currently known.'
 };
}
