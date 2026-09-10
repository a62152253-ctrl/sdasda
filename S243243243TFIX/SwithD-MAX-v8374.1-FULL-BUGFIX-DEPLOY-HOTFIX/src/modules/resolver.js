import fs from 'node:fs';
import path from 'node:path';
import {classifySpecifier,normalizeSpecifier,splitPackage} from './specifier.js';

const DEFAULT_EXTENSIONS=Object.freeze(['.swith','.nova']);
const DEFAULT_CONDITIONS=Object.freeze(['swith','import','default']);
const slash=value=>String(value).replaceAll('\\','/');
const inside=(root,file)=>{const rel=path.relative(root,file);return rel===''||(!rel.startsWith('..')&&!path.isAbsolute(rel))};
const existsFile=file=>{try{return fs.statSync(file).isFile()}catch{return false}};
const existsDir=file=>{try{return fs.statSync(file).isDirectory()}catch{return false}};
const real=file=>{try{return fs.realpathSync(file)}catch{return null}};

export class ModuleResolver{
  constructor({root,extensions=DEFAULT_EXTENSIONS,packagesDir='.swith/packages',importMap={},conditions=DEFAULT_CONDITIONS,builtins=[],allowUrls=true,allowAbsolute=false,caseSensitive=false}={}){
    this.root=path.resolve(root||process.cwd());
    this.realRoot=real(this.root)||this.root;
    this.extensions=Object.freeze([...new Set(extensions.map(x=>String(x).startsWith('.')?String(x):`.${x}`))]);
    this.packagesDir=packagesDir;
    this.importMap=Object.freeze({...importMap});
    this.conditions=Object.freeze([...conditions]);
    this.builtins=new Set(builtins);
    this.allowUrls=Boolean(allowUrls);
    this.allowAbsolute=Boolean(allowAbsolute);
    this.caseSensitive=Boolean(caseSensitive);
    this.cache=new Map();
    this.stats={resolutions:0,cacheHits:0,fileHits:0,packageHits:0,failures:0};
  }

  invalidate(specifier=null,from=null){
    if(specifier==null){this.cache.clear();return this}
    const resolved=this.applyImportMap(specifier);
    for(const key of [...this.cache.keys()])if(key.endsWith(`|${resolved}`)&&(from==null||key.startsWith(`${slash(from)}|`)))this.cache.delete(key);
    return this;
  }

  resolve(specifier,from='app.swith',options={}){
    const trace=[];
    const mapped=this.applyImportMap(specifier,trace);
    const key=`${slash(from)}|${mapped}|${(options.conditions||this.conditions).join(',')}`;
    if(this.cache.has(key)){this.stats.cacheHits++;return cloneResult(this.cache.get(key),trace)}
    this.stats.resolutions++;
    const kind=this.builtins.has(mapped)||mapped.startsWith('swith:')?'builtin':classifySpecifier(mapped);
    let result;
    if(kind==='relative'||kind==='absolute')result=this.resolveFile(mapped,from,{trace,...options});
    else if(kind==='builtin')result=ok({kind:'builtin',id:mapped,path:null,builtin:true,trace});
    else if(kind==='url')result=this.allowUrls?ok({kind:'url',id:mapped,path:null,external:true,trace}):fail('SWMOD401',`URL imports are disabled: ${mapped}`,trace);
    else result=this.resolvePackage(mapped,from,{trace,...options});
    if(result.ok){if(result.kind==='file')this.stats.fileHits++;if(result.kind==='package')this.stats.packageHits++}else this.stats.failures++;
    const frozen=freezeResult(result);this.cache.set(key,frozen);return cloneResult(frozen);
  }

