import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'language/catalog.js',area:'language',role:'catalog',version:'7700.0.0'});
import {ENTERPRISE_LANGUAGE_CATALOG} from './enterprise-catalog.js';
import {DAILY_LANGUAGE_CATALOG,DAILY_LANGUAGE_COUNT,DAILY_LANGUAGE_FAMILIES} from './daily-library.js';
import {GENERAL_PURPOSE_LANGUAGE_CATALOG,GENERAL_PURPOSE_LANGUAGE_COUNT,GENERAL_PURPOSE_LANGUAGE_FAMILIES,GENERAL_PURPOSE_CANONICAL_COUNT} from './general-purpose-library.js';
import {APPLICATION_DAILY_CATALOG,APPLICATION_DAILY_COUNT,APPLICATION_DAILY_FAMILIES,APPLICATION_DAILY_LABEL_SET} from './application-daily-pack.js';
import {RESOURCE_TYPES,RESOURCE_ACTIONS} from '../platform/resource-spec.js';
import {GENERATED_CAPABILITY_CATALOG} from '../capabilities/generated/index.js';
import {capabilityCatalogToLanguage} from '../capabilities/language-bridge.js';
const entries=[];
const add=(category,items)=>{for(const item of items){const [label,detail,snippet=label]=item;entries.push({label,category,kind:category,detail,snippet})}};

