import {SourceFile} from '../core/source.js';
import {Lexer} from '../lexer/lexer.js';
import {Parser} from '../parser/parser.js';
import {K} from '../ast/kinds.js';
import {ModuleGraph} from './graph.js';
import {normalizeSpecifier} from './specifier.js';

const localId=result=>result?.kind==='file' ? result.id : result?.id||null;

function parseModule(file){
  const source=new SourceFile(file.path,String(file.text||''));
  const lexed=new Lexer(source).run();
  const parsed=new Parser(lexed.tokens).parse();
  return {ast:parsed.ast,lexerErrors:lexed.errors,parserDiagnostics:parsed.diagnostics};
}

function exportNameFromDeclaration(node){
  if(!node)return null;
  if(node.kind===K.FUNCTION||node.kind===K.MODEL||node.kind===K.SERVICE||node.kind===K.REPOSITORY||node.kind===K.COMPONENT||node.kind===K.SCREEN||node.kind===K.QUERY||node.kind===K.RESOURCE||node.kind===K.EVENT||node.kind===K.JOB||node.kind===K.TASK||node.kind===K.WORKFLOW||node.kind===K.STATE||node.kind===K.LET||node.kind===K.CONST)return node.name||null;
  return null;
}

/** Analyze real module syntax from each file instead of regex-only scanning. */
export function analyzeModules(files,{resolver=null}={}){
  const graph=new ModuleGraph(),diagnostics=[],exports=new Map(),imports=[];
  const knownFiles=new Set(files.map(f=>String(f.path).replaceAll('\\','/')));

  for(const file of files){
    const id=String(file.path).replaceAll('\\','/');
    graph.addModule(id,{bytes:Buffer.byteLength(String(file.text||''))});
    const names=new Set();
    const {ast}=parseModule(file);

    for(const node of ast.body||[]){
      if(node.kind===K.EXPORT){
        const declared=exportNameFromDeclaration(node.declaration);
        if(declared){
          if(names.has(declared))diagnostics.push({level:'error',code:'SWMOD421',message:`Duplicate export '${declared}' in ${id}`,file:id,span:node.span});
          names.add(declared);
        }
        for(const spec of node.specifiers||[]){
          if(spec.kind==='declaration'&&declared&&spec.exported===declared)continue;
          const name=spec.exported||spec.local;
          if(!name)continue;
          if(names.has(name))diagnostics.push({level:'error',code:'SWMOD421',message:`Duplicate export '${name}' in ${id}`,file:id,span:spec.span||node.span});
          names.add(name);
        }
        if(node.source){
          const resolved=resolver?.resolve(node.source,id);
          const target=resolved?.ok?localId(resolved):normalizeSpecifier(node.source,id);
          graph.addEdge(id,target,{specifier:node.source,reexport:true,resolved:Boolean(resolved?.ok)});
          if(resolver&&!resolved?.ok)diagnostics.push({level:'error',code:resolved.code||'SWMOD404',message:resolved.message,file:id,span:node.span});
        }
      }
      if(node.kind===K.IMPORT){
        const spec=String(node.source||'');
        const resolved=resolver?.resolve(spec,id);
        const target=resolved?.ok?localId(resolved):normalizeSpecifier(spec,id);
        graph.addEdge(id,target,{specifier:spec,bindings:node.specifiers||[],resolved:Boolean(resolved?.ok),sideEffect:Boolean(node.sideEffect)});
        imports.push({from:id,target,specifier:spec,bindings:node.specifiers||[],resolved});
        if(resolver&&!resolved?.ok)diagnostics.push({level:'error',code:resolved.code||'SWMOD404',message:resolved.message,file:id,span:node.span});
      }
    }
    exports.set(id,names);
  }

  for(const item of imports){
    if(!item.resolved?.ok||!knownFiles.has(item.target))continue;
    const targetExports=exports.get(item.target)||new Set();
    for(const binding of item.bindings){
      if(binding.kind==='namespace')continue;
      const wanted=binding.imported||'default';
      if(!targetExports.has(wanted))diagnostics.push({
        level:'error',code:'SWMOD420',file:item.from,
        message:`Module '${item.target}' does not export '${wanted}'`,
        import:item.specifier,target:item.target,available:[...targetExports].sort()
      });
    }
  }

  const cycles=graph.cycles();
  for(const cycle of cycles)diagnostics.push({level:'warning',code:'SWMOD200',message:`Circular module dependency: ${cycle.join(' -> ')}`,cycle});
  return {graph,exports,diagnostics,cycles,topology:graph.topological()};
}
