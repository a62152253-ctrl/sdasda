import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'compiler/project-bundle.js',area:'compiler',role:'project-source-graph',version:'7300.0.0',capabilities:['multi-file','workspace-bundle','source-inventory','override-buffer','file-hashes','source-segments']});
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {SourceFile} from '../core/source.js';
import {discoverSourceFiles} from '../cli/project.js';

const normalize=p=>String(p||'').replaceAll('\\','/');
const digest=text=>crypto.createHash('sha256').update(String(text||'')).digest('hex');
function readText(file){let text=fs.readFileSync(file,'utf8');if(text.charCodeAt(0)===0xfeff)text=text.slice(1);return text}

export function loadProjectSourceBundle(root,{primary=null,overrides={},limit=20000,maxDepth=48,maxBytes=128*1024*1024,excludeRoots=['examples','tests','docs','dist']}={}){
  const base=path.resolve(root),excluded=new Set((excludeRoots||[]).map(normalize)),units=discoverSourceFiles(base,{limit,maxDepth}).filter(unit=>!excluded.has(normalize(unit.relative).split('/')[0]));
  if(!units.length)throw new Error(`SWITH1010 No .swith/.nova source files found in ${base}`);
  const primaryAbs=primary?path.resolve(primary):units[0].absolute,overrideMap=new Map(Object.entries(overrides||{}).map(([k,v])=>[normalize(k),String(v??'')]));
  units.sort((a,b)=>Number(b.absolute===primaryAbs)-Number(a.absolute===primaryAbs)||a.relative.localeCompare(b.relative));
  let total=0,line=1;const files=[],chunks=[],segments=[];
  for(const unit of units){
    const rel=normalize(unit.relative),text=overrideMap.has(rel)?overrideMap.get(rel):readText(unit.absolute),bytes=Buffer.byteLength(text);total+=bytes;if(total>maxBytes)throw new Error(`SWITH1011 Project source graph exceeds ${maxBytes} bytes`);
    const prefix=`\n// --- swith:file ${rel} ---\n`,suffix=`\n// --- swith:end ${rel} ---\n`,startLine=line+prefix.split('\n').length-1,endLine=startLine+text.split(/\r?\n/).length-1,sha256=digest(text);
    files.push({path:rel,bytes,mtimeMs:unit.mtimeMs,sha256,primary:unit.absolute===primaryAbs});segments.push({path:rel,startLine,endLine,bytes,sha256});const chunk=prefix+text+suffix;chunks.push(chunk);line+=chunk.split('\n').length-1;
  }
  const source=new SourceFile('swith://project',chunks.join('\n'));source.project={root:base,primary:normalize(path.relative(base,primaryAbs)),files:Object.freeze(files),segments:Object.freeze(segments),fileCount:files.length,totalBytes:total,sourceGraphVersion:2};return source;
}
