export const testMeta=Object.freeze({id:'language-v1000',area:'language',version:'7000.0'});
import {ok} from './assert.js';
import {languageSnapshot,searchLanguage} from '../src/language/service.js';

export function testLanguageV1000(){
  const s=languageSnapshot(null,{includeCatalog:false});
  ok(s.architecture==='kernel+capabilities+libraries','language must be composition-first');
  ok(s.corePrimitiveCount>=16&&s.corePrimitiveCount<=64,'core language should stay intentionally small');
  ok(s.capabilityFamilies.familyCount===8,'capability kernel should expose eight deep capability families');
  ok(s.catalog.role==='discovery-compatibility-standard-library','catalog must not define core expressiveness');
  ok(s.builtinTypes.length>=180,'language should preserve rich reusable builtin types');
  for(const cmd of ['tenant.create','payment.create','shard.route','idempotency.begin','quota.consume','replica.select','workflowRun.retry','project.build','project.dist'])
    ok(searchLanguage(cmd).some(x=>x.label===cmd),`compatibility catalog missing ${cmd}`);
}
