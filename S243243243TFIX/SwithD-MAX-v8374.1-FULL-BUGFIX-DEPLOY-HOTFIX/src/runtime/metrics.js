import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'runtime/metrics.js',area:'runtime',role:'metrics',version:'3200.0.0'});
export class MetricsRegistry {
  constructor(){this.counters=new Map();this.gauges=new Map();this.histograms=new Map()}
  increment(name,value=1,labels={}){const k=key(name,labels);this.counters.set(k,(this.counters.get(k)||0)+value);return this.counters.get(k)}
  set(name,value,labels={}){this.gauges.set(key(name,labels),Number(value));return value}
  observe(name,value,labels={}){const k=key(name,labels),a=this.histograms.get(k)||[];a.push(Number(value));if(a.length>4096)a.shift();this.histograms.set(k,a);return value}
  snapshot(){return {counters:Object.fromEntries(this.counters),gauges:Object.fromEntries(this.gauges),histograms:Object.fromEntries([...this.histograms].map(([k,a])=>[k,summary(a)]))}}
  prometheus(){const lines=[];for(const [k,v] of this.counters)lines.push(`${safe(k)} ${v}`);for(const [k,v] of this.gauges)lines.push(`${safe(k)} ${v}`);return lines.join('\n')+'\n'}
}
const key=(name,labels)=>`${name}${Object.keys(labels).length?`{${Object.entries(labels).sort().map(([k,v])=>`${k}=${v}`).join(',')}}`:''}`;
const safe=s=>String(s).replace(/[^A-Za-z0-9_:{}=,.-]/g,'_');
const summary=a=>{if(!a.length)return{count:0,min:0,max:0,avg:0};const sum=a.reduce((x,y)=>x+y,0);return{count:a.length,min:Math.min(...a),max:Math.max(...a),avg:sum/a.length}};
