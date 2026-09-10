import {BreakpointStore} from './breakpoints.js';
import {WatchStore} from './watch.js';
import {StepController} from './stepping.js';
import {evaluateDebugExpression} from './expression-evaluator.js';
export class DebugSession {
  constructor({maxEvents=5000}={}){this.breakpoints=new BreakpointStore();this.watches=new WatchStore();this.stepper=new StepController();this.state='idle';this.frames=[];this.variables=new Map();this.events=[];this.pauseReason=null;this.maxEvents=maxEvents;this.seq=0}
  start(meta={}){this.state='running';this.meta=meta;this.emit('started',meta);return this}
  pause(reason,frames=[]){this.state='paused';this.pauseReason=reason;this.frames=[...frames];this.emit('paused',{reason,frames:this.frames,watches:this.evaluateWatches()});return this}
  resume(){if(this.state!=='paused')return false;this.state='running';this.pauseReason=null;this.emit('resumed',{});return true}
  stop(reason='completed'){this.state='stopped';this.pauseReason=null;this.emit('stopped',{reason});return this}
  setVariable(scope,name,value){if(!this.variables.has(scope))this.variables.set(scope,new Map());this.variables.get(scope).set(name,value);return value}
  scope(scope){return Object.fromEntries(this.variables.get(scope)||[])}
  context(){const merged={};for(const [,vars] of this.variables)Object.assign(merged,Object.fromEntries(vars));return merged}
  evaluate(expression){return evaluateDebugExpression(expression,this.context())}
  evaluateWatches(){return this.watches.evaluate(this.context())}
  onLocation(location,{depth=0,context=this.context(),frames=this.frames}={}){const breaks=this.breakpoints.match(location.file,location.line,location.column||1,context);if(breaks.length){this.pause({type:'breakpoint',breakpoints:breaks,location},frames);return true}if(this.stepper.shouldPause(location,depth)){this.stepper.consumed();this.pause({type:'step',location},frames);return true}return false}
  emit(type,data){this.events.push({seq:++this.seq,time:Date.now(),type,data});if(this.events.length>this.maxEvents)this.events.splice(0,this.events.length-this.maxEvents)}
  snapshot(){return {state:this.state,pauseReason:this.pauseReason,frames:this.frames,variables:Object.fromEntries([...this.variables].map(([k,v])=>[k,Object.fromEntries(v)])),breakpoints:this.breakpoints.snapshot(),watches:this.watches.snapshot(),stepping:this.stepper.snapshot(),events:this.events.slice(-200)}}
}
