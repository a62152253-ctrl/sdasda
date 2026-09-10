#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const root=path.resolve(process.argv[2]||process.cwd());
const baseline=process.argv[3]?path.resolve(process.argv[3]):null;
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const ignoredDirectories=new Set(['.git','node_modules','.swith']);
const ignoredReports=/^docs\/(?:CODEBASE-AUDIT|codebase-audit)-/i;
const binaryExt=new Set(['.png','.jpg','.jpeg','.gif','.webp','.ico','.zip','.rar','.sqlite','.db']);

function walk(dir,base=dir,out=[]){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(entry.isDirectory()&&ignoredDirectories.has(entry.name))continue;
    const absolute=path.join(dir,entry.name);
    if(entry.isDirectory())walk(absolute,base,out);
    else if(entry.isFile()){
      const rel=path.relative(base,absolute).replaceAll('\\','/');
      if(!ignoredReports.test(rel))out.push(rel);
    }
  }
  return out;
}
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function inspect(rel){
  const absolute=path.join(root,rel),bytes=fs.statSync(absolute).size,ext=path.extname(rel).toLowerCase();
  if(binaryExt.has(ext))return {bytes,lines:null,longestLine:0,todo:0,minified:false};
  let text='';try{text=fs.readFileSync(absolute,'utf8')}catch{return {bytes,lines:null,longestLine:0,todo:0,minified:false}}
  const rows=text.split(/\r?\n/),longestLine=rows.reduce((m,x)=>Math.max(m,x.length),0),todo=(text.match(/(?:^|\n)\s*(?:\/\/|\*|#|<!--)\s*(?:TODO|FIXME|HACK|XXX)\b/gi)||[]).length;
  const nonEmpty=rows.filter(x=>x.trim()),avg=nonEmpty.length?nonEmpty.reduce((n,x)=>n+x.length,0)/nonEmpty.length:0;
  return {bytes,lines:rows.length,longestLine,todo,minified:rows.length<40&&avg>220&&bytes>8000};
}
function classify(rel,info){
  const x=rel.toLowerCase(),lines=info.lines||0;
  if(x.startsWith('dist/'))return ['REBUILD','Generated build output; regenerate, do not hand-edit.'];
  if(x.startsWith('src/capabilities/generated/'))return ['REBUILD','Generated compatibility catalog; source-of-truth belongs in capability specs/generator.'];
  if(x.startsWith('src/capabilities/specs/')&&x.endsWith('.json'))return ['KEEP','Declarative compatibility/catalog data; size is not treated as language-core complexity.'];
  if(info.minified)return ['REFACTOR','Source is excessively compressed; split/format it so review and debugging stay practical.'];
  if(info.todo>0)return ['REFACTOR',`${info.todo} TODO/FIXME/HACK marker(s) require explicit resolution or tracking.`];
  if((x.startsWith('src/')||x.startsWith('studio/'))&&/\.(?:js|mjs|cjs|ts|tsx|css|html)$/.test(x)&&lines>900)return ['SPLIT','Large source surface; split around stable responsibilities without changing public contracts.'];
  if(x.startsWith('studio/')&&lines>600)return ['REFACTOR','Large UI surface; review state ownership, accessibility and error handling.'];
  if(x.startsWith('src/')&&lines>700)return ['REFACTOR','Large core module; review cohesion, failure boundaries and test isolation.'];
  if(/\.(cmd|bat|ps1|sh)$/.test(x))return ['KEEP','Launcher retained unless functional checks expose path/version/exit-code issues.'];
  if(x.startsWith('tests/'))return ['KEEP','Executable regression coverage. Strengthen only when a real gap is found.'];
  if(x.startsWith('docs/'))return ['KEEP','Documentation is not a refactor KPI; update only when behavior/contracts change.'];
  return ['KEEP','No static audit signal requires structural change.'];
}

const current=walk(root),old=baseline&&fs.existsSync(baseline)?walk(baseline):[],oldSet=new Set(old);
const rows=current.map(rel=>{
  const info=inspect(rel),[classification,direction]=classify(rel,info);let changedFromBaseline=null;
  if(baseline)changedFromBaseline=!oldSet.has(rel)||sha(path.join(root,rel))!==sha(path.join(baseline,rel));
  return {path:rel,classification,...info,changedFromBaseline,direction};
}).sort((a,b)=>a.path.localeCompare(b.path));
const oldStatus=baseline?old.map(rel=>{const currentPath=path.join(root,rel),exists=fs.existsSync(currentPath);return {path:rel,exists,changed:exists&&sha(currentPath)!==sha(path.join(baseline,rel))}}):[];
const classifications=Object.fromEntries(['KEEP','REFACTOR','REBUILD','SPLIT'].map(k=>[k,rows.filter(x=>x.classification===k).length]));
const summary={version:pkg.version,generatedAt:new Date().toISOString(),files:rows.length,baselineFiles:oldStatus.length,oldChanged:oldStatus.filter(x=>x.changed).length,oldUnchanged:oldStatus.filter(x=>x.exists&&!x.changed).length,oldMissing:oldStatus.filter(x=>!x.exists).length,newFiles:baseline?rows.filter(x=>x.changedFromBaseline===true&&!oldSet.has(x.path)).length:0,classifications,signals:{todos:rows.reduce((n,x)=>n+x.todo,0),minifiedSources:rows.filter(x=>x.minified).length,largeSplitCandidates:rows.filter(x=>x.classification==='SPLIT').length}};
const payload={summary,oldFiles:oldStatus,files:rows};
fs.mkdirSync(path.join(root,'docs'),{recursive:true});
fs.writeFileSync(path.join(root,'docs/codebase-audit-current.json'),JSON.stringify(payload,null,2)+'\n');
const md=[`# Swith ${pkg.version} — current codebase audit`,'',`Generated: ${summary.generatedAt}`,'',`Files audited: **${summary.files}**. Actions: ${Object.entries(classifications).map(([k,v])=>`**${k} ${v}**`).join(' · ')}.`,'',`Signals: TODO/FIXME/HACK **${summary.signals.todos}** · compressed source **${summary.signals.minifiedSources}** · split candidates **${summary.signals.largeSplitCandidates}**.`,'','This report is a static prioritization aid, not a claim that every KEEP file is bug-free. Runtime tests, strict check, Doctor and builds remain the release gates.','',baseline?'## Baseline comparison\n\n'+`Changed: **${summary.oldChanged}** · unchanged: **${summary.oldUnchanged}** · missing: **${summary.oldMissing}**.`:'## Baseline comparison\n\nNo baseline supplied.','', '| Path | Action | Lines | TODO | Direction |','|---|---:|---:|---:|---|',...rows.map(r=>`| \`${r.path}\` | **${r.classification}** | ${r.lines??'binary'} | ${r.todo} | ${r.direction} |`)];
fs.writeFileSync(path.join(root,'docs/CODEBASE-AUDIT-CURRENT.md'),md.join('\n')+'\n');
console.log(JSON.stringify(summary,null,2));
if(summary.oldMissing)process.exitCode=2;
