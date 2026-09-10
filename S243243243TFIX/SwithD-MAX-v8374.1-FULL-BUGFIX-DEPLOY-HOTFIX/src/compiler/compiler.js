import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'compiler/compiler.js',area:'compiler',role:'compiler',version:SWITH_VERSION,capabilities:['incremental-cache','atomic-build','checksums','build-verify']});
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {compileSource} from './pipeline.js';import {WebTarget,ServerTarget,DatabaseTarget,MobileTarget,DesktopTarget,InfraTarget} from '../targets/index.js';import {ExtensionHost} from '../extensions/host.js';import {findProjectRoot} from '../extensions/paths.js';import {safeRelativePath,textFile} from '../targets/utils.js';import {SWITH_VERSION} from '../core/version.js';
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
function sourceHash(source){return hash(`${source?.path||''}\0${source?.text||''}`)}

function stampGenerated(name,data,target){
  const body=textFile(data),ext=path.extname(name).toLowerCase(),stamp=`Swith Universal Platform v${SWITH_VERSION} · target=${target}`;
  if(ext==='.json')try{const value=JSON.parse(body);if(value&&typeof value==='object'&&!Array.isArray(value))return `${JSON.stringify({...value,_swithGenerated:{version:SWITH_VERSION,target}},null,2)}\n`}catch{}
  if(['.js','.mjs','.cjs','.ts','.css'].includes(ext))return `/* ${stamp} */\n${body}`;
  if(ext==='.html')return `<!-- ${stamp} -->\n${body}`;
  if(ext==='.sql')return `-- ${stamp}\n${body}`;
  if(['.yml','.yaml','.toml','.conf'].includes(ext)||path.basename(name)==='Dockerfile')return `# ${stamp}\n${body}`;
  if(ext==='.md')return `<!-- ${stamp} -->\n${body}`;
  return body;
}
function ensureInside(base,target){const b=path.resolve(base),t=path.resolve(target);if(t!==b&&!t.startsWith(b+path.sep))throw new Error(`Unsafe output path: ${target}`);return t}
export class Compiler {
  constructor({projectRoot=null,extensionHost=null,cache=true}={}){this.projectRoot=path.resolve(projectRoot||findProjectRoot(process.cwd()));this.extensionHost=extensionHost||new ExtensionHost(this.projectRoot).load();this.cacheEnabled=cache;this.compileCache=new Map();this.lastBuild=null}
  compile(source,options={}){const key=`${sourceHash(source)}:${this.extensionHost.snapshot().extensions.map(x=>`${x.name}@${x.version}`).join(',')}`;if(this.cacheEnabled&&options.cache!==false&&this.compileCache.has(key))return this.compileCache.get(key);const result=compileSource(source,{extensionHost:this.extensionHost,...options});if(this.cacheEnabled&&options.cache!==false){this.compileCache.clear();this.compileCache.set(key,result)}return result}
  invalidate(){this.compileCache.clear();return this}
  targets(){const registry=this.extensionHost.registry,targets=[new WebTarget(registry),new ServerTarget(registry),new DatabaseTarget(registry),new MobileTarget(registry),new DesktopTarget(registry),new InfraTarget(registry)];for(const [name,spec] of registry.buildTargets)targets.push({name,generate:ir=>spec.generate(ir,{registry,projectRoot:this.projectRoot})||{}});return targets}
  build(result,outDir,{clean=true,verify=true}={}){
    if(!result?.ir)throw new TypeError('Compiler.build requires a compile result with IR');const output=path.resolve(outDir),parent=path.dirname(output),stage=path.join(parent,`.swith-build-${process.pid}-${crypto.randomBytes(5).toString('hex')}`),started=performance.now();fs.mkdirSync(stage,{recursive:true});
    const manifest={swithVersion:SWITH_VERSION,swithIRVersion:result.ir.version,languageVersion:result.ir.languageVersion,compatibility:result.ir.compatibility,extensions:this.extensionHost.snapshot().extensions,targets:[],targetStats:[],files:[],createdAt:new Date().toISOString(),projectRoot:'.'};
    try{
      for(const target of this.targets()){
        const files=target.generate(result.ir)||{},dir=path.join(stage,safeRelativePath(target.name));fs.mkdirSync(dir,{recursive:true});let bytes=0;
        for(const [name,data] of Object.entries(files)){const rel=safeRelativePath(name),targetPath=ensureInside(dir,path.resolve(dir,rel)),body=stampGenerated(rel,data,target.name);fs.mkdirSync(path.dirname(targetPath),{recursive:true});fs.writeFileSync(targetPath,body);const entry={path:path.relative(stage,targetPath).replaceAll('\\','/'),target:target.name,bytes:Buffer.byteLength(body),sha256:hash(body)};bytes+=entry.bytes;manifest.files.push(entry)}
        manifest.targets.push(target.name);manifest.targetStats.push({name:target.name,files:Object.keys(files).length,bytes});
      }
      for(const [name,value] of [['swith.ir.json',result.ir],['nova.ir.json',result.ir]]){const body=`${JSON.stringify(value,null,2)}\n`;fs.writeFileSync(path.join(stage,name),body);manifest.files.push({path:name,target:'ir',bytes:Buffer.byteLength(body),sha256:hash(body)})}
      manifest.durationMs=Number((performance.now()-started).toFixed(2));manifest.totalBytes=manifest.files.reduce((n,x)=>n+x.bytes,0);fs.writeFileSync(path.join(stage,'build.manifest.json'),`${JSON.stringify(manifest,null,2)}\n`);
      if(verify)this.verifyBuild(stage,manifest);if(clean&&fs.existsSync(output))fs.rmSync(output,{recursive:true,force:true});if(fs.existsSync(output))fs.cpSync(stage,output,{recursive:true,force:true});else fs.renameSync(stage,output);if(fs.existsSync(stage))fs.rmSync(stage,{recursive:true,force:true});this.lastBuild=Object.freeze({...manifest,output});return manifest;
    }catch(error){fs.rmSync(stage,{recursive:true,force:true});throw error}
  }
  verifyBuild(dir,manifest){const failures=[];for(const entry of manifest.files){const file=path.join(dir,entry.path);if(!fs.existsSync(file)){failures.push(`${entry.path}: missing`);continue}const body=fs.readFileSync(file);if(body.length!==entry.bytes)failures.push(`${entry.path}: byte size mismatch`);if(hash(body)!==entry.sha256)failures.push(`${entry.path}: checksum mismatch`)}if(failures.length)throw new Error(`Build verification failed: ${failures.slice(0,10).join('; ')}`);return {ok:true,files:manifest.files.length}}
}
