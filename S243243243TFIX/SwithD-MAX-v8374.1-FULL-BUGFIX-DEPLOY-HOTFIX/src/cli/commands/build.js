import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/commands/build.js',area:'cli',role:'distribution-build',version:'7300.0.0',capabilities:['dist','atomic-build','manifest','checksums','build-inspector']});
import fs from 'node:fs';
import path from 'node:path';
import {loadProjectSourceBundle} from '../../compiler/project-bundle.js';
import {Compiler} from '../../compiler/compiler.js';
import {DistBuilder} from '../../distribution/dist-builder.js';
import {printDiagnostics} from '../format.js';
import {resolveProjectRoot,resolveSourceFile} from '../project.js';
function safeOut(root,value){const out=path.resolve(root,String(value||'dist'));if(out===root)throw new Error('SWITH1201 Distribution output cannot be the project root');return out}
export function buildInfo(file=null,opts={}){
 const sourceFile=resolveSourceFile(file,opts),root=path.resolve(resolveProjectRoot(sourceFile,opts)),compiler=new Compiler({projectRoot:root}),started=performance.now(),compiled=compiler.compile(loadProjectSourceBundle(root,{primary:sourceFile})),errors=compiled.diagnostics.filter(x=>(x.level||'error')==='error');
 if(errors.length)return {ok:false,sourceFile,root,diagnostics:compiled.diagnostics,errors,manifest:null,durationMs:Number((performance.now()-started).toFixed(2))};
 const out=safeOut(root,opts.out),builder=new DistBuilder({projectRoot:root,registry:compiler.extensionHost.registry}),manifest=builder.build(compiled,out,{mode:opts.mode||'production'}),manifestPath=path.join(out,'DIST_MANIFEST.json');if(!fs.existsSync(manifestPath))throw new Error('SWITH1202 DIST manifest was not written');
 return Object.freeze({ok:true,sourceFile,root,out,diagnostics:compiled.diagnostics,errors:[],manifest,manifestPath,inspection:builder.inspect(out),projectSources:compiled.source?.project||null,durationMs:Number((performance.now()-started).toFixed(2))});
}
export function build(file=null,opts={}){const info=buildInfo(file,opts);if(opts.json){console.log(JSON.stringify(info,null,2));return info.ok?0:1}printDiagnostics(info.diagnostics);if(!info.ok){console.log(`DIST aborted: ${info.errors.length} error(s)`);return 1}const s=info.manifest.stats;console.log(`DIST ready: ${s.files} files · ${(s.totalBytes/1024).toFixed(1)} KiB · ${s.screens} screen(s)`);console.log(`Runtime: Node ${info.manifest.runtime.minimum}+ · public root: ${info.manifest.publicRoot}`);console.log(`Output: ${info.out}`);return 0}
