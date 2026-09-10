import {StudioModelBase,modelClone,normalizeQuery} from './model-base.js';

const VIEWPORTS=Object.freeze({
  phone:{width:390,height:844,label:'Phone'},tablet:{width:820,height:1180,label:'Tablet'},
  laptop:{width:1280,height:800,label:'Laptop'},desktop:{width:1440,height:900,label:'Desktop'},
  ultrawide:{width:1920,height:900,label:'Ultrawide'}
});
const THEMES=Object.freeze(['light','dark']);
const stateNames=screen=>[...new Set(['default',...((screen?.states||[]).map(x=>typeof x==='string'?x:x?.name).filter(Boolean))])];
const screenId=screen=>screen?.id||screen?.name||screen?.route||null;

export class ScreensModel extends StudioModelBase {
  constructor(){
    super('screens');
    this.screens=[];this.byId=new Map();this.selection=null;this.history=new Map();this.filter='';this.compareSelection={from:null,to:null};this.renderStatus=new Map();this.visualBaselines=new Map();
  }
  setScreens(screens,{preserveSelection=true}={}){
    const previous=preserveSelection?this.selection?.screenId:null;
    this.screens=(screens||[]).map(x=>({...modelClone(x),id:screenId(x),states:stateNames(x)})).filter(x=>x.id);
    this.byId=new Map(this.screens.map(x=>[x.id,x]));
    const next=previous&&this.byId.has(previous)?previous:this.screens[0]?.id||null;
    this.selection=next?this.makeSelection(next,this.selection||{}):null;
    this.touch('screens:set',{count:this.screens.length});return this;
  }
  makeSelection(id,{state='default',theme='light',viewport='desktop',revision=null}={}){
    const screen=this.byId.get(id)||this.screens.find(x=>x.route===id||x.name===id);if(!screen)return null;
    const states=stateNames(screen);return {screenId:screen.id,screen,state:states.includes(state)?state:'default',theme:THEMES.includes(theme)?theme:'light',viewport:VIEWPORTS[viewport]?viewport:'desktop',revision};
  }
  select(id,options={}){const next=this.makeSelection(id,options);if(!next)return null;this.selection=next;this.touch('selection',this.selectionKey());return this.selection}
  setVariant(patch={}){if(!this.selection)return null;const next=this.makeSelection(this.selection.screenId,{...this.selection,...patch});this.selection=next;this.touch('variant',this.selectionKey());return this.selection}
  current(){return this.selection?.screen||null}
  selectionKey(selection=this.selection){if(!selection)return null;return `${selection.screenId}:${selection.state}:${selection.theme}:${selection.viewport}`}
  viewport(name=this.selection?.viewport||'desktop'){return VIEWPORTS[name]||VIEWPORTS.desktop}
  visible(){const q=normalizeQuery(this.filter);return q?this.screens.filter(x=>`${x.name||''} ${x.route||''} ${x.source?.file||''} ${(x.states||[]).join(' ')}`.toLowerCase().includes(q)):[...this.screens]}
  variants(id=this.selection?.screenId){const s=this.byId.get(id);if(!s)return [];const out=[];for(const state of stateNames(s))for(const theme of THEMES)for(const [viewport,meta] of Object.entries(VIEWPORTS))out.push({screenId:s.id,screen:s.name,state,theme,viewport,...meta,key:`${s.id}:${state}:${theme}:${viewport}`});return out}
  matrix(id=this.selection?.screenId,{state=this.selection?.state||'default',theme=this.selection?.theme||'light'}={}){const s=this.byId.get(id);if(!s)return [];return Object.entries(VIEWPORTS).map(([viewport,meta])=>({screenId:s.id,screen:s.name,state,theme,viewport,...meta,key:`${s.id}:${state}:${theme}:${viewport}`}))}
  markRender(key,status,data={}){this.renderStatus.set(key,{status,time:Date.now(),...modelClone(data)});this.touch('render',{key,status});return this.renderStatus.get(key)}
  renderInfo(key=this.selectionKey()){return key?this.renderStatus.get(key)||null:null}
  addHistory(key,revision){if(!key||!revision)return null;if(!this.history.has(key))this.history.set(key,[]);const rows=this.history.get(key),id=revision.buildId||revision.revision||revision.id;const at=rows.findIndex(x=>(x.buildId||x.revision||x.id)===id);const row={...modelClone(revision),capturedAt:revision.capturedAt||Date.now()};if(at>=0)rows[at]=row;else rows.push(row);rows.sort((a,b)=>Number(a.revision||0)-Number(b.revision||0)||Number(a.capturedAt||0)-Number(b.capturedAt||0));if(rows.length>200)rows.splice(0,rows.length-200);this.touch('history:add',{key,id});return row}
  historyFor(key=this.selectionKey()){return [...(this.history.get(key)||[])]}
  setBaseline(key,revision){const row=typeof revision==='object'?modelClone(revision):this.historyFor(key).find(x=>x.revision===revision||x.buildId===revision);if(!row)return null;this.visualBaselines.set(key,row);this.touch('baseline',{key,revision:row.revision||row.buildId});return row}
  baseline(key=this.selectionKey()){return key?this.visualBaselines.get(key)||null:null}
  compare(key,a,b){const rows=this.history.get(key)||[],find=v=>typeof v==='object'?v:rows.find(x=>x.revision===v||x.buildId===v||x.id===v),before=find(a),after=find(b);if(!before||!after)return {before,after,changed:false,available:false};const changed=before.hash!==after.hash||before.bytes!==after.bytes;return {before,after,changed,available:true,deltaBytes:Number(after.bytes||0)-Number(before.bytes||0),sameBuild:(before.buildId||before.revision)===(after.buildId||after.revision)}}
  regressions(){const out=[];for(const [key,base] of this.visualBaselines){const latest=this.historyFor(key).at(-1);if(!latest)continue;const comparison=this.compare(key,base,latest);if(comparison.changed)out.push({key,...comparison})}return out}
  diagnostics(){const out=[],ids=new Set(),routes=new Map();for(const s of this.screens){if(!s.id)out.push({code:'SCR1001',severity:'error',message:'Screen missing stable id'});else if(ids.has(s.id))out.push({code:'SCR1002',severity:'error',screenId:s.id,message:`Duplicate screen id '${s.id}'`});else ids.add(s.id);if(!s.route)out.push({code:'SCR2001',severity:'warning',screenId:s.id,message:'Screen has no route'});else{const list=routes.get(s.route)||[];list.push(s.id);routes.set(s.route,list)}if(!s.source?.file)out.push({code:'SCR2101',severity:'info',screenId:s.id,message:'Screen has no source binding'});if(!stateNames(s).includes('default'))out.push({code:'SCR2201',severity:'warning',screenId:s.id,message:'Screen has no default state'})}for(const [route,list] of routes)if(list.length>1)out.push({code:'SCR2002',severity:'error',route,screens:list,message:`Route '${route}' resolves to ${list.length} screens`});return out}
  coverage(){const variants=this.screens.flatMap(s=>this.variants(s.id)),rendered=variants.filter(x=>this.renderStatus.get(x.key)?.status==='ready');return {screens:this.screens.length,variants:variants.length,rendered:rendered.length,pct:variants.length?rendered.length/variants.length*100:100,baselines:this.visualBaselines.size,regressions:this.regressions().length}}
  summary(){const states=this.screens.reduce((n,s)=>n+stateNames(s).length,0);return {screens:this.screens.length,states,selected:this.selectionKey(),history:[...this.history.values()].reduce((n,x)=>n+x.length,0),diagnostics:this.diagnostics().length,...this.coverage(),...this.meta()}}
}

export {VIEWPORTS as SCREEN_VIEWPORTS,THEMES as SCREEN_THEMES};
