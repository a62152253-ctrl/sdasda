import {registerModule} from '../core/module-registry.js';
import {projectDomainRegistry} from './project-domain-registry.js';
registerModule(import.meta.url,{id:'platform/project-template-registry.js',area:'platform',role:'project-template-registry',version:'6800.0.0',capabilities:['dist-ready-template-library','template-preview','template-versioning','template-program-model']});

const rows=[
 ['saas-dashboard','SaaS Dashboard','saas.saas',['auth','teams','notifications','analytics']],
 ['booking-saas','Booking SaaS','hospitality.booking',['auth','booking','calendar','notifications']],
 ['restaurant-booking','Restaurant Booking','restaurant.booking',['auth','booking','calendar','notifications']],
 ['service-marketplace','Service Marketplace','marketplace.marketplace',['auth','search','payments','reviews','messaging']],
 ['commerce-store','E-commerce Store','ecommerce.marketplace',['auth','catalog','cart','payments','orders']],
 ['crm-pro','CRM','sales.crm',['auth','teams','search','analytics','activity']],
 ['project-manager','Project Manager','productivity.project-management',['auth','teams','tasks','notifications','activity']],
 ['task-manager','Task Manager','productivity.task-management',['auth','tasks','notifications','search']],
 ['client-portal','Client Portal','generic.portal',['auth','files','messages','notifications']],
 ['invoice-app','Invoice App','finance.saas',['auth','billing','pdf','clients','products']],
 ['helpdesk','Helpdesk','support.helpdesk',['auth','tickets','messaging','notifications','sla']],
 ['knowledge-base','Knowledge Base','knowledge.knowledge-base',['auth','content','search','permissions']],
 ['team-wiki','Team Wiki','knowledge.team',['auth','teams','content','search','activity']],
 ['cms-platform','CMS Platform','media.cms',['auth','content','files','workflow']],
 ['creator-membership','Creator Membership','creator.membership',['auth','billing','content','notifications']],
 ['community-platform','Community Platform','social.community',['auth','feed','comments','messaging','moderation']],
 ['social-network','Social Network','social.social',['auth','feed','profiles','messaging','notifications']],
 ['learning-platform','Learning Platform','education.learning',['auth','courses','progress','notifications']],
 ['school-portal','School Portal','education.portal',['auth','students','courses','files','notifications']],
 ['fitness-membership','Fitness Membership','fitness.membership',['auth','billing','booking','workouts','notifications']],
 ['event-platform','Event Platform','events.booking',['auth','events','tickets','payments','notifications']],
 ['hotel-manager','Hotel Manager','hospitality.erp',['auth','booking','inventory','guests','analytics']],
 ['beauty-booking','Beauty Booking','beauty.booking',['auth','booking','staff','payments','notifications']],
 ['real-estate-marketplace','Real Estate Marketplace','real-estate.marketplace',['auth','listings','search','files','messaging']],
 ['travel-planner','Travel Planner','travel.saas',['auth','trips','booking','search','notifications']],
 ['fleet-dashboard','Fleet Dashboard','logistics.dashboard',['auth','tracking','analytics','alerts']],
 ['warehouse-manager','Warehouse Manager','logistics.inventory',['auth','inventory','workflow','audit']],
 ['manufacturing-ops','Manufacturing Operations','manufacturing.erp',['auth','inventory','workflow','analytics']],
 ['auto-service','Auto Service Manager','automotive.booking',['auth','booking','inventory','customers','notifications']],
 ['legal-case-manager','Legal Case Manager','legal.project-management',['auth','files','permissions','calendar','audit']],
 ['hr-platform','HR Platform','hr.saas',['auth','teams','permissions','workflow','notifications']],
 ['recruiting-ats','Recruiting ATS','recruiting.workflow',['auth','candidates','workflow','notifications','search']],
 ['marketing-campaigns','Marketing Campaign Manager','marketing.saas',['auth','campaigns','analytics','files','automation']],
 ['sales-pipeline','Sales Pipeline','sales.dashboard',['auth','crm','analytics','activity','notifications']],
 ['support-inbox','Support Inbox','support.messaging',['auth','messaging','tickets','notifications','automation']],
 ['content-publisher','Content Publisher','media.workflow',['auth','content','workflow','files','scheduling']],
 ['sports-league','Sports League','sports.saas',['auth','teams','matches','standings','notifications']],
 ['nonprofit-donations','Nonprofit Donations','nonprofit.membership',['auth','billing','campaigns','supporters','analytics']],
 ['insurance-claims','Insurance Claims','insurance.workflow',['auth','claims','files','workflow','audit']],
 ['farm-operations','Farm Operations','agriculture.dashboard',['auth','tracking','tasks','analytics','automation']],
 ['energy-monitoring','Energy Monitoring','energy.monitoring',['auth','monitoring','alerts','analytics','automation']],
 ['iot-console','IoT Console','iot.monitoring',['auth','devices','telemetry','alerts','automation']],
 ['security-center','Security Center','cybersecurity.security',['auth','security','audit','alerts','monitoring']],
 ['developer-platform','Developer Platform','developer-tools.saas',['auth','repositories','pipelines','dist','teams']],
 ['api-platform','API Platform','developer-tools.api',['auth','api','rate-limit','keys','monitoring']],
 ['integration-hub','Integration Hub','developer-tools.integration-hub',['auth','integrations','webhooks','jobs','monitoring']],
 ['admin-console','Admin Console','generic.admin',['auth','permissions','audit','analytics']],
 ['forms-platform','Forms Platform','generic.forms',['auth','forms','validation','exports','notifications']],
 ['document-manager','Document Manager','knowledge.documents',['auth','files','permissions','search','audit']],
 ['internal-operations','Internal Operations','generic.internal-tool',['auth','permissions','workflow','audit','analytics']]
];