add('project',[
 ['app','Root application declaration','app MyProduct {\n  $0\n}'],['config','Project configuration block','config {\n  name "MyProduct"\n  version "1.0.0"\n}'],['meta','Application metadata','meta {\n  title "My Product"\n  description ""\n}'],['module','Reusable module','module Users {\n  $0\n}'],['use','Import module/package','use Users'],['export','Export symbol','export createUser'],['package','Package declaration','package App {\n  use novalite\n}'],['environment','Select environment','environment development'],['feature','Feature boundary','feature Billing {\n  $0\n}'],['namespace','Namespace boundary','namespace Acme {\n  $0\n}']
]);
add('ui-layout',[
 ['page','Routable UI page','page "/" Home {\n  view {\n    $0\n  }\n}'],['view','Page/component view tree','view {\n  $0\n}'],['layout','Layout container','layout {\n  $0\n}'],['row','Horizontal layout','row gap 12 {\n  $0\n}'],['column','Vertical layout','column gap 12 {\n  $0\n}'],['stack','Layered layout','stack {\n  $0\n}'],['grid','Responsive grid','grid cols 3 gap 16 {\n  $0\n}'],['scroll','Scrollable container','scroll vertical {\n  $0\n}'],['list','List container','list {\n  $0\n}'],['virtualList','Virtualized list','virtualList items {\n  $0\n}'],['card','Card surface','card {\n  $0\n}'],['panel','Panel surface','panel {\n  $0\n}'],['section','Semantic section','section {\n  $0\n}'],['hero','Hero section','hero {\n  $0\n}'],['sidebar','Sidebar navigation','sidebar {\n  $0\n}'],['navbar','Navigation bar','navbar {\n  $0\n}'],['toolbar','Toolbar','toolbar {\n  $0\n}'],['topbar','Top application bar','topbar {\n  $0\n}'],['tabs','Tabbed container','tabs {\n  $0\n}'],['split','Split pane layout','split horizontal {\n  $0\n}'],['drawer','Drawer overlay','drawer Settings {\n  $0\n}'],['sheet','Bottom/side sheet','sheet Actions {\n  $0\n}'],['modal','Modal dialog','modal CreateItem {\n  $0\n}'],['popover','Popover','popover Menu {\n  $0\n}'],['menu','Menu container','menu {\n  $0\n}'],['contextMenu','Context menu','contextMenu {\n  $0\n}'],['spacer','Layout spacer','spacer 16'],['divider','Visual divider','divider']
]);
add('ui-input',[
 ['input','Text input','input "Name" bind name placeholder "Enter name"'],['textarea','Multi-line input','textarea "Description" bind description'],['numberInput','Numeric input','numberInput "Amount" bind amount'],['passwordInput','Password input','passwordInput "Password" bind password'],['searchInput','Search input','searchInput "Search" bind query'],['datePicker','Date picker','datePicker "Date" bind date'],['timePicker','Time picker','timePicker "Time" bind time'],['slider','Range slider','slider "Volume" bind volume min 0 max 100'],['switchInput','Boolean switch','switchInput "Notifications" bind notifications'],['checkbox','Checkbox','checkbox "Accept" bind accepted'],['radio','Radio group option','radio "Pro" value pro bind plan'],['select','Single select','select "Plan" bind plan'],['multiSelect','Multi select','multiSelect "Tags" bind tags'],['filePicker','File picker','filePicker "Upload" accept image'],['colorPicker','Color picker','colorPicker "Accent" bind accent'],['form','Form scope','form RegisterForm {\n  $0\n}'],['field','Typed form field','field email email required'],['submit','Form submit action','submit "Save" -> action save']
]);
add('ui-display',[
 ['text','Text content','text "Hello"'],['title','Title text','title "Dashboard"'],['heading','Heading','heading "Dashboard" level 1'],['subtitle','Subtitle','subtitle "Overview"'],['caption','Caption text','caption "Updated now"'],['icon','Icon','icon "settings"'],['image','Image','image "/assets/hero.png" alt "Hero"'],['video','Video','video "/assets/demo.mp4"'],['audio','Audio','audio "/assets/theme.mp3"'],['avatar','Avatar','avatar "KL"'],['badge','Badge','badge "PRO" accent'],['chip','Chip/tag','chip "Active"'],['progress','Progress indicator','progress "Upload" 72'],['spinner','Loading spinner','spinner'],['skeleton','Loading skeleton','skeleton lines 3'],['code','Code display','code "swith build"'],['markdown','Markdown content','markdown content'],['table','Data table','table "Users" {\n  columns "Name,Email,Status"\n}'],['chart','Chart','chart line revenue by month'],['metric','Metric/KPI','metric "MRR" "$24,860" trend "+12%"'],['alert','Alert message','alert "All systems operational" success'],['empty','Empty state','empty "No results" action "Create"'],['stat','Compact statistic','stat "Users" "5,000"']
]);
add('navigation',[
 ['switch','Navigate to page/screen','switch Dashboard'],['back','Navigate backward','back'],['forward','Navigate forward','forward'],['reload','Reload current route','reload'],['replace','Replace navigation state','replace Login'],['open','Open modal/sheet/window','open Modal'],['close','Close modal/sheet/window','close Modal'],['route','Declare route','route "/dashboard" -> Dashboard'],['redirect','Redirect route','redirect "/" -> "/dashboard"'],['guard','Route guard','guard Dashboard require auth'],['deepLink','Deep-link mapping','deepLink "myapp://profile/:id" -> Profile']
]);
add('state',[
 ['state','Reactive state','state count = 0'],['global state','Global reactive state','global state session'],['persist state','Persisted state','persist state theme = "dark"'],['computed','Computed reactive value','computed total = price * amount'],['watch','Observe state/resource','watch count {\n  log count\n}'],['effect','Reactive side effect','effect when auth.user {\n  $0\n}'],['signal','Fine-grained signal','signal online = true'],['store','Structured state store','store Cart {\n  state items = []\n}'],['set','Assign state/value','set count = 1'],['toggle','Toggle boolean','toggle sidebarOpen'],['reset','Reset state','reset formState']
]);
add('components',[
 ['component','Reusable component','component UserCard(user: User) {\n  view {\n    card {\n      title user.name\n    }\n  }\n}'],['slot','Component slot','slot content'],['prop','Component property','prop disabled bool default false'],['emit','Emit component/domain event','emit UserCreated(user)'],['on','Event handler','on UserCreated {\n  $0\n}'],['action','Named UI action','action save {\n  $0\n}'],['ref','UI/runtime reference','ref form = RegisterForm']
]);
add('styles',[
 ['style','Reusable style','style PrimaryButton {\n  height 48\n  radius 14\n  background accent\n}'],['theme','Theme declaration','theme {\n  accent #6d5dfc\n  background #0d1117\n}'],['responsive','Responsive rules','responsive {\n  mobile { columns 1 }\n  desktop { columns 4 }\n}'],['animate','Animation declaration','animate card {\n  duration 220ms\n  easing ease-out\n}'],['transition','Transition','transition fade duration 220ms'],['hover','Hover style state','hover { brightness +8% }'],['press','Pressed style state','press { scale .98 }'],['focus','Focus style state','focus { ring accent }'],['dark','Dark theme branch','dark { background #0d1117 }']
]);
add('database',[
 ['database','NovaLite database','database MainDB {\n  engine novalite\n  $0\n}'],['model','Database model','model User {\n  id uuid primary auto\n  email email unique index\n}'],['table','Database table','table users {\n  id uuid primary auto\n}'],['migration','Database migration','migration v2 {\n  $0\n}'],['transaction','Atomic transaction','transaction MainDB {\n  $0\n}'],['index','Database index','index User(email, createdAt)'],['relation','Database relation','relation Project.owner User'],['seed','Seed data block','seed development {\n  $0\n}'],['query','Named query','query activeUsers {\n  return MainDB.User.where(active == true)\n}'],['backup','Database backup','MainDB.backup()'],['restore','Database restore','MainDB.restore(snapshot)'],['find','Find records','MainDB.User.find(email == email)'],['findOne','Find one record','MainDB.User.findOne(email == email)'],['findById','Find by identifier','MainDB.User.findById(id)'],['add','Insert record','MainDB.User.add({ email: email })'],['addMany','Insert many records','MainDB.User.addMany(items)'],['update','Update record','MainDB.User.update(id, data)'],['upsert','Upsert record','MainDB.User.upsert(key, data)'],['remove','Delete record','MainDB.User.remove(id)'],['where','Filter query','MainDB.User.where(active == true)'],['sort','Sort query','sort(createdAt desc)'],['paginate','Paginate query','paginate(page, 50)'],['stream','Stream query results','stream(batch 500)'],['aggregate','Aggregate query','aggregate(count, status)'],['groupBy','Group query','groupBy(status)']
]);
add('server',[
 ['server function','Server-only RPC function','server function getUser(id: uuid) {\n  require auth\n  return MainDB.User.findById(id)\n}'],['api','Low-level API route','api GET "/users/:id" {\n  require auth\n  $0\n}'],['request','HTTP request object','request.body'],['response','HTTP response object','response.json(data)'],['require','Authorization/precondition','require auth'],['validate','Validate input','validate input'],['rpc','Explicit RPC boundary','rpc Billing.createInvoice'],['middleware','Server middleware','middleware auditRequest {\n  $0\n}'],['service','Server service','service Billing {\n  $0\n}'],['controller','HTTP controller','controller Users {\n  $0\n}'],['health','Health check','health database MainDB'],['rateLimit','Rate limit rule','rateLimit login 5 per 10m']
]);
add('auth-security',[
 ['auth','Authentication configuration','auth AppAuth {\n  provider database\n  login email + password\n  sessions 30d\n}'],['role','Authorization role','role Admin {\n  allow *\n}'],['permission','Permission declaration','permission billing.manage'],['policy','Authorization policy','policy InvoiceEdit {\n  require auth\n}'],['session','Session configuration','session duration 30d'],['mfa','Multi-factor authentication','mfa optional'],['oauth','OAuth provider','oauth google'],['passkey','Passkey authentication','passkey optional'],['secret','Secret reference','secret STRIPE_KEY'],['encrypt','Encrypt value','encrypt sensitiveData'],['hash','Password/data hashing','password.hash()'],['audit','Audit event','audit "user.login"'],['csrf','CSRF policy','csrf strict'],['csp','Content Security Policy','csp strict'],['sanitize','Input/output sanitization','sanitize html'],['securityScan','Security scan directive','securityScan production']
]);
add('async-jobs',[
 ['async function','Asynchronous function','async function loadData() {\n  result = await http.get(url)\n}'],['await','Await asynchronous result','await getUser()'],['parallel','Run operations concurrently','parallel {\n  loadUser()\n  loadProjects()\n}'],['spawn','Spawn background task','spawn generateReport()'],['worker','Background worker','worker EmailWorker {\n  concurrency 10\n}'],['queue','Durable queue','queue Emails {\n  retries 5\n  timeout 30s\n}'],['schedule','Cron/schedule block','schedule daily at "03:00" {\n  MainDB.backup()\n}'],['job','Worker job','job sendEmail(data) {\n  $0\n}'],['retry','Retry policy','retry 5 backoff exponential'],['timeout','Timeout policy','timeout 30s'],['channel','Concurrency channel','channel Notifications'],['mutex','Mutual exclusion','mutex invoiceWrite']
]);
add('realtime-network',[
 ['socket','WebSocket channel','socket Chat {\n  on connect { }\n}'],['event','Domain event','event UserCreated'],['notify','User notification','notify user {\n  title "New message"\n}'],['email.send','Email delivery','email.send {\n  to user.email\n  subject "Welcome"\n}'],['http.get','HTTP GET','http.get(url)'],['http.post','HTTP POST','http.post(url, data)'],['http.put','HTTP PUT','http.put(url, data)'],['http.patch','HTTP PATCH','http.patch(url, data)'],['http.delete','HTTP DELETE','http.delete(url)'],['sse','Server-sent events','sse Updates'],['broadcast','Broadcast event','broadcast Chat message'],['subscribe','Subscribe to topic','subscribe Projects'],['webhook','Webhook endpoint','webhook stripe "/hooks/stripe" {\n  $0\n}']
]);
add('storage-files',[
 ['upload','Managed upload','upload avatar {\n  accept image\n  maxSize 5mb\n}'],['file.read','Read file','file.read(path)'],['file.write','Write file','file.write(path, data)'],['file.delete','Delete file','file.delete(path)'],['file.exists','Check file','file.exists(path)'],['folder.create','Create directory','folder.create(path)'],['folder.list','List directory','folder.list(path)'],['asset','Asset declaration','asset logo "/assets/logo.svg"'],['storage','Storage provider','storage Media { provider local }']
]);
add('mobile',[
 ['mobile','Mobile target','mobile {\n  android true\n  ios true\n}'],['camera.open','Open camera','camera.open()'],['camera.capture','Capture photo','camera.capture()'],['location.current','Get location','location.current()'],['location.watch','Watch location','location.watch()'],['biometric.verify','Biometric verification','biometric.verify()'],['notification.requestPermission','Request notifications','notification.requestPermission()'],['vibrate','Device vibration','vibrate(50ms)'],['contacts.read','Read contacts','contacts.read()'],['share.open','Native share sheet','share.open(data)'],['device.info','Device information','device.info()'],['haptics','Haptic feedback','haptics.medium()'],['deepLink.mobile','Mobile deep link','deepLink.mobile "swith://home"']
]);
add('desktop',[
 ['desktop','Desktop target','desktop {\n  windows true\n  linux true\n  mac true\n}'],['window.open','Open desktop window','window.open()'],['window.close','Close desktop window','window.close()'],['window.resize','Resize window','window.resize(1200, 800)'],['tray.create','Create tray icon','tray.create()'],['clipboard.read','Read clipboard','clipboard.read()'],['clipboard.write','Write clipboard','clipboard.write(text)'],['system.openFile','Open system file','system.openFile(path)'],['nativeMenu','Native application menu','nativeMenu AppMenu']
]);
add('web',[
 ['web','Web target','web {\n  ssr true\n  pwa true\n}'],['browser.storage','Browser storage','browser.storage'],['browser.history','Browser history','browser.history'],['browser.location','Browser location','browser.location'],['browser.clipboard','Browser clipboard','browser.clipboard'],['browser.notification','Browser notifications','browser.notification'],['ssr','Server-side rendering','ssr true'],['pwa','Progressive web app','pwa true'],['seo','SEO metadata','seo { title "Page" }'],['head','Document head','head { meta description "" }']
]);
add('testing',[
 ['test','Test case','test "user can login" {\n  $0\n}'],['expect','Assertion','expect result.success'],['mock','Mock dependency','mock PaymentAPI {\n  charge() => success\n}'],['fixture','Test fixture','fixture user AdminUser'],['beforeEach','Test setup','beforeEach {\n  $0\n}'],['afterEach','Test teardown','afterEach {\n  $0\n}'],['benchmark','Performance benchmark','benchmark "dashboard" {\n  $0\n}'],['snapshot','Snapshot assertion','snapshot Dashboard']
]);
add('observability',[
 ['log','Log value','log value'],['log.info','Info log','log.info(message)'],['log.warn','Warning log','log.warn(message)'],['log.error','Error log','log.error(error)'],['log.debug','Debug log','log.debug(data)'],['metric','Metric declaration','metric counter registrations'],['trace','Distributed trace','trace checkout {\n  $0\n}'],['profile','Profile code','profile {\n  expensiveOperation()\n}'],['measure','Measure duration','measure "load-dashboard" {\n  $0\n}'],['span','Tracing span','span database.query']
]);
add('infra',[
 ['infra','Infrastructure block','infra {\n  $0\n}'],['scale','Scaling policy','scale api min 2 max 20'],['region','Runtime region','region eu-central'],['container','Container target','container app'],['replica','Replica declaration','replica database read 2'],['cache','Cache block','cache UserProfile(userId) for 10m {\n  $0\n}'],['cdn','CDN policy','cdn assets enabled'],['secretStore','Secret store','secretStore production'],['observability','Observability defaults','observability full'],['backupPolicy','Backup policy','backupPolicy daily retention 30d']
]);
add('language',[
 ['let','Typed local variable','let name: string = "Swith"'],['type','Type declaration','type UserId = uuid<User>'],['enum','Enumeration','enum Plan { free pro enterprise }'],['result','Result type','result<User, Error>'],['option','Optional type','option<User>'],['if','Conditional','if condition {\n  $0\n}'],['else','Else branch','else {\n  $0\n}'],['foreach','Collection iteration','foreach user in users {\n  $0\n}'],['match','Pattern matching','match result {\n  success => $0\n}'],['return','Return value','return value'],['throw','Throw error','throw Error("message")'],['defer','Deferred cleanup','defer cleanup()'],['native module','Native module boundary','native module FastImage {\n  $0\n}']
]);


