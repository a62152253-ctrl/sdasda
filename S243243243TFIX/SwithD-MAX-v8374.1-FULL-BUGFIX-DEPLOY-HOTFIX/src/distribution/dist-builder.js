import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'distribution/dist-builder.js',area:'distribution',role:'dist-builder',version:'7800.0.0',capabilities:['production-dist','atomic-output','checksums','build-inspector','portable-launch','source-maps','gzip-assets','artifact-graph','cache-manifest','crash-runtime','release-metadata','policy-validation']});

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {WebTarget} from '../targets/web/generator.js';
import {ServerTarget} from '../targets/server/generator.js';
import {DatabaseTarget} from '../targets/database/generator.js';
import {safeRelativePath,textFile} from '../targets/utils.js';
import {SWITH_VERSION} from '../core/version.js';
import {buildDistManifest} from './v2/manifest.js';
import {ArtifactGraph} from './v2/artifact-graph.js';
import {DistPolicyEngine} from './v2/policy-engine.js';

const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
const releaseHash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,24);
const slash=value=>String(value).replaceAll('\\','/');
const ensureInside=(base,target)=>{
  const b=path.resolve(base),t=path.resolve(target);
  if(t!==b&&!t.startsWith(b+path.sep))throw new Error(`SWITH_DIST_UNSAFE_PATH ${target}`);
  return t;
};
const artifactKind=rel=>/\.(?:m?js)$/.test(rel)?'javascript':rel.endsWith('.css')?'style':rel.endsWith('.html')?'html':rel.endsWith('.map')?'sourcemap':rel.endsWith('.sql')?'database':/\.(?:json|md|txt|conf|sha256)$/.test(rel)?'metadata':'asset';

function write(base,rel,data,area,files,{kind=null,source=null}={}){
  rel=safeRelativePath(rel);
  const target=ensureInside(base,path.join(base,rel));
  const body=Buffer.isBuffer(data)?data:Buffer.from(textFile(data));
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.writeFileSync(target,body);
  const item={path:slash(rel),area,kind:kind||artifactKind(rel),bytes:body.length,sha256:sha(body),source};
  files.push(item);
  return item;
}

function refreshFileMetadata(stage,item){
  const body=fs.readFileSync(path.join(stage,item.path));
  item.bytes=body.length;
  item.sha256=sha(body);
  return item;
}

function sourceMapFor(rel,body){
  const lines=String(body).split(/\r?\n/).length;
  const mappings=lines<=1?'AAAA':['AAAA',...Array(Math.max(0,lines-1)).fill('AACA')].join(';');
  return {
    version:3,
    file:path.posix.basename(rel),
    sources:[`swith-generated://${rel}`],
    sourcesContent:[String(body)],
    names:[],
    mappings
  };
}

function addSourceMaps(stage,files){
  const js=files.filter(f=>f.kind==='javascript'&&!f.path.endsWith('.map'));
  const maps=[];
  for(const item of js){
    const file=path.join(stage,item.path);
    let body=fs.readFileSync(file,'utf8');
    const mapRel=`${item.path}.map`;
    const map=sourceMapFor(item.path,body);
    write(stage,mapRel,JSON.stringify(map),'sourcemaps',files,{kind:'sourcemap',source:item.path});
    if(!/sourceMappingURL=/.test(body)){
      body+=`${body.endsWith('\n')?'':'\n'}//# sourceMappingURL=${path.posix.basename(mapRel)}\n`;
      fs.writeFileSync(file,body);
      refreshFileMetadata(stage,item);
    }
    maps.push({file:item.path,map:mapRel,lines:body.split(/\r?\n/).length});
  }
  return maps;
}

