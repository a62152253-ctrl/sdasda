import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/project-domain-registry.js',area:'platform',role:'project-domain-registry',version:'6800.0.0',capabilities:['domain-discovery-catalog','indexed-search','domain-blueprints','domain-metadata']});

const INDUSTRIES=[
 ['restaurant','Restaurant & Food',['Restaurant','MenuItem','Table','Reservation'],['Menu','Reservations','Tables','Customers'],['booking','inventory','notifications']],
 ['retail','Retail',['Store','Product','InventoryItem','Order'],['Catalog','Inventory','Orders','Customers'],['commerce','search','inventory']],
 ['healthcare','Healthcare',['Patient','Practitioner','Appointment','ClinicalNote'],['Patients','Appointments','Calendar','Records'],['booking','permissions','audit']],
 ['education','Education',['Student','Course','Enrollment','Lesson'],['Courses','Students','Lessons','Progress'],['content','search','notifications']],
 ['finance','Finance',['Account','Transaction','Budget','Statement'],['Accounts','Transactions','Budgets','Reports'],['analytics','audit','security']],
 ['real-estate','Real Estate',['Property','Listing','Agent','Inquiry'],['Listings','Properties','Agents','Inquiries'],['search','files','notifications']],
 ['travel','Travel',['Trip','Destination','Booking','Traveler'],['Trips','Destinations','Bookings','Travelers'],['booking','search','notifications']],
 ['logistics','Logistics',['Shipment','Vehicle','Route','Warehouse'],['Shipments','Fleet','Routes','Warehouses'],['tracking','automation','analytics']],
 ['construction','Construction',['Project','Site','Task','Inspection'],['Projects','Sites','Schedule','Inspections'],['files','workflow','audit']],
 ['manufacturing','Manufacturing',['Product','WorkOrder','Machine','InventoryItem'],['Production','Work Orders','Machines','Inventory'],['inventory','automation','analytics']],
 ['automotive','Automotive',['Vehicle','Customer','ServiceOrder','Part'],['Vehicles','Service','Parts','Customers'],['booking','inventory','notifications']],
 ['legal','Legal',['Client','Case','Matter','Document'],['Cases','Clients','Documents','Calendar'],['files','permissions','audit']],
 ['hr','Human Resources',['Employee','Team','LeaveRequest','Review'],['Employees','Teams','Leave','Reviews'],['teams','permissions','workflow']],
 ['recruiting','Recruiting',['Candidate','Job','Application','Interview'],['Candidates','Jobs','Applications','Interviews'],['workflow','notifications','search']],
 ['marketing','Marketing',['Campaign','Audience','Asset','Lead'],['Campaigns','Audience','Assets','Leads'],['analytics','files','automation']],
 ['sales','Sales',['Lead','Company','Contact','Opportunity'],['Pipeline','Companies','Contacts','Opportunities'],['search','analytics','notifications']],
 ['support','Customer Support',['Ticket','Customer','Conversation','SlaPolicy'],['Inbox','Tickets','Customers','SLA'],['realtime','notifications','automation']],
 ['media','Media',['Article','Asset','Author','Publication'],['Content','Assets','Authors','Publishing'],['files','content','workflow']],
 ['creator','Creator Economy',['Creator','ContentItem','Subscriber','Payout'],['Content','Audience','Memberships','Revenue'],['billing','analytics','files']],
 ['gaming','Gaming',['Player','Session','Leaderboard','Achievement'],['Players','Sessions','Leaderboards','Achievements'],['realtime','analytics','notifications']],
 ['sports','Sports',['Team','Player','Match','Standing'],['Teams','Matches','Standings','Stats'],['scheduling','analytics','notifications']],
 ['fitness','Fitness',['Member','Workout','Plan','CheckIn'],['Members','Workouts','Plans','Check-ins'],['scheduling','analytics','notifications']],
 ['events','Events',['Event','Venue','Attendee','Ticket'],['Events','Venues','Attendees','Tickets'],['booking','billing','notifications']],
 ['hospitality','Hospitality',['Property','Room','Guest','Stay'],['Properties','Rooms','Guests','Bookings'],['booking','payments','notifications']],
 ['beauty','Beauty & Wellness',['Client','Service','Appointment','StaffMember'],['Services','Calendar','Clients','Staff'],['booking','notifications','payments']],
 ['nonprofit','Nonprofit',['Supporter','Campaign','Donation','Volunteer'],['Campaigns','Supporters','Donations','Volunteers'],['billing','notifications','analytics']],
 ['government','Government',['Citizen','Request','Department','Document'],['Requests','Citizens','Departments','Documents'],['permissions','audit','files']],
 ['insurance','Insurance',['Policy','Claim','Customer','Document'],['Policies','Claims','Customers','Documents'],['workflow','files','audit']],
 ['agriculture','Agriculture',['Farm','Field','Crop','Task'],['Farms','Fields','Crops','Operations'],['tracking','analytics','automation']],
 ['energy','Energy',['Site','Meter','Reading','Alert'],['Sites','Meters','Readings','Alerts'],['analytics','monitoring','automation']],
 ['iot','IoT',['Device','Telemetry','Rule','Alert'],['Devices','Telemetry','Rules','Alerts'],['realtime','monitoring','automation']],
 ['cybersecurity','Cybersecurity',['Asset','Finding','Incident','Policy'],['Assets','Findings','Incidents','Policies'],['security','audit','monitoring']],
 ['developer-tools','Developer Tools',['Repository','Build','Release','Environment'],['Repositories','Builds','Releases','Environments'],['git','pipeline','dist']],
 ['saas','SaaS',['User','Workspace','Project','Subscription'],['Dashboard','Projects','Team','Billing'],['auth','teams','billing']],
 ['marketplace','Marketplace',['User','Listing','Order','Review'],['Browse','Listings','Orders','Messages'],['search','payments','realtime']],
 ['ecommerce','E-commerce',['User','Product','Cart','Order'],['Storefront','Catalog','Cart','Orders'],['commerce','payments','search']],
 ['social','Social & Community',['User','Post','Comment','Follow'],['Feed','Explore','Profile','Messages'],['realtime','files','notifications']],
 ['productivity','Productivity',['User','Workspace','Task','Project'],['Today','Projects','Tasks','Activity'],['workflow','notifications','search']],
 ['knowledge','Knowledge Management',['Workspace','Document','Collection','Tag'],['Library','Documents','Collections','Search'],['search','files','permissions']],
 ['generic','General Business',['User','Workspace','Record','Activity'],['Dashboard','Records','Activity','Settings'],['auth','search','analytics']]
];