// v6: expanded standard-library vocabulary. These are real domain entries consumed by
// Studio autocomplete/reference and preserved by the generic AST -> SwithIR pipeline.
const family=(category,prefix,names,description)=>add(category,names.map(name=>[
  `${prefix}${name}`,
  `${description}: ${name}`,
  `${prefix}${name}()`
]));
const words=(category,names,detail)=>add(category,names.map(name=>[name,`${detail}: ${name}`,name]));

words('ui-advanced',[
 'accordion','activityFeed','appBar','aspectRatio','avatarGroup','banner','bottomNav','breadcrumb','calendar','carousel','codeEditor','commandBar','commandMenu','dataGrid','dateRangePicker','descriptionList','dock','dropZone','editableText','fileTree','filterBar','floatingAction','formGroup','gauge','heatmap','iconButton','imageGallery','inspector','keyValue','kanban','listItem','mapView','masterDetail','notificationCenter','numberStepper','pagination','passwordStrength','pill','propertyGrid','radarChart','rating','richText','segmented','sidePanel','sparkline','splitButton','stepper','timeline','toast','tree','treeTable','uploadArea','userMenu','wizard','workspace','zoom'
],'Advanced native UI component');
words('ui-properties',[
 'align','alignItems','alignSelf','background','blur','border','borderColor','borderWidth','bottom','color','columns','cursor','elevation','flex','font','fontFamily','fontSize','fontWeight','gap','height','hidden','justify','left','lineHeight','margin','maxHeight','maxWidth','minHeight','minWidth','opacity','overflow','padding','position','radius','right','rotate','scale','shadow','spacing','sticky','textAlign','top','transform','translate','visible','width','wrap','zIndex'
],'UI/style property');
family('string-api','text.',['capitalize','casefold','charAt','compare','contains','endsWith','escapeHtml','format','indexOf','isBlank','isEmail','isNumeric','join','lastIndexOf','length','lower','normalize','padEnd','padStart','parseJson','remove','repeat','replace','replaceAll','reverse','slice','slug','split','startsWith','stripHtml','substring','title','toBytes','toJson','trim','trimEnd','trimStart','truncate','unescapeHtml','upper','words'],'String operation');
family('array-api','items.',['all','any','append','at','average','chunk','clear','compact','concat','contains','count','difference','distinctBy','drop','each','every','filter','find','findIndex','first','flat','flatMap','group','groupBy','insert','intersect','isEmpty','join','last','map','max','min','partition','pluck','prepend','random','reduce','reject','removeAt','reverse','sample','shuffle','slice','some','sort','sortBy','sum','take','toMap','unique','uniqueBy','zip'],'Collection operation');
family('map-api','map.',['clear','containsKey','entries','filter','get','getOr','has','keys','mapValues','merge','remove','set','size','toJson','values'],'Map operation');
family('set-api','set.',['add','clear','contains','difference','intersect','remove','size','toArray','union'],'Set operation');
family('date-time','date.',['addDays','addMonths','addYears','day','daysBetween','endOfDay','endOfMonth','format','fromIso','isAfter','isBefore','isToday','month','now','parse','startOfDay','startOfMonth','subtractDays','toIso','weekday','year'],'Date operation');
family('date-time','time.',['add','format','fromUnix','hour','minute','now','second','sleep','toUnix'],'Time operation');
family('duration-api','duration.',['days','hours','milliseconds','minutes','parse','seconds','toHuman'],'Duration operation');
family('math-api','math.',['abs','acos','asin','atan','ceil','clamp','cos','floor','lerp','log','max','min','pow','random','round','sign','sin','sqrt','tan'],'Math operation');
family('number-api','number.',['between','clamp','format','isFinite','isInteger','parse','round','toFloat','toInt'],'Number operation');
family('validation','validate.',['accepted','alpha','alphaNumeric','array','between','bool','contains','date','email','endsWith','enum','file','image','integer','ip','json','length','matches','max','maxLength','maxSize','min','minLength','notEmpty','nullable','number','oneOf','password','phone','required','sameAs','startsWith','string','unique','url','uuid'],'Validation rule');
family('crypto-api','crypto.',['aesDecrypt','aesEncrypt','argonHash','argonVerify','base64Decode','base64Encode','constantTimeEqual','decrypt','encrypt','hash','hmac','md5','randomBytes','randomInt','sha256','sha512','sign','timingSafeEqual','uuid','verify'],'Cryptography helper');
family('auth-api','auth.',['can','changePassword','createSession','current','deleteAccount','hasPermission','impersonate','isGuest','isLogged','login','logout','refresh','register','require','requireGuest','requireRole','revokeAll','revokeSession','session','sessions','user','verifyEmail'],'Authentication runtime API');
family('session-api','session.',['create','destroy','get','id','ip','list','refresh','revoke','rotate','set','userAgent'],'Session runtime API');
family('database-api','query.',['all','any','avg','count','cursor','delete','distinct','exists','explain','first','groupBy','having','include','join','last','limit','max','min','offset','orderBy','paginate','pluck','select','stream','sum','take','where','whereIn','whereNot','with'],'NovaLite query operator');
family('database-api','db.',['backup','begin','checkpoint','close','commit','compact','health','migrate','open','optimize','profile','rollback','schema','transaction','vacuum'],'NovaLite database operation');
family('cache-api','cache.',['clear','decrement','delete','exists','get','getOrSet','increment','invalidate','keys','remember','set','stats','ttl'],'Cache operation');
family('queue-api','queue.',['cancel','clear','deadLetters','dequeue','enqueue','pause','peek','push','resume','retry','size','stats'],'Queue operation');
family('worker-api','worker.',['cancel','health','pause','resume','scale','stats','stop'],'Worker operation');
family('http-api','http.',['delete','download','get','head','patch','post','put','request','stream','upload'],'HTTP client operation');
family('response-api','response.',['cookie','file','header','html','json','redirect','status','stream','text'],'Server response operation');
family('request-api','request.',['body','cookie','cookies','header','headers','ip','method','param','params','query','url','userAgent'],'Server request access');
family('file-api','file.',['append','copy','delete','exists','extension','hash','mime','move','name','read','readBytes','rename','size','stream','temp','write','writeBytes'],'File-system operation');
family('folder-api','folder.',['copy','create','exists','list','move','remove','size','walk'],'Folder operation');
family('media-api','image.',['blur','compress','convert','crop','dimensions','fit','flip','format','metadata','optimize','resize','rotate','thumbnail','watermark'],'Image operation');
family('media-api','video.',['duration','frame','metadata','optimize','thumbnail','transcode'],'Video operation');
family('media-api','audio.',['duration','metadata','normalize','transcode','waveform'],'Audio operation');
family('mobile-api','device.',['battery','carrier','info','language','memory','model','network','orientation','platform','safeArea','theme'],'Device API');
family('mobile-api','camera.',['capture','flash','open','permission','record','switch'],'Camera API');
family('mobile-api','location.',['current','distance','geocode','permission','reverseGeocode','watch'],'Location API');
family('mobile-api','notification.',['cancel','channels','permission','requestPermission','schedule','sendLocal'],'Notification API');
family('mobile-api','biometric.',['available','enroll','verify'],'Biometric API');
family('desktop-api','window.',['center','close','focus','fullscreen','hide','maximize','minimize','open','resize','setTitle','show'],'Desktop window API');
family('desktop-api','clipboard.',['clear','read','readImage','write','writeImage'],'Clipboard API');
family('browser-api','browser.',['back','download','forward','history','location','notification','open','reload','storage'],'Browser API');
family('storage-api','storage.',['delete','download','exists','list','metadata','presign','put','url'],'Object storage API');
family('email-api','email.',['preview','send','sendBatch','template','validate'],'Email API');
family('notification-api','notify.',['broadcast','email','push','sms','user'],'Notification delivery API');
family('observability-api','metric.',['counter','gauge','histogram','increment','observe','set'],'Metrics API');
family('observability-api','trace.',['attribute','error','event','span','start'],'Tracing API');
family('logging-api','log.',['debug','error','fatal','info','structured','trace','warn'],'Logging API');
family('testing-api','test.',['clock','database','http','reset','seed','snapshot','user'],'Testing helper');
family('testing-api','expect.',['contains','deepEquals','equals','exists','false','greaterThan','lessThan','matches','not','null','status','throws','true'],'Assertion API');
family('commerce-api','money.',['add','allocate','convert','currency','format','multiply','subtract'],'Money operation');
family('commerce-api','payment.',['authorize','capture','charge','customer','invoice','paymentMethod','refund','subscription','webhook'],'Payment domain API');
family('commerce-api','billing.',['cancelPlan','changePlan','invoice','meter','portal','subscription','usage'],'Billing domain API');
family('ai-api','ai.',['chat','classify','embed','extract','generate','moderate','rerank','summarize','tool','transcribe','translate','vision'],'AI runtime API');
family('maps-api','map.',['addMarker','bounds','center','directions','geocode','route','setZoom'],'Map runtime API');
family('accessibility','a11y.',['announce','focus','label','liveRegion','role','tabOrder'],'Accessibility API');
family('compiler-api','compiler.',['ast','check','diagnostics','emit','format','ir','optimize','target','typeOf'],'Compiler tooling API');
family('tooling-api','project.',['build','check','clean','dist','doctor','files','format','graph','health','optimize','run','test'],'Project tooling API');


