import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/circuit-breaker.js',area:'runtime',role:'circuit-breaker',version:'7100.0.0',capabilities:['closed-open-half-open','hooks','stats','single-probe']});
export class CircuitBreaker {
  constructor({failureThreshold=5,recoveryMs=30_000,successThreshold=2,clock=()=>Date.now(),onStateChange=null}={}){this.failureThreshold=Math.max(1,Number(failureThreshold)||1);this.recoveryMs=Math.max(0,Number(recoveryMs)||0);this.successThreshold=Math.max(1,Number(successThreshold)||1);this.clock=clock;this.onStateChange=onStateChange;this.state='closed';this.failures=0;this.successes=0;this.openedAt=0;this.calls=0;this.rejected=0;this.halfOpenActive=false}
  transition(state){if(this.state===state)return;const previous=this.state;this.state=state;this.onStateChange?.({previous,state,at:this.clock()})}
  canExecute(){if(this.state==='closed')return true;if(this.state==='open'){if(this.clock()-this.openedAt<this.recoveryMs){this.rejected++;return false}this.transition('half-open');this.successes=0;this.halfOpenActive=false}if(this.state==='half-open'){if(this.halfOpenActive){this.rejected++;return false}this.halfOpenActive=true;return true}return false}
  success(){if(this.state==='half-open'){this.halfOpenActive=false;if(++this.successes>=this.successThreshold)this.reset()}else this.failures=0}
  failure(){if(this.state==='half-open')this.halfOpenActive=false;this.failures++;if(this.state==='half-open'||this.failures>=this.failureThreshold){this.transition('open');this.openedAt=this.clock();this.successes=0}}
  reset(){this.transition('closed');this.failures=0;this.successes=0;this.openedAt=0;this.halfOpenActive=false}
  async execute(fn){if(typeof fn!=='function')throw new TypeError('Circuit breaker execute requires a function');this.calls++;if(!this.canExecute())throw Object.assign(new Error('Circuit breaker is open'),{code:'SWITH_CIRCUIT_OPEN'});try{const v=await fn();this.success();return v}catch(e){this.failure();throw e}}
  snapshot(){return {state:this.state,failures:this.failures,successes:this.successes,openedAt:this.openedAt,calls:this.calls,rejected:this.rejected,halfOpenActive:this.halfOpenActive,nextProbeAt:this.state==='open'?this.openedAt+this.recoveryMs:null}}
}
