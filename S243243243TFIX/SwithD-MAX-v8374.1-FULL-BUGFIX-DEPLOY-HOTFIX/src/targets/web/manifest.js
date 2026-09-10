import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/web/manifest.js',area:'targets',role:'manifest',version:'3200.0.0'});
import {collect} from '../../ir/query.js'; export const webManifest=ir=>({pages:collect(ir,'page').map(x=>x.route),generatedAt:new Date().toISOString()});