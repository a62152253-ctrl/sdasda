import {Lexer} from '../lexer/lexer.js';import {Parser} from './parser.js';import {SourceFile} from '../core/source.js';import {diffAst} from '../ast/diff.js';
export class IncrementalParser {
 constructor({maxEntries=128}={}){this.maxEntries=maxEntries;this.cache=new Map();this.last=null}
 key(path,text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return `${path}:${(h>>>0).toString(16)}:${text.length}`}
 parse(path,text){const key=this.key(path,text);if(this.cache.has(key))return {...this.cache.get(key),cacheHit:true};const source=new SourceFile(path,text),lexed=new Lexer(source).run(),parsed=new Parser(lexed.tokens).parse(),result={source,tokens:lexed.tokens,ast:parsed.ast,diagnostics:[...lexed.errors.map(message=>({code:'LEXER',level:'error',message})),...parsed.diagnostics],stats:{lexer:lexed.stats,parser:parsed.stats},cacheHit:false};if(this.last?.ast)result.diff=diffAst(this.last.ast,result.ast);this.cache.set(key,result);this.last=result;while(this.cache.size>this.maxEntries)this.cache.delete(this.cache.keys().next().value);return result}
 invalidate(path){for(const key of [...this.cache.keys()])if(key.startsWith(`${path}:`))this.cache.delete(key)} clear(){this.cache.clear();this.last=null}
}
