import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'semantic/builtins.js',area:'semantic',role:'builtins',version:'3200.0.0'});
import {LANGUAGE_COMMANDS} from '../language/catalog.js';

export const BUILTIN_TYPES=new Set([
  // Core scalar/value types
  'any','void','never','null','string','text','char','int','uint','int8','int16','int32','int64','uint8','uint16','uint32','uint64',
  'bigint','float','float32','float64','number','decimal','decimal128','bool','byte','bytes','binary','json','object','record','tuple',
  // Identity/domain primitives
  'uuid','ulid','snowflake','email','phone','password','hash','slug','username','url','uri','hostname','domain','port','ip','ipv4','ipv6','cidr','mac',
  // Time/money/localization
  'date','time','datetime','timestamp','duration','timezone','locale','country','language','currency','money','percentage','ratio','rate',
  // Media/storage
  'image','video','audio','file','path','folder','blob','stream','buffer','mime','color','vector','matrix',
  // Collections/functional
  'map','set','list','array','deque','queue','stack','iterator','iterable','sequence','range','result','option','either','error','promise','future','channel',
  // Concurrency/distributed
  'mutex','semaphore','lock','lease','atomic','signal','event','task','worker','job','shard','partition','replica','region','tenant','tenantId','workspaceId','userId','sessionId','requestId','traceId','spanId','idempotencyKey',
  // Server/runtime
  'request','response','headers','cookies','context','principal','user','session','role','permission','policy','secret','token','jwt','apiKey','certificate','keyPair',
  // Database/NovaLite
  'database','table','model','query','cursor','page','transaction','migration','index','relation','schema','repository','connection','pool','snapshot','backup',
  // Messaging/realtime
  'message','topic','subscription','websocket','sse','eventStream','notification','emailMessage','smsMessage','pushMessage','webhook','webhookDelivery',
  // Cloud/ops
  'service','release','environment','container','volume','network','loadBalancer','autoscalePolicy','healthStatus','metric','trace','span','logEntry','alert',
  // Commerce
  'price','plan','subscriptionPlan','invoice','payment','refund','credit','quota','usage','entitlement','ledger','ledgerEntry'
]);

export const BUILTIN_COMMANDS=new Set([
  ...LANGUAGE_COMMANDS,
  'columns','rowdata','provider','method','sessions','duration','refresh','allow','deny','primary','unique','indexed','index','default','auto','engine','mode','login','mfa','recovery','relation','route','region','health','platforms','concurrency','retries','timeout','bind','placeholder','required','trend','level','gap','cols','width','height','padding','radius','background','foreground','accent','surface','visible','hidden','enabled','disabled','strict','optional','daily','every','at','retention','min','max','accept','maxSize','store','navigation','offline','push','biometric',
  'tenant','multiTenant','idempotent','idempotency','deadLetter','backoff','jitter','bulkhead','circuitBreaker','consistency','replicas','shards','partitionBy','readReplica','writePrimary','connectionPool','autoscale','multiRegion','residency','quorum','outbox','saga','checkpoint','backpressure','gracefulShutdown','readiness','liveness','metrics','tracing','alerts','sampling','redact','encrypt','rotate','quota','usage','entitlement','retentionPolicy','dataRegion'
]);
