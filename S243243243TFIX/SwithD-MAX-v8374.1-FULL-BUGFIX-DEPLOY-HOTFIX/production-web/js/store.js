import {registerStudioModule} from './studio-registry.js';
registerStudioModule('js/store.js',{area:'ide',capabilities:['diagnostics','v3200-contract']});
export const state={
  project:null,latest:null,language:null,extensionSnapshot:null,
  activeFile:null,mainFile:null,buffers:new Map(),openTabs:[],activeBottom:'terminal',activeRight:'preview',activeLeft:'explorer',
  terminalHistory:[],historyIndex:0,compileSeq:0,compiling:false,compileQueued:false,compileMs:0,autoCompile:true,
  completionItems:[],completionIndex:0,paletteItems:[],paletteIndex:0,device:'desktop',rightVisible:true,
  sourceVersion:0,lastSavedVersion:0
};
export function buffer(path){return state.buffers.get(path)||null}
export function setBuffer(path,source,{dirty=false}={}){const old=state.buffers.get(path)||{};const next={source:String(source??''),dirty,loaded:true,version:(old.version||0)+1};state.buffers.set(path,next);return next}
export function isDirty(path=state.activeFile){return Boolean(state.buffers.get(path)?.dirty)}
export function currentSource(){return state.buffers.get(state.activeFile)?.source??''}
export function mainSource(){return state.buffers.get(state.mainFile)?.source??state.project?.source??''}