// v6.1 domain surface: composable APIs that keep the same parser/IR contract.
family('regex-api','regex.',['compile','escape','find','findAll','groups','isMatch','match','matches','replace','replaceAll','split','test','validate'],'Regular expression operation');
family('json-api','json.',['array','clone','decode','diff','encode','flatten','fromBytes','get','has','merge','object','parse','patch','path','pretty','remove','schema','set','stringify','toBytes','validate','values'],'JSON operation');
family('url-api','url.',['appendPath','decode','encode','fragment','host','join','normalize','origin','parse','path','port','protocol','query','queryParam','removeQuery','resolve','setQuery','toString'],'URL operation');
family('uuid-api','uuid.',['isValid','nil','parse','random','short','toBytes','toString','v4','v7'],'UUID operation');
family('color-api','color.',['alpha','blend','contrast','darken','fromHex','fromHsl','fromRgb','invert','isDark','isLight','lighten','mix','opacity','palette','toHex','toHsl','toRgb'],'Color operation');
family('decimal-api','decimal.',['abs','add','ceil','compare','divide','floor','format','from','max','min','multiply','pow','round','subtract'],'Precise decimal operation');
family('result-api','result.',['error','flatMap','isError','isOk','map','mapError','ok','orElse','recover','unwrap','unwrapOr'],'Result operation');
family('option-api','option.',['filter','flatMap','isNone','isSome','map','none','orElse','some','unwrap','unwrapOr'],'Optional value operation');
family('form-api','form.',['clearErrors','data','dirty','disable','enable','error','errors','field','focus','isDirty','isValid','patch','reset','set','setError','submit','touch','touched','validate','values','watch'],'Form runtime API');
family('router-api','router.',['back','canGoBack','current','forward','go','guard','history','match','navigate','params','prefetch','query','redirect','reload','replace','resolve','route','routes'],'Router operation');
family('websocket-api','websocket.',['broadcast','close','connect','disconnect','emit','isConnected','join','leave','on','once','ping','reconnect','rooms','send','state','subscribe','unsubscribe'],'WebSocket operation');
family('sse-api','sse.',['close','connect','emit','event','on','reconnect','send','state','subscribe'],'Server-sent event operation');
family('eventbus-api','eventBus.',['clear','emit','listeners','off','on','once','publish','removeAll','subscribe','unsubscribe'],'Event bus operation');
family('scheduler-api','scheduler.',['cancel','cancelAll','delay','every','jobs','pause','resume','runAt','schedule','status','timeout'],'Scheduler operation');
family('i18n-api','i18n.',['addLocale','currency','date','detect','exists','fallback','format','language','languages','load','locale','number','plural','relativeTime','setLocale','t','translate'],'Internationalization API');
family('locale-api','locale.',['collator','compare','currency','date','decimal','direction','language','list','number','percent','region','relativeTime'],'Locale operation');
family('search-api','search.',['add','autocomplete','boost','clear','configure','delete','facets','filter','highlight','index','indexMany','query','rebuild','remove','search','stats','suggest','synonyms','tokenize','update'],'Search engine API');
family('analytics-api','analytics.',['conversion','counter','event','funnel','identify','page','profile','revenue','screen','session','setUser','timing','track','trait','user','view'],'Analytics API');
family('feature-api','feature.',['disable','enable','enabled','experiment','get','isEnabled','list','override','percentage','reset','rollout','variant'],'Feature flag API');
family('permission-api','permission.',['all','allows','can','check','deny','grants','has','require','revoke','roles','scope'],'Permission API');
family('role-api','role.',['addPermission','assign','create','delete','has','permissions','removePermission','users'],'Role API');
family('secret-api','secret.',['delete','exists','get','list','mask','rotate','set','version'],'Secret management API');
family('config-api','config.',['all','defaults','get','has','load','merge','reload','require','set','snapshot'],'Configuration API');
family('env-api','env.',['all','bool','exists','get','int','list','mode','number','require','string'],'Environment API');
family('schema-api','schema.',['array','bool','date','datetime','email','enum','file','infer','integer','json','literal','map','nullable','number','object','optional','parse','refine','string','transform','union','url','uuid','validate'],'Schema API');
family('model-api','model.',['count','create','delete','exists','fields','find','findMany','first','last','relations','schema','update','upsert','validate'],'NovaLite model API');
family('migration-api','migration.',['addColumn','addIndex','alterColumn','apply','createTable','dropColumn','dropIndex','dropTable','history','plan','preview','renameColumn','renameTable','rollback','status'],'Migration operation');
family('index-api','index.',['analyze','columns','create','drop','exists','rebuild','recommend','stats','unique'],'Database index operation');
family('realtime-api','realtime.',['broadcast','channel','connect','disconnect','presence','publish','state','subscribe','unsubscribe','watch'],'Realtime API');
family('sync-api','sync.',['conflicts','download','flush','merge','pause','pending','pull','push','resolve','resume','status','strategy','upload'],'Sync engine API');
family('offline-api','offline.',['cache','clear','disable','enable','isOffline','pending','queue','ready','sync','whenOnline'],'Offline runtime API');
family('upload-api','upload.',['abort','chunk','complete','create','delete','multipart','pause','progress','resume','sign','start','status','validate'],'Upload API');
family('stream-api','stream.',['buffer','cancel','collect','filter','flatMap','from','map','merge','pipe','read','reduce','take','transform','write'],'Streaming API');
family('csv-api','csv.',['columns','decode','encode','fromRows','parse','read','stream','toRows','write'],'CSV operation');
family('xml-api','xml.',['decode','encode','find','parse','query','stringify','validate'],'XML operation');
family('markdown-api','markdown.',['excerpt','headings','parse','render','sanitize','strip','toHtml','toc'],'Markdown operation');
family('document-api','pdf.',['create','extractText','merge','metadata','pageCount','render','split','thumbnail'],'PDF operation');
family('compression-api','compression.',['brotli','deflate','gzip','gunzip','unzip','zip'],'Compression operation');
family('archive-api','archive.',['add','create','entries','extract','list','open','remove','verify'],'Archive operation');
family('process-api','process.',['args','cwd','env','exec','exit','id','kill','memory','platform','run','spawn','uptime'],'Process API');
family('system-api','system.',['architecture','cpu','hostname','memory','openUrl','platform','tempDir','user','version'],'System API');
family('network-api','network.',['addresses','download','interfaces','isOnline','latency','listen','ping','portAvailable','resolve','upload'],'Network API');
family('dns-api','dns.',['lookup','mx','resolve','reverse','txt'],'DNS API');
family('tls-api','tls.',['certificate','connect','expires','fingerprint','inspect','verify'],'TLS API');
family('resilience-api','circuitBreaker.',['close','execute','failures','halfOpen','open','reset','state'],'Circuit breaker API');
family('resilience-api','retry.',['attempt','backoff','budget','exponential','fixed','jitter','policy'],'Retry API');
family('lock-api','lock.',['acquire','extend','isHeld','release','run','tryAcquire'],'Lock API');
family('transaction-api','transaction.',['afterCommit','begin','commit','isActive','retry','rollback','run'],'Transaction API');
family('profiler-api','profiler.',['begin','cpu','database','end','flamegraph','memory','network','report','sample','snapshot','span','summary'],'Profiler API');
family('debugger-api','debugger.',['breakpoint','continue','evaluate','inspect','locals','pause','resume','stack','stepInto','stepOut','stepOver','watch'],'Debugger API');
family('ide-api','ide.',['command','diagnostic','document','editor','focus','openFile','panel','quickFix','reveal','selection','showMessage','status','symbol','terminal','workspace'],'IDE integration API');
family('package-api','package.',['add','audit','dependencies','info','install','list','lock','outdated','publish','remove','search','update','version'],'Package manager API');
family('extension-api','extension.',['activate','capabilities','disable','enable','info','install','list','permissions','reload','remove','update'],'Extension manager API');
family('cloud-api','cloud.',['autoscale','database','dns','function','health','logs','objectStorage','queue','region','secret','service','status','volume'],'Cloud API');
family('container-api','container.',['build','exec','health','image','inspect','logs','network','ports','pull','push','restart','run','start','stop'],'Container API');
family('source-control','git.',['add','branch','checkout','commit','diff','fetch','log','merge','pull','push','remote','reset','restore','stage','status','tag'],'Git operation');
family('source-control','sourceControl.',['branches','changes','commit','diff','history','publish','refresh','stage','status','sync'],'Source-control IDE API');
family('security-api','security.',['audit','checkHeaders','encryptAtRest','headers','policy','rateLimit','scan','score','secrets','sessions','threats','validateRedirect'],'Security API');
family('rate-limit-api','rateLimit.',['allow','bucket','check','consume','key','remaining','reset','retryAfter','rule'],'Rate limiting API');
family('audit-api','audit.',['actor','event','export','find','record','resource','search','timeline'],'Audit logging API');
family('notification-center-api','inbox.',['archive','count','markAllRead','markRead','mute','push','read','search','unread'],'Notification inbox API');
family('commerce-api','invoice.',['cancel','create','due','issue','items','markPaid','number','preview','send','status','total'],'Invoice domain API');
family('commerce-api','subscription.',['cancel','changePlan','create','current','pause','resume','status','usage'],'Subscription domain API');