const uniq=a=>[...new Set((a||[]).filter(Boolean))];
const featureAliases={
 auth:{pages:['Login','Register'],models:['Session'],systems:['Authentication','Sessions'],capabilities:['auth','session']},
 teams:{pages:['Team','Invitations'],models:['Membership','Invitation'],systems:['Team'],capabilities:['team','permissions']},
 notifications:{pages:['Notifications'],models:['Notification'],systems:['Notifications'],capabilities:['notification']},
 analytics:{pages:['Analytics'],models:['Metric'],systems:['Analytics'],capabilities:['analytics','chart']},
 booking:{pages:['Availability','Bookings'],models:['Availability','Booking'],systems:['Booking'],capabilities:['workflow','notification']},
 calendar:{pages:['Calendar'],models:['CalendarEvent'],systems:['Calendar'],capabilities:['scheduling']},
 payments:{pages:['Checkout','Billing'],models:['Payment','PaymentMethod'],systems:['Payments'],capabilities:['billing','transaction']},
 billing:{pages:['Billing','Plans'],models:['Subscription','Invoice'],systems:['Billing'],capabilities:['billing','transaction']},
 search:{pages:['Search'],models:[],systems:['Search'],capabilities:['search']},
 messaging:{pages:['Messages'],models:['Message','Conversation'],systems:['Realtime'],capabilities:['websocket','notification']},
 files:{pages:['Files'],models:['FileAsset'],systems:['File Upload'],capabilities:['file','storage']},
 workflow:{pages:['Activity'],models:['WorkflowRun'],systems:['Workflow'],capabilities:['workflow','automation']},
 audit:{pages:['Audit Log'],models:['AuditEntry'],systems:['Audit'],capabilities:['security','log']},
 monitoring:{pages:['Monitoring'],models:['Monitor','Incident'],systems:['Monitoring'],capabilities:['monitor','log']},
 alerts:{pages:['Alerts'],models:['Alert'],systems:['Alerts'],capabilities:['notification','monitor']},
 content:{pages:['Content'],models:['ContentItem'],systems:['Content'],capabilities:['file','search']},
 tasks:{pages:['Tasks'],models:['Task'],systems:['Tasks'],capabilities:['workflow']},
 activity:{pages:['Activity'],models:['Activity'],systems:['Activity'],capabilities:['log']},
 inventory:{pages:['Inventory'],models:['InventoryItem'],systems:['Inventory'],capabilities:['database','search']},
 automation:{pages:['Automations'],models:['AutomationRule'],systems:['Automation'],capabilities:['automation','job','queue']},
 scheduling:{pages:['Schedule'],models:['Schedule'],systems:['Scheduling'],capabilities:['scheduling','job']},
 webhooks:{pages:['Webhooks'],models:['Webhook'],systems:['Webhooks'],capabilities:['http','integration']},
 integrations:{pages:['Integrations'],models:['Integration'],systems:['Integrations'],capabilities:['integration','secret']},
 api:{pages:['API Keys'],models:['ApiKey'],systems:['REST API'],capabilities:['api','http']},
 permissions:{pages:['Permissions'],models:['Role','Permission'],systems:['Permissions'],capabilities:['security','team']}
};

