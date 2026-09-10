import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'novalite/router.js',area:'novalite',role:'router',version:'3200.0.0'});
export class DatabaseRouter {
  constructor({primary,replicas=[],maxReplicaLagMs=5000,onFallback=null}={}){this.primary=primary;this.replicas=replicas;this.maxReplicaLagMs=maxReplicaLagMs;this.onFallback=onFallback;this.i=0;this.statsData={reads:0,writes:0,replicaReads:0,fallbacks:0}}
  write(){if(!this.primary)throw Object.assign(new Error('No primary database configured'),{code:'SWITH_DB_PRIMARY_MISSING'});this.statsData.writes++;return this.primary}
  async read({strong=false}={}){this.statsData.reads++;if(strong||!this.replicas.length)return this.write();const healthy=[];for(const replica of this.replicas){try{const h=await replica.health?.();if(h?.ok!==false&&(h?.replicaLagMs??0)<=this.maxReplicaLagMs)healthy.push(replica)}catch{}}if(!healthy.length){this.statsData.fallbacks++;this.onFallback?.({reason:'no-healthy-replica'});return this.write()}this.statsData.replicaReads++;return healthy[this.i++%healthy.length]}
  topology(){return {primary:Boolean(this.primary),replicas:this.replicas.length,maxReplicaLagMs:this.maxReplicaLagMs}}
  stats(){return {...this.statsData,...this.topology()}}
}