// Daily-use surface is intentionally inserted before the large compatibility catalog so autocomplete/search favors common work.
entries.push(...DAILY_LANGUAGE_CATALOG);
entries.push(...GENERAL_PURPOSE_LANGUAGE_CATALOG);
entries.push(...ENTERPRISE_LANGUAGE_CATALOG);
entries.push(...capabilityCatalogToLanguage(GENERATED_CAPABILITY_CATALOG));
for(const resource of RESOURCE_TYPES)for(const action of RESOURCE_ACTIONS)entries.push({label:`platform.${resource}.${action}`,category:'platform-runtime-api',kind:'platform-runtime-api',detail:`Executable persistent ${resource} ${action} operation backed by the Swith control plane`,snippet:`platform.${resource}.${action}("name")`});

// v7700: promote the curated 1500-name application surface without duplicating names already present in v7600.
const APPLICATION_DAILY_PREEXISTING=new Set(entries.map(x=>x.label));
const APPLICATION_DAILY_NEW=APPLICATION_DAILY_CATALOG.filter(x=>!APPLICATION_DAILY_PREEXISTING.has(x.label));
entries.push(...APPLICATION_DAILY_NEW);
export const APPLICATION_DAILY_NEW_COUNT=APPLICATION_DAILY_NEW.length;
export const APPLICATION_DAILY_OVERLAP_COUNT=APPLICATION_DAILY_COUNT-APPLICATION_DAILY_NEW_COUNT;