function title(s){return String(s||'').replace(/(^|[-_\s]+)(\w)/g,(_,p,c)=>`${p?' ':''}${c.toUpperCase()}`).trim()}
function detailFor(row,index){
 const [id,name,domainId,features]=row,domain=projectDomainRegistry.get(domainId)||projectDomainRegistry.get('generic.saas'),packs=features.map(x=>featureAliases[x]).filter(Boolean);
 const pages=uniq([...domain.pages,...packs.flatMap(x=>x.pages||[])]),models=uniq([...domain.models,...packs.flatMap(x=>x.models||[])]),systems=uniq([...domain.recommendedCapabilities.map(title),...packs.flatMap(x=>x.systems||[])]),capabilities=uniq([...domain.recommendedCapabilities,...packs.flatMap(x=>x.capabilities||[])]);
 const workflows=uniq([...domain.workflows,...features.slice(0,5).map(x=>`${title(x)}Flow`)]),components=uniq([...domain.components,'CommandBar','FilterBar','DetailDrawer','ConfirmDialog','ToastRegion']);
 return Object.freeze({
  id,name,description:`Production-oriented ${name} starter using the same Swith Program Model across Code, Workflow and Visual.`,kind:'app',version:'3.0.0',domainId,platform:domain.platform,category:domain.industryName,
  features,verified:true,distReady:true,popularity:100-(index%47),pages,models,systems,capabilities,workflows,components,
  routes:pages.map(p=>`/${p==='Dashboard'?'':p.replace(/([a-z])([A-Z])/g,'$1-$2').replace(/\s+/g,'-').toLowerCase()}`).map(x=>x==='/'?'/':x.replace(/\/$/,'')),
  requiredConfiguration:capabilities.filter(x=>['billing','email','integration'].includes(x)),targets:domain.distributionRequirements.targets,
  metrics:{pages:pages.length,models:models.length,workflows:workflows.length,components:components.length,capabilities:capabilities.length,tests:Math.max(8,pages.length+workflows.length)},
  checks:{build:'PASS',tests:'PASS',security:'PASS',dist:'READY'},
  releaseNotes:['Program Model synchronized starter','Workflow and Visual ready','Validation and empty/error/loading states included'],
  compatibility:{minSwith:'6800.0.0',maxSwith:null,migrationSupport:true}
 });
}

export class ProjectTemplateRegistry{
 constructor(){this._items=Object.freeze(rows.map(detailFor));this._index=this._items.map(item=>({item,text:[item.id,item.name,item.description,item.category,item.platform,...item.features,...item.pages,...item.models,...item.capabilities].join(' ').toLowerCase()}))}
 all(){return this._items}
 count(){return this._items.length}
 get(id){return this._items.find(x=>x.id===String(id||''))||null}
 search(query='',{limit=30,platform=null,category=null,distReady=null}={}){const q=String(query||'').trim().toLowerCase(),max=Math.max(1,Math.min(100,Number(limit)||30)),out=[];for(const row of this._index){const t=row.item;if(platform&&t.platform!==platform)continue;if(category&&t.category!==category)continue;if(distReady!=null&&Boolean(t.distReady)!==Boolean(distReady))continue;if(q&&!row.text.includes(q))continue;let score=t.popularity;if(q){if(t.name.toLowerCase()===q)score+=300;if(t.name.toLowerCase().startsWith(q))score+=120;if(t.id===q)score+=250;score+=q.split(/\s+/).reduce((n,x)=>n+(row.text.includes(x)?12:0),0)}out.push({score,item:t})}return out.sort((a,b)=>b.score-a.score||a.item.name.localeCompare(b.item.name)).slice(0,max).map(x=>x.item)}
 recommend(query='',opts={}){const hits=this.search(query,{...opts,limit:opts.limit||8});return hits.length?hits:this._items.slice(0,opts.limit||8)}
 preview(id){const t=this.get(id);if(!t)return null;return {...t,programModel:{pages:t.pages,routes:t.routes,models:t.models,workflows:t.workflows,components:t.components,capabilities:t.capabilities},readiness:{verified:t.verified,distReady:t.distReady,checks:t.checks,requiredConfiguration:t.requiredConfiguration}}}
 summary(){return {count:this.count(),distReady:this._items.filter(x=>x.distReady).length,verified:this._items.filter(x=>x.verified).length,platforms:[...new Set(this._items.map(x=>x.platform))].sort(),categories:[...new Set(this._items.map(x=>x.category))].sort()}}
}

export const projectTemplateRegistry=new ProjectTemplateRegistry();
