import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/web/ui-commands.js',area:'targets',role:'ui-commands',version:'7700.0.0'});
import {esc} from '../utils.js';
import {renderHtmlCommand} from './html-primitives.js';
import {canonicalWebCommand,semanticInputType} from './semantic-aliases.js';

const unquote=s=>String(s??'').replace(/^['"]|['"]$/g,'');
const quoted=args=>args.filter(x=>/^".*"$|^'.*'$/.test(String(x))).map(unquote);
const has=(args,x)=>args.includes(x);
const after=(args,key)=>{const i=args.indexOf(key);return i>=0?unquote(args[i+1]):null};
const firstText=args=>quoted(args)[0]??unquote(args[0]??'');
const secondText=args=>quoted(args)[1]??unquote(args[1]??'');
const templateAttr=value=>String(value).includes('{{')?` data-swith-template="${esc(value)}"`:'';
function actionAttrs(args){
  const arrow=args.indexOf('->');if(arrow<0)return '';
  let a=args.slice(arrow+1);if(a[1]==='.'&&a[2])a=[`${a[0]}.${a[2]}`,...a.slice(3)];const kind=a[0]||'',target=unquote(a[1]||'');
  if(kind==='switch'||kind==='navigate'||kind==='replace')return ` data-action="route" data-target="${esc(target)}"`;
  if(kind==='auth.login'||kind==='auth.register')return ` data-action="auth-in" data-auth-mode="${kind==='auth.register'?'register':'login'}" data-target="${esc(target||'Dashboard')}"`;
  if(kind==='rpc')return ` data-action="rpc" data-rpc="${esc(target)}" data-rpc-args="${esc(a.slice(2).map(unquote).join(','))}"`;
  if(kind==='workflow'||kind==='flow')return ` data-action="workflow" data-workflow="${esc(target)}"`;
  if(kind==='auth.logout')return ` data-action="auth-out" data-target="${esc(target||'Login')}"`;
  if(kind==='toast')return ` data-action="toast" data-target="${esc(a.slice(1).map(unquote).join(' '))}"`;
  if(kind==='back')return ` data-action="back"`;
  if(kind==='open'||kind==='modal.open'||kind==='sheet.open')return ` data-action="open" data-target="${esc(target)}"`;
  if(kind==='close'||kind==='modal.close'||kind==='sheet.close')return ` data-action="close" data-target="${esc(target)}"`;
  if(kind==='set')return ` data-action="state-set" data-key="${esc(target)}" data-value="${esc(unquote(a[2]??''))}"`;
  if(kind==='toggle')return ` data-action="state-toggle" data-key="${esc(target)}"`;
  if(kind==='increment')return ` data-action="state-increment" data-key="${esc(target)}"`;
  return ` data-action="custom" data-target="${esc(a.join(' '))}"`;
}
function variant(args){return ['primary','ghost','danger','success','warning','active'].find(x=>args.includes(x))||''}
function input(c,type='text'){const a=c.args||[],label=firstText(a),ph=after(a,'placeholder')||label,bind=after(a,'bind')||'';return `<label class="sw-field"><span>${esc(label)}</span><input type="${type}" placeholder="${esc(ph)}" data-bind="${esc(bind)}"></label>`}

export function renderCommand(c,registry=null){
  const originalCommand=c.command;
  const custom=registry?.uiRenderers?.get(originalCommand)?.render;if(custom)return custom(c,{esc});const component=registry?.uiComponents?.get(originalCommand)?.render;if(component)return component(c,{esc});
  const semanticType=semanticInputType(originalCommand),canonical=canonicalWebCommand(originalCommand);if(canonical!==originalCommand)c={...c,command:canonical};
  const a=c.args||[],label=firstText(a),v=variant(a);
  if(semanticType&&c.command==='input')return input(c,semanticType);
  switch(c.command){
    case 'title':return `<h1 class="sw-title"${templateAttr(label)}>${esc(label)}</h1>`;
    case 'heading':{const lvl=Math.max(1,Math.min(4,Number(after(a,'level')||2)));return `<h${lvl} class="sw-heading"${templateAttr(label)}>${esc(label)}</h${lvl}>`}
    case 'subtitle':return `<h3 class="sw-subtitle"${templateAttr(label)}>${esc(label)}</h3>`;
    case 'text':return `<p class="sw-text"${templateAttr(label)}>${esc(label)}</p>`;
    case 'caption':return `<span class="sw-caption"${templateAttr(label)}>${esc(label)}</span>`;
    case 'code':return `<code class="sw-code">${esc(label)}</code>`;
    case 'button':case 'submit':return `<button class="sw-button ${esc(v)}"${actionAttrs(a)}>${esc(label)}</button>`;
    case 'link':return `<button class="sw-link ${esc(v)}"${actionAttrs(a)}>${esc(label)}</button>`;
    case 'input':case 'searchInput':return input(c,c.command==='searchInput'?'search':'text');
    case 'passwordInput':return input(c,'password');
    case 'numberInput':return input(c,'number');
    case 'filePicker':return `<label class="sw-field"><span>${esc(label)}</span><input type="file"></label>`;
    case 'colorPicker':return `<label class="sw-field sw-color-field"><span>${esc(label)}</span><input type="color" data-bind="${esc(after(a,'bind')||'')}"></label>`;
    case 'slider':{const bind=after(a,'bind')||'',min=after(a,'min')||0,max=after(a,'max')||100;return `<label class="sw-field"><span>${esc(label)}</span><input type="range" min="${esc(min)}" max="${esc(max)}" data-bind="${esc(bind)}"></label>`}
    case 'textarea':{const bind=after(a,'bind')||'';return `<label class="sw-field"><span>${esc(label)}</span><textarea data-bind="${esc(bind)}" placeholder="${esc(after(a,'placeholder')||label)}"></textarea></label>`}
    case 'datePicker':return input(c,'date');case 'timePicker':return input(c,'time');
    case 'select':{const bind=after(a,'bind')||'';return `<label class="sw-field"><span>${esc(label)}</span><select data-bind="${esc(bind)}"><option>${esc(secondText(a)||'Select…')}</option></select></label>`}
    case 'switchInput':case 'checkbox':{const bind=after(a,'bind')||'';return `<label class="sw-toggle"><input type="checkbox" data-bind="${esc(bind)}" ${has(a,'false')?'':'checked'}><i></i><span>${esc(label)}</span></label>`}
    case 'badge':case 'chip':case 'pill':return `<span class="sw-badge ${esc(v)}">${esc(label)}</span>`;
    case 'avatar':return `<span class="sw-avatar">${esc(label.slice(0,3))}</span>`;
    case 'avatarGroup':{const qs=quoted(a).length?quoted(a):['A','B','C'];return `<div class="sw-avatar-group">${qs.slice(0,5).map(x=>`<span class="sw-avatar">${esc(x.slice(0,2))}</span>`).join('')}</div>`}
    case 'iconButton':return `<button class="sw-icon-action ${esc(v)}"${actionAttrs(a)} aria-label="${esc(label)}">${esc(secondText(a)||label||'◆')}</button>`;
    case 'breadcrumb':{const parts=(quoted(a)[0]||label||'Home').split('/').filter(Boolean);return `<nav class="sw-breadcrumb">${parts.map((x,i)=>`<span>${esc(x)}</span>${i<parts.length-1?'<i>›</i>':''}`).join('')}</nav>`}
    case 'segmented':{const values=(quoted(a)[0]||label||'One,Two,Three').split(',');return `<div class="sw-segmented">${values.map((x,i)=>`<button class="${i===0?'active':''}">${esc(x.trim())}</button>`).join('')}</div>`}
    case 'pagination':return `<nav class="sw-pagination"><button>‹</button><button class="active">1</button><button>2</button><button>3</button><button>›</button></nav>`;
    case 'rating':{const n=Math.max(1,Math.min(5,Number(a.find(x=>/^\d+$/.test(x))||5)));return `<div class="sw-rating" aria-label="${n} of 5">${'★'.repeat(n)}${'☆'.repeat(5-n)}</div>`}
    case 'metric':case 'stat':{const qs=quoted(a),value=qs[1]||secondText(a)||'',trend=after(a,'trend')||qs[2]||'';return `<article class="sw-metric"><span>${esc(qs[0]||label)}</span><strong>${esc(value)}</strong>${trend?`<small>${esc(trend)}</small>`:''}</article>`}
    case 'alert':case 'banner':return `<div class="sw-alert ${esc(v||a.at(-1)||'info')}"><span class="sw-alert-dot"></span><span>${esc(label)}</span></div>`;
    case 'progress':{const n=Math.max(0,Math.min(100,Number(a.find(x=>/^\d+$/.test(x))||0)));return `<div class="sw-progress"><div><span>${esc(label)}</span><b>${n}%</b></div><i><span style="width:${n}%"></span></i></div>`}
    case 'gauge':{const n=Math.max(0,Math.min(100,Number(a.find(x=>/^\d+$/.test(x))||72)));return `<div class="sw-gauge" style="--value:${n}"><div><b>${n}%</b><span>${esc(label)}</span></div></div>`}
    case 'sparkline':return `<svg class="sw-sparkline" viewBox="0 0 120 34" role="img"><polyline fill="none" stroke="currentColor" stroke-width="3" points="0,28 14,23 27,25 40,15 55,20 70,9 83,13 98,5 120,8"/></svg>`;
    case 'chart':return `<div class="sw-chart"><div class="sw-chart-head"><span>${esc(label||'Chart')}</span><b>Live</b></div><div class="sw-chart-bars">${[42,68,51,84,61,93,74,100,82,95,88,110].map(n=>`<i style="height:${n/1.25}px"></i>`).join('')}</div></div>`;
    case 'spacer':return `<div class="sw-spacer" style="height:${Math.max(4,Number(a[0])||16)}px"></div>`;
    case 'divider':return `<hr class="sw-divider">`;
    case 'spinner':return `<span class="sw-spinner"></span>`;
    case 'skeleton':return `<div class="sw-skeleton"></div>`;
    case 'icon':return `<span class="sw-icon">${esc(label||'◆')}</span>`;
    case 'image':return `<img class="sw-image" src="${esc(label)}" alt="${esc(after(a,'alt')||'')}">`;
    case 'video':return `<video class="sw-media" controls src="${esc(label)}"></video>`;
    case 'audio':return `<audio class="sw-audio" controls src="${esc(label)}"></audio>`;
    case 'markdown':return `<div class="sw-markdown">${esc(label)}</div>`;
    case 'keyValue':return `<div class="sw-key-value"><span>${esc(label)}</span><b>${esc(secondText(a)||after(a,'value')||'—')}</b></div>`;
    case 'listItem':return `<div class="sw-list-item"><span class="sw-list-dot"></span><div><b>${esc(label)}</b><small>${esc(secondText(a)||'')}</small></div><span>›</span></div>`;
    case 'timeline':return `<div class="sw-timeline-item"><i></i><div><b>${esc(label||'Timeline event')}</b><small>${esc(secondText(a)||'Just now')}</small></div></div>`;
    case 'empty':return `<div class="sw-empty"><strong>${esc(label)}</strong><span>No data to display yet.</span></div>`;
    case 'callout':return `<aside class="sw-callout ${esc(v||'info')}"><b>${esc(label||'Note')}</b><span>${esc(secondText(a)||'')}</span></aside>`;
    case 'dropZone':case 'uploadArea':return `<label class="sw-drop-zone"><input type="file" hidden multiple><span class="sw-drop-icon">⇧</span><b>${esc(label||'Drop files here')}</b><small>${esc(secondText(a)||'Drag & drop or click to browse')}</small></label>`;
    case 'dateRangePicker':return `<label class="sw-field"><span>${esc(label||'Date range')}</span><div class="sw-date-range"><input type="date"><i>→</i><input type="date"></div></label>`;
    case 'numberStepper':{const bind=after(a,'bind')||'';return `<label class="sw-stepper"><span>${esc(label||'Amount')}</span><div><button type="button" data-step="-1">−</button><input type="number" value="${esc(after(a,'value')||1)}" data-bind="${esc(bind)}"><button type="button" data-step="1">+</button></div></label>`}
    case 'passwordStrength':{const n=Math.max(1,Math.min(4,Number(a.find(x=>/^\d+$/.test(x))||3)));return `<div class="sw-password-strength"><div>${[1,2,3,4].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</div><span>${['','Weak','Fair','Good','Strong'][n]}</span></div>`}
    case 'filterBar':return `<div class="sw-filter-bar"><button class="active">All</button><button>Active</button><button>Recent</button><span></span><button>Filters +</button></div>`;
    case 'userMenu':return `<button class="sw-user-menu"><span class="sw-avatar">${esc((label||'US').slice(0,2))}</span><div><b>${esc(label||'User')}</b><small>${esc(secondText(a)||'Workspace')}</small></div><i>⌄</i></button>`;
    case 'stepper':{const names=(quoted(a)[0]||label||'Details,Configure,Review').split(',');return `<ol class="sw-steps">${names.map((x,i)=>`<li class="${i===0?'active':''}"><i>${i+1}</i><span>${esc(x.trim())}</span></li>`).join('')}</ol>`}
    case 'kanban':return `<div class="sw-kanban"><section><header>Backlog <b>3</b></header><article>Research requirements</article><article>Design API</article></section><section><header>In progress <b>2</b></header><article class="accent">Build Swith module</article><article>Write tests</article></section><section><header>Done <b>4</b></header><article>Project bootstrap</article></section></div>`;
    case 'notificationCenter':return `<div class="sw-notification-center"><article><i></i><div><b>${esc(label||'Build completed')}</b><small>${esc(secondText(a)||'Just now')}</small></div></article><article><i></i><div><b>DIST verified</b><small>2 minutes ago</small></div></article></div>`;
    case 'descriptionList':case 'propertyGrid':return `<dl class="sw-property-grid"><div><dt>Status</dt><dd>Ready</dd></div><div><dt>Runtime</dt><dd>Swith</dd></div><div><dt>Target</dt><dd>Web</dd></div></dl>`;
    case 'dataGrid':case 'treeTable':return `<div class="sw-data-grid"><div class="sw-data-grid-head"><b>${esc(label||'Data')}</b><button>Columns</button></div><div class="sw-data-grid-row head"><span>Name</span><span>Status</span><span>Updated</span></div><div class="sw-data-grid-row"><span>Workspace</span><span><em>Active</em></span><span>now</span></div><div class="sw-data-grid-row"><span>Runtime</span><span><em>Healthy</em></span><span>1m</span></div></div>`;
    case 'fileTree':case 'tree':return `<div class="sw-tree"><div>▾ <b>${esc(label||'src')}</b></div><div class="child">◇ app.swith</div><div class="child">▸ components</div><div class="child">▸ server</div></div>`;
    case 'heatmap':return `<div class="sw-heatmap">${Array.from({length:42},(_,i)=>`<i style="--heat:${(i*37)%100}%"></i>`).join('')}</div>`;
    case 'radarChart':return `<div class="sw-radar"><svg viewBox="0 0 120 120"><polygon class="grid" points="60,8 108,40 91,101 29,101 12,40"/><polygon class="value" points="60,19 94,43 83,88 35,91 23,44"/></svg><span>${esc(label||'Quality')}</span></div>`;
    case 'editableText':return `<span class="sw-editable" contenteditable="true">${esc(label||'Click to edit')}</span>`;
    case 'richText':return `<div class="sw-rich-text"><div><button><b>B</b></button><button><i>I</i></button><button>↗</button></div><p contenteditable="true">${esc(label||'Start writing…')}</p></div>`;
    case 'floatingAction':return `<button class="sw-fab"${actionAttrs(a)}>＋</button>`;
    case 'splitButton':return `<div class="sw-split-button"><button class="sw-button primary"${actionAttrs(a)}>${esc(label||'Run')}</button><button class="sw-button primary">⌄</button></div>`;
    case 'formGroup':return `<fieldset class="sw-form-group"><legend>${esc(label||'Details')}</legend><span>${esc(secondText(a)||'Grouped form fields')}</span></fieldset>`;
    case 'inspector':return `<aside class="sw-preview-inspector"><header>${esc(label||'Inspector')}</header><div><span>Type</span><b>Component</b></div><div><span>Visible</span><b>true</b></div></aside>`;
    case 'zoom':return `<div class="sw-zoom"><button>−</button><span>${esc(label||'100%')}</span><button>＋</button></div>`;
    case 'rpcLoad':{const fn=firstText(a)||unquote(a[0]||''),into=after(a,'into')||unquote(a[a.indexOf('into')+1]||'rpcData');return `<span hidden data-rpc-load="${esc(fn)}" data-rpc-state="${esc(into)}"></span>`}
    case 'rpcTable':{const fn=firstText(a)||unquote(a[0]||''),field=after(a,'field')||'',cols=(after(a,'columns')||'id').split(',').map(x=>x.trim()).filter(Boolean);return `<section class="sw-table-card" data-rpc-table="${esc(fn)}" data-rpc-field="${esc(field)}" data-rpc-columns="${esc(cols.join(','))}"><header><div><span class="sw-caption">LIVE RPC</span><h3>${esc(secondText(a)||fn)}</h3></div><span class="sw-status">runtime</span></header><div class="sw-table-wrap"><table><thead><tr>${cols.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody><tr><td colspan="${cols.length}">Waiting for runtime…</td></tr></tbody></table></div></section>`}
    case 'toast':return `<div class="sw-inline-toast"><i>✓</i><span>${esc(label||'Action completed')}</span></div>`;
    case 'columns':return '';
    case 'rowdata':return '';
    case 'brand':return `<div class="sw-brand"><span>S</span><b>${esc(label)}</b></div>`;
    default:{const html=renderHtmlCommand(c,{actionAttrs});return html??''}
  }
}

export function tableData(block){
  const title=firstText(block.head?.slice(1)||[])||block.name||'Table';let columns=[],rows=[];
  for(const n of block.body||[]){if(n.op!=='command')continue;if(n.command==='columns')columns=quoted(n.args)[0]?.split(',').map(x=>x.trim())||[];if(n.command==='rowdata')rows.push((quoted(n.args)[0]||'').split(',').map(x=>x.trim()))}
  return {title,columns,rows};
}
export const commandHelpers={unquote,quoted,after,firstText,actionAttrs};
