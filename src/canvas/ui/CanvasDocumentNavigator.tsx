import {useMemo,useState} from 'react';
import type {BaseElement,ThemeMode} from '../core/types';
import {isArtifactExpanded,isInlineArtifact} from '../workspace/inlineArtifacts';
import {getElementWorkspaceLink} from '../workspace/WorkspaceCanvasBridge';
import {matchesArtifactSearch} from '../workspace/artifactViewUtils';

const kinds={database:'Bazy danych',ide:'Kod',note:'Notatki',keep:'Listy i pomysły',project:'Projekty',canvas:'Canvas'};
export function CanvasDocumentNavigator({elements,theme,selectedIds,onFocus,onToggle,readOnly}:{elements:BaseElement[];theme:ThemeMode;selectedIds:string[];onFocus:(id:string)=>void;onToggle:(id:string)=>void;readOnly:boolean}){
  const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[kind,setKind]=useState('all');
  const cards=useMemo(()=>elements.filter(isInlineArtifact).map(el=>({el,link:getElementWorkspaceLink(el)!})),[elements]);
  const filtered=cards.filter(({link})=>(kind==='all'||kind===link.kind)&&matchesArtifactSearch(`${link.title} ${link.filePath??''} ${kinds[link.kind]}`,query));
  return <div className={`iwa-navigator iwa-${theme} relative`} data-canvas-ui onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);e.stopPropagation();}}}>
    <button type="button" className="iwa-button" aria-expanded={open} aria-label={`Dokumenty na tablicy: ${cards.length}`} onClick={()=>setOpen(!open)}>▤ <span className="iwa-nav-label">Dokumenty</span> <span>{cards.length}</span></button>
    {open&&<section aria-label="Nawigator dokumentów na Canvasie" className="iwa-nav-panel"><div className="flex items-center justify-between gap-2"><strong>Dokumenty na tablicy</strong><button type="button" className="iwa-button" onClick={()=>setOpen(false)} aria-label="Zamknij nawigator">×</button></div><p className="iwa-muted text-xs">Tylko dokumenty umieszczone na bieżącym Canvasie.</p>
      <input autoFocus className="iwa-input" aria-label="Szukaj dokumentu" placeholder="Nazwa, plik, typ…" value={query} onChange={e=>setQuery(e.target.value)}/>
      <select className="iwa-input" aria-label="Typ dokumentu" value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Wszystkie typy</option>{Object.entries(kinds).filter(([k])=>k!=='canvas').map(([k,label])=><option key={k} value={k}>{label}</option>)}</select>
      <div className="iwa-nav-list">{filtered.map(({el,link})=><div key={el.id} className={`iwa-nav-row ${selectedIds.includes(el.id)?'iwa-nav-selected':''}`}><button type="button" className="iwa-nav-item" title="Wycentruj na Canvasie" onClick={()=>{onFocus(el.id);setOpen(false);}}><small className="iwa-accent">{kinds[link.kind]} · {isArtifactExpanded(el)?'Rozwinięty':'Zwinięty'}</small><strong>{link.filePath||link.title}</strong></button>{!readOnly&&<button type="button" disabled={el.locked} className="iwa-button" aria-label={isArtifactExpanded(el)?'Zwiń dokument':'Rozwiń dokument'} onClick={()=>onToggle(el.id)}>{isArtifactExpanded(el)?'−':'+'}</button>}</div>)}{!filtered.length&&<p className="iwa-muted text-sm">{cards.length?'Brak wyników.':'Poproś AI o utworzenie dokumentu na Canvasie.'}</p>}</div>
      <p className="iwa-muted text-xs">{filtered.length} / {cards.length} kart</p></section>}
  </div>;
}
