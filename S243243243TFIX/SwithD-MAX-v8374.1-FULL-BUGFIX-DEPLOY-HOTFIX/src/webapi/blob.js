const encode=x=>x instanceof Uint8Array?new Uint8Array(x):x instanceof ArrayBuffer?new Uint8Array(x.slice(0)):new TextEncoder().encode(String(x));
export class SwithBlob {
  constructor(parts=[],options={}){this.type=String(options.type||'').toLowerCase();this._parts=(parts||[]).map(encode);this.size=this._parts.reduce((n,x)=>n+x.byteLength,0)}
  async bytes(){const out=new Uint8Array(this.size);let offset=0;for(const p of this._parts){out.set(p,offset);offset+=p.byteLength}return out}
  async arrayBuffer(){const b=await this.bytes();return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
  async text(){return new TextDecoder().decode(await this.bytes())}
  slice(start=0,end=this.size,type=''){const s=Math.max(0,start<0?this.size+start:start),e=Math.max(s,Math.min(this.size,end<0?this.size+end:end));return new SwithBlob([(awaitBytesSync(this)).slice(s,e)],{type})}
  stream(){const self=this;return new ReadableStream({async start(controller){controller.enqueue(await self.bytes());controller.close()}})}
}
function awaitBytesSync(blob){const out=new Uint8Array(blob.size);let offset=0;for(const p of blob._parts){out.set(p,offset);offset+=p.byteLength}return out}
export class SwithFile extends SwithBlob {constructor(parts,name,options={}){super(parts,options);this.name=String(name);this.lastModified=Number(options.lastModified??Date.now());this.webkitRelativePath=''}}
