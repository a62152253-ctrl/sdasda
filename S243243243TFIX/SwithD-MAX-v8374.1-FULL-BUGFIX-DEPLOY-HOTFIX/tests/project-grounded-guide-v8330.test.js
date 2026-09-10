export const testMeta=Object.freeze({id:'project-grounded-guide-v8330',area:'knowledge-guide-helper',version:'8330.0.0'});
import assert from 'node:assert/strict';
import {helperState,explainProblem} from '../src/knowledge/helper.js';
import {projectRelevantGoals} from '../src/knowledge/guide.js';

export function testProjectGroundedGuideV8330(){
 const source=`app ClientPortal {\n  page "/login" Login { view { heading "Login" level 1 } }\n  page "/user/dashboard" Dashboard {\n    view {\n      command "user current"\n      heading "Dashboard" level 1\n    }\n  }\n}\n`;
 const problem={category:'Security Problem',severity:'error',code:'AUTH_PUBLIC_USER',message:'Dashboard reads authenticated identity but its route is public.',page:'Dashboard',line:3,column:3,knowledge:'auth.policy.authorize',fix:{kind:'insert-command',page:'Dashboard',command:'auth require',safe:true}};
 const model={revision:12,pages:[{name:'Login',route:'/login',commands:[]},{name:'Dashboard',route:'/user/dashboard',commands:[{command:'user current',args:[]}]}],models:[],functions:[],workflows:[],visuals:[],databases:[],capabilities:['auth'],problems:[problem]};
 const ex=explainProblem(problem,{revision:12,source,model});
 assert.equal(ex.inYourCode.location.line,3);
 assert.ok(ex.inYourCode.snippet.some(x=>x.active&&/Dashboard/.test(x.text)));
 assert.ok(ex.fixPlan.some(x=>/auth require/i.test(x.detail)));
 assert.match(ex.why,/exact page|current route|authenticated/i);
 const helper=helperState({revision:12,source,model},{selectedProblem:'AUTH_PUBLIC_USER'});
 assert.equal(helper.focus.problem.code,'AUTH_PUBLIC_USER');
 assert.ok(helper.inventory.pages.some(x=>x.name==='Dashboard'));
 assert.match(helper.summary,/current project|current project/i);
 const goals=projectRelevantGoals(model,{limit:8});
 assert.ok(goals.some(x=>x.goal==='authentication'));
 assert.ok(goals.some(x=>x.goal==='dashboard'));
 assert.equal(goals.some(x=>x.goal==='booking'),false,'Guide must not advertise unrelated generic features');
}
