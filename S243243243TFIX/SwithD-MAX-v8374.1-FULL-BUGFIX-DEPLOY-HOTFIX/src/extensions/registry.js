import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'extensions/registry.js',area:'extensions',role:'registry',version:'3200.0.0'});
export class ExtensionRegistry {
  constructor(){
    this.extensions=[];this.commands=new Map();this.blocks=new Map();this.types=new Map();
    this.uiComponents=new Map();this.uiRenderers=new Map();this.uiBlockRenderers=new Map();
    this.editorPanels=[];this.completions=[];this.compilerPasses=[];this.optimizerPasses=[];
    this.runtimeCapabilities=new Map();this.novaliteDrivers=new Map();this.mobileApis=new Map();this.desktopApis=new Map();
    this.debuggerPanels=[];this.terminalCommands=new Map();this.buildTargets=new Map();this.docs=[];
  }
  snapshot(){return {
    extensions:this.extensions.map(x=>({name:x.name,version:x.version,displayName:x.displayName||x.name,description:x.description||'',permissions:x.permissions||[]})),
    language:{commands:[...this.commands.entries()].map(([name,spec])=>({name,...publicSpec(spec)})),blocks:[...this.blocks.entries()].map(([name,spec])=>({name,...publicSpec(spec)})),types:[...this.types.keys()]},
    ui:{components:[...this.uiComponents.keys()]},
    editor:{panels:this.editorPanels.map(publicSpec),completions:this.completions.map(publicSpec)},
    runtime:{capabilities:[...this.runtimeCapabilities.keys()]},
    novalite:{drivers:[...this.novaliteDrivers.keys()]},mobile:{apis:[...this.mobileApis.keys()]},desktop:{apis:[...this.desktopApis.keys()]},
    debugger:{panels:this.debuggerPanels.map(publicSpec)},terminal:{commands:[...this.terminalCommands.keys()]},build:{targets:[...this.buildTargets.keys()]},docs:this.docs.map(publicSpec)
  }}
}
function publicSpec(x){if(!x||typeof x!=='object')return x;const o={};for(const [k,v] of Object.entries(x)){if(typeof v!=='function')o[k]=v}return o}