export const LANGUAGE_CATALOG=Object.freeze(entries.map((entry,index)=>{
  const curated=APPLICATION_DAILY_LABEL_SET.has(entry.label);
  return Object.freeze({...entry,...(curated?{daily:true,applicationDaily:true,curated:true,priority:Math.max(Number(entry.priority)||0,260)}:{}),index});
}));
export const LANGUAGE_COMMANDS=Object.freeze([...new Set(LANGUAGE_CATALOG.map(x=>x.label))]);
export const LANGUAGE_CATEGORIES=Object.freeze([...new Set(LANGUAGE_CATALOG.map(x=>x.category))].sort());

const COMMAND_INDEX=new Map(),CATEGORY_INDEX=new Map(),TOKEN_INDEX=new Map(),PREFIX_INDEX=new Map();
function tokensFor(entry){return [...new Set(`${entry.label} ${entry.category} ${entry.detail}`.toLowerCase().split(/[^a-z0-9_.-]+/).filter(Boolean))]}
for(const entry of LANGUAGE_CATALOG){
  if(!COMMAND_INDEX.has(entry.label))COMMAND_INDEX.set(entry.label,entry);
  if(!CATEGORY_INDEX.has(entry.category))CATEGORY_INDEX.set(entry.category,[]);CATEGORY_INDEX.get(entry.category).push(entry);
  for(const token of tokensFor(entry)){if(!TOKEN_INDEX.has(token))TOKEN_INDEX.set(token,new Set());TOKEN_INDEX.get(token).add(entry.index)}
  const lower=entry.label.toLowerCase();for(let i=1;i<=Math.min(24,lower.length);i++){const prefix=lower.slice(0,i);if(!PREFIX_INDEX.has(prefix))PREFIX_INDEX.set(prefix,[]);const list=PREFIX_INDEX.get(prefix);if(list.length<250)list.push(entry.index)}
}
for(const [k,v] of CATEGORY_INDEX)CATEGORY_INDEX.set(k,Object.freeze(v));

