import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/transaction.js',area:'novalite',role:'transaction',version:'3200.0.0'});
export async function atomic(driver,fn,{isolation=null,onRollback=null}={}){
  if(!driver)throw new TypeError('atomic requires a database driver');if(typeof fn!=='function')throw new TypeError('atomic requires a callback');
  if(typeof driver.transaction==='function')return driver.transaction(()=>fn(driver),{isolation});
  let begun=false;try{if(driver.begin){await driver.begin(isolation);begun=true}const value=await fn(driver);if(begun&&driver.commit)await driver.commit();return value}catch(error){if(begun&&driver.rollback)try{await driver.rollback()}catch(rollbackError){error.rollbackError=rollbackError}await onRollback?.(error);throw error}
}
export async function withSavepoint(driver,name,fn){if(!driver?.savepoint)return atomic(driver,fn);const safe=String(name||'swith').replace(/[^A-Za-z0-9_]/g,'_');await driver.savepoint(safe);try{const value=await fn(driver);await driver.releaseSavepoint?.(safe);return value}catch(error){await driver.rollbackToSavepoint?.(safe);throw error}}
