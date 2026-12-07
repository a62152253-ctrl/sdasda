import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { BaseElement, CameraState, ThemeMode, EditorMode, ToolId } from '../core/types';
import type { WorkspaceObject, DatabaseDocumentData, IdeProjectData, KeepDocumentData, NoteDocumentData, ProjectDocumentData } from '../../core/objects/WorkspaceObjects';
import { getElementWorkspaceLink } from '../workspace/WorkspaceCanvasBridge';
import { isArtifactExpanded, isInlineArtifact, isWorkspaceExplanation } from '../workspace/inlineArtifacts';
import { artifactPage, matchesArtifactSearch, artifactInViewport, artifactCsv } from '../workspace/artifactViewUtils';
import { workspaceService } from '../../services/workspaceService';
import { formatCellDisplay, resolveEffectiveCellValue } from '../../modules/database/records/databaseEngine';
import { getElementBounds } from '../geometry/Bounds';
import { handleWheelCamera, wheelDeltaPixels } from '../viewport/ScrollController';
import { createArtifactRequests } from '../workspace/artifactRequests';
import { CanvasNoteBlock } from './CanvasNoteBlocks';
import { exportCanvasNote } from '../workspace/notePresentation';
import './inlineWorkspaceArtifacts.css';

const labels = {database:'Baza danych',ide:'Plik kodu',note:'Notatka',keep:'Notatki i listy',project:'Projekt',canvas:'Canvas'};
const cell = 'iwa-cell';
const RequestContext=createContext<ReturnType<typeof createArtifactRequests<WorkspaceObject>>|null>(null);
const kindIcon={database:'▤',ide:'</>',note:'≡',keep:'✓',project:'▧',canvas:'□'};
function DownloadButton({value,name,type,label='Pobierz'}:{value:string;name:string;type:string;label?:string}) {
  const [error,setError]=useState(false);
  return <div><button className="iwa-button" type="button" onClick={()=>{try{const url=URL.createObjectURL(new Blob([value],{type}));const a=document.createElement('a');a.href=url;a.download=name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,160)||'document.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);setError(false);}catch{setError(true);}}}>{label}</button>{error&&<span role="alert" className="iwa-error text-xs">Nie udało się pobrać pliku.</span>}</div>;
}

function Text({value}:{value:unknown}) { return <div className="whitespace-pre-wrap break-words">{typeof value==='string'?value:JSON.stringify(value??'',null,2)}</div>; }
function Checklist({items}:{items:Array<{text?:string;done?:boolean}>}) {
  return <ul className="space-y-1">{items.map((i,n)=><li className="flex gap-2" key={n}><span aria-label={i.done?'Ukończone':'Do wykonania'}>{i.done?'✓':'○'}</span><span className={i.done?'line-through opacity-60':''}>{i.text}</span></li>)}</ul>;
}
function safeUrl(raw?:string) { try { const u=new URL(raw??''); return ['https:','http:'].includes(u.protocol)?u.href:null; } catch{return null;} }
function CopyButton({value,label='Kopiuj'}:{value:string;label?:string}) {
  const [status,setStatus]=useState('');
  useEffect(()=>setStatus(''),[value]);
  return <div className="flex flex-wrap items-center gap-2"><button className="iwa-button" type="button" onClick={async()=>{try{await navigator.clipboard.writeText(value);setStatus('Skopiowano');}catch{setStatus('Nie udało się skopiować. Zaznacz tekst ręcznie.');}}}>{label}</button>{status&&<span className="iwa-muted text-xs" role="status">{status}</span>}</div>;
}
function Attached({id,isGuest,label}:{id:string;isGuest:boolean;label?:string}) {
  const [open,setOpen]=useState(false);
  return <div className="iwa-subcard"><button type="button" aria-expanded={open} className="iwa-link" onClick={()=>setOpen(!open)}>{open?'−':'+'} {label||'Załącznik'}</button>{open&&<div className="mt-3"><ArtifactLoader id={id} isGuest={isGuest} depth={1}/></div>}</div>;
}
function ProjectAttachments({obj,isGuest}:{obj:WorkspaceObject;isGuest:boolean}) {
  const [children,setChildren]=useState<Array<{id:string;title:string}>>([]); const [error,setError]=useState('');
  useEffect(()=>{let alive=true;setChildren([]);setError('');workspaceService.listObjects({isGuest,projectId:obj.id}).then(list=>{if(alive)setChildren(list.filter(d=>d.kind!=='canvas').map(d=>({id:d.id,title:d.title})));}).catch(()=>{if(alive)setError('Nie udało się pobrać dodatkowych załączników.');});return()=>{alive=false;};},[obj.id,obj.version,isGuest]);
  const ids=[...new Set([...((obj.data as ProjectDocumentData).attachedPlanIds??[]),...children.map(c=>c.id)])].filter(id=>id!==obj.id);
  return <>{ids.map(id=><Attached key={id} id={id} isGuest={isGuest} label={children.find(c=>c.id===id)?.title}/>)}{!ids.length&&!error&&<p className="iwa-muted">Brak załączników.</p>}{error&&<p role="alert" className="iwa-error">{error}</p>}</>;
}
function DatabaseBody({data,title}:{data:DatabaseDocumentData;title:string}) {
  const [query,setQuery]=useState('');const [page,setPage]=useState(0);const [sort,setSort]=useState<{field:string;dir:1|-1}|null>(null);
  const fields=data.properties??[];
  const rows=useMemo(()=>(data.records??[]).map(r=>({id:r.id,cells:fields.map(p=>formatCellDisplay(p,resolveEffectiveCellValue(p,r,fields)))})),[data,fields]);
  const filtered=useMemo(()=>{const found=rows.filter(r=>matchesArtifactSearch(r.cells.join(' '),query));const index=fields.findIndex(f=>f.id===sort?.field);if(index>=0&&sort){const collator=new Intl.Collator('pl',{numeric:true,sensitivity:'base'});found.sort((a,b)=>sort.dir*collator.compare(a.cells[index]??'',b.cells[index]??''));}return found;},[rows,query,sort,fields]);
  const current=artifactPage(filtered,page);
  const json=useMemo(()=>JSON.stringify({columns:fields.map(p=>({id:p.id,name:p.name,type:p.type})),rows:filtered},null,2),[fields,filtered]);
  return <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="iwa-muted text-xs">{filtered.length} / {rows.length} rekordów · {fields.length} pól</p><div className="flex flex-wrap gap-1"><CopyButton label="JSON" value={json}/><DownloadButton name={`${title}.csv`} type="text/csv;charset=utf-8" label="CSV ↓" value={artifactCsv(fields.map(f=>f.name),filtered.map(r=>r.cells))}/></div></div>
    <input className="iwa-input" aria-label="Szukaj w bazie" placeholder="Szukaj w rekordach…" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/>
    <div className="iwa-table-wrap"><table className="w-full border-collapse text-sm"><thead><tr>{fields.map(p=><th className={cell} key={p.id} aria-sort={sort?.field===p.id?(sort.dir===1?'ascending':'descending'):'none'}><button type="button" className="iwa-sort" onClick={()=>{setSort({field:p.id,dir:sort?.field===p.id&&sort.dir===1?-1:1});setPage(0);}}>{p.name} {sort?.field===p.id?(sort.dir===1?'↑':'↓'):'↕'}</button><small className="iwa-muted block">{p.type}</small></th>)}</tr></thead><tbody>{current.items.map(r=><tr key={r.id}>{r.cells.map((v,n)=><td className={cell} key={fields[n].id}>{v||'—'}</td>)}</tr>)}</tbody></table></div>
    {!filtered.length&&<p className="iwa-muted">{query?'Brak pasujących rekordów.':'Brak rekordów.'}</p>}
    {current.pages>1&&<div className="flex items-center justify-between gap-2"><button type="button" className="iwa-button" disabled={current.page===0} onClick={()=>setPage(current.page-1)}>← Poprzednia</button><span className="iwa-muted text-xs">{current.page+1} / {current.pages}</span><button type="button" className="iwa-button" disabled={current.page+1>=current.pages} onClick={()=>setPage(current.page+1)}>Następna →</button></div>}</div>;
}
function CodeBody({data,filePath}:{data:IdeProjectData;filePath?:string}) {
  const path=filePath||data.activeFilePath||Object.keys(data.files??{})[0]||'';const f=data.files?.[path];
  const [query,setQuery]=useState(''); const [page,setPage]=useState(0);
  const lines=useMemo(()=>(f?.content??'').split('\n').map((text,index)=>({text,index:index+1})),[f?.content]);
  const matching=useMemo(()=>lines.filter(l=>matchesArtifactSearch(l.text,query)),[lines,query]);const current=artifactPage(matching,page,200);
  if(!f)return <p className="iwa-error">Plik nie istnieje.</p>;
  return <div className="space-y-3"><div className="flex flex-wrap justify-between gap-2"><div className="min-w-0 break-all font-mono text-xs">{path}<span className="iwa-muted block">{f.language} · {lines.length} linii</span></div><div className="flex flex-wrap gap-1"><CopyButton label="Kopiuj kod" value={f.content}/><DownloadButton name={path.split('/').pop()||'code.txt'} type="text/plain;charset=utf-8" label="Plik ↓" value={f.content}/></div></div><input className="iwa-input" aria-label="Szukaj w kodzie" placeholder="Szukaj w kodzie…" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}}/>
    <div className="iwa-code overflow-x-auto"><div className="m-0 whitespace-pre font-mono text-xs leading-relaxed select-text">{current.items.map(l=><div className="flex" key={l.index}><span aria-hidden="true" className="iwa-muted mr-4 w-10 shrink-0 text-right select-none">{l.index}</span><span>{l.text||' '}</span></div>)}</div></div>
    {!matching.length&&<p className="iwa-muted">Brak pasujących linii.</p>}{current.pages>1&&<div className="flex items-center justify-between"><button type="button" className="iwa-button" disabled={current.page===0} onClick={()=>setPage(current.page-1)}>←</button><span className="iwa-muted text-xs">{current.page+1} / {current.pages}</span><button type="button" className="iwa-button" disabled={current.page+1>=current.pages} onClick={()=>setPage(current.page+1)}>→</button></div>}</div>;
}
function KeepBody({data}:{data:KeepDocumentData}) {
  const [query,setQuery]=useState('');
  const items=(data.items??[]).filter(i=>!i.archived).sort((a,b)=>Number(b.pinned)-Number(a.pinned));
  const visible=items.filter(i=>matchesArtifactSearch([i.title,i.body,i.url??'',...(i.tags??[]),...(i.checklist??[]).map(c=>c.text)].join(' '),query));
  return <div className="space-y-3"><input className="iwa-input" aria-label="Szukaj notatek" placeholder="Szukaj w notatkach…" value={query} onChange={e=>setQuery(e.target.value)}/>{visible.map((i,n)=><section className="iwa-subcard space-y-2" key={i.id??n}><h3 className="font-semibold">{i.pinned?'★ ':''}{i.title}</h3>{i.kind==='snippet'?<><pre className="iwa-code overflow-x-auto select-text">{i.body}</pre><CopyButton value={i.body} label="Kopiuj kod"/></>:<Text value={i.body}/>}<Checklist items={i.checklist??[]}/>{safeUrl(i.url)&&<a href={safeUrl(i.url)!} target="_blank" rel="noopener noreferrer" className="iwa-link break-all underline">{i.url}</a>}<p className="iwa-muted text-xs">{(i.tags??[]).join(' · ')}</p></section>)}{!visible.length&&<p className="iwa-muted">{query?'Brak pasujących notatek.':'Brak aktywnych notatek.'}</p>}</div>;
}
function ArtifactBody({obj,filePath,isGuest,depth=0}:{obj:WorkspaceObject;filePath?:string;isGuest:boolean;depth?:number}) {
  if(obj.kind==='database') return <DatabaseBody data={obj.data as DatabaseDocumentData} title={obj.title}/>;
  if(obj.kind==='ide') return <CodeBody data={obj.data as IdeProjectData} filePath={filePath}/>;
  if(obj.kind==='note') {const d=obj.data as NoteDocumentData;const blocks=d.blocks??[];const md=exportCanvasNote(obj.title,d);return <div className="space-y-3"><div className="flex flex-wrap gap-2"><CopyButton label="Kopiuj Markdown" value={md}/><DownloadButton name={`${obj.title}.md`} type="text/markdown;charset=utf-8" label="Markdown ↓" value={md}/></div>{blocks.map((b,n)=><section key={b.id??n} className="iwa-note-block"><CanvasNoteBlock block={b} embed={depth===0?(id,label)=>id!==obj.id?<Attached id={id} isGuest={isGuest} label={label}/>:null:undefined}/></section>)}{!blocks.length&&<p className="iwa-muted">Pusta notatka.</p>}</div>; }
  if(obj.kind==='keep') return <KeepBody data={obj.data as KeepDocumentData}/>;
  if(obj.kind==='project') {const d=obj.data as ProjectDocumentData;const tasks=d.checklist??[];const done=tasks.filter(i=>i.done).length;return <div className="space-y-3"><p className="iwa-muted">Status: {d.status}{d.owner?` · ${d.owner}`:''}{d.dueDate?` · ${d.dueDate}`:''}</p><Text value={d.goal}/><div className="iwa-subcard"><div className="flex justify-between gap-2"><h3 className="font-semibold">Zadania</h3><span className="iwa-muted">{done}/{tasks.length}</span></div><progress className="w-full" value={done} max={tasks.length||1}/><Checklist items={tasks}/></div><h3 className="font-semibold">Załączniki</h3>{depth===0?<ProjectAttachments obj={obj} isGuest={isGuest}/>:<p>{d.attachedPlanIds?.length??0} załączników</p>}</div>; }
  return <p>Ten typ dokumentu nie ma podglądu.</p>;
}
function ArtifactLoader({id,filePath,isGuest,expectedKind,version,depth=0}:{id:string;filePath?:string;isGuest:boolean;expectedKind?:string;version?:number;depth?:number}) {
  const requests=useContext(RequestContext);
  const [obj,setObj]=useState<WorkspaceObject|null>(null);const [error,setError]=useState('');const [retry,setRetry]=useState(0);const [loading,setLoading]=useState(true);
  const forceRef=useRef(false);
  useEffect(()=>{let alive=true;setLoading(true);setError('');const force=forceRef.current;forceRef.current=false;
    const request=requests?requests.load(id,version,force):workspaceService.getObject(id,isGuest);
    request.then(result=>{if(!alive)return;if(expectedKind&&result.kind!==expectedKind){setError('Niezgodny typ dokumentu.');setObj(null);return;}setObj(result);}).catch(e=>{if(alive)setError(e instanceof Error?e.message:'Nie udało się pobrać dokumentu.');}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[id,isGuest,expectedKind,version,retry,requests]);
  const refresh=()=>{forceRef.current=true;setRetry(x=>x+1);};
  const shown=obj?.id===id?obj:null;
  return <>{error&&<div role="alert" className="iwa-error mb-2">{error} <button type="button" className="iwa-button" onClick={refresh}>Ponów</button></div>}{shown?<><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="min-w-0"><h3 className="text-lg font-bold break-words">{shown.title}</h3><span className="iwa-muted text-xs">Wersja {shown.version}{loading?' · odświeżanie…':error?' · ostatnia dostępna wersja':''}</span></div><button type="button" disabled={loading} className="iwa-button" onClick={refresh}>Odśwież</button></div><ArtifactBody key={`${shown.id}:${filePath??''}`} obj={shown} filePath={filePath} isGuest={isGuest} depth={depth}/></>:loading?<p role="status" className="iwa-muted">Ładowanie dokumentu…</p>:null}</>;
}
export function InlineWorkspaceArtifacts({elements,camera,isGuest,theme,selectedIds,mode,activeTool,onToggle,onFocus,onAskAi,onCameraChange}:{elements:BaseElement[];camera:CameraState;isGuest:boolean;theme:ThemeMode;selectedIds:string[];mode:EditorMode;activeTool:ToolId;onToggle:(id:string)=>void;onFocus:(id:string)=>void;onAskAi:(id:string)=>void;onCameraChange:(camera:CameraState)=>void}) {
  const root=useRef<HTMLDivElement>(null);
  const [viewport,setViewport]=useState(()=>({width:typeof window==='undefined'?1280:window.innerWidth,height:typeof window==='undefined'?720:window.innerHeight}));
  const [peekId,setPeekId]=useState<string|null>(null);
  const requests=useMemo(()=>createArtifactRequests(id=>workspaceService.getObject(id,isGuest)),[isGuest]);
  useEffect(()=>()=>requests.clear(),[requests]);
  useEffect(()=>{const el=root.current;if(!el)return;const measure=()=>setViewport({width:el.clientWidth,height:el.clientHeight});measure();const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(measure);observer?.observe(el);window.addEventListener('resize',measure);return()=>{observer?.disconnect();window.removeEventListener('resize',measure);};},[]);
  const wheelState=useRef({camera,onCameraChange});wheelState.current={camera,onCameraChange};
  useEffect(()=>{const el=root.current;if(!el)return;const onWheel=(e:WheelEvent)=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();e.stopPropagation();const rect=el.getBoundingClientRect();const {camera,onCameraChange}=wheelState.current;const delta=wheelDeltaPixels(e.deltaX,e.deltaY,e.deltaMode,rect.height);const next=handleWheelCamera({...delta,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,offsetX:e.clientX-rect.left,offsetY:e.clientY-rect.top},camera);wheelState.current={camera:next,onCameraChange};onCameraChange(next);};el.addEventListener('wheel',onWheel,{passive:false});return()=>el.removeEventListener('wheel',onWheel);},[]);
  const cards=useMemo(()=>elements.filter(isInlineArtifact).map(el=>({el,box:getElementBounds(el),link:getElementWorkspaceLink(el)!})),[elements]);
  const visible=cards.filter(c=>artifactInViewport(c.box,camera,viewport));
  const explanations=useMemo(()=>elements.filter(isWorkspaceExplanation).map(el=>({el,box:getElementBounds(el)})),[elements]);
  const selected=new Set(selectedIds);
  const interactive=mode==='view'||(mode==='edit'&&activeTool==='select');
  const peek=cards.find(c=>c.el.id===peekId);
  return <RequestContext.Provider value={requests}><div ref={root} className="pointer-events-none absolute inset-0 z-[15] overflow-hidden">{visible.map(({el,link})=>{const expanded=isArtifactExpanded(el);const canToggle=mode==='edit'&&!el.locked;const action=canToggle?()=>onToggle(el.id):()=>setPeekId(el.id);return <article data-canvas-ui inert={!interactive} key={el.id} aria-label={`${labels[link.kind]}: ${link.title}`} style={{left:el.x*camera.zoom+camera.scrollX,top:el.y*camera.zoom+camera.scrollY,width:el.width,height:el.height,transform:`scale(${camera.zoom}) translate(${el.width/2}px, ${el.height/2}px) rotate(${el.angle||0}rad) translate(${-el.width/2}px, ${-el.height/2}px)`,transformOrigin:'0 0'}} className={`iwa-card iwa-${theme} iwa-kind-${link.kind} ${selected.has(el.id)?'iwa-selected':''} absolute flex flex-col overflow-hidden`}>
    <div className="iwa-header flex shrink-0 items-center justify-between gap-2"><div className="min-w-0 flex items-center gap-2"><span className="iwa-kind-icon" aria-hidden="true">{kindIcon[link.kind]}</span><div className="min-w-0"><div className="iwa-accent text-[10px] uppercase tracking-wider">{labels[link.kind]} {el.locked?'· Zablokowany':''}</div><div className="truncate text-sm font-semibold" title={link.filePath||link.title}>{link.filePath||link.title}</div></div></div><div className={`flex shrink-0 gap-1 ${interactive?'pointer-events-auto':''}`}><button type="button" aria-label="Wycentruj kartę" title="Wycentruj kartę" onClick={()=>onFocus(el.id)} className="iwa-button" tabIndex={interactive?0:-1}>◎</button><button type="button" aria-expanded={canToggle?expanded:undefined} onClick={action} className="iwa-primary" tabIndex={interactive?0:-1}>{canToggle?(expanded?'Zwiń':'Rozwiń'):'Podgląd'}</button></div></div>
    {expanded?<><div className={`${interactive?'pointer-events-auto select-text':''} iwa-body min-h-0 flex-1 overflow-auto overscroll-contain p-4 text-sm`} onWheel={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}><ArtifactLoader key={`${link.objectId}:${link.filePath??''}`} id={link.objectId} filePath={link.filePath} expectedKind={link.kind} version={link.lastSyncedVersion} isGuest={isGuest}/></div><div className="iwa-footer flex shrink-0 items-center justify-between gap-2"><span className="iwa-muted text-xs">Podgląd · edycja przez AI</span>{mode==='edit'&&<button type="button" disabled={el.locked} className={`iwa-button ${interactive?'pointer-events-auto':''}`} tabIndex={interactive?0:-1} onClick={()=>onAskAi(el.id)}>Poproś AI o zmianę</button>}</div></>:<div className="flex items-center justify-between gap-2 px-3 py-2"><p className="iwa-muted text-xs">{link.lastSyncedVersion!==undefined?`Wersja ${link.lastSyncedVersion} · `:''}Dokument powiązany</p><span className="iwa-muted text-xs">↗</span></div>}
  </article>;})}
  {explanations.filter(c=>artifactInViewport(c.box,camera,viewport)).map(({el})=>{const anchor=cards.find(c=>c.el.id===el.customData?.workspaceExplanationFor);const raw=el.customData?.workspaceExplanationBody;const body=typeof raw==='string'?raw:(el.text??'').replace(/^Jak to działa\n/,'');const stale=!!anchor&&anchor.link.lastSyncedVersion!==undefined&&el.customData?.workspaceExplanationVersion!==anchor.link.lastSyncedVersion;return <article data-canvas-ui inert={!interactive} key={el.id} aria-label="Wyjaśnienie dokumentu" style={{left:el.x*camera.zoom+camera.scrollX,top:el.y*camera.zoom+camera.scrollY,width:el.width,height:el.height,transform:`scale(${camera.zoom}) translate(${el.width/2}px, ${el.height/2}px) rotate(${el.angle||0}rad) translate(${-el.width/2}px, ${-el.height/2}px)`,transformOrigin:'0 0'}} className={`iwa-card iwa-${theme} iwa-explanation ${selected.has(el.id)?'iwa-selected':''} absolute flex flex-col overflow-hidden`}><div className="iwa-header flex shrink-0 items-center justify-between gap-2"><div className="min-w-0"><div className="iwa-muted text-[10px] uppercase tracking-wider">Wyjaśnienie</div><strong>Jak to działa?</strong></div><div className={interactive?'pointer-events-auto':''}><CopyButton value={body}/></div></div>{stale&&<div className="iwa-warning px-3 py-1 text-xs">Opis może być nieaktualny — dokument zmieniono.</div>}<div className={`iwa-body min-h-0 flex-1 overflow-auto overscroll-contain p-4 text-sm whitespace-pre-wrap break-words ${interactive?'pointer-events-auto select-text':''}`} onWheel={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}>{body}</div></article>;})}
  {peek&&<div className={`iwa-peek iwa-${theme} pointer-events-auto`} data-canvas-ui onKeyDown={e=>{if(e.key==='Escape'){setPeekId(null);e.stopPropagation();}}}><section role="dialog" aria-label="Podgląd dokumentu na Canvasie" className="iwa-peek-panel"><div className="iwa-header flex items-center justify-between"><strong>{peek.link.filePath||peek.link.title}</strong><button autoFocus type="button" className="iwa-button" onClick={()=>setPeekId(null)}>Zamknij ×</button></div><div className="iwa-body min-h-0 flex-1 overflow-auto select-text p-4"><ArtifactLoader id={peek.link.objectId} filePath={peek.link.filePath} expectedKind={peek.link.kind} version={peek.link.lastSyncedVersion} isGuest={isGuest}/></div></section></div>}
  </div></RequestContext.Provider>;
}
