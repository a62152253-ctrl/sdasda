import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/editor-core.js',{area:'ide',capabilities:['diagnostics','v3200-contract']});
const IDENT=/[A-Za-z0-9_.-]/;
const OPEN_TO_CLOSE=Object.freeze({'{':'}','(':')','[':']','"':'"',"'":"'",'`':'`'});
const CLOSE_TO_OPEN=Object.freeze({'}':'{',')':'(',']':'[','"':'"',"'":"'",'`':'`'});

export function lineStart(text,pos){return String(text).lastIndexOf('\n',Math.max(0,pos)-1)+1}
export function lineEnd(text,pos){const at=String(text).indexOf('\n',Math.max(0,pos));return at<0?String(text).length:at}
export function lineNumberAt(text,pos){let n=1;for(let i=0;i<Math.min(pos,String(text).length);i++)if(text[i]==='\n')n++;return n}
export function indentUnit(tabSize=2){const n=Math.max(1,Math.min(8,Number(tabSize)||2));return ' '.repeat(n)}

export function selectedLineRange(text,start,end){
  const source=String(text);let from=lineStart(source,start),to=lineEnd(source,end);
  if(end>start&&end===from&&from>0)to=from-1;
  return {from,to:lineEnd(source,Math.max(from,to))};
}

export function indentSelection(text,start,end,{unit='  ',outdent=false}={}){
  const source=String(text),from=lineStart(source,start),rawEnd=end>start&&source[end-1]==='\n'?end-1:end,to=lineEnd(source,rawEnd);
  const chunk=source.slice(from,to),lines=chunk.split('\n');let firstDelta=0,totalDelta=0;
  const changed=lines.map((line,i)=>{
    if(outdent){let remove=0;if(line.startsWith('\t'))remove=1;else{while(remove<unit.length&&line[remove]===' ')remove++}if(i===0)firstDelta=-remove;totalDelta-=remove;return line.slice(remove)}
    if(i===0)firstDelta=unit.length;totalDelta+=unit.length;return unit+line;
  }).join('\n');
  const next=source.slice(0,from)+changed+source.slice(to);
  const nextStart=Math.max(from,start+firstDelta),nextEnd=Math.max(nextStart,end+totalDelta);
  return {source:next,start:nextStart,end:nextEnd};
}

export function smartEnter(text,start,end,{unit='  '}={}){
  const source=String(text),before=source.slice(0,start),after=source.slice(end),ls=lineStart(source,start),lineBefore=source.slice(ls,start),base=lineBefore.match(/^\s*/)?.[0]||'';
  const prev=lineBefore.trimEnd(),next=after.match(/^[^\n]*/)?.[0]?.trimStart()||'';
  const opens=/[({[]\s*$/.test(prev),closes=/^[)}\]]/.test(next);
  if(opens&&closes)return {text:`\n${base}${unit}\n${base}`,cursorOffset:1+base.length+unit.length};
  const extra=opens?unit:'';return {text:`\n${base}${extra}`,cursorOffset:1+base.length+extra.length};
}

export function pairFor(ch){return OPEN_TO_CLOSE[ch]||null}
export function canSkipClosing(text,pos,ch){return Boolean(CLOSE_TO_OPEN[ch]&&String(text)[pos]===ch)}
export function isEmptyPair(text,pos){const source=String(text),left=source[pos-1],right=source[pos];return Boolean(left&&right&&OPEN_TO_CLOSE[left]===right)}

export function wordRangeAt(text,pos){let a=pos,b=pos;const source=String(text);while(a>0&&IDENT.test(source[a-1]))a--;while(b<source.length&&IDENT.test(source[b]))b++;return{text:source.slice(a,b),start:a,end:b}}

