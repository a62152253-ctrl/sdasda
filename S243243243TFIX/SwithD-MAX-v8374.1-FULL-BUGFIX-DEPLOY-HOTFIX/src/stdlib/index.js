import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'stdlib/index.js',area:'stdlib',role:'index',version:'7700.0.0'});
export {strings} from './strings.js';
export {collections} from './collections.js';
export {time} from './time.js';
export {validate} from './validate.js';
export {cryptoStd} from './crypto.js';
export {numbers} from './numbers.js';
export {Money,money} from './money.js';
export {objects} from './objects.js';
export {asyncStd} from './async.js';
export {createDailyStdlib,DAILY_RUNTIME_NAMESPACES} from './daily.js';

export {createPlatformStdlib,PLATFORM_STDLIB_COMMAND_COUNT} from './platform.js';

export const STDLIB_VERSION='7700.0';