function fuzzy(label,query){
  const l=label.toLowerCase(),q=query.toLowerCase();if(!q)return 1;if(l===q)return 2000;if(l.startsWith(q))return 1600-q.length;if(l.includes(q))return 1200-Math.min(300,l.indexOf(q)*4);
  let qi=0,gaps=0,last=-1;for(let i=0;i<l.length&&qi<q.length;i++)if(l[i]===q[qi]){if(last>=0)gaps+=i-last-1;last=i;qi++}return qi===q.length?Math.max(30,700-gaps*8-l.length):0;
}
function candidateIndexes(query){
  const q=query.toLowerCase();if(PREFIX_INDEX.has(q))return new Set(PREFIX_INDEX.get(q));const pieces=q.split(/\s+/).filter(Boolean),sets=[];
  for(const piece of pieces){const exact=TOKEN_INDEX.get(piece);if(exact)sets.push(exact)}
  if(!sets.length)return null;return new Set([...sets[0]].filter(x=>sets.every(s=>s.has(x))));
}
export function searchLanguage(query='',options={}){
  const q=String(query).trim().toLowerCase(),limit=Math.max(1,Math.min(500,Number(options.limit)||80)),category=options.category||null,kind=options.kind||null;
  let source=category?(CATEGORY_INDEX.get(category)||[]):LANGUAGE_CATALOG;if(!q)return source.filter(x=>!kind||x.kind===kind).slice(0,limit);
  const candidates=candidateIndexes(q);if(candidates)source=[...candidates].map(i=>LANGUAGE_CATALOG[i]);
  return source.filter(x=>(!category||x.category===category)&&(!kind||x.kind===kind)).map(entry=>({entry,score:fuzzy(`${entry.label} ${entry.detail} ${entry.category}`,q)+(entry.daily?350:0)+(Number(entry.priority)||0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.entry.label.length-b.entry.label.length||a.entry.label.localeCompare(b.entry.label)).slice(0,limit).map(x=>x.entry);
}
export function commandInfo(label){return COMMAND_INDEX.get(String(label))||null}
export function commandsInCategory(category){return CATEGORY_INDEX.get(String(category))||Object.freeze([])}
export function suggestCommands(label,{limit=8}={}){const q=String(label||'').trim();if(!q)return[];return searchLanguage(q,{limit:Math.max(limit*4,20)}).filter(x=>x.label!==q).slice(0,limit)}
export function languageStats(){
  const duplicateCount=LANGUAGE_CATALOG.length-LANGUAGE_COMMANDS.length,byCategory=Object.fromEntries([...CATEGORY_INDEX].map(([k,v])=>[k,v.length]).sort((a,b)=>b[1]-a[1]));
  const dailyFamilies=new Set([...DAILY_LANGUAGE_FAMILIES,...GENERAL_PURPOSE_LANGUAGE_FAMILIES,...APPLICATION_DAILY_FAMILIES]);
  const dailyUnique=new Set([...DAILY_LANGUAGE_CATALOG,...GENERAL_PURPOSE_LANGUAGE_CATALOG,...APPLICATION_DAILY_CATALOG].map(x=>x.label)).size;
  return Object.freeze({version:'7700.0',entries:LANGUAGE_CATALOG.length,uniqueCommands:LANGUAGE_COMMANDS.length,categories:LANGUAGE_CATEGORIES.length,duplicateCount,dailyUse:{entries:dailyUnique,baseEntries:DAILY_LANGUAGE_COUNT,generalPurposeEntries:GENERAL_PURPOSE_LANGUAGE_COUNT,generalPurposeCanonicalEntries:GENERAL_PURPOSE_CANONICAL_COUNT,curatedApplicationEntries:APPLICATION_DAILY_COUNT,curatedApplicationNewEntries:APPLICATION_DAILY_NEW_COUNT,curatedApplicationOverlap:APPLICATION_DAILY_OVERLAP_COUNT,families:dailyFamilies.size},byCategory,index:{tokens:TOKEN_INDEX.size,prefixes:PREFIX_INDEX.size}});
}
export function validateLanguageCatalog(){
  const issues=[];for(const entry of LANGUAGE_CATALOG){if(!entry.label)issues.push({index:entry.index,code:'LANG_EMPTY_LABEL'});if(!entry.category)issues.push({index:entry.index,code:'LANG_EMPTY_CATEGORY'});if(!entry.detail)issues.push({index:entry.index,label:entry.label,code:'LANG_EMPTY_DETAIL'});if(typeof entry.snippet!=='string')issues.push({index:entry.index,label:entry.label,code:'LANG_INVALID_SNIPPET'})}
  return Object.freeze({ok:issues.length===0,issues:Object.freeze(issues),stats:languageStats()});
}