function addCompressedAssets(stage,files){
  const source=files.filter(f=>['javascript','style','html','asset'].includes(f.kind)&&f.bytes>=1024&&!f.path.endsWith('.gz'));
  const compressed=[];
  for(const item of source){
    const body=fs.readFileSync(path.join(stage,item.path));
    const gz=zlib.gzipSync(body,{level:9});
    if(gz.length>=body.length*0.96)continue;
    const rel=`${item.path}.gz`;
    write(stage,rel,gz,'compressed',files,{kind:'asset',source:item.path});
    compressed.push({source:item.path,path:rel,originalBytes:body.length,compressedBytes:gz.length,ratio:Number((gz.length/body.length).toFixed(4))});
  }
  return compressed;
}

function cachePolicyFor(file){
  if(file.kind==='html')return {cacheControl:'no-cache',strategy:'network-first'};
  if(/(?:^|\/)[^/]*[a-f0-9]{8,}[^/]*\./i.test(file.path))return {cacheControl:'public, max-age=31536000, immutable',strategy:'cache-first'};
  if(['javascript','style','asset'].includes(file.kind))return {cacheControl:'public, max-age=3600',strategy:'stale-while-revalidate'};
  return {cacheControl:'no-store',strategy:'network-only'};
}

function buildArtifactGraph(stage,files){
  const graph=new ArtifactGraph();
  const byPath=new Map();
  for(const f of files)byPath.set(f.path,graph.add(f.path,{kind:f.kind,bytes:f.bytes,sha256:f.sha256,source:f.source,meta:{area:f.area}}));
  for(const f of files.filter(x=>x.kind==='javascript')){
    const body=fs.readFileSync(path.join(stage,f.path),'utf8');
    const from=byPath.get(f.path);
    for(const match of body.matchAll(/(?:import\s+(?:[^'";]+?\s+from\s+)?|import\s*\()\s*['"]([^'"]+)['"]/g)){
      const spec=match[1];
      if(!spec?.startsWith('.'))continue;
      let target=path.posix.normalize(path.posix.join(path.posix.dirname(f.path),spec));
      if(!path.posix.extname(target))target+='.js';
      const to=byPath.get(target)||byPath.get(target.replace(/\.js$/,'.mjs'));
      if(to)graph.link(from,to,'imports');
    }
    if(f.path.endsWith('.js')||f.path.endsWith('.mjs')){
      const map=byPath.get(`${f.path}.map`);
      if(map)graph.link(from,map,'source-map');
    }
  }
  return graph;
}

const apacheStatic=`# Swith DIST static fallback
Options -Indexes
DirectoryIndex index.html
<IfModule mod_rewrite.c>
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [L]
</IfModule>
`;
const apacheProxy=`# Example Apache 2 reverse proxy for a Swith full-stack DIST.
# Requires mod_proxy and mod_proxy_http. Adjust host, paths and port yourself.
<VirtualHost *:80>
  ServerName example.com
  ProxyPreserveHost On
  RequestHeader set X-Forwarded-Proto "http"
  ProxyPass / http://127.0.0.1:3000/
  ProxyPassReverse / http://127.0.0.1:3000/
</VirtualHost>
`;
const nginxProxy=`# Example only. Swith does not host or manage this server.
server {
  listen 80;
  server_name example.com;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
`;
const runtimeLauncher=`import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'..');
const crashRoot=path.join(root,'crashes');
fs.mkdirSync(crashRoot,{recursive:true});
const redact=value=>{try{return JSON.parse(JSON.stringify(value,(key,v)=>/password|token|secret|cookie|authorization/i.test(key)?'[REDACTED]':typeof v==='bigint'?String(v):v))}catch{return String(value)}};
const crash=(kind,error)=>{try{const id='crash-'+Date.now()+'-'+crypto.randomBytes(3).toString('hex');const payload={id,kind,time:new Date().toISOString(),pid:process.pid,node:process.version,error:{name:error?.name||'Error',message:error?.message||String(error),stack:error?.stack||'',code:error?.code||null},env:redact({NODE_ENV:process.env.NODE_ENV,PORT:process.env.PORT,HOST:process.env.HOST,SWITH_DIST_ROOT:root})};fs.writeFileSync(path.join(crashRoot,id+'.json'),JSON.stringify(payload,null,2));console.error('[Swith DIST crash]',id,payload.error.message)}catch(writeError){console.error('[Swith DIST crash handler failed]',writeError)}};
process.on('uncaughtException',error=>{crash('uncaughtException',error);process.exitCode=1});
process.on('unhandledRejection',error=>{crash('unhandledRejection',error);process.exitCode=1});
process.env.NODE_ENV??='production';
process.env.SWITH_DIST_ROOT??=root;
await import('../server/server.mjs');
`;
const runtimeVerifier=`import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifestPath=path.join(root,'DIST_MANIFEST.json');
if(!fs.existsSync(manifestPath))throw new Error('DIST_MANIFEST.json is missing');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
const failures=[];
const inside=(base,target)=>{const rel=path.relative(base,target);return rel===''||(!rel.startsWith('..')&&!path.isAbsolute(rel))};
for(const item of manifest.files||[]){
  const file=path.resolve(root,item.path);
  if(!inside(root,file)){failures.push({path:item.path,error:'unsafe-path'});continue}
  if(!fs.existsSync(file)){failures.push({path:item.path,error:'missing'});continue}
  const body=fs.readFileSync(file),hash=crypto.createHash('sha256').update(body).digest('hex');
  if(body.length!==item.bytes)failures.push({path:item.path,error:'size',expected:item.bytes,actual:body.length});
  else if(hash!==item.sha256)failures.push({path:item.path,error:'checksum',expected:item.sha256,actual:hash});
}
if(failures.length){console.error(JSON.stringify({ok:false,releaseId:manifest.releaseId,failures},null,2));process.exit(1)}
console.log(JSON.stringify({ok:true,releaseId:manifest.releaseId,files:(manifest.files||[]).length},null,2));
`;
const startSh=`#!/usr/bin/env sh
set -eu
ROOT="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
cd "$ROOT"
exec node runtime/launcher.mjs
`;
const startCmd=`@echo off
setlocal
cd /d "%~dp0"
node runtime\\launcher.mjs
exit /b %ERRORLEVEL%
`;
const readme=`# Swith production DIST

This folder is a self-contained production artifact. Swith does not own or manage your hosting account.

## Start locally / on a Node host
- Linux/macOS: \`./start.sh\`
- Windows: \`START-DIST.cmd\`
- Direct: \`npm start\`

The runtime launcher installs crash handlers before loading \`server/server.mjs\`.

## Static UI
Upload \`public/\` to a static web root. \`public/.htaccess\` contains an Apache SPA fallback.

## Server examples
\`server-config/\` contains Apache2 and Nginx reverse-proxy examples.

## Production metadata
- \`DIST_MANIFEST.json\` — complete artifact inventory and release id.
- \`RELEASE.json\` — source/build/runtime metadata.
- \`checksums.sha256\` — SHA-256 inventory.
- \`ARTIFACT_GRAPH.json\` — generated artifact dependencies.
- \`CACHE_MANIFEST.json\` — cache strategy per public artifact.
- \`COMPRESSION_MANIFEST.json\` — generated gzip variants.
- \`SOURCEMAP_MANIFEST.json\` — generated source maps.

Run \`swith build\` again to produce a new immutable DIST revision.
`;

export class DistBuilder {
  constructor({projectRoot,registry=null}={}){
    this.projectRoot=path.resolve(projectRoot||process.cwd());
    this.registry=registry;
    this.policyEngine=new DistPolicyEngine();
  }

  build(result,outDir,{clean=true,mode='production'}={}){
    if(!result?.ir)throw new TypeError('DistBuilder requires a compile result with IR');
    const output=path.resolve(outDir||path.join(this.projectRoot,'dist'));
    if(output===this.projectRoot)throw new Error('SWITH_DIST_ROOT_FORBIDDEN');
    const stage=path.join(path.dirname(output),`.swith-dist-${process.pid}-${crypto.randomBytes(5).toString('hex')}`);
    const files=[];
    const started=performance.now();
    fs.mkdirSync(stage,{recursive:true});
    try {
      const targets=[['public',new WebTarget(this.registry)],['server',new ServerTarget(this.registry)],['database',new DatabaseTarget(this.registry)]];
      for(const [area,target] of targets){
        const generated=target.generate(result.ir)||{};
        for(const [name,data] of Object.entries(generated))write(stage,`${area}/${name}`,data,area,files);
      }

      write(stage,'public/.htaccess',apacheStatic,'server-config',files,{kind:'config'});
      write(stage,'server-config/apache2-vhost.example.conf',apacheProxy,'server-config',files,{kind:'config'});
      write(stage,'server-config/nginx.example.conf',nginxProxy,'server-config',files,{kind:'config'});
      write(stage,'runtime/launcher.mjs',runtimeLauncher,'runtime',files,{kind:'runtime'});
      write(stage,'runtime/verify.mjs',runtimeVerifier,'runtime',files,{kind:'runtime'});
      write(stage,'start.sh',startSh,'runtime',files,{kind:'runtime'});
      write(stage,'START-DIST.cmd',startCmd,'runtime',files,{kind:'runtime'});
      write(stage,'package.json',JSON.stringify({name:'swith-dist-app',private:true,version:'1.0.0',type:'module',engines:{node:'>=22'},scripts:{start:'node runtime/launcher.mjs',verify:'node runtime/verify.mjs'}},null,2)+'\n','runtime',files,{kind:'metadata'});
      write(stage,'README_DIST.md',readme,'docs',files,{kind:'docs'});

      const sourceMaps=addSourceMaps(stage,files);
      const compression=addCompressedAssets(stage,files);
      const cacheManifest={version:2,entries:files.filter(f=>f.path.startsWith('public/')).map(f=>({path:f.path,...cachePolicyFor(f)}))};
      write(stage,'CACHE_MANIFEST.json',JSON.stringify(cacheManifest,null,2)+'\n','metadata',files,{kind:'metadata'});
      write(stage,'COMPRESSION_MANIFEST.json',JSON.stringify({version:1,entries:compression},null,2)+'\n','metadata',files,{kind:'metadata'});
      write(stage,'SOURCEMAP_MANIFEST.json',JSON.stringify({version:1,entries:sourceMaps},null,2)+'\n','metadata',files,{kind:'metadata'});

      const graph=buildArtifactGraph(stage,files);
      write(stage,'ARTIFACT_GRAPH.json',JSON.stringify(graph.snapshot(),null,2)+'\n','metadata',files,{kind:'metadata'});
      write(stage,'BUILD_REPORT.json',JSON.stringify({version:2,generatedAt:new Date().toISOString(),sourceMaps:sourceMaps.length,compressedAssets:compression.length,artifactGraph:{nodes:graph.nodes.size,edges:graph.edges.length},compiler:{timings:result.stats?.timings||{},optimizer:result.stats?.optimizer||{},maturity:result.maturity?{ast:result.maturity.astIndex,cfg:result.maturity.cfg,types:result.maturity.typeSystem,modules:{files:result.maturity.modules?.files||0,edges:result.maturity.modules?.edges||0,cycles:result.maturity.modules?.cycles?.length||0},effects:result.maturity.effects?.count||0}:null},diagnostics:(result.diagnostics||[]).map(d=>({level:d.level,code:d.code,message:d.message,file:d.file||null}))},null,2)+'\n','metadata',files,{kind:'metadata'});

      const release={
        kind:'SwithRelease',
        swithVersion:SWITH_VERSION,
        mode,
        source:{fileCount:result.source?.project?.files?.length||1,projectHash:result.intelligence?.projectHash||null},
        compiler:{diagnostics:(result.diagnostics||[]).length,timings:result.stats?.timings||{},optimizer:result.stats?.optimizer||{},maturity:result.maturity?.astIndex||null},
        runtime:{kind:'node',minimum:'22',entry:'runtime/launcher.mjs',server:'server/server.mjs'},
        createdAt:new Date().toISOString()
      };
      release.releaseId=releaseHash({...release,createdAt:null});
      write(stage,'RELEASE.json',JSON.stringify(release,null,2)+'\n','metadata',files,{kind:'metadata'});

      const checksums=files.slice().sort((a,b)=>a.path.localeCompare(b.path)).map(f=>`${f.sha256}  ${f.path}`).join('\n')+'\n';
      write(stage,'checksums.sha256',checksums,'metadata',files,{kind:'metadata'});

      const areaStats={};
      for(const f of files){const row=areaStats[f.area]||={files:0,bytes:0};row.files++;row.bytes+=f.bytes}
      const manifestV3=buildDistManifest({version:SWITH_VERSION,target:'fullstack',mode,files,entrypoints:['runtime/launcher.mjs','server/server.mjs','public/index.html'],runtime:release.runtime,sourceMaps,screens:result.intelligence?.screenGraph||[]});
      const manifest={...manifestV3,kind:'SwithDistribution',source:release.source,publicRoot:'public',databaseRoot:'database',serverRoot:'server',stats:{...manifestV3.stats,totalBytes:manifestV3.stats.bytes,areas:areaStats,modules:result.stats?.symbolCount||0,screens:result.stats?.screenCount||0,diagnostics:(result.diagnostics||[]).length,durationMs:Number((performance.now()-started).toFixed(2))}};
      const policyDiagnostics=this.policyEngine.validateManifest(manifest);
      const policyErrors=policyDiagnostics.filter(x=>x.level==='error');
      manifest.policy={checked:this.policyEngine.policies.length,diagnostics:policyDiagnostics};
      if(policyErrors.length)throw Object.assign(new Error(`SWITH_DIST_POLICY_FAILED ${policyErrors[0].message}`),{diagnostics:policyErrors});
      fs.writeFileSync(path.join(stage,'DIST_MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');

      for(const f of files){
        const body=fs.readFileSync(path.join(stage,f.path));
        if(body.length!==f.bytes||sha(body)!==f.sha256)throw new Error(`SWITH_DIST_VERIFY_FAILED ${f.path}`);
      }

      if(clean&&fs.existsSync(output))fs.rmSync(output,{recursive:true,force:true});
      if(fs.existsSync(output))fs.cpSync(stage,output,{recursive:true,force:true});
      else fs.renameSync(stage,output);
      if(fs.existsSync(stage))fs.rmSync(stage,{recursive:true,force:true});
      return Object.freeze({...manifest,output});
    } catch(error){
      fs.rmSync(stage,{recursive:true,force:true});
      throw error;
    }
  }

  inspect(outDir){
    const output=path.resolve(outDir||path.join(this.projectRoot,'dist'));
    const file=path.join(output,'DIST_MANIFEST.json');
    if(!fs.existsSync(file))return {ok:false,output,error:'DIST_NOT_BUILT'};
    const manifest=JSON.parse(fs.readFileSync(file,'utf8'));
    const problems=[];
    for(const f of manifest.files||[]){
      const p=path.join(output,f.path);
      if(!fs.existsSync(p)){problems.push({path:f.path,error:'missing'});continue}
      const body=fs.readFileSync(p);
      if(body.length!==f.bytes)problems.push({path:f.path,error:'size'});
      else if(sha(body)!==f.sha256)problems.push({path:f.path,error:'checksum'});
    }
    problems.push(...this.policyEngine.validateManifest(manifest).map(x=>({path:x.artifact||null,error:x.code,message:x.message,level:x.level})));
    return {ok:!problems.some(x=>x.level!=='warning'),output,manifest,problems};
  }
}
