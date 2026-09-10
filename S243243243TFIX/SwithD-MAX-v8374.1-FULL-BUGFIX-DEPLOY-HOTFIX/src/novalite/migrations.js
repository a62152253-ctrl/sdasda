import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/migrations.js',area:'novalite',role:'migrations',version:'3200.0.0'});
import crypto from 'node:crypto';
const checksum=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
export class MigrationPlan {
  constructor({name='migration',from=null,to=null}={}){this.name=name;this.from=from;this.to=to;this.steps=[];this.createdAt=new Date().toISOString()}
  add(step){if(!step||typeof step!=='object')throw new TypeError('Migration step must be an object');const normalized={id:step.id||`step-${this.steps.length+1}`,kind:step.kind||step.type||'custom',destructive:Boolean(step.destructive),...step};if(this.steps.some(x=>x.id===normalized.id))throw new Error(`Duplicate migration step '${normalized.id}'`);this.steps.push(normalized);return this}
  addAll(steps=[]){for(const step of steps)this.add(step);return this}
  destructive(){return this.steps.filter(x=>x.destructive)}
  validate(){const errors=[];if(!this.steps.length)errors.push('Migration plan has no steps');for(const s of this.steps){if(!s.id)errors.push('Migration step missing id');if(!s.kind)errors.push(`Migration step '${s.id}' missing kind`)}return {ok:errors.length===0,errors,warnings:this.destructive().map(x=>`Destructive step: ${x.id}`)}}
  toJSON(){const body={version:2,name:this.name,from:this.from,to:this.to,createdAt:this.createdAt,steps:this.steps};return {...body,checksum:checksum(body)}}
}