  applyImportMap(specifier,trace=[]){
    let value=String(specifier||'').trim();
    if(Object.hasOwn(this.importMap,value)){trace.push({step:'import-map',from:value,to:this.importMap[value],kind:'exact'});return String(this.importMap[value])}
    const prefix=Object.keys(this.importMap).filter(x=>x.endsWith('/')&&value.startsWith(x)).sort((a,b)=>b.length-a.length)[0];
    if(prefix){const mapped=`${this.importMap[prefix]}${value.slice(prefix.length)}`;trace.push({step:'import-map',from:value,to:mapped,kind:'prefix'});value=mapped}
    return value;
  }

  resolveFile(specifier,from,{trace=[],allowDirectory=true}={}){
    if(path.isAbsolute(specifier)&&!this.allowAbsolute)return fail('SWMOD402',`Absolute imports are disabled: ${specifier}`,trace);
    const kind=classifySpecifier(specifier);
    const normalized=kind==='relative'?path.posix.normalize(path.posix.join(path.posix.dirname(slash(from)),specifier)).replace(/^\.\//,''):String(specifier).replace(/^\//,'');
    const candidate=path.resolve(this.root,normalized);
    trace.push({step:'candidate',kind:'file',path:candidate});
    if(!inside(this.root,candidate))return fail('SWMOD403',`Import escapes project root: ${specifier}`,trace);
    const found=this.probe(candidate,{trace,allowDirectory});
    if(!found)return fail('SWMOD404',`Module not found: ${specifier}`,trace,{searched:probeCandidates(candidate,this.extensions)});
    const boundary=this.verifyBoundary(found,this.realRoot,'project',trace);if(!boundary.ok)return boundary;
    if(this.caseSensitive&&!sameCase(found))return fail('SWMOD405',`Import path casing does not match filesystem: ${specifier}`,trace,{path:found});
    return ok({kind:'file',id:slash(path.relative(this.root,found)),path:found,trace});
  }

  probe(candidate,{trace=[],allowDirectory=true}={}){
    const probes=probeCandidates(candidate,this.extensions);
    for(const file of probes){trace.push({step:'probe',path:file});if(existsFile(file))return file}
    if(allowDirectory&&existsDir(candidate)){
      const manifestPath=path.join(candidate,'swith.package.json');
      if(existsFile(manifestPath)){
        const manifest=readManifest(manifestPath,trace);
        if(manifest.ok){const entry=selectEntry(manifest.value,{subpath:'',conditions:this.conditions});if(entry){const nested=path.resolve(candidate,entry);for(const file of probeCandidates(nested,this.extensions)){trace.push({step:'directory-manifest',path:file});if(existsFile(file))return file}}}
      }
      for(const ext of this.extensions){const index=path.join(candidate,`index${ext}`);trace.push({step:'directory-index',path:index});if(existsFile(index))return index}
    }
    return null;
  }

  resolvePackage(specifier,from,{trace=[],conditions=this.conditions}={}){
    const {name,subpath}=splitPackage(specifier);
    if(!name)return fail('SWMOD410',`Invalid package specifier: ${specifier}`,trace);
    const packagesRoot=path.resolve(this.root,this.packagesDir),base=path.resolve(packagesRoot,name);
    if(!inside(packagesRoot,base))return fail('SWMOD411',`Invalid package name: ${name}`,trace);
    const manifestPath=path.join(base,'swith.package.json');trace.push({step:'package-manifest',package:name,path:manifestPath});
    if(!existsFile(manifestPath))return fail('SWMOD412',`Package not installed: ${name}`,trace);
    const loaded=readManifest(manifestPath,trace);if(!loaded.ok)return fail('SWMOD413',`Invalid package manifest ${name}: ${loaded.error.message}`,trace,{cause:loaded.error});
    const manifest=loaded.value,entry=selectEntry(manifest,{subpath,conditions});
    if(!entry)return fail('SWMOD414',`Package subpath is not exported: ${specifier}`,trace,{package:name,subpath});
    const target=path.resolve(base,entry);if(!inside(base,target))return fail('SWMOD415',`Package entry escapes package root: ${specifier}`,trace,{entry});
    const found=this.probe(target,{trace,allowDirectory:true});if(!found)return fail('SWMOD416',`Package entry not found: ${specifier}`,trace,{entry,searched:probeCandidates(target,this.extensions)});
    const realBase=real(base)||base,boundary=this.verifyBoundary(found,realBase,'package',trace);if(!boundary.ok)return boundary;
    return ok({kind:'package',id:specifier,path:found,package:name,packageVersion:manifest.version||null,subpath:subpath||'',manifest,manifestPath,trace});
  }

  verifyBoundary(file,root,label,trace){
    const realFile=real(file);if(!realFile)return fail('SWMOD417',`Resolved ${label} module disappeared: ${file}`,trace);
    trace.push({step:'realpath',kind:label,path:realFile,root});
    if(!inside(root,realFile))return fail('SWMOD418',`Resolved ${label} module escapes root through symlink: ${file}`,trace,{realPath:realFile});
    return {ok:true};
  }

  snapshot(){return Object.freeze({root:this.root,extensions:this.extensions,packagesDir:this.packagesDir,conditions:this.conditions,cacheEntries:this.cache.size,stats:Object.freeze({...this.stats})})}
}

function readManifest(file,trace){
  try{const value=JSON.parse(fs.readFileSync(file,'utf8'));if(!value||typeof value!=='object'||Array.isArray(value))throw new TypeError('Manifest must be an object');return {ok:true,value}}
  catch(error){trace?.push({step:'manifest-error',path:file,error:error.message});return {ok:false,error}}
}
function selectEntry(manifest,{subpath='',conditions=DEFAULT_CONDITIONS}={}){
  const exports=manifest.exports;
  if(exports!=null){
    const key=subpath?`./${subpath.replace(/^\.\//,'')}`:'.';
    let value;
    if(typeof exports==='string'||Array.isArray(exports))value=key==='.'?exports:null;
    else if(exports&&typeof exports==='object'){
      const hasSubpaths=Object.keys(exports).some(x=>x.startsWith('.'));
      value=hasSubpaths?exports[key]:key==='.'?exports:null;
    }
    const selected=selectConditional(value,conditions);if(selected)return cleanEntry(selected);
    // Presence of an exports map is authoritative. Missing subpaths are private.
    return null;
  }
  if(subpath)return cleanEntry(subpath);
  return cleanEntry(manifest.swith||manifest.module||manifest.main||'index.swith');
}
function selectConditional(value,conditions){
  if(typeof value==='string')return value;
  if(Array.isArray(value)){for(const item of value){const found=selectConditional(item,conditions);if(found)return found}return null}
  if(!value||typeof value!=='object')return null;
  for(const condition of conditions)if(Object.hasOwn(value,condition)){const found=selectConditional(value[condition],conditions);if(found)return found}
  if(Object.hasOwn(value,'default'))return selectConditional(value.default,conditions);
  return null;
}
function cleanEntry(value){const entry=String(value||'').trim();if(!entry)return null;return entry.replace(/^\.\//,'')}
function probeCandidates(file,extensions){const out=[file];if(!path.extname(file))for(const ext of extensions)out.push(file+ext);return [...new Set(out)]}
function sameCase(file){
  try{const parent=path.dirname(file),base=path.basename(file);return fs.readdirSync(parent).includes(base)}catch{return false}
}
function ok(value){return {ok:true,...value}}
function fail(code,message,trace,extra={}){return {ok:false,code,message,trace:[...trace],...extra}}
function freezeResult(result){const copy={...result,trace:Object.freeze([...(result.trace||[])])};if(copy.searched)copy.searched=Object.freeze([...copy.searched]);if(copy.manifest)copy.manifest=Object.freeze(structuredClone(copy.manifest));return Object.freeze(copy)}
function cloneResult(result,prefix=[]){return {...result,trace:[...prefix,...(result.trace||[])]}}
