import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'capabilities/index.js',area:'capabilities',role:'index',version:'5000.0.0'});
export * from './errors.js';export * from './schema.js';export * from './registry.js';export * from './memory-store.js';export * from './adapters.js';export * from './engine.js';export * from './facade.js';
export {loadGeneratedCapabilities,GENERATED_CAPABILITY_CATALOG,GENERATED_CAPABILITY_COUNT} from './generated/index.js';
export * from './runtime.js';
export * from './language-bridge.js';
export * from './kernel.js';
