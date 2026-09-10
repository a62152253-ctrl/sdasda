import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'program/source-blocks.js',area:'program',role:'source-blocks',version:'4000.0.0'});

const identStart=c=>/[A-Za-z_$]/.test(c||'');
const identPart=c=>/[A-Za-z0-9_$.-]/.test(c||'');
const isWs=c=>/\s/.test(c||'');

/** Scans Swith source without being confused by braces inside strings/comments. */
export function scanBlocks(source){
  const text=String(source??''),out=[];let i=0,line=1,col=1,quote=null,escape=false,lineComment=false,blockComment=false;
  const loc=()=>({offset:i,line,column:col});
  const step=()=>{const c=text[i++];if(c==='\n'){line++;col=1}else col++;return c};
  const skipTrivia=()=>{for(;;){while(isWs(text[i]))step();if(text.startsWith('//',i)){while(i<text.length&&step()!=='\n');continue}if(text.startsWith('/*',i)){step();step();while(i<text.length&&!text.startsWith('*/',i))step();if(i<text.length){step();step()}continue}break}};
  const readWord=()=>{if(!identStart(text[i]))return null;const s=i;step();while(identPart(text[i]))step();return text.slice(s,i)};
  const readHeader=(braceOffset)=>text.slice(headerStart,braceOffset).trim();
  let headerStart=0;
  while(i<text.length){
    skipTrivia();if(i>=text.length)break;headerStart=i;const start=loc(),kind=readWord();if(!kind){step();continue}
    skipTrivia();let name=null,route=null;
    if(text[i]==='"'||text[i]==="'"){
      const q=step(),s=i;let esc=false;while(i<text.length){const c=step();if(esc){esc=false;continue}if(c==='\\'){esc=true;continue}if(c===q)break}route=text.slice(s,i-1);name=route;
    }else if(identStart(text[i])) name=readWord();
    let j=i,q=null,esc=false,lc=false,bc=false,brace=-1;
    while(j<text.length){const c=text[j],n=text[j+1];if(lc){if(c==='\n')lc=false;j++;continue}if(bc){if(c==='*'&&n==='/'){bc=false;j+=2}else j++;continue}if(q){if(esc){esc=false;j++;continue}if(c==='\\'){esc=true;j++;continue}if(c===q)q=null;j++;continue}if(c==='/'&&n==='/'){lc=true;j+=2;continue}if(c==='/'&&n==='*'){bc=true;j+=2;continue}if(c==='"'||c==="'"||c==='`'){q=c;j++;continue}if(c==='{'){brace=j;break}if(c==='\n'||c===';')break;j++}
    if(brace<0){while(i<text.length&&text[i]!=='\n')step();continue}
    while(i<brace)step();const open=loc();step();let depth=1;q=null;esc=false;lc=false;bc=false;
    while(i<text.length&&depth>0){const c=text[i],n=text[i+1];if(lc){if(step()==='\n')lc=false;continue}if(bc){if(c==='*'&&n==='/'){step();step();bc=false}else step();continue}if(q){const x=step();if(esc){esc=false;continue}if(x==='\\'){esc=true;continue}if(x===q)q=null;continue}if(c==='/'&&n==='/'){step();step();lc=true;continue}if(c==='/'&&n==='*'){step();step();bc=true;continue}if(c==='"'||c==="'"||c==='`'){q=step();continue}if(c==='{'){depth++;step();continue}if(c==='}'){depth--;step();continue}step()}
    const end=loc(),closeOffset=i-1,header=readHeader(brace);
    out.push({kind,name,route,header,start,open,end,range:{start:start.offset,open:open.offset,end:end.offset,close:closeOffset},bodyRange:{start:open.offset+1,end:closeOffset},source:text.slice(start.offset,end.offset),body:text.slice(open.offset+1,closeOffset)});
  }
  return out;
}

export function findBlock(source,kind,name=null){return scanBlocks(source).find(b=>b.kind===kind&&(name==null||b.name===name||b.route===name))||null}
export function topLevelApp(source){return findBlock(source,'app')}

export function locateNested(source,parent,kind,name=null){
  if(!parent)return null;const offset=parent.bodyRange.start;return scanBlocks(parent.body).map(b=>({...b,start:{...b.start,offset:b.start.offset+offset},open:{...b.open,offset:b.open.offset+offset},end:{...b.end,offset:b.end.offset+offset},range:{start:b.range.start+offset,open:b.range.open+offset,end:b.range.end+offset,close:b.range.close+offset},bodyRange:{start:b.bodyRange.start+offset,end:b.bodyRange.end+offset}})).find(b=>b.kind===kind&&(name==null||b.name===name||b.route===name))||null;
}
export function findAppChild(source,kind,name=null){return locateNested(source,topLevelApp(source),kind,name)}
export function listAppChildren(source){const app=topLevelApp(source);if(!app)return [];const off=app.bodyRange.start;return scanBlocks(app.body).map(b=>({...b,range:{start:b.range.start+off,open:b.range.open+off,end:b.range.end+off,close:b.range.close+off},bodyRange:{start:b.bodyRange.start+off,end:b.bodyRange.end+off}}))}

export function replaceRange(source,start,end,replacement){return String(source).slice(0,start)+replacement+String(source).slice(end)}
export function replaceBlock(source,block,replacement){if(!block)throw new Error('replaceBlock requires a block');return replaceRange(source,block.range.start,block.range.end,replacement)}

export function insertIntoApp(source,text,{beforeClosing=true}={}){
  const app=topLevelApp(source);if(!app)throw new Error('Swith source has no top-level app block');const pos=beforeClosing?app.range.close:app.bodyRange.start;const prefix=source.slice(0,pos).endsWith('\n')?'':'\n';return replaceRange(source,pos,pos,`${prefix}${indentBlock(String(text).trimEnd(),2)}\n`)
}
export function upsertAppBlock(source,kind,name,blockSource){const existing=findAppChild(source,kind,name);return existing?replaceBlock(source,existing,indentBlock(String(blockSource).trimEnd(),2)):insertIntoApp(source,blockSource)}
export function removeAppBlock(source,kind,name){const existing=findAppChild(source,kind,name);if(!existing)return source;let s=existing.range.start,e=existing.range.end;while(s>0&&/[ \t]/.test(source[s-1]))s--;if(source[e]==='\n')e++;return replaceRange(source,s,e,'')}
export function indentBlock(text,spaces=2){const pad=' '.repeat(spaces);return String(text).split('\n').map(x=>x?pad+x:x).join('\n')}

export function sourcePosition(source,offset){const before=String(source).slice(0,Math.max(0,offset)),lines=before.split('\n');return {line:lines.length,column:lines.at(-1).length+1,offset}}
export function sourceHashInput(source){return String(source).replace(/\r\n/g,'\n')}