const ARCHETYPES=[
 ['saas','SaaS Platform','fullstack',['auth','teams','notifications']],['dashboard','Operations Dashboard','fullstack',['auth','analytics']],['portal','Client Portal','fullstack',['auth','files']],['marketplace','Marketplace','fullstack',['auth','search','payments']],['booking','Booking System','fullstack',['auth','booking','notifications']],
 ['crm','CRM','fullstack',['auth','search','analytics']],['erp','ERP Module','fullstack',['auth','permissions','workflow']],['admin','Admin Console','fullstack',['auth','permissions','audit']],['mobile','Mobile App','mobile',['auth','notifications']],['pwa','Progressive Web App','web',['offline','notifications']],
 ['api','API Service','backend',['auth','api','rate-limit']],['backend','Backend Service','backend',['auth','database','jobs']],['website','Website','web',['content','forms']],['cms','Content Platform','fullstack',['auth','content','files']],['analytics','Analytics Product','fullstack',['auth','analytics','exports']],
 ['automation','Automation System','backend',['jobs','scheduling','workflow']],['workflow','Workflow Platform','fullstack',['workflow','audit','notifications']],['inventory','Inventory System','fullstack',['inventory','search','audit']],['billing','Billing System','fullstack',['billing','audit','notifications']],['subscription','Subscription Product','fullstack',['billing','auth','notifications']],
 ['membership','Membership Platform','fullstack',['auth','billing','permissions']],['directory','Directory','fullstack',['search','filters','auth']],['search','Search Product','fullstack',['search','analytics']],['messaging','Messaging App','fullstack',['realtime','notifications','files']],['community','Community Platform','fullstack',['realtime','moderation','notifications']],
 ['learning','Learning Platform','fullstack',['content','progress','notifications']],['tracking','Tracking System','fullstack',['tracking','analytics','notifications']],['monitoring','Monitoring Console','fullstack',['monitoring','alerts','analytics']],['scheduler','Scheduling System','fullstack',['scheduling','notifications','calendar']],['calendar','Calendar Product','fullstack',['calendar','notifications','sharing']],
 ['forms','Forms Platform','fullstack',['forms','validation','exports']],['documents','Document System','fullstack',['files','permissions','search']],['file-manager','File Manager','fullstack',['files','permissions','search']],['reporting','Reporting Suite','fullstack',['analytics','exports','scheduling']],['audit','Audit System','fullstack',['audit','permissions','exports']],
 ['security','Security Console','fullstack',['security','audit','alerts']],['team','Team Workspace','fullstack',['teams','realtime','notifications']],['project-management','Project Management','fullstack',['teams','workflow','notifications']],['task-management','Task Manager','fullstack',['workflow','notifications','search']],['knowledge-base','Knowledge Base','fullstack',['content','search','permissions']],
 ['helpdesk','Helpdesk','fullstack',['realtime','workflow','notifications']],['field-service','Field Service','mobile',['mobile','offline','tracking']],['customer-app','Customer App','mobile',['auth','notifications','files']],['internal-tool','Internal Tool','fullstack',['auth','permissions','audit']],['data-entry','Data Entry App','fullstack',['forms','validation','audit']],
 ['approval','Approval System','fullstack',['workflow','permissions','notifications']],['compliance','Compliance Platform','fullstack',['audit','security','workflow']],['integration-hub','Integration Hub','backend',['api','jobs','webhooks']],['developer-portal','Developer Portal','fullstack',['auth','api','docs']],['starter','Custom Application','fullstack',['auth','database']]
];

