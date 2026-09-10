import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const file=process.argv[2];
const releaseVersion=process.argv[3]||'unknown';
const filter=(process.env.SWITH_TEST_FILTER||'').toLowerCase();
if(!file){
  console.error('__SWITH_TEST_RESULT__'+JSON.stringify({ok:false,error:'missing test file'}));
  process.exit(2);
}
const abs=path.resolve(here,file);
const started=performance.now();
try{
  const mod=await import(`${pathToFileURL(abs).href}?v=${encodeURIComponent(releaseVersion)}&pid=${process.pid}`);
  let testEntry=Object.entries(mod).find(([name,value])=>/^test[A-Z0-9_]/.test(name)&&typeof value==='function');
  if(!testEntry&&typeof mod.run==='function')testEntry=['run',mod.run];
  if(!testEntry&&typeof mod.default==='function')testEntry=['default',mod.default];
  const meta=mod.testMeta||{id:file.replace('.test.js',''),area:'legacy',version:'3200.0'};
  if(filter&&!`${meta.id} ${meta.area} ${file}`.toLowerCase().includes(filter)){
    console.log('__SWITH_TEST_RESULT__'+JSON.stringify({ok:true,skip:true,file,meta,durationMs:performance.now()-started}));
    process.exit(0);
  }
  if(!testEntry){
    console.log('__SWITH_TEST_RESULT__'+JSON.stringify({ok:true,skip:true,file,meta,reason:'no executable test export',durationMs:performance.now()-started}));
    process.exit(0);
  }
  await testEntry[1]();
  console.log('__SWITH_TEST_RESULT__'+JSON.stringify({ok:true,skip:false,file,meta,durationMs:performance.now()-started}));
}catch(error){
  console.error('__SWITH_TEST_RESULT__'+JSON.stringify({ok:false,skip:false,file,meta:{id:file.replace('.test.js',''),area:'unknown',version:'unknown'},durationMs:performance.now()-started,error:String(error?.stack||error)}));
  process.exit(1);
}
