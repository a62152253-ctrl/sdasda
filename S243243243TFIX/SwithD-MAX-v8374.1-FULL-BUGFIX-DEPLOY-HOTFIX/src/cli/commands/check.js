import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/commands/check.js',area:'cli',role:'check',version:'3200.0.0',capabilities:['json','timings','strict']});
import path from 'node:path';
import {loadProjectSourceBundle} from '../../compiler/project-bundle.js';
import {Compiler} from '../../compiler/compiler.js';
import {printDiagnostics} from '../format.js';
import {resolveProjectRoot,resolveSourceFile} from '../project.js';
import {SWITH_VERSION} from '../../core/version.js';

export function checkInfo(file=null,opts={}){
  const sourceFile=resolveSourceFile(file,opts),root=path.resolve(resolveProjectRoot(sourceFile,opts)),started=performance.now(),compiler=new Compiler({projectRoot:root}),result=compiler.compile(loadProjectSourceBundle(root,{primary:sourceFile}));
  const errors=result.diagnostics.filter(x=>(x.level||'error')==='error'),warnings=result.diagnostics.filter(x=>(x.level||'error')!=='error'),strictFailures=opts.strict?warnings:[];
  return Object.freeze({ok:errors.length===0&&strictFailures.length===0,sourceFile,root,durationMs:Number((performance.now()-started).toFixed(2)),errors,warnings,diagnostics:result.diagnostics,extensions:result.extensions?.extensions||[],pipeline:result.pipeline||result.timings||null,ir:result.ir,projectSources:result.source?.project||null});
}
export function check(file=null,opts={}){const info=checkInfo(file,opts);if(opts.json)console.log(JSON.stringify({...info,ir:undefined},null,2));else{printDiagnostics(info.diagnostics);console.log(`Swith check v${SWITH_VERSION.split('.')[0]}: ${info.errors.length} error(s), ${info.warnings.length} warning(s), ${info.extensions.length} extension(s) · ${info.durationMs}ms${opts.strict?' · strict':''}`)}return info.ok?0:1}
