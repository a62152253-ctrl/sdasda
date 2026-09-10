import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/project-feature-catalog.js',area:'platform',role:'project-feature-catalog',version:'6800.0.0',capabilities:['dependency-resolution','feature-conflicts','blueprint-impact','creation-validation']});

const F=(id,label,category,extra={})=>Object.freeze({id,label,category,description:extra.description||`${label} capability`,dependencies:extra.dependencies||[],conflicts:extra.conflicts||[],platforms:extra.platforms||['web','fullstack','mobile','backend'],pages:extra.pages||[],models:extra.models||[],systems:extra.systems||[],workflows:extra.workflows||[],capabilities:extra.capabilities||[id],permissions:extra.permissions||[],secrets:extra.secrets||[],recommended:extra.recommended??false});
const ITEMS=[
 F('auth','Authentication','Identity',{pages:['Login','Register'],models:['Session'],systems:['Authentication','Sessions'],workflows:['Register','Login','Logout'],capabilities:['auth','session','security'],recommended:true}),
 F('profiles','User Profiles','Identity',{dependencies:['auth'],pages:['Profile'],models:['UserProfile'],workflows:['UpdateProfile'],capabilities:['user','file']}),
 F('teams','Teams','Identity',{dependencies:['auth','permissions'],pages:['Team','Invitations'],models:['Team','Membership','Invitation'],systems:['Team'],workflows:['InviteMember','AcceptInvitation','RemoveMember'],capabilities:['team','notification']}),
 F('organizations','Organizations','Identity',{dependencies:['teams'],pages:['Organizations'],models:['Organization'],workflows:['CreateOrganization','SwitchOrganization'],capabilities:['workspace']}),
 F('permissions','Roles & Permissions','Security',{dependencies:['auth'],pages:['Permissions'],models:['Role','Permission'],systems:['Permissions'],workflows:['AssignRole'],capabilities:['security','team'],permissions:['owner','admin','member','viewer']}),
 F('mfa','MFA','Security',{dependencies:['auth'],models:['MfaChallenge'],systems:['MFA'],workflows:['VerifyMfa'],capabilities:['auth','security'],secrets:['MFA_ENCRYPTION_KEY']}),
 F('passkeys','Passkeys','Security',{dependencies:['auth'],models:['PasskeyCredential'],systems:['Passkeys'],workflows:['RegisterPasskey','AuthenticatePasskey'],capabilities:['auth','security'],platforms:['web','fullstack','mobile']}),
 F('audit','Audit Log','Security',{pages:['Audit Log'],models:['AuditEntry'],systems:['Audit'],workflows:['RecordAuditEvent'],capabilities:['log','security'],recommended:true}),
 F('search','Search','Application',{pages:['Search'],models:['SearchIndexEntry'],systems:['Search'],workflows:['SearchRecords'],capabilities:['search'],recommended:true}),
 F('notifications','Notifications','Application',{dependencies:['auth'],pages:['Notifications'],models:['Notification'],systems:['Notifications'],workflows:['SendNotification','MarkNotificationRead'],capabilities:['notification','event'],recommended:true}),
 F('messaging','Messaging','Application',{dependencies:['auth','notifications'],pages:['Messages'],models:['Conversation','Message'],systems:['Realtime'],workflows:['SendMessage'],capabilities:['websocket','notification']}),
 F('files','Files & Uploads','Application',{dependencies:['auth'],pages:['Files'],models:['FileAsset'],systems:['File Upload'],workflows:['UploadFile','DeleteFile'],capabilities:['file','storage','validation']}),
 F('comments','Comments','Application',{dependencies:['auth'],models:['Comment'],systems:['Comments'],workflows:['CreateComment','DeleteComment'],capabilities:['database','notification']}),
 F('favorites','Favorites','Application',{dependencies:['auth'],models:['Favorite'],workflows:['ToggleFavorite'],capabilities:['database']}),
 F('reviews','Reviews','Application',{dependencies:['auth'],models:['Review'],pages:['Reviews'],workflows:['CreateReview','ModerateReview'],capabilities:['database','validation']}),
 F('activity','Activity Feed','Application',{dependencies:['auth','audit'],pages:['Activity'],models:['Activity'],systems:['Activity'],workflows:['RecordActivity'],capabilities:['log']}),
 F('tasks','Tasks','Productivity',{dependencies:['auth'],pages:['Tasks'],models:['Task'],workflows:['CreateTask','CompleteTask'],capabilities:['workflow','notification']}),
 F('calendar','Calendar','Productivity',{dependencies:['auth'],pages:['Calendar'],models:['CalendarEvent'],workflows:['CreateCalendarEvent'],capabilities:['scheduling']}),
 F('booking','Booking','Productivity',{dependencies:['auth','calendar','notifications'],pages:['Availability','Bookings'],models:['Availability','Booking'],systems:['Booking'],workflows:['CreateBooking','CancelBooking','UpdateAvailability'],capabilities:['workflow','transaction']}),
 F('automation','Automations','Productivity',{dependencies:['audit'],pages:['Automations'],models:['AutomationRule','AutomationRun'],systems:['Automation'],workflows:['RunAutomation'],capabilities:['automation','job','queue']}),
 F('background-jobs','Background Jobs','Productivity',{pages:['Jobs'],models:['JobRun'],systems:['Background Jobs'],workflows:['RunJob'],capabilities:['job','queue']}),
 F('scheduling','Scheduling','Productivity',{dependencies:['background-jobs'],pages:['Schedules'],models:['Schedule'],systems:['Scheduling'],workflows:['RunSchedule'],capabilities:['scheduling','job']}),
 F('analytics','Analytics','Data',{pages:['Analytics'],models:['Metric'],systems:['Analytics'],workflows:['RecordMetric'],capabilities:['analytics','chart']}),
 F('reports','Reports','Data',{dependencies:['analytics'],pages:['Reports'],models:['Report'],workflows:['GenerateReport'],capabilities:['analytics','file']}),
 F('exports','Exports','Data',{pages:['Exports'],models:['ExportJob'],workflows:['CreateExport'],capabilities:['file','job']}),
 F('imports','Imports','Data',{pages:['Imports'],models:['ImportJob'],workflows:['ImportData'],capabilities:['file','validation','job']}),
 F('inventory','Inventory','Commerce',{dependencies:['auth'],pages:['Inventory'],models:['InventoryItem','StockMovement'],systems:['Inventory'],workflows:['AdjustInventory'],capabilities:['transaction','database']}),
 F('catalog','Product Catalog','Commerce',{pages:['Catalog','Products'],models:['Product','Category'],systems:['Catalog'],workflows:['CreateProduct'],capabilities:['search','file']}),
 F('cart','Shopping Cart','Commerce',{dependencies:['catalog'],pages:['Cart'],models:['Cart','CartItem'],workflows:['AddToCart','RemoveFromCart'],capabilities:['transaction']}),
 F('orders','Orders','Commerce',{dependencies:['cart','auth'],pages:['Orders'],models:['Order','OrderItem'],workflows:['CreateOrder','CancelOrder'],capabilities:['transaction','notification']}),
 F('payments','Payments','Commerce',{dependencies:['orders'],pages:['Checkout','Payments'],models:['Payment','PaymentMethod'],systems:['Payments'],workflows:['AuthorizePayment','CapturePayment','RefundPayment'],capabilities:['billing','transaction','secret'],secrets:['PAYMENT_PROVIDER_SECRET']}),
 F('billing','Subscriptions & Billing','Commerce',{dependencies:['auth','payments'],pages:['Billing','Plans'],models:['Plan','Subscription','Invoice'],systems:['Billing'],workflows:['Subscribe','ChangePlan','CancelSubscription'],capabilities:['billing','transaction'],secrets:['BILLING_PROVIDER_SECRET']}),
 F('coupons','Coupons','Commerce',{dependencies:['cart'],models:['Coupon','Discount'],workflows:['ApplyCoupon'],capabilities:['validation']}),
 F('tax','Tax','Commerce',{dependencies:['orders'],models:['TaxRate'],workflows:['CalculateTax'],capabilities:['money','validation']}),
 F('email','Email','Integrations',{dependencies:['notifications'],models:['EmailDelivery'],systems:['Email'],workflows:['SendEmail'],capabilities:['email','queue'],secrets:['EMAIL_PROVIDER_KEY']}),
 F('webhooks','Webhooks','Integrations',{dependencies:['audit'],pages:['Webhooks'],models:['Webhook','WebhookDelivery'],systems:['Webhooks'],workflows:['DeliverWebhook'],capabilities:['http','queue','integration'],secrets:['WEBHOOK_SIGNING_SECRET']}),
 F('integrations','Integrations','Integrations',{dependencies:['auth','webhooks'],pages:['Integrations'],models:['Integration'],systems:['Integrations'],workflows:['ConnectIntegration','DisconnectIntegration'],capabilities:['integration','secret']}),
 F('api','Public API','Integrations',{dependencies:['auth','permissions'],pages:['API Keys'],models:['ApiKey'],systems:['REST API'],workflows:['CreateApiKey','RevokeApiKey'],capabilities:['api','http','security']}),
 F('rate-limit','Rate Limiting','Integrations',{dependencies:['api'],models:['RateLimitPolicy'],systems:['Rate Limiting'],capabilities:['security','http']}),
 F('offline','Offline Mode','Platform',{models:['SyncQueueItem'],systems:['Offline Sync'],workflows:['SyncOfflineChanges'],capabilities:['storage','queue'],platforms:['web','fullstack','mobile']}),
 F('push','Push Notifications','Platform',{dependencies:['notifications'],models:['Device'],systems:['Push Notifications'],workflows:['RegisterDevice','SendPush'],capabilities:['mobile','notification'],platforms:['mobile','fullstack','web'],secrets:['PUSH_PROVIDER_KEY']}),
 F('location','Location','Platform',{models:['Location'],systems:['Location'],workflows:['UpdateLocation'],capabilities:['mobile'],platforms:['mobile','fullstack','web']}),
 F('monitoring','Monitoring','Operations',{pages:['Monitoring'],models:['Monitor','Incident'],systems:['Monitoring'],workflows:['RunHealthCheck'],capabilities:['monitor','metrics','log'],recommended:true}),
 F('alerts','Operational Alerts','Operations',{dependencies:['monitoring','notifications'],pages:['Alerts'],models:['Alert'],workflows:['RaiseAlert','ResolveAlert'],capabilities:['monitor','notification']}),
 F('backups','Backups','Operations',{pages:['Backups'],models:['BackupRecord'],systems:['Backups'],workflows:['CreateBackup','RestoreBackup'],capabilities:['backup','storage']}),
];

