import fs from 'node:fs';
import path from 'node:path';

export function validatePackageManifest(input,{file='swith.package.json'}={}){
  const diagnostics=[];
  const data=input&&typeof input==='object'?input:{};
  if(!/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(String(data.name||'')))diagnostics.push({level:'error',code:'SWPKG101',message:'Package name is missing or invalid',file});
  if(!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(String(data.version||'')))diagnostics.push({level:'error',code:'SWPKG102',message:'Package version must be semantic versioning',file});
  for(const field of ['dependencies','devDependencies','peerDependencies'])if(data[field]!=null&&(typeof data[field]!=='object'||Array.isArray(data[field])))diagnostics.push({level:'error',code:'SWPKG103',message:`${field} must be an object`,file});
  if(data.files!=null&&!Array.isArray(data.files))diagnostics.push({level:'error',code:'SWPKG104',message:'files must be an array',file});
  if(data.swith!=null&&typeof data.swith!=='string')diagnostics.push({level:'error',code:'SWPKG105',message:'swith entrypoint must be a string',file});
  return {ok:!diagnostics.some(x=>x.level==='error'),diagnostics,manifest:normalizePackageManifest(data)};
}

export function normalizePackageManifest(data){
  return Object.freeze({
    name:String(data.name||''),
    version:String(data.version||'0.0.0'),
    description:String(data.description||''),
    swith:String(data.swith||data.main||'index.swith'),
    main:data.main?String(data.main):null,
    type:data.type||'swith',
    files:Object.freeze([...(data.files||[])]),
    dependencies:Object.freeze({...data.dependencies}),
    devDependencies:Object.freeze({...data.devDependencies}),
    peerDependencies:Object.freeze({...data.peerDependencies}),
    engines:Object.freeze({...data.engines}),
    exports:Object.freeze({...data.exports}),
    license:data.license||null,
    repository:data.repository||null
  });
}

export function loadPackageManifest(root){
  const file=path.join(root,'swith.package.json');
  if(!fs.existsSync(file))return {ok:false,diagnostics:[{level:'error',code:'SWPKG100',message:`Missing ${file}`,file}],manifest:null};
  try{return validatePackageManifest(JSON.parse(fs.readFileSync(file,'utf8')),{file})}
  catch(error){return {ok:false,diagnostics:[{level:'error',code:'SWPKG106',message:`Invalid JSON: ${error.message}`,file}],manifest:null}}
}
