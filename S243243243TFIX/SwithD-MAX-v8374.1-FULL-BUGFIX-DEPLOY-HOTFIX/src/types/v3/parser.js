import {t,primitive} from './type.js';

export class TypeSyntaxError extends SyntaxError{
  constructor(message,index,input){super(`${message} at ${index}`);this.name='TypeSyntaxError';this.index=index;this.input=input}
}

export function parseType(input,{allowEmpty=false}={}){
  const text=String(input??'').trim();
  if(!text){if(allowEmpty)return primitive('unknown');throw new TypeSyntaxError('Expected type',0,text)}
  const parser=new Parser(text);const result=parser.parseUnion();parser.space();if(!parser.end())throw parser.error(`Unexpected '${parser.peek()}'`);return result;
}
export function tryParseType(input,options={}){try{return {ok:true,type:parseType(input,options),error:null}}catch(error){return {ok:false,type:primitive('unknown'),error}}}

class Parser{
  constructor(input){this.input=input;this.index=0}
  end(){return this.index>=this.input.length}
  peek(offset=0){return this.input[this.index+offset]||''}
  error(message){return new TypeSyntaxError(message,this.index,this.input)}
  space(){while(/\s/.test(this.peek()))this.index++}
  starts(value){this.space();return this.input.startsWith(value,this.index)}
  take(value){if(this.starts(value)){this.index+=value.length;return true}return false}
  expect(value){if(!this.take(value))throw this.error(`Expected '${value}'`)}
  identifier(){this.space();const match=/^[A-Za-z_][A-Za-z0-9_.-]*/.exec(this.input.slice(this.index));if(!match)return null;this.index+=match[0].length;return match[0]}
  stringLiteral(){this.space();const quote=this.peek();if(quote!==`'`&&quote!==`"`)return null;this.index++;let out='';while(!this.end()){const ch=this.peek();this.index++;if(ch===quote)return out;if(ch==='\\'&&!this.end()){const next=this.peek();this.index++;out+=({n:'\n',r:'\r',t:'\t'}[next]??next)}else out+=ch}throw this.error('Unterminated string literal')}
  numberLiteral(){this.space();const m=/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(this.input.slice(this.index));if(!m)return null;this.index+=m[0].length;return Number(m[0])}

  parseUnion(){const items=[this.parseIntersection()];while(this.take('|'))items.push(this.parseIntersection());return items.length===1?items[0]:t.union(...items)}
  parseIntersection(){const items=[this.parsePostfix()];while(this.take('&'))items.push(this.parsePostfix());return items.length===1?items[0]:t.intersection(...items)}
  parsePostfix(){let type=this.parsePrimary();while(true){if(this.take('?'))type=t.optional(type);else if(this.take('[')){this.expect(']');type=t.array(type)}else break}return type}
  parsePrimary(){
    this.space();
    if(this.take('('))return this.parseParenOrFunction();
    if(this.take('['))return this.parseTuple();
    if(this.take('{'))return this.parseRecord();
    const str=this.stringLiteral();if(str!==null)return t.literal(str);
    const num=this.numberLiteral();if(num!==null)return t.literal(num);
    const name=this.identifier();if(!name)throw this.error('Expected type');
    if(name==='true')return t.literal(true);if(name==='false')return t.literal(false);if(name==='null')return t.null();
    if(this.take('<'))return this.parseGeneric(name);
    return primitive(name);
  }
  parseTuple(){const items=[];this.space();if(this.take(']'))return t.tuple(items);while(true){items.push(this.parseUnion());if(this.take(']'))break;this.expect(',')}return t.tuple(items)}
  parseRecord(){const fields={};this.space();if(this.take('}'))return t.record(fields);while(true){let name=this.identifier();if(!name){const str=this.stringLiteral();if(str===null)throw this.error('Expected record field');name=str}const optional=this.take('?');this.expect(':');let type=this.parseUnion();if(optional)type=t.optional(type);fields[name]=type;if(this.take('}'))break;if(!this.take(',')&&!this.take(';'))throw this.error("Expected ',' ';' or '}'")}return t.record(fields)}
  parseParenOrFunction(){const params=[];this.space();if(this.take(')')){if(this.take('->'))return t.fn([],this.parseUnion());return t.tuple([])}
    while(true){const mark=this.index;const maybeName=this.identifier();if(maybeName&&this.take(':'))params.push({name:maybeName,type:this.parseUnion()});else{this.index=mark;params.push({name:null,type:this.parseUnion()})}if(this.take(')'))break;this.expect(',')}
    if(this.take('->'))return t.fn(params,this.parseUnion());if(params.length===1)return params[0].type;return t.tuple(params.map(x=>x.type));
  }
  parseGeneric(name){const args=[];this.space();if(this.take('>'))return t.generic(name);while(true){args.push(this.parseUnion());if(this.take('>'))break;this.expect(',')}return t.generic(name,...args)}
}
