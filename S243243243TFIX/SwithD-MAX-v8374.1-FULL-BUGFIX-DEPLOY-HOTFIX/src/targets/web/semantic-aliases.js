import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/web/semantic-aliases.js',area:'targets',role:'semantic-aliases',version:'7700.0.0'});

const BLOCK_ALIASES=Object.freeze({
  'ui.page':'section','ui.section':'section','ui.container':'div','ui.stack':'stack','ui.row':'row','ui.column':'column',
  'ui.grid':'grid','ui.flex':'row','ui.wrap':'row','ui.card':'card','ui.panel':'panel','ui.surface':'card','ui.box':'div',
  'ui.group':'div','ui.fragment':'div','ui.region':'section','ui.header':'header','ui.footer':'footer','ui.main':'main',
  'ui.aside':'aside','ui.nav':'nav','ui.toolbar':'toolbar','ui.topbar':'topbar','ui.sidebar':'sidebar','ui.bottombar':'toolbar',
  'ui.dock':'toolbar','ui.center':'column','ui.cluster':'row','ui.split':'split','ui.inset':'div','ui.overlay':'div',
  'ui.layer':'div','ui.scroll':'scroll','ui.sticky':'div','ui.resizable':'div','ui.collapsible':'div','ui.expandable':'div',
  'ui.draggable':'div','ui.droppable':'div','ui.sortable':'div','ui.virtualList':'virtualList','ui.virtualGrid':'grid',
  'ui.masonry':'grid','ui.carousel':'row','ui.tabs':'tabs','ui.accordion':'column'
});

const COMMAND_ALIASES=Object.freeze({
  'text.inline':'caption','text.heading':'heading','text.paragraph':'text','text.label':'caption','text.caption':'caption',
  'text.small':'caption','text.strong':'text','text.emphasis':'text','text.code':'code','text.pre':'code','text.blockquote':'callout',
  'text.link':'link','text.rich':'markdown','text.markdown':'markdown','text.html':'markdown',
  'media.icon':'icon','media.image':'image','media.picture':'image','media.avatar':'avatar','media.badge':'badge','media.chip':'chip',
  'media.tag':'badge','media.status':'badge','media.metric':'metric','media.counter':'metric','media.progress':'progress',
  'media.spinner':'spinner','media.skeleton':'skeleton','media.video':'video','media.audio':'audio','media.chart':'chart',
  'media.sparkline':'sparkline','media.timeline':'timeline','media.stepper':'stepper','media.breadcrumb':'breadcrumb',
  'media.separator':'divider','media.tooltip':'callout','media.popover':'callout','media.callout':'callout','media.banner':'banner',
  'media.emptyState':'empty','media.errorState':'alert','media.successState':'alert','media.loadingState':'skeleton',
  'notify.info':'toast','notify.success':'toast','notify.warning':'toast','notify.error':'toast',
  'toast.info':'toast','toast.success':'toast','toast.warning':'toast','toast.error':'toast'
});

const INPUT_ALIASES=Object.freeze({
  'input.text':['input','text'],'input.email':['input','email'],'input.password':['input','password'],'input.number':['input','number'],
  'input.tel':['input','tel'],'input.url':['input','url'],'input.search':['input','search'],'input.date':['input','date'],
  'input.time':['input','time'],'input.datetime':['input','datetime-local'],'input.month':['input','month'],'input.week':['input','week'],
  'input.color':['colorPicker','color'],'input.range':['slider','range'],'input.file':['filePicker','file'],'input.files':['filePicker','file'],
  'input.hidden':['input','hidden'],'input.checkbox':['checkbox','checkbox'],'input.radio':['radio','radio'],'input.switch':['switchInput','checkbox'],
  'input.toggle':['switchInput','checkbox'],'input.slider':['slider','range'],'input.textarea':['textarea','textarea'],
  'input.select':['select','select'],'input.multiSelect':['multiSelect','select'],'input.autocomplete':['input','text'],
  'input.combobox':['select','select'],'input.currency':['numberInput','number'],'input.percent':['numberInput','number'],
  'input.slug':['input','text'],'input.tags':['input','text'],'input.address':['input','text'],'input.location':['input','text'],
  'input.otp':['input','text'],'input.pin':['passwordInput','password'],'input.duration':['numberInput','number']
});

export function canonicalWebBlock(name){return BLOCK_ALIASES[name]||name}
export function canonicalWebCommand(name){return INPUT_ALIASES[name]?.[0]||COMMAND_ALIASES[name]||name}
export function semanticInputType(name){return INPUT_ALIASES[name]?.[1]||null}
export const WEB_SEMANTIC_BLOCK_ALIASES=BLOCK_ALIASES;
export const WEB_SEMANTIC_COMMAND_ALIASES=COMMAND_ALIASES;
