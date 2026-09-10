import {registerModule} from './module-registry.js';
registerModule(import.meta.url,{id:'core/source.js',area:'core',role:'source',version:'3200.0.0',capabilities:['offsets','line-map','ranges']});
export class SourceFile {
  constructor(path,text=''){this.path=String(path);this.text=String(text);this.lines=this.text.split(/\r?\n/);this._lineOffsets=null}
  line(n){return this.lines[Math.max(1,Number(n)||1)-1]??''}
  get lineCount(){return this.lines.length}
  get bytes(){return Buffer.byteLength(this.text)}
  offsets(){if(this._lineOffsets)return this._lineOffsets;const out=[0];for(let i=0;i<this.text.length;i++)if(this.text[i]==='\n')out.push(i+1);this._lineOffsets=Object.freeze(out);return this._lineOffsets}
  positionAt(offset){const at=Math.max(0,Math.min(this.text.length,Number(offset)||0)),arr=this.offsets();let lo=0,hi=arr.length-1;while(lo<=hi){const mid=(lo+hi)>>1;if(arr[mid]<=at)lo=mid+1;else hi=mid-1}const line=Math.max(0,hi);return {line:line+1,column:at-arr[line]+1,offset:at}}
  offsetAt(line,column=1){const l=Math.max(1,Math.min(this.lineCount,Number(line)||1)),start=this.offsets()[l-1]??0;return Math.max(start,Math.min(this.text.length,start+Math.max(0,(Number(column)||1)-1)))}
  slice(start,end){return this.text.slice(typeof start==='number'?start:this.offsetAt(start.line,start.column),typeof end==='number'?end:this.offsetAt(end.line,end.column))}
  withText(text){return new SourceFile(this.path,text)}
  toJSON(){return {path:this.path,lineCount:this.lineCount,bytes:this.bytes}}
}