const byId=new Map(ITEMS.map(x=>[x.id,x]));
const uniq=a=>[...new Set((a||[]).filter(Boolean))];
export class ProjectFeatureCatalog{
 all(){return ITEMS}
 get(id){return byId.get(String(id||''))||null}
 categories(){const map=new Map();for(const item of ITEMS)map.set(item.category,(map.get(item.category)||0)+1);return [...map].map(([name,count])=>({name,count}))}
 search(query='',{limit=100,category=null,platform=null}={}){const q=String(query||'').trim().toLowerCase(),max=Math.max(1,Math.min(200,Number(limit)||100));return ITEMS.filter(x=>(!category||x.category===category)&&(!platform||x.platforms.includes(platform))&&(!q||[x.id,x.label,x.description,x.category,...x.capabilities,...x.pages,...x.models].join(' ').toLowerCase().includes(q))).slice(0,max)}
 resolve(selected=[],{platform='fullstack'}={}){
  const requested=uniq((selected||[]).map(String)),resolved=new Set(),implicit=new Set(),errors=[],stack=new Set();
  const visit=id=>{if(resolved.has(id))return;const f=byId.get(id);if(!f){errors.push({code:'FEATURE_UNKNOWN',feature:id,message:`Unknown feature '${id}'`});return}if(!f.platforms.includes(platform)&&!(platform==='fullstack'&&f.platforms.includes('web'))){errors.push({code:'FEATURE_PLATFORM_UNSUPPORTED',feature:id,message:`${f.label} does not support ${platform}`});return}if(stack.has(id)){errors.push({code:'FEATURE_DEPENDENCY_CYCLE',feature:id,message:`Dependency cycle at ${id}`});return}stack.add(id);for(const dep of f.dependencies){if(!requested.includes(dep))implicit.add(dep);visit(dep)}stack.delete(id);resolved.add(id)};
  for(const id of requested)visit(id);
  const items=[...resolved].map(id=>byId.get(id)).filter(Boolean),conflicts=[];for(const f of items)for(const c of f.conflicts)if(resolved.has(c))conflicts.push({code:'FEATURE_CONFLICT',features:[f.id,c],message:`${f.label} conflicts with ${byId.get(c)?.label||c}`});
  return {requested,resolved:[...resolved],implicit:[...implicit],items,errors,conflicts,ok:errors.length===0&&conflicts.length===0,impact:this.impact(items)}
 }
 impact(features=[]){const items=(features||[]).map(x=>typeof x==='string'?byId.get(x):x).filter(Boolean);return {pages:uniq(items.flatMap(x=>x.pages)),models:uniq(items.flatMap(x=>x.models)),systems:uniq(items.flatMap(x=>x.systems)),workflows:uniq(items.flatMap(x=>x.workflows)),capabilities:uniq(items.flatMap(x=>x.capabilities)),permissions:uniq(items.flatMap(x=>x.permissions)),secrets:uniq(items.flatMap(x=>x.secrets))}}
 defaultsFor({platform='fullstack'}={}){return ITEMS.filter(x=>x.recommended&&x.platforms.includes(platform)).map(x=>x.id)}
 summary(){return {count:ITEMS.length,categories:this.categories(),recommended:ITEMS.filter(x=>x.recommended).map(x=>x.id)}}
}
export const projectFeatureCatalog=new ProjectFeatureCatalog();
