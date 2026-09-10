import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'targets/target.js',area:'targets',role:'target',version:'3200.0.0'});
export class Target {constructor(name){this.name=name} generate(){throw new Error('Target.generate not implemented')}}