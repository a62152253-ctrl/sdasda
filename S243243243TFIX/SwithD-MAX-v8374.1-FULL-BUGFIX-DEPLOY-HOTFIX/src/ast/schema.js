import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ast/schema.js',area:'ast',role:'schema',version:'7300.0.0',capabilities:['schema-version','validation']});
import {K} from './kinds.js';
export const AST_SCHEMA_VERSION=3;
export const AST_KINDS=Object.freeze(new Set(Object.values(K)));
export function validateAstNode(value){const issues=[];if(!value||typeof value!=='object')issues.push('AST node must be an object');else{if(typeof value.kind!=='string')issues.push('AST node kind is required');else if(!AST_KINDS.has(value.kind))issues.push(`Unknown AST kind '${value.kind}'`);if(value.id!=null&&typeof value.id!=='string')issues.push('AST id must be a string')}return Object.freeze({ok:issues.length===0,issues:Object.freeze(issues)})}
