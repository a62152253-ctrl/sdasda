import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'parser/index.js',area:'parser',role:'index',version:'3200.0.0',capabilities:['public-api']});
export {Parser} from './parser.js';
export {Cursor} from './cursor.js';
export {parseExpression, expressionPrecedence} from './expression.js';
