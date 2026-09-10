import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/tree.js',{area:'ide',capabilities:['explorer','file-actions','folder-actions','context-menu','workspace-contract'],version:'8280.0.0'});
import {$,esc,basename,fileGlyph} from './dom.js';
import {state,isDirty} from './store.js';

const normalize=value=>String(value||'').replaceAll('\\','/').replace(/^\.\//,'').replace(/^\/+|\/+$/g,'');
const parentOf=value=>{const p=normalize(value),i=p.lastIndexOf('/');return i<0?'':p.slice(0,i)};
const folderState=new Map();

export function makeTree(files=[],directories=[]){
  const root={name:'',path:'',dirs:new Map(),files:[]};
  const ensureDir=dir=>{
    const clean=normalize(dir);if(!clean)return root;
    let node=root;const parts=clean.split('/');
    for(let i=0;i<parts.length;i++){
      const name=parts[i],p=parts.slice(0,i+1).join('/');
      if(!node.dirs.has(name))node.dirs.set(name,{name,path:p,dirs:new Map(),files:[]});
      node=node.dirs.get(name);
    }
    return node;
  };
  for(const dir of directories||[])ensureDir(dir);
  for(const raw of files||[]){
    const file=normalize(raw);if(!file)continue;
    const parent=parentOf(file),node=ensureDir(parent);node.files.push(file);
  }
  return root;
}

function folderHTML(node,depth=0){
  const dirs=[...node.dirs.values()].sort((a,b)=>a.name.localeCompare(b.name));
  const files=[...new Set(node.files)].sort((a,b)=>basename(a).localeCompare(basename(b)));
  let html='';
  for(const d of dirs){
    const expanded=folderState.get(d.path)!==false;
    html+=`<div class="tree-row folder" role="treeitem" aria-expanded="${expanded}" data-kind="folder" data-path="${esc(d.path)}" data-folder="${esc(d.path)}" style="padding-left:${6+depth*12}px"><span class="tree-twist">${expanded?'▾':'▸'}</span><span class="tree-icon folder-icon">▱</span><span class="tree-name">${esc(d.name)}</span><button class="tree-more" data-tree-more="${esc(d.path)}" aria-label="Actions for ${esc(d.name)}">•••</button></div><div class="tree-children" data-folder-body="${esc(d.path)}" ${expanded?'':'hidden'}>${folderHTML(d,depth+1)}</div>`;
  }
  for(const f of files){
    const active=state.activeFile===f?' active':'',dirty=isDirty(f)?'<span class="tree-dirty" title="Unsaved"></span>':'';
    html+=`<div class="tree-row file${active}" role="treeitem" data-kind="file" data-path="${esc(f)}" data-file="${esc(f)}" style="padding-left:${18+depth*12}px"><span class="tree-icon ${esc((f.split('.').pop()||''))}">${esc(fileGlyph(f))}</span><span class="tree-name">${esc(basename(f))}</span>${dirty}<button class="tree-more" data-tree-more="${esc(f)}" aria-label="Actions for ${esc(basename(f))}">•••</button></div>`;
  }
  return html;
}

export function renderTree(files,onOpen,{directories=[],onContext=null,onSelect=null}={}){
  const el=$('#fileTree');if(!el)return;
  el.innerHTML=folderHTML(makeTree(files,directories));
  el.querySelectorAll('[data-folder]').forEach(row=>{
    row.addEventListener('click',event=>{
      if(event.target.closest('[data-tree-more]'))return;
      const p=row.dataset.folder,body=el.querySelector(`[data-folder-body="${CSS.escape(p)}"]`);if(!body)return;
      const expanded=body.hidden;body.hidden=!expanded;folderState.set(p,expanded);row.setAttribute('aria-expanded',String(expanded));row.querySelector('.tree-twist').textContent=expanded?'▾':'▸';onSelect?.({kind:'folder',path:p,row});
    });
  });
  el.querySelectorAll('[data-file]').forEach(row=>row.addEventListener('click',event=>{if(event.target.closest('[data-tree-more]'))return;onSelect?.({kind:'file',path:row.dataset.file,row});onOpen?.(row.dataset.file)}));
  const context=(row,event)=>{event.preventDefault();event.stopPropagation();const detail={kind:row.dataset.kind||'file',path:row.dataset.path||row.dataset.file||row.dataset.folder||'',x:event.clientX,y:event.clientY,row};onSelect?.(detail);onContext?.(detail)};
  el.querySelectorAll('.tree-row[data-path]').forEach(row=>row.addEventListener('contextmenu',event=>context(row,event)));
  el.querySelectorAll('[data-tree-more]').forEach(button=>button.addEventListener('click',event=>context(button.closest('.tree-row'),event)));
}

export function collapseAllFolders(){const el=$('#fileTree');if(!el){folderState.forEach((_,key)=>folderState.set(key,false));return}el.querySelectorAll('.tree-row.folder[data-folder]').forEach(x=>{const p=normalize(x.dataset.folder);if(p)folderState.set(p,false);x.setAttribute('aria-expanded','false');const twist=x.querySelector('.tree-twist');if(twist)twist.textContent='▸'});el.querySelectorAll('.tree-children').forEach(x=>x.hidden=true)}
export function expandFolder(path){const clean=normalize(path);if(!clean)return;const parts=clean.split('/');for(let i=1;i<=parts.length;i++)folderState.set(parts.slice(0,i).join('/'),true)}
export function filterFiles(files,q=''){q=String(q||'').toLowerCase().trim();return q?(files||[]).filter(f=>String(f).toLowerCase().includes(q)):[...(files||[])]}