const uniq=a=>[...new Set((a||[]).filter(Boolean))];
const title=s=>String(s||'').replace(/(^|[-_\s]+)(\w)/g,(_,p,c)=>`${p?' ':''}${c.toUpperCase()}`).trim();
const routeFor=s=>`/${String(s||'home').replace(/([a-z])([A-Z])/g,'$1-$2').replace(/\s+/g,'-').replace(/[^a-zA-Z0-9-]/g,'').toLowerCase()}`;
const commonModels=['User','Workspace'];
const commonPages=['Dashboard','Settings'];
const commonCaps=['database','validation','runtime','testing'];

function descriptor(industry,archetype,index){
 const [industryId,industryName,models,pages,industryCaps]=industry,[archetypeId,archetypeName,platform,archetypeCaps]=archetype;
 const id=`${industryId}.${archetypeId}`,name=`${industryName} ${archetypeName}`;
 const authRequired=!['website','directory'].includes(archetypeId),allModels=uniq([...(authRequired?commonModels:[]),...models]),allPages=uniq([...(authRequired?['Login']:[]),...commonPages,...pages]);
 const capabilities=uniq([...commonCaps,...industryCaps,...archetypeCaps,...(authRequired?['auth','sessions']:[])]);
 const workflows=uniq([...(authRequired?['Register','Login']:[]),`Create ${models[0]||'Record'}`,`Update ${models[0]||'Record'}`,`Search ${models[0]||'Records'}`]);
 const events=uniq(['app.started',...(authRequired?['auth.login.success','auth.logout']:[]),`${industryId}.created`,`${industryId}.updated`]);
 const states=uniq(['loading','error','selectedId',...(authRequired?['authenticated','currentUser']:[])]);
 const components=uniq(['AppShell','Navigation','DataTable','EmptyState','ErrorState','LoadingState',...(authRequired?['AuthGuard','AccountMenu']:[])]);
 const securityDefaults=uniq(['input-validation','csrf-protection','secure-session-cookie','least-privilege',...(authRequired?['authenticated-routes']:[]),...(capabilities.includes('billing')||capabilities.includes('payments')?['server-side-payment-secrets']:[])]);
 const permissions=authRequired?['owner','admin','member','viewer']:['public','editor'];
 const targets=platform==='mobile'?['android','ios','pwa']:platform==='backend'?['server','container']:['browser','pwa','server'];
 return Object.freeze({
  id,name,industry:industryId,industryName,archetype:archetypeId,archetypeName,category:platform,platform,
  tags:uniq([industryId,archetypeId,platform,...industryCaps,...archetypeCaps]),
  architecture:{recommended:platform==='backend'?'api-first':capabilities.includes('workflow')?'event-driven':'modular-monolith',alternatives:['monolith','modular-monolith','frontend-backend','api-first','event-driven']},
  recommendedCapabilities:capabilities,models:allModels,pages:allPages,routes:allPages.map(routeFor),events,states,workflows,components,
  securityDefaults,permissions,distributionRequirements:{targets,requiresDatabase:allModels.length>0,requiresSecrets:capabilities.filter(x=>['billing','payments','email','integration'].includes(x)),portableDist:platform!=='mobile'},
  testingStrategy:{unit:true,workflow:true,route:true,data:true,e2e:platform!=='backend',security:true},
  recommendedConfiguration:{database:allModels.length?'novalite':'none',auth:authRequired?'database-sessions':'optional',responsive:platform!=='backend',observability:true},
  popularity:100-(index%79),verified:true
 });
}

