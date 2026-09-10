export const testMeta=Object.freeze({id:'language',area:'language',version:'3200.0'});
import {ok} from './assert.js';
import {LANGUAGE_CATALOG,LANGUAGE_CATEGORIES,searchLanguage} from '../src/language/catalog.js';
import {STARTER_SOURCE,scaffold,generateFeature,insertIntoApp} from '../src/language/scaffold.js';

export function testLanguage(){
  ok(LANGUAGE_CATALOG.length>=250,`expected >=250 language entries, got ${LANGUAGE_CATALOG.length}`);
  ok(LANGUAGE_CATEGORIES.length>=20,'expected broad language categories');
  ok(searchLanguage('auth').some(x=>x.label==='auth'),'auth must be searchable');
  ok(searchLanguage('mobile').some(x=>x.category==='mobile'),'mobile API must be searchable');
  ok(scaffold('page','Billing').includes('page "/billing" Billing'),'page scaffold should generate route');
  ok(generateFeature('crud','Invoice').includes('server function createInvoice'),'CRUD generator should include server function');
  ok(insertIntoApp('app X {\n}', 'state count = 0').includes('state count = 0'),'generated snippet must insert into app');
  ok(STARTER_SOURCE.includes('database MainDB')&&STARTER_SOURCE.includes('server function createProject'),'starter must be full-stack');
}
