import type {NoteBlock,NoteDocumentData} from '../../core/objects/WorkspaceObjects';
export const noteString=(v:unknown):string=>typeof v==='string'?v:typeof v==='number'||typeof v==='boolean'?String(v):'';
export const noteList=(v:unknown):string[]=>Array.isArray(v)?v.map(noteString).filter(Boolean):[];
export const noteRecords=(v:unknown):Record<string,unknown>[]=>Array.isArray(v)?v.filter((x):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)):[];
export function noteTable(block:NoteBlock){
  const headers=Array.isArray(block.data?.headers)?block.data.headers.map(noteString):[];
  const rows=Array.isArray(block.data?.rows)?block.data.rows.filter(Array.isArray).map(row=>row.map(noteString)):[];
  const count=rows.reduce((n,r)=>Math.max(n,r.length),headers.length);
  return {headers:Array.from({length:count},(_,i)=>headers[i]||`Kolumna ${i+1}`),rows:rows.map(r=>Array.from({length:count},(_,i)=>r[i]??''))};
}
function codeFence(content:string,language=''){let max=2;for(const m of content.matchAll(/`+/g))max=Math.max(max,m[0].length);const fence='`'.repeat(max+1);return `${fence}${language.replace(/[^\w+-]/g,'')}\n${content}\n${fence}`;}
export function exportCanvasNote(title:string,data:NoteDocumentData):string {
  const out=[`# ${title}`];
  for(const b of data.blocks??[]){const c=noteString(b.content),d=b.data??{};
    switch(b.type){
      case 'heading1':case 'heading2':case 'heading3':out.push(`${'#'.repeat(Number(b.type.slice(-1)))} ${c}`);break;
      case 'divider':out.push('---');break;
      case 'code':case 'mermaid':out.push(codeFence(c,b.type==='mermaid'?'mermaid':b.config?.language));break;
      case 'quote':case 'callout':out.push(c.split('\n').map(l=>`> ${l}`).join('\n'));break;
      case 'bullet_list':case 'numbered_list':out.push(c.split('\n').filter(Boolean).map((l,i)=>`${b.type==='bullet_list'?'-':`${(b.config?.listStart??1)+i}.`} ${l}`).join('\n'));break;
      case 'todo_list':out.push([c,...noteRecords(d.items).map(i=>`- [${i.done===true?'x':' '}] ${noteString(i.text)}`)].filter(Boolean).join('\n'));break;
      case 'table':{const t=noteTable(b);const esc=(x:string)=>x.replace(/\|/g,'\\|').replace(/\r?\n/g,' ');out.push([c,`| ${t.headers.map(esc).join(' | ')} |`,`| ${t.headers.map(()=> '---').join(' | ')} |`,...t.rows.map(r=>`| ${r.map(esc).join(' | ')} |`)].join('\n'));break;}
      default:out.push([c,Object.keys(d).length?codeFence(JSON.stringify(d,null,2),'json'):''].filter(Boolean).join('\n'));break;
    }
  }
  return out.join('\n\n')+'\n';
}
