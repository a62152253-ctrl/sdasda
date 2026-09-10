import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'compiler/index.js',area:'compiler',role:'index',version:'3200.0.0',capabilities:['public-api']});
export {Compiler} from './compiler.js';export {compileSource} from './pipeline.js';export {loadSource,sourceFromText} from './load.js';