export function expandSnippet(raw){
  const source=String(raw??'');let out='',i=0;const stops=[];
  while(i<source.length){
    if(source[i]!== '$'){out+=source[i++];continue}
    if(source[i+1]==='$'){out+='$';i+=2;continue}
    let index=null,def='',consumed=0;
    if(source[i+1]==='{'){
      const m=source.slice(i).match(/^\$\{(\d+)(?::([^}]*))?\}/);if(m){index=Number(m[1]);def=m[2]??'';consumed=m[0].length}
    }else{
      const m=source.slice(i).match(/^\$(\d+)/);if(m){index=Number(m[1]);consumed=m[0].length}
    }
    if(index===null){out+=source[i++];continue}
    const start=out.length;out+=def;stops.push({index,start,end:start+def.length});i+=consumed;
  }
  const ordered=stops.sort((a,b)=>{if(a.index===0&&b.index!==0)return 1;if(b.index===0&&a.index!==0)return-1;return a.index-b.index||a.start-b.start});
  return {text:out,stops:ordered};
}

function fuzzyScore(label,query){
  if(!query)return 20;const l=label.toLowerCase(),q=query.toLowerCase();
  if(l===q)return 1200;if(l.startsWith(q))return 1000-q.length;if(l.split(/[.\-_/]/).some(x=>x.startsWith(q)))return 850;
  const at=l.indexOf(q);if(at>=0)return 700-Math.min(200,at*3);
  let qi=0,gaps=0,last=-1;for(let i=0;i<l.length&&qi<q.length;i++){if(l[i]===q[qi]){if(last>=0)gaps+=i-last-1;last=i;qi++}}
  return qi===q.length?Math.max(80,520-gaps*8-(l.length-q.length)):0;
}

export function inferCompletionContext(source,pos){
  const text=String(source),before=text.slice(Math.max(0,pos-4000),pos),lines=before.split('\n'),line=(lines.at(-1)||'').trimStart(),recent=lines.slice(-14).join('\n');
  const categories=[];
  if(/\b(database|model|table|migration|query|transaction)\b/.test(recent)||/^(database|model|table|query)\b/.test(line))categories.push('database','novalite','database-api');
  if(/\b(server function|api|service|controller|middleware|worker|queue|schedule)\b/.test(recent)||/^(server|api|rpc|require|validate)\b/.test(line))categories.push('server','server-api','async','queue-api');
  if(/\b(view|page|component|form|layout|row|column|grid|card|panel)\b/.test(recent))categories.push('ui-layout','ui-input','ui-display','components','styles','navigation');
  if(/platform\.[\w.-]*$/.test(line))categories.push('platform-runtime-api');
  if(/\b(auth|role|permission|policy|session|mfa)\b/.test(line))categories.push('auth','security-api');
  if(/\b(test|expect|mock)\b/.test(line))categories.push('testing','test-api');
  return {line,categories:new Set(categories)};
}

export function rankCompletions(items,query='',context={categories:new Set()},limit=32){
  const q=String(query).toLowerCase(),seen=new Map(),preferred=context.categories instanceof Set?context.categories:new Set(context.categories||[]);
  for(const item of items||[]){if(!item?.label)continue;const key=String(item.label);let score=fuzzyScore(key,q);if(!score)continue;if(preferred.has(item.category))score+=180;if(item.kind==='symbol')score+=130;if(item.kind==='snippet')score+=80;if(key.toLowerCase().startsWith(q))score+=Math.min(80,q.length*4);const old=seen.get(key);if(!old||score>old.score)seen.set(key,{item,score})}
  return [...seen.values()].sort((a,b)=>b.score-a.score||String(a.item.label).length-String(b.item.label).length||String(a.item.label).localeCompare(String(b.item.label))).slice(0,limit).map(x=>x.item);
}

