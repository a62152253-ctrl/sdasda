export class MemoryTracker {
  constructor({samples=120}={}){this.limit=samples;this.items=[]}
  sample(label='sample'){const m=process.memoryUsage(),row={time:Date.now(),label,rss:m.rss,heapTotal:m.heapTotal,heapUsed:m.heapUsed,external:m.external,arrayBuffers:m.arrayBuffers||0};this.items.push(row);if(this.items.length>this.limit)this.items.shift();return row}
  delta(){if(this.items.length<2)return null;const a=this.items[0],b=this.items.at(-1),out={};for(const key of ['rss','heapTotal','heapUsed','external','arrayBuffers'])out[key]=b[key]-a[key];return out}
  trend(key='heapUsed'){if(this.items.length<3)return {slope:0,samples:this.items.length};const n=this.items.length,xMean=(n-1)/2,yMean=this.items.reduce((a,b)=>a+b[key],0)/n;let num=0,den=0;for(let i=0;i<n;i++){num+=(i-xMean)*(this.items[i][key]-yMean);den+=(i-xMean)**2}return {slope:den?num/den:0,samples:n}}
  possibleLeak({key='heapUsed',minSlope=1024*10}={}){const trend=this.trend(key);return {...trend,possible:trend.samples>=5&&trend.slope>minSlope}}
}
