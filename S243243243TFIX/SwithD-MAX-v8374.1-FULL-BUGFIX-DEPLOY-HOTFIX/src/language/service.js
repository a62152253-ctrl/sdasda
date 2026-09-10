import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'language/service.js',area:'language',role:'service',version:'7700.0.0',capabilities:['snapshot','search','stats','validation','categories','kernel']});
import {LANGUAGE_CATALOG,LANGUAGE_CATEGORIES,searchLanguage,commandInfo,languageStats,commandsInCategory,suggestCommands,validateLanguageCatalog} from './catalog.js';
import {BUILTIN_TYPES} from '../semantic/builtins.js';
import {languageKernelSnapshot} from './kernel.js';
import {DAILY_LANGUAGE_COUNT,DAILY_LANGUAGE_FAMILIES} from './daily-library.js';
import {GENERAL_PURPOSE_LANGUAGE_COUNT,GENERAL_PURPOSE_LANGUAGE_FAMILIES,GENERAL_PURPOSE_CANONICAL_COUNT} from './general-purpose-library.js';
import {APPLICATION_DAILY_COUNT,APPLICATION_DAILY_FAMILIES} from './application-daily-pack.js';
import {capabilityKernelSnapshot} from '../capabilities/kernel.js';

function extensionEntries(extensionRegistry){return extensionRegistry?.commands?[...extensionRegistry.commands.values()].map(x=>Object.freeze({label:x.name||x.label||'',category:'extension',kind:'extension',detail:x.description||'Extension command',snippet:x.snippet||x.name||''})).filter(x=>x.label):[]}
export function languageSnapshot(extensionRegistry=null,{includeCatalog=true}={}){
  const ext=extensionEntries(extensionRegistry),types=extensionRegistry?.types?[...extensionRegistry.types.keys()].sort():[],stats=languageStats(),kernel=languageKernelSnapshot(),capabilities=capabilityKernelSnapshot();
  const catalogCount=LANGUAGE_CATALOG.length+ext.length,uniqueCatalogCount=new Set([...LANGUAGE_CATALOG.map(x=>x.label),...ext.map(x=>x.label)]).size;
  const payload={
    version:'3200.0',architecture:'kernel+capabilities+libraries',
    corePrimitiveCount:kernel.primitiveCount,kernel,capabilityFamilies:capabilities,
    dailyLibrary:{entryCount:stats.dailyUse.entries,baseEntryCount:DAILY_LANGUAGE_COUNT,generalPurposeEntryCount:GENERAL_PURPOSE_LANGUAGE_COUNT,generalPurposeCanonicalCount:GENERAL_PURPOSE_CANONICAL_COUNT,curatedApplicationEntryCount:APPLICATION_DAILY_COUNT,curatedApplicationNewEntryCount:stats.dailyUse.curatedApplicationNewEntries,curatedApplicationOverlap:stats.dailyUse.curatedApplicationOverlap,familyCount:new Set([...DAILY_LANGUAGE_FAMILIES,...GENERAL_PURPOSE_LANGUAGE_FAMILIES,...APPLICATION_DAILY_FAMILIES]).size,role:'daily-use-general-purpose-curated-application-standard-library'},
    catalog:{entryCount:catalogCount,uniqueEntryCount:uniqueCatalogCount,categoryCount:LANGUAGE_CATEGORIES.length,role:'discovery-compatibility-standard-library'},
    // Backward compatible fields. These are catalog metrics, not language expressiveness KPIs.
    commandCount:catalogCount,uniqueCommandCount:uniqueCatalogCount,categoryCount:LANGUAGE_CATEGORIES.length,
    builtinTypes:[...BUILTIN_TYPES].sort(),extensionCommands:ext,extensionTypes:types,stats
  };
  if(includeCatalog)payload.coreCommands=LANGUAGE_CATALOG;
  return Object.freeze(payload);
}
export function languageSearch(query='',options={}){return searchLanguage(query,options)}
export function languageCategory(category){return commandsInCategory(category)}
export function languageSuggest(label,options={}){return suggestCommands(label,options)}
export function languageHealth(){return validateLanguageCatalog()}
export {languageKernelSnapshot};
export {searchLanguage,commandInfo,languageStats,commandsInCategory,suggestCommands,validateLanguageCatalog};
