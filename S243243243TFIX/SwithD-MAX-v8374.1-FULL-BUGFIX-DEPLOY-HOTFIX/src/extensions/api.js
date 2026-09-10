import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'extensions/api.js',area:'extensions',role:'api',version:'3200.0.0'});
import {BUILTIN_COMMANDS,BUILTIN_TYPES} from '../semantic/builtins.js';import {KEYWORDS} from '../lexer/keywords.js';
function owner(spec,ext){return {...(spec||{}),extension:ext.name}}
function gate(ext,permission){if(!(ext.permissions||[]).includes(permission))throw new Error(`SWITH-EXT-PERMISSION: ${ext.name} did not declare '${permission}' permission`)}
function reserved(name,kind){if(kind==='command'&&BUILTIN_COMMANDS.has(name))return true;if(kind==='block'&&KEYWORDS.has(name))return true;if(kind==='type'&&BUILTIN_TYPES.has(name))return true;return false}
export function createExtensionAPI(registry,ext){
  const add=(map,name,spec={},kind='name')=>{if(reserved(name,kind)&&spec.overload!==true)throw new Error(`SWITH-EXT-CORE-CONFLICT: ${ext.name} cannot redefine core ${kind} '${name}' without an explicit non-replacing overload`);if(map.has(name))throw new Error(`SWITH-EXT-CONFLICT: ${name} already registered`);map.set(name,owner(spec,ext));};
  return Object.freeze({
    extension:{name:ext.name,version:ext.version},
    language:{
      command:(name,spec={})=>{gate(ext,'language');add(registry.commands,name,spec,'command')},
      block:(name,spec={})=>{gate(ext,'language');add(registry.blocks,name,spec,'block')},
      type:(name,spec={})=>{gate(ext,'language');add(registry.types,name,spec,'type')},
      docs:(entry)=>{gate(ext,'language');registry.docs.push(owner(entry,ext))}
    },
    ui:{
      component:(name,spec={})=>{gate(ext,'ui');add(registry.uiComponents,name,spec)},
      webRenderer:(name,fn)=>{gate(ext,'ui');if(BUILTIN_COMMANDS.has(name))throw new Error(`SWITH-EXT-CORE-CONFLICT: cannot replace renderer for '${name}'`);add(registry.uiRenderers,name,{render:fn})},
      webBlockRenderer:(name,fn)=>{gate(ext,'ui');if(KEYWORDS.has(name))throw new Error(`SWITH-EXT-CORE-CONFLICT: cannot replace core block '${name}'`);add(registry.uiBlockRenderers,name,{render:fn})}
    },
    editor:{
      panel:(spec)=>{gate(ext,'editor');registry.editorPanels.push(owner(spec,ext))},
      completion:(spec)=>{gate(ext,'editor');registry.completions.push(owner(spec,ext))}
    },
    compiler:{
      pass:(name,fn,{phase='ir'}={})=>{gate(ext,'compiler');registry.compilerPasses.push({name,phase,run:fn,extension:ext.name})},
      optimizerPass:(name,fn)=>{gate(ext,'compiler');registry.optimizerPasses.push({name,run:fn,extension:ext.name})},
    },
    runtime:{capability:(name,spec={})=>{gate(ext,'runtime');add(registry.runtimeCapabilities,name,spec)}},
    novalite:{driver:(name,factory,spec={})=>{gate(ext,'novalite');add(registry.novaliteDrivers,name,{factory,...spec})}},
    mobile:{api:(name,spec={})=>{gate(ext,'mobile');add(registry.mobileApis,name,spec)}},
    desktop:{api:(name,spec={})=>{gate(ext,'desktop');add(registry.desktopApis,name,spec)}},
    debugger:{panel:(spec)=>{gate(ext,'debugger');registry.debuggerPanels.push(owner(spec,ext))}},
    terminal:{command:(name,handler,spec={})=>{gate(ext,'terminal');add(registry.terminalCommands,name,{handler,...spec})}},
    build:{target:(name,generator,spec={})=>{gate(ext,'build');add(registry.buildTargets,name,{generate:generator,...spec})}}
  })
}
