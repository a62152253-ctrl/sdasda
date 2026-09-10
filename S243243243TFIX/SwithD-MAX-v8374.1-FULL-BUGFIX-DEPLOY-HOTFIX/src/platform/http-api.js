import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/http-api.js',area:'platform',role:'http-api',version:'3200.0.0'});
import {clientIp,parseCookies,sessionCookie,sessionCookieName} from './http-security.js';

const bodyJson=async(readBody,req)=>{const raw=await readBody(req);if(!raw)return {};try{return JSON.parse(raw)}catch{throw Object.assign(new Error('Invalid JSON request body'),{status:400,code:'INVALID_JSON'})}};
const ok=(json,res,data,status=200)=>json(res,data,status);

export class SaasHttpApi{
  constructor({saas,platform,integrations=null,readBody,json,limiter,authLimit=20}){Object.assign(this,{saas,platform,integrations,readBody,json,limiter,authLimit})}
  current(req){return this.saas.session(parseCookies(req)[sessionCookieName()]||null)}
  csrf(req,session){if(!session)return false;return String(req.headers['x-csrf-token']||'')===String(session.csrf_token||'')}
  guard(req,session,{roles=null,csrf=false}={}){if(!session)throw Object.assign(new Error('Authentication required'),{status:401,code:'AUTH_REQUIRED'});if(csrf&&!this.csrf(req,session))throw Object.assign(new Error('Invalid CSRF token'),{status:403,code:'CSRF_FAILED'});return roles?this.saas.requireRole(session,roles):this.saas.requireMembership(session)}
  async handle(req,res,u){
    const {pathname}=u;if(!pathname.startsWith('/__swith/saas/'))return false;const session=this.current(req),ip=clientIp(req),routeKey=`${ip}:${pathname}`;
    try{
      if(pathname==='/__swith/saas/register'&&req.method==='POST'){
        if(!this.limiter.take(routeKey,Math.min(12,this.authLimit)))throw Object.assign(new Error('Too many registration attempts'),{status:429,code:'RATE_LIMIT'});const d=await bodyJson(this.readBody,req),project=this.platform.current(),r=this.saas.register(d,{ip,userAgent:req.headers['user-agent']||null,projectId:project?.id,remember:true});res.setHeader('set-cookie',sessionCookie(req,r.session.token,2592000));return ok(this.json,res,{ok:true,user:r.user,workspace:r.workspace,csrf:r.session.csrf},201),true
      }
      if(pathname==='/__swith/saas/login'&&req.method==='POST'){
        if(!this.limiter.take(routeKey,this.authLimit))throw Object.assign(new Error('Too many login attempts'),{status:429,code:'RATE_LIMIT'});const d=await bodyJson(this.readBody,req),remember=d.remember!==false,r=this.saas.login(d,{ip,userAgent:req.headers['user-agent']||null,remember});res.setHeader('set-cookie',sessionCookie(req,r.session.token,remember?2592000:null));return ok(this.json,res,{ok:true,user:r.user,workspace:r.workspace,csrf:r.session.csrf,remember}),true
      }
      if(pathname==='/__swith/saas/logout'&&req.method==='POST'){this.guard(req,session,{csrf:true});this.saas.logout(parseCookies(req)[sessionCookieName()]);res.setHeader('set-cookie',sessionCookie(req,'',0));return ok(this.json,res,{ok:true}),true}
      if(pathname==='/__swith/saas/bootstrap'&&req.method==='GET'){if(!session)return ok(this.json,res,{authenticated:false}),true;return ok(this.json,res,{...this.saas.bootstrap(session),csrf:session.csrf_token}),true}
      if(pathname==='/__swith/saas/me'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{user:session.user,workspace:this.saas.workspace(session.workspace_id),membership:this.saas.requireMembership(session)}),true}
      if(pathname==='/__swith/saas/profile'&&req.method==='PATCH'){this.guard(req,session,{csrf:true});return ok(this.json,res,{ok:true,user:this.saas.updateProfile(session,await bodyJson(this.readBody,req))}),true}
      if(pathname==='/__swith/saas/sessions'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.saas.sessions(session.user_id),current:session.id}),true}
      if(pathname.match(/^\/__swith\/saas\/sessions\/\d+$/)&&req.method==='DELETE'){this.guard(req,session,{csrf:true});return ok(this.json,res,this.saas.revokeSession(session,pathname.split('/').pop())),true}
      if(pathname==='/__swith/saas/workspace'&&req.method==='PATCH'){this.guard(req,session,{csrf:true,roles:['owner','admin']});return ok(this.json,res,{ok:true,workspace:this.saas.updateWorkspace(session,await bodyJson(this.readBody,req))}),true}
      if(pathname==='/__swith/saas/team'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.saas.members(session.workspace_id)}),true}
      if(pathname==='/__swith/saas/team/invite'&&req.method==='POST'){this.guard(req,session,{csrf:true,roles:['owner','admin']});return ok(this.json,res,{ok:true,invite:this.saas.invite(session,await bodyJson(this.readBody,req))},201),true}
      if(pathname.match(/^\/__swith\/saas\/team\/\d+$/)&&req.method==='PATCH'){this.guard(req,session,{csrf:true,roles:['owner','admin']});const d=await bodyJson(this.readBody,req);return ok(this.json,res,{ok:true,...this.saas.setMemberRole(session,pathname.split('/').pop(),d.role)}),true}
      if(pathname==='/__swith/saas/usage'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,this.saas.usage(session)),true}
      if(pathname==='/__swith/saas/notifications'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.saas.notifications(session,{limit:u.searchParams.get('limit')||80})}),true}
      if(pathname.match(/^\/__swith\/saas\/notifications\/\d+\/read$/)&&req.method==='POST'){this.guard(req,session,{csrf:true});return ok(this.json,res,{ok:true,...this.saas.readNotification(session,pathname.split('/')[4])}),true}
      if(pathname==='/__swith/saas/integrations/catalog'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.integrations?this.integrations.catalog():[]}),true}
      if(pathname==='/__swith/saas/integrations'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.integrations?this.integrations.list(session):this.saas.integrations(session)}),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/[a-z0-9-]+\/connect$/)&&req.method==='POST'){this.guard(req,session,{csrf:true,roles:['owner','admin']});if(!this.integrations)throw Object.assign(new Error('Integration service unavailable'),{status:503,code:'INTEGRATION_SERVICE_UNAVAILABLE'});const provider=pathname.split('/')[4];return ok(this.json,res,{ok:true,integration:await this.integrations.connect(session,provider,await bodyJson(this.readBody,req))},201),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/\d+\/verify$/)&&req.method==='POST'){this.guard(req,session,{csrf:true,roles:['owner','admin']});return ok(this.json,res,{ok:true,integration:await this.integrations.verify(session,pathname.split('/')[4])}),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/\d+\/actions\/[A-Za-z0-9._-]+$/)&&req.method==='POST'){this.guard(req,session,{csrf:true});const parts=pathname.split('/'),id=parts[4],action=decodeURIComponent(parts[6]);return ok(this.json,res,await this.integrations.execute(session,id,action,await bodyJson(this.readBody,req))),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/\d+\/history$/)&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.integrations.history(session,pathname.split('/')[4],{limit:u.searchParams.get('limit')||50})}),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/\d+\/inbound$/)&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.integrations.inboundHistory(session,pathname.split('/')[4],{limit:u.searchParams.get('limit')||80})}),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/\d+\/subscriptions$/)&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.integrations.subscriptions(session,pathname.split('/')[4])}),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/\d+\/subscriptions$/)&&req.method==='PUT'){this.guard(req,session,{csrf:true,roles:['owner','admin']});const d=await bodyJson(this.readBody,req);return ok(this.json,res,{items:this.integrations.setSubscriptions(session,pathname.split('/')[4],Array.isArray(d.events)?d.events:[])}),true}
      if(pathname.match(/^\/__swith\/saas\/integrations\/\d+$/)&&req.method==='DELETE'){this.guard(req,session,{csrf:true,roles:['owner','admin']});const d=await bodyJson(this.readBody,req);return ok(this.json,res,this.integrations.disconnect(session,pathname.split('/')[4],{remove:d.remove!==false})),true}
      if(pathname==='/__swith/saas/integrations'&&req.method==='POST'){this.guard(req,session,{csrf:true,roles:['owner','admin']});throw Object.assign(new Error('Legacy integration save is disabled. Use provider connect with live verification.'),{status:410,code:'INTEGRATION_LEGACY_DISABLED'})}
      if(pathname==='/__swith/saas/api-keys'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.saas.apiKeys(session)}),true}
      if(pathname==='/__swith/saas/api-keys'&&req.method==='POST'){this.guard(req,session,{csrf:true,roles:['owner','admin']});return ok(this.json,res,{ok:true,key:this.saas.createApiKey(session,await bodyJson(this.readBody,req))},201),true}
      if(pathname.match(/^\/__swith\/saas\/api-keys\/\d+$/)&&req.method==='DELETE'){this.guard(req,session,{csrf:true,roles:['owner','admin']});return ok(this.json,res,{ok:true,...this.saas.revokeApiKey(session,pathname.split('/').pop())}),true}
      if(pathname==='/__swith/saas/onboarding'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.saas.onboarding(session)}),true}
      if(pathname.match(/^\/__swith\/saas\/onboarding\/[a-z0-9-]+$/)&&req.method==='POST'){this.guard(req,session,{csrf:true});const d=await bodyJson(this.readBody,req);return ok(this.json,res,{items:this.saas.completeOnboarding(session,pathname.split('/').pop(),d.completed!==false)}),true}
      if(pathname==='/__swith/saas/tutorial'&&req.method==='GET'){this.guard(req,session);return ok(this.json,res,{items:this.saas.tutorial(session)}),true}
      if(pathname.match(/^\/__swith\/saas\/tutorial\/[a-z0-9-]+$/)&&req.method==='POST'){this.guard(req,session,{csrf:true});const d=await bodyJson(this.readBody,req);return ok(this.json,res,{items:this.saas.setTutorialProgress(session,pathname.split('/').pop(),d.progress??100)}),true}
      if(pathname==='/__swith/saas/status'&&req.method==='GET')return ok(this.json,res,{items:this.saas.status()}),true;
      return ok(this.json,res,{ok:false,error:'SAAS_ROUTE_NOT_FOUND'},404),true
    }catch(e){return ok(this.json,res,{ok:false,error:e.code||'SAAS_ERROR',message:e.message},e.status||500),true}
  }
}