export class ProjectDomainRegistry{
 constructor(){this._domains=null;this._index=null}
 all(){if(!this._domains){const out=[];let n=0;for(const industry of INDUSTRIES)for(const archetype of ARCHETYPES)out.push(descriptor(industry,archetype,n++));this._domains=Object.freeze(out)}return this._domains}
 count(){return this.all().length}
 get(id){const key=String(id||'').toLowerCase();return this.all().find(x=>x.id===key)||null}
 categories(){return INDUSTRIES.map(([id,name])=>({id,name,count:ARCHETYPES.length}))}
 platforms(){return [...new Set(ARCHETYPES.map(x=>x[2]))].sort()}
 search(query='',{limit=40,industry=null,platform=null,tags=[]}={}){
  const q=String(query||'').trim().toLowerCase(),wantedTags=(Array.isArray(tags)?tags:[]).map(String).map(x=>x.toLowerCase()),max=Math.max(1,Math.min(200,Number(limit)||40));
  if(!this._index)this._index=this.all().map(item=>({item,text:[item.id,item.name,item.industryName,item.archetypeName,item.platform,...item.tags,...item.models,...item.pages,...item.recommendedCapabilities].join(' ').toLowerCase()}));
  const scored=[];for(const row of this._index){const d=row.item;if(industry&&d.industry!==industry)continue;if(platform&&d.platform!==platform)continue;if(wantedTags.length&&!wantedTags.every(t=>d.tags.includes(t)))continue;if(q&&!row.text.includes(q))continue;let score=d.popularity;if(q){if(d.id===q)score+=500;if(d.name.toLowerCase()===q)score+=450;if(d.name.toLowerCase().startsWith(q))score+=180;if(d.industry===q||d.archetype===q)score+=140;score+=q.split(/\s+/).filter(Boolean).reduce((n,t)=>n+(row.text.includes(t)?20:0),0)}scored.push({score,item:d})}
  return scored.sort((a,b)=>b.score-a.score||a.item.name.localeCompare(b.item.name)).slice(0,max).map(x=>x.item)
 }
 recommend(text='',opts={}){return this.search(text,{...opts,limit:opts.limit||12})}
 summary(){return {count:this.count(),industries:INDUSTRIES.length,archetypes:ARCHETYPES.length,platforms:this.platforms(),categories:this.categories()}}
}

export const projectDomainRegistry=new ProjectDomainRegistry();
export const projectDomainMeta=Object.freeze({industries:INDUSTRIES.length,archetypes:ARCHETYPES.length,total:INDUSTRIES.length*ARCHETYPES.length});