export function symbolsFromSource(source){
  const text=String(source),rows=text.split('\n'),out=[],seen=new Set();
  const patterns=[
    [/^\s*page\s+(?:"[^"]*"|'[^']*'|\S+)\s+([A-Za-z_][\w-]*)/,'page'],
    [/^\s*server\s+function\s+([A-Za-z_][\w-]*)/,'function'],
    [/^\s*(?:function|component|model|table|database|worker|queue|schedule|service|controller|module|feature|namespace|enum|type)\s+([A-Za-z_][\w-]*)/,'symbol'],
    [/^\s*(?:state|signal|computed|store)\s+([A-Za-z_][\w-]*)/,'state']
  ];
  rows.forEach((line,i)=>{for(const [re,kind] of patterns){const m=line.match(re);if(!m)continue;const label=m[1];if(seen.has(label))break;seen.add(label);out.push({label,category:'workspace',kind:'symbol',detail:`${kind} · line ${i+1}`,snippet:label,line:i+1});break}});
  return out;
}

export function bracketMatch(text,pos){
  const source=String(text);let at=pos;if(at>=source.length||!('{}[]()'.includes(source[at])))at=pos-1;const ch=source[at];if(!'{}[]()'.includes(ch))return null;const open='({[',isOpen=open.includes(ch),mate=isOpen?OPEN_TO_CLOSE[ch]:CLOSE_TO_OPEN[ch],dir=isOpen?1:-1;let depth=0,quote=null,escaped=false;
  for(let i=at;i>=0&&i<source.length;i+=dir){const c=source[i];if(i!==at){if(quote){if(!escaped&&c===quote)quote=null;escaped=!escaped&&c==='\\';if(c!=='\\')escaped=false;continue}if(c==='"'||c==="'"||c==='`'){quote=c;continue}}if(c===ch)depth++;else if(c===mate){depth--;if(depth===0)return {from:at,to:i}}}
  return {from:at,to:null};
}

export function lexicalContextAt(text,pos){
  const source=String(text),from=lineStart(source,pos);let quote=null,escaped=false;
  for(let i=from;i<Math.min(pos,source.length);i++){
    const c=source[i],n=source[i+1];
    if(quote){if(!escaped&&c===quote)quote=null;escaped=!escaped&&c==='\\';if(c!=='\\')escaped=false;continue}
    if(c==='/'&&n==='/')return {inString:false,quote:null,inComment:true};
    if(c==='"'||c==="'"||c==='`')quote=c;
  }
  return {inString:Boolean(quote),quote,inComment:false};
}

export function adjustSnippetStops(stops,index,start,end,delta){
  const items=(stops||[]).map(x=>({...x})),active=items[index];if(!active)return null;
  if(start<active.start||end>active.end)return null;
  active.end=Math.max(active.start,active.end+delta);
  for(let i=index+1;i<items.length;i++){items[i].start+=delta;items[i].end+=delta}
  return items;
}

export function lineColumnAt(text,pos){const source=String(text),safe=Math.max(0,Math.min(Number(pos)||0,source.length)),before=source.slice(0,safe).split('\n');return {line:before.length,column:(before.at(-1)||'').length+1}}
export function offsetAtLineColumn(text,line,column){const rows=String(text).split('\n'),ln=Math.max(1,Math.min(Number(line)||1,rows.length)),col=Math.max(1,Number(column)||1);let pos=0;for(let i=0;i<ln-1;i++)pos+=rows[i].length+1;return Math.min(pos+Math.min(rows[ln-1].length,col-1),String(text).length)}

/** A small deterministic fingerprint used to bind an AnalysisTarget to one editor buffer. */
export function sourceFingerprint(text){
  const source=String(text??'');let a=0x811c9dc5,b=0x9e3779b9;
  for(let i=0;i<source.length;i++){const c=source.charCodeAt(i);a=Math.imul(a^c,0x01000193)>>>0;b=Math.imul(b+(c^i),0x85ebca6b)>>>0}
  return `s${source.length.toString(36)}-${a.toString(36)}${b.toString(36)}`;
}

function balancedEnd(source,start,open,close){
  let depth=0,quote=null,escaped=false,lineComment=false,blockComment=false;
  for(let i=start;i<source.length;i++){
    const c=source[i],n=source[i+1];
    if(lineComment){if(c==='\n')lineComment=false;continue}
    if(blockComment){if(c==='*'&&n==='/'){blockComment=false;i++}continue}
    if(quote){if(escaped){escaped=false;continue}if(c==='\\'){escaped=true;continue}if(c===quote)quote=null;continue}
    if(c==='/'&&n==='/'){lineComment=true;i++;continue}
    if(c==='/'&&n==='*'){blockComment=true;i++;continue}
    if(c==='"'||c==="'"||c==='`'){quote=c;continue}
    if(c===open)depth++;else if(c===close&&--depth===0)return i+1;
  }
  return start;
}

/** Expands the browser's double-click word to the exact callable/property expression. */
export function expandAnalysisRange(text,selectionStart,selectionEnd,cursorOffset=selectionStart){
  const source=String(text??''),limit=source.length,cursor=Math.max(0,Math.min(Number(cursorOffset)||0,limit));
  let start=Math.max(0,Math.min(Number(selectionStart)||cursor,limit)),end=Math.max(start,Math.min(Number(selectionEnd)||start,limit));
  const selected=source.slice(start,end);
  if(!selected||/^[A-Za-z0-9_$.-]+$/.test(selected)){
    const word=wordRangeAt(source,start===end?cursor:Math.min(end,start+1));start=word.start;end=word.end;
  }
  while(end<limit&&/[ \t]/.test(source[end]))end++;
  if(source[end]==='<'){
    const genericEnd=balancedEnd(source,end,'<','>');
    if(genericEnd>end){let p=genericEnd;while(p<limit&&/[ \t\r\n]/.test(source[p]))p++;if(source[p]==='(')end=p;else end=genericEnd}
  }
  while(end<limit&&/[ \t\r\n]/.test(source[end]))end++;
  if(source[end]==='('){const callEnd=balancedEnd(source,end,'(',')');if(callEnd>end)end=callEnd}
  while(start<end&&/\s/.test(source[start]))start++;while(end>start&&/\s/.test(source[end-1]))end--;
  const expression=source.slice(start,end),token=(expression.match(/^[A-Za-z_$][\w$.-]*/)||[])[0]||source.slice(start,end),symbol=(token.split('.').filter(Boolean).at(-1)||token).replace(/-+$/,''),tail=expression.slice(token.length).trimStart();
  const line=lineColumnAt(source,start),kind=((tail.startsWith('(')||tail.startsWith('<')&&tail.includes('('))&&expression.trimEnd().endsWith(')'))?'call':token.includes('.')?'property':/^\s*(?:import|use)\b/.test(source.slice(lineStart(source,start),lineEnd(source,start)))?'import':'symbol';
  return Object.freeze({start,end,text:expression,token,symbol,symbolKind:kind,line:line.line,column:line.column});
}

/** Captures all mutable editor state at click time; consumers must never re-read selection. */
export function createAnalysisTarget(text,{projectId=null,projectRevision=null,file='app.swith',fileRevision=0,editorInstanceId='editor',selectionStart=0,selectionEnd=selectionStart,cursorOffset=selectionStart,mouse=null,requestedAt=new Date().toISOString(),targetId=null}={}){
  const source=String(text??''),range=expandAnalysisRange(source,selectionStart,selectionEnd,cursorOffset),cursor=lineColumnAt(source,cursorOffset),rangeEnd=lineColumnAt(source,range.end),lineText=source.slice(lineStart(source,range.start),lineEnd(source,range.start));
  const id=targetId||globalThis.crypto?.randomUUID?.()||`analysis-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return Object.freeze({
    id:String(id),projectId:projectId==null?null:String(projectId),projectRevision:projectRevision==null?null:Number(projectRevision),
    file:String(file||'app.swith'),fileRevision:Number(fileRevision)||0,editorInstanceId:String(editorInstanceId||'editor'),sourceFingerprint:sourceFingerprint(source),
    cursor:Object.freeze({offset:Math.max(0,Math.min(Number(cursorOffset)||0,source.length)),line:cursor.line,column:cursor.column}),range:Object.freeze({start:Object.freeze({offset:range.start,line:range.line,column:range.column}),end:Object.freeze({offset:range.end,line:rangeEnd.line,column:rangeEnd.column})}),
    mouse:mouse?Object.freeze({x:Number(mouse.x)||0,y:Number(mouse.y)||0}):null,startOffset:range.start,endOffset:range.end,selectedText:range.text,lineText,
    token:range.token,symbol:range.symbol,symbolKind:range.symbolKind,astNode:null,parentScope:null,definition:null,references:Object.freeze([]),requestedAt:String(requestedAt)
  });
}
