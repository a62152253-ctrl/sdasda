import {MigrationJournal} from './journal.js';

export class MigrationRunner {
  constructor({execute,journal=new MigrationJournal(),transaction=null}={}){
    if(typeof execute!=='function')throw new TypeError('MigrationRunner requires execute(sql)');
    this.execute=execute;this.journal=journal;this.transaction=transaction;
  }
  async apply(plan,{dryRun=false,signal=null}={}){
    if(!plan?.ok)throw new Error(plan?.message||'Invalid migration plan');
    if(this.journal.has(plan.id))return {ok:true,skipped:true,id:plan.id};
    const started=performance.now(),executed=[];
    const run=async()=>{for(const step of plan.steps){if(signal?.aborted)throw signal.reason||new Error('Migration cancelled');if(dryRun){executed.push({...step,dryRun:true});continue}await this.execute(step.sql,{step,plan,signal});executed.push(step)}};
    if(this.transaction)await this.transaction(run);else await run();
    const durationMs=performance.now()-started;if(!dryRun)this.journal.record(plan.id,plan.checksum,{durationMs,metadata:{name:plan.name,steps:plan.steps.length}});
    return {ok:true,id:plan.id,executed,durationMs,journal:this.journal.toJSON()};
  }
  pending(plans){return plans.filter(x=>!this.journal.has(x.id))}
}
