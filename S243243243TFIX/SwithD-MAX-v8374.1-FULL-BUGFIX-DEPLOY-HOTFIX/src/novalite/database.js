import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/database.js',area:'novalite',role:'database',version:'3200.0.0'});
import {Repository} from './repository.js';
export function createDatabaseNamespace(driver,schema){
  const root={};
  for(const db of schema||[]){
    const ns={};
    for(const table of db.tables||[])ns[table.name]=new Repository(driver,table.name);
    Object.defineProperties(ns,{
      atomic:{value:fn=>driver.transaction(()=>fn(ns)),enumerable:false},
      transaction:{value:fn=>driver.transaction(()=>fn(ns)),enumerable:false},
      backup:{value:dest=>driver.backup?.(dest),enumerable:false},
      health:{value:()=>driver.health(),enumerable:false},
      stats:{value:()=>driver.stats(),enumerable:false},
      raw:{value:(sql,params)=>driver.raw?.(sql,params),enumerable:false},
      tables:{value:()=>driver.tables?.(),enumerable:false}
    });
    root[db.name||'MainDB']=ns;
  }
  return root;
}
