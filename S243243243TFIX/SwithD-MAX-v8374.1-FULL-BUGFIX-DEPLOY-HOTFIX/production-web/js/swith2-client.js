import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/swith2-client.js',{area:'ide',capabilities:['program-sync','program-graph-projections','program-impact-analysis','program-path-analysis','program-graph-diagnostics','workflow','visual','knowledge','collaboration','capability-runtime','capability-composition','project-template-library','project-feature-resolution'],version:'7800.0.0'});
import {api} from './api.js';

const jsonHeaders={'content-type':'application/json'};
const enc=v=>encodeURIComponent(String(v??''));
const body=v=>JSON.stringify(v??{});
const req=(url,method='GET',payload,options={})=>api(url,{...options,method,headers:{...(payload===undefined?{}:jsonHeaders),...(options.headers||{})},body:payload===undefined?undefined:body(payload)});
export class Swith2Client{
  constructor(){this.project=null;this.revision=null;this.snapshot=null}
  setProject(ref){this.project=ref||null;return this}
  q(url){return `${url}${url.includes('?')?'&':'?'}${this.project?`project=${enc(this.project)}`:''}`.replace(/[?&]$/,'')}
  async program(){const x=await req(this.q('/__swith/v2/program'));this.revision=x.revision;this.snapshot=x;return x}
  async programGraph(projection='program'){return req(this.q(`/__swith/v2/program/graph?projection=${enc(projection||'program')}`))}
  async programImpact(ref,{direction='in',types=[],depth=6}={}){return req(this.q(`/__swith/v2/program/impact?ref=${enc(ref)}&direction=${enc(direction)}&types=${enc((types||[]).join(','))}&depth=${Number(depth)||6}`))}
  async programPath(from,to,{types=[],depth=12}={}){return req(this.q(`/__swith/v2/program/path?from=${enc(from)}&to=${enc(to)}&types=${enc((types||[]).join(','))}&depth=${Number(depth)||12}`))}
  async programDiagnostics(){return req(this.q('/__swith/v2/program/diagnostics'))}
  async updateCode(source){const x=await req('/__swith/v2/program/code','PUT',{project:this.project,source,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async workflows(){return req(this.q('/__swith/v2/workflows'))}
  async replaceWorkflow(workflow){const x=await req('/__swith/v2/workflows','POST',{project:this.project,workflow,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async workflow(name,operation){const x=await req(`/__swith/v2/workflow/${enc(name)}`,'PATCH',{project:this.project,operation,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async workflowIntelligence(name,{from='',to='',event='success',intent=''}={}){return req(this.q(`/__swith/v2/workflow/${enc(name)}/intelligence?from=${enc(from)}&to=${enc(to)}&event=${enc(event)}&intent=${enc(intent)}`))}
  async magicConnect(name,{from,to,event='success',intent='',planId='recommended'}={}){const x=await req(`/__swith/v2/workflow/${enc(name)}/magic-connect`,'POST',{project:this.project,from,to,event,intent,planId,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async testWorkflow(name,data={}){return req(`/__swith/v2/workflow/${enc(name)}/test`,'POST',{project:this.project,...data})}
  async autoLayoutWorkflow(name,options={}){const x=await req(`/__swith/v2/workflow/${enc(name)}/auto-layout`,'POST',{project:this.project,options,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async removeWorkflow(name){const x=await req(`/__swith/v2/workflow/${enc(name)}`,'DELETE',{project:this.project,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async smartComponentModels(){return req(this.q('/__swith/v2/smart-components/models'))}
  async smartComponentPlan(spec){return req('/__swith/v2/smart-components/plan','POST',{project:this.project,spec})}
  async applySmartComponent(spec){const x=await req('/__swith/v2/smart-components/apply','POST',{project:this.project,spec,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async visuals(){return req(this.q('/__swith/v2/visuals'))}
  async replaceVisual(visual){const x=await req('/__swith/v2/visuals','POST',{project:this.project,visual,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async visual(name,operation){const x=await req(`/__swith/v2/visual/${enc(name)}`,'PATCH',{project:this.project,operation,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async removeVisual(name){const x=await req(`/__swith/v2/visual/${enc(name)}`,'DELETE',{project:this.project,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async database(){return req(this.q('/__swith/v2/database/schema'))}
  async databasePatch(operation){const x=await req('/__swith/v2/database/schema','PATCH',{project:this.project,operation,baseRevision:this.revision});this.revision=x.revision;this.snapshot=x;return x}
  async guide(goal='authentication'){return req(this.q(`/__swith/v2/guide?goal=${enc(goal)}`))}
  async guideCatalog(){return req('/__swith/v2/guide/catalog')}
  async guideAction(goal,step){const x=await req('/__swith/v2/guide/action','POST',{project:this.project,goal,step,baseRevision:this.revision});if(x.snapshot){this.revision=x.snapshot.revision;this.snapshot=x.snapshot}return x}
  async context(){return req(this.q('/__swith/v2/context'))}
  async codeIntelligence(request={},options={}){if(request?.target)return req('/__swith/v2/code-intelligence','POST',{project:this.project,target:request.target,source:String(request.source??'')},options);const {file='app.swith',line=1,column=1,symbol='',text=''}=request||{};return req(this.q(`/__swith/v2/code-intelligence?file=${enc(file)}&line=${Number(line)||1}&column=${Number(column)||1}&symbol=${enc(symbol)}&text=${enc(text)}`),'GET',undefined,options)}
  async helper({problem='',q=''}={}){return req(this.q(`/__swith/v2/helper?problem=${enc(problem)}&q=${enc(q)}`))}
  async helperFixPlan(code){return req('/__swith/v2/helper/fix-plan','POST',{project:this.project,code,baseRevision:this.revision})}
  async helperAction(action){const x=await req('/__swith/v2/helper/action','POST',{project:this.project,...action,baseRevision:this.revision});if(x.snapshot){this.revision=x.snapshot.revision;this.snapshot=x.snapshot}return x}
  async knowledgeSearch(q,limit=40){return req(`/__swith/v2/knowledge/search?q=${enc(q)}&limit=${limit}`)}
  async knowledgeEntry(label){return req(`/__swith/v2/knowledge/entry/${enc(label)}`)}
  async members(){return req(this.q(`/__swith/v2/projects/${enc(this.project)}/members`).replace(`?project=${enc(this.project)}`,''))}
  async invitations(){return req(`/__swith/v2/projects/${enc(this.project)}/invitations`)}
  async invite(email,role='developer'){return req(`/__swith/v2/projects/${enc(this.project)}/invite`,'POST',{email,role})}
  async revokeInvitation(id){return req(`/__swith/v2/projects/${enc(this.project)}/invitations/${enc(id)}/revoke`,'POST',{})}
  async setMemberRole(id,role){return req(`/__swith/v2/projects/${enc(this.project)}/members/${enc(id)}`,'PATCH',{role})}
  async removeMember(id){return req(`/__swith/v2/projects/${enc(this.project)}/members/${enc(id)}`,'DELETE',{})}
  async messages(limit=100){return req(`/__swith/v2/projects/${enc(this.project)}/messages?limit=${limit}`)}
  async sendMessage(message){return req(`/__swith/v2/projects/${enc(this.project)}/messages`,'POST',message)}
  async editMessage(id,body){return req(`/__swith/v2/projects/${enc(this.project)}/messages/${enc(id)}`,'PATCH',{body})}
  async deleteMessage(id){return req(`/__swith/v2/projects/${enc(this.project)}/messages/${enc(id)}`,'DELETE',{})}
  async presence(data={}){return req(`/__swith/v2/projects/${enc(this.project)}/presence`,'POST',data)}
  async activity(limit=100){return req(`/__swith/v2/projects/${enc(this.project)}/activity?limit=${limit}`)}
  async health(){return req(`/__swith/v2/projects/${enc(this.project)}/health`)}
  async fixHealth(code,data={}){return req(`/__swith/v2/projects/${enc(this.project)}/health/fix/${enc(code)}`,'POST',data)}

  async projectEngineCatalog(q='',{limit=40,platform=''}={}){return req(`/__swith/v2/project-engine/catalog?q=${enc(q)}&limit=${Number(limit)||40}${platform?`&platform=${enc(platform)}`:''}`)}
  async projectTemplate(id){return req(`/__swith/v2/project-engine/templates/${enc(id)}`)}
  async favoriteProjectTemplate(id,favorite=true){return req(`/__swith/v2/project-engine/templates/${enc(id)}/favorite`,'PUT',{favorite:Boolean(favorite)})}
  async resolveProjectFeatures(features=[],platform='fullstack'){return req('/__swith/v2/project-engine/resolve-features','POST',{features,platform})}
  async projectCreationRuns(limit=20){return req(`/__swith/v2/project-engine/runs?limit=${Number(limit)||20}`)}

  async capabilityStats(){return req(this.q('/__swith/v2/capabilities/stats'))}
  async capabilitySearch(q='',{limit=100,namespace='',family='',facet=''}={}){return req(this.q(`/__swith/v2/capabilities/search?q=${enc(q)}&limit=${Number(limit)||100}${namespace?`&namespace=${enc(namespace)}`:''}${family?`&family=${enc(family)}`:''}${facet?`&facet=${enc(facet)}`:''}`))}
  async capabilityComposePreflight(spec,input={}){return req('/__swith/v2/capabilities/compose/preflight','POST',{project:this.project,spec,input})}
  async executeComposedCapability(spec,input={},confirmed=false){return req('/__swith/v2/capabilities/compose/execute','POST',{project:this.project,spec,input,confirmed})}
  async capabilityEntry(name){return req(this.q(`/__swith/v2/capabilities/entry/${enc(name)}`))}
  async capabilityPreflight(name,input={}){return req('/__swith/v2/capabilities/preflight','POST',{project:this.project,name,input})}
  async executeCapability(name,input={},confirmed=false){return req('/__swith/v2/capabilities/execute','POST',{project:this.project,name,input,confirmed})}
  async capabilityHistory({name='',limit=100}={}){return req(this.q(`/__swith/v2/capabilities/history?name=${enc(name)}&limit=${Number(limit)||100}`))}
  async preferences(){return req('/__swith/v2/account/preferences')}
  async setPreferences(patch){return req('/__swith/v2/account/preferences','PATCH',patch)}
}
