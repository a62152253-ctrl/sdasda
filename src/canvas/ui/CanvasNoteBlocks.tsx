import type {ReactNode} from 'react';
import type {NoteBlock} from '../../core/objects/WorkspaceObjects';
import {noteList,noteRecords,noteString,noteTable} from '../workspace/notePresentation';
const Lines=({items}:{items:string[]})=><ul className="iwa-bullets">{items.map((s,i)=><li key={i}>{s}</li>)}</ul>;
const Text=({value}:{value:unknown})=><div className="whitespace-pre-wrap break-words">{noteString(value)}</div>;
function linkUrl(raw:unknown){try{const u=new URL(noteString(raw));return u.protocol==='https:'||u.protocol==='http:'?u.href:null;}catch{return null;}}
function Code({block}:{block:NoteBlock}){return <div><div className="iwa-muted text-xs mb-1">{block.config?.filename||block.config?.language||block.type}</div><pre className="iwa-code overflow-x-auto select-text whitespace-pre">{block.content}</pre></div>;}
function Matrix({entries}:{entries:Array<[string,unknown]>}){return <div className="iwa-note-grid">{entries.map(([label,items])=><section className="iwa-subcard" key={label}><h4 className="font-semibold mb-2">{label}</h4>{Array.isArray(items)?<Lines items={noteList(items)}/>:<Text value={items}/>}</section>)}</div>;}
export function CanvasNoteBlock({block:b,embed}:{block:NoteBlock;embed?:(id:string,label:string)=>ReactNode}){
  const d=b.data??{},c=noteString(b.content),cfg=b.config??{};
  const heading=c?<h4 className="font-semibold mb-2 break-words">{c}</h4>:null;
  switch(b.type){
    case 'heading1':return <h2 className="text-xl font-bold break-words">{c}</h2>;
    case 'heading2':return <h3 className="text-lg font-semibold break-words">{c}</h3>;
    case 'heading3':return <h4 className="font-semibold break-words">{c}</h4>;
    case 'paragraph':return <Text value={c}/>;
    case 'divider':return <hr className="iwa-rule"/>;
    case 'bullet_list':return <Lines items={c.split('\n').filter(Boolean)}/>;
    case 'numbered_list':return <ol className="iwa-numbered" start={cfg.listStart??1}>{c.split('\n').filter(Boolean).map((l,i)=><li key={i}>{l}</li>)}</ol>;
    case 'todo_list':{const items=noteRecords(d.items);const done=items.filter(i=>i.done===true).length;return <section className="iwa-subcard">{heading}<div className="iwa-muted text-xs">{done}/{items.length} wykonanych</div><progress className="w-full" value={done} max={items.length||1}/><ul className="space-y-1">{items.map((i,n)=><li key={n} className="flex gap-2"><span aria-hidden="true">{i.done===true?'✓':'○'}</span><span className={i.done===true?'line-through opacity-60':''}>{noteString(i.text)}</span></li>)}</ul></section>;}
    case 'toggle':return <details className="iwa-subcard" open={!cfg.collapsed}><summary className="cursor-pointer font-semibold">{c||'Szczegóły'}</summary><Text value={d.body}/></details>;
    case 'quote':return <blockquote className="iwa-quote"><Text value={c}/>{cfg.author&&<footer className="iwa-muted text-xs mt-1">— {cfg.author}</footer>}</blockquote>;
    case 'callout':case 'ai_summary':return <section className="iwa-subcard"><span className="iwa-accent text-xs">{cfg.icon||'✦'} {b.type==='ai_summary'?'Podsumowanie':cfg.tone||'Ważne'}</span><Text value={c}/></section>;
    case 'code':case 'mermaid':return <Code block={b}/>;
    case 'table':{const t=noteTable(b);return <>{heading}<div className="iwa-table-wrap"><table className="w-full text-sm"><thead><tr>{t.headers.map((h,i)=><th className="iwa-cell" key={i}>{h}</th>)}</tr></thead><tbody>{t.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j} className="iwa-cell">{v}</td>)}</tr>)}</tbody></table></div></>;}
    case 'kanban':return <>{heading}<div className="iwa-kanban">{noteRecords(d.columns).map((col,i)=><section className="iwa-subcard" key={i}><h4 className="font-semibold mb-2">{noteString(col.title)}</h4>{noteList(col.cards).map((s,n)=><div className="iwa-kanban-item" key={n}>{s}</div>)}</section>)}</div></>;
    case 'swot':return <>{heading}<Matrix entries={[[ 'Mocne strony',d.strengths],['Słabe strony',d.weaknesses],['Szanse',d.opportunities],['Zagrożenia',d.threats]]}/></>;
    case 'pros_cons':return <>{heading}<Matrix entries={[[ 'Za',d.pros],['Przeciw',d.cons]]}/></>;
    case 'decision_adr':return <>{heading}<div className="iwa-muted text-xs mb-2">ADR · {cfg.adrStatus||'decyzja'}</div><Matrix entries={[[ 'Kontekst',d.context],['Decyzja',d.decision],['Konsekwencje',d.consequences]]}/></>;
    case 'metric_kpi':return <section className="iwa-subcard">{heading}<div className="text-3xl font-bold">{noteString(d.value)}{cfg.metricUnit||''}</div><div className="iwa-muted">Cel: {noteString(d.target)}{cfg.metricUnit||''} · {noteString(d.delta)}</div></section>;
    case 'timeline':return <>{heading}<ol className="iwa-timeline">{noteRecords(d.milestones).map((m,i)=><li key={i}><span className="iwa-accent text-xs">{noteString(m.date)} · {noteString(m.status)}</span><div className="font-medium">{noteString(m.title)}</div></li>)}</ol></>;
    case 'embed_database':{const id=cfg.databaseId;return <>{heading}{id&&embed?embed(id,c||'Powiązana baza'): <p className="iwa-muted">Powiązana baza danych</p>}</>;}
    case 'embed_canvas':return <>{heading}<p className="iwa-muted text-xs">Powiązana tablica{cfg.canvasId?` · ${cfg.canvasId}`:''}</p></>;
    case 'bookmark':case 'image':{const url=linkUrl(d.url);const image=b.type==='image'&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/.test(noteString(d.url))?noteString(d.url):null;return <>{heading}{image&&<img src={image} alt={noteString(d.caption)||'Załączony obraz'} className="max-w-full rounded-lg"/>}{url&&<a href={url} target="_blank" rel="noopener noreferrer" className="iwa-link break-all underline">{url} ↗</a>}<Text value={d.subtitle||d.caption}/></>;}
    default:return <>{heading}{Object.keys(d).length>0&&<pre className="iwa-code whitespace-pre-wrap break-words">{JSON.stringify(d,null,2)}</pre>}</>;
  }
}
