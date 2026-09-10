import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/web/html-primitives.js',area:'targets',role:'daily-html-primitives',version:'7500.0.0'});
import {esc} from '../utils.js';

const REAL_TAGS='div span p a button textarea select option optgroup label form fieldset legend datalist output progress meter h1 h2 h3 h4 h5 h6 header footer main nav section article aside address blockquote pre code strong em b i u s small mark sub sup q cite abbr time data var samp kbd br hr ul ol li dl dt dd table caption colgroup col thead tbody tfoot tr th td img picture source video audio track canvas svg path g circle rect line polyline polygon ellipse defs symbol use iframe embed object param map area details summary dialog menu template slot noscript figure figcaption input'.split(' ');
export const HTML_ELEMENTS=Object.freeze(new Set(REAL_TAGS));
export const VOID_ELEMENTS=Object.freeze(new Set('input img source track br hr embed param area col'.split(' ')));
export const TEXT_ELEMENTS=Object.freeze(new Set('span p a button label h1 h2 h3 h4 h5 h6 strong em b i u s small mark sub sup q cite abbr time data var samp kbd code option'.split(' ')));
const BOOL_ATTRS=new Set('disabled required readonly checked selected multiple autofocus hidden open controls autoplay loop muted playsinline download inert novalidate formnovalidate reversed itemscope'.split(' '));
const ATTR_MAP=Object.freeze({className:'class',classes:'class',htmlFor:'for',ariaLabel:'aria-label',tabIndex:'tabindex',colSpan:'colspan',rowSpan:'rowspan',maxLength:'maxlength',minLength:'minlength',autoComplete:'autocomplete',autoFocus:'autofocus',readOnly:'readonly',contentEditable:'contenteditable',crossOrigin:'crossorigin',referrerPolicy:'referrerpolicy',srcSet:'srcset',useMap:'usemap'});
const SAFE_ATTR=/^(?:id|class|name|value|type|placeholder|href|src|alt|title|target|rel|role|for|min|max|step|pattern|accept|autocomplete|width|height|rows|cols|action|method|enctype|media|poster|preload|kind|srclang|label|download|datetime|cite|start|reversed|scope|colspan|rowspan|tabindex|contenteditable|spellcheck|draggable|translate|dir|lang|loading|decoding|fetchpriority|crossorigin|referrerpolicy|srcset|sizes|usemap|shape|coords|sandbox|allow|allowfullscreen|aria-[A-Za-z0-9_-]+|data-[A-Za-z0-9_-]+)$/i;
const unquote=s=>String(s??'').replace(/^["']|["']$/g,'');
const isQuoted=s=>/^["'].*["']$/.test(String(s));
const attrName=name=>ATTR_MAP[name]||name;
export function firstContent(args=[]){const i=args.findIndex(isQuoted);return i>=0?{value:unquote(args[i]),index:i}:{value:'',index:-1}}
export function htmlAttrs(args=[],{contentIndex=-1,extraClass=''}={}){
  const attrs=[],classes=[];if(extraClass)classes.push(extraClass);
  const skip=new Set(contentIndex>=0?[contentIndex]:[]);
  for(let i=0;i<args.length;i++){
    if(skip.has(i))continue;const raw=String(args[i]),name=attrName(raw);
    if(raw==='bind'&&i+1<args.length){attrs.push(['data-bind',unquote(args[++i])]);continue}
    if(raw==='key'&&i+1<args.length){attrs.push(['data-key',unquote(args[++i])]);continue}
    if(raw==='class'&&i+1<args.length){classes.push(unquote(args[++i]));continue}
    if(raw==='className'&&i+1<args.length){classes.push(unquote(args[++i]));continue}
    if(BOOL_ATTRS.has(raw)){attrs.push([attrName(raw),null]);continue}
    if(SAFE_ATTR.test(name)&&i+1<args.length){attrs.push([name,unquote(args[++i])]);continue}
  }
  if(classes.filter(Boolean).length)attrs.unshift(['class',classes.filter(Boolean).join(' ')]);
  return attrs.map(([k,v])=>v===null?` ${k}`:` ${k}="${esc(v)}"`).join('');
}
export function renderHtmlCommand(c,{actionAttrs=()=>''}={}){
  const tag=c?.command;if(!HTML_ELEMENTS.has(tag))return null;const args=c.args||[],content=firstContent(args),attrs=htmlAttrs(args,{contentIndex:content.index,extraClass:`sw-html sw-html-${tag}`})+actionAttrs(args);
  if(tag==='input')return `<input${attrs}>`;
  if(VOID_ELEMENTS.has(tag)){const positional=content.value;if(positional&&tag==='img'&&!/\ssrc=/.test(attrs))return `<img${attrs} src="${esc(positional)}">`;return `<${tag}${attrs}>`}
  const text=content.value;return `<${tag}${attrs}>${esc(text)}</${tag}>`;
}
const UNITLESS=new Set('opacity z-index font-weight line-height flex flex-grow flex-shrink order zoom scale fill-opacity stroke-opacity animation-iteration-count column-count orphans widows'.split(' '));
const LENGTH_RE=/(?:^|-)(?:width|height|size|gap|margin|padding|top|right|bottom|left|radius|offset|spacing|indent|basis|distance|thickness)$/;
const cssName=name=>String(name||'').replace(/[A-Z]/g,m=>`-${m.toLowerCase()}`).toLowerCase();
function cssValue(name,args=[]){let value=args.map(unquote).join(' ').trim();if(!value)return'';if(/^[-+]?\d+(?:\.\d+)?$/.test(value)&&!UNITLESS.has(name)&&LENGTH_RE.test(name))value+=`px`;return value}
export function styleFromChildren(nodes=[]){const styleNode=(nodes||[]).find(n=>n?.op==='block'&&(n.head?.[0]||n.name)==='style');if(!styleNode)return'';const out=[];for(const item of styleNode.body||[]){if(item.op!=='command'||!item.command)continue;const name=cssName(item.command),value=cssValue(name,item.args||[]);if(value)out.push(`${name}:${value}`)}return out.join(';')}
export function contentChildren(nodes=[]){return (nodes||[]).filter(n=>!(n?.op==='block'&&(n.head?.[0]||n.name)==='style'))}
export function renderHtmlBlock(tag,tokens=[],childrenHtml='',inlineStyle='',nodeId=''){
  if(!HTML_ELEMENTS.has(tag))return null;const attrs=htmlAttrs(tokens,{extraClass:`sw-html sw-html-${tag}`}),style=inlineStyle?` style="${esc(inlineStyle)}"`:'';const node=nodeId?` data-swith-node="${esc(String(nodeId))}"`:'';
  if(VOID_ELEMENTS.has(tag))return `<${tag}${attrs}${style}${node}>`;
  return `<${tag}${attrs}${style}${node}>${childrenHtml}</${tag}>`;
}
