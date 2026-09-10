import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/span.js',area:'core',role:'span',version:'3200.0.0',capabilities:['merge','contains','format']});
export const span=(file,line,column,endLine=line,endColumn=column)=>Object.freeze({file:String(file),line:Math.max(1,Number(line)||1),column:Math.max(1,Number(column)||1),endLine:Math.max(1,Number(endLine)||Number(line)||1),endColumn:Math.max(1,Number(endColumn)||Number(column)||1)});
export function mergeSpans(a,b){if(!a)return b||null;if(!b)return a;const start=a.line<b.line||a.line===b.line&&a.column<=b.column?a:b,end=a.endLine>b.endLine||a.endLine===b.endLine&&a.endColumn>=b.endColumn?a:b;return span(start.file||end.file,start.line,start.column,end.endLine,end.endColumn)}
export function spanContains(s,line,column=1){if(!s)return false;const after=line>s.line||line===s.line&&column>=s.column,before=line<s.endLine||line===s.endLine&&column<=s.endColumn;return after&&before}
export function formatSpan(s){return s?`${s.file}:${s.line}:${s.column}${s.endLine!==s.line||s.endColumn!==s.column?`-${s.endLine}:${s.endColumn}`:''}`:'<unknown>'}
