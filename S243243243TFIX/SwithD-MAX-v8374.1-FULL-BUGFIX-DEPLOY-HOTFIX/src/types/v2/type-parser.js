import {primitive,generic,union,intersection,record,fn} from './type-node.js';

export function parseTypeExpression(input){
  const p=new TypeParser(String(input||'').trim());const type=p.parseUnion();p.ws();if(!p.eof())throw new SyntaxError(`Unexpected type token at ${p.i}: ${p.rest()}`);return type;
}
class TypeParser{
  constructor(s){this.s=s;this.i=0}
  eof(){return this.i>=this.s.length}peek(){return this.s[this.i]||''}rest(){return this.s.slice(this.i,Math.min(this.s.length,this.i+30))}ws(){while(/\s/.test(this.peek()))this.i++}
  take(ch){this.ws();if(this.s.startsWith(ch,this.i)){this.i+=ch.length;return true}return false}
  expect(ch){if(!this.take(ch))throw new SyntaxError(`Expected '${ch}' at ${this.i}`)}
  ident(){this.ws();const m=/^[A-Za-z_][\w.-]*/.exec(this.s.slice(this.i));if(!m)return null;this.i+=m[0].length;return m[0]}
  parseUnion(){let left=this.parseIntersection();const items=[left];while(this.take('|'))items.push(this.parseIntersection());return items.length===1?left:union(...items)}
  parseIntersection(){let left=this.parsePostfix();const items=[left];while(this.take('&'))items.push(this.parsePostfix());return items.length===1?left:intersection(...items)}
  parsePostfix(){let base=this.parsePrimary();while(true){if(this.take('?'))base=union(base,primitive('null'));else if(this.take('[')){this.expect(']');base=generic('Array',base)}else break}return base}
  parsePrimary(){this.ws();if(this.take('[')){const items=[];if(!this.take(']')){do{items.push(this.parseUnion())}while(this.take(','));this.expect(']')}return generic('Tuple',...items)}if(this.take('{')){const fields={};if(!this.take('}')){do{const name=this.ident();if(!name)throw new SyntaxError(`Expected record field at ${this.i}`);this.expect(':');fields[name]=this.parseUnion()}while(this.take(','));this.expect('}')}return record(fields)}if(this.take('(')){const items=[];if(!this.take(')')){do{items.push(this.parseUnion())}while(this.take(','));this.expect(')')}if(this.take('->'))return fn(items,this.parseUnion());if(items.length===1)return items[0];return generic('Tuple',...items)}const name=this.ident();if(!name)throw new SyntaxError(`Expected type at ${this.i}`);if(this.take('<')){const args=[];if(!this.take('>')){do{args.push(this.parseUnion())}while(this.take(','));this.expect('>')}return generic(name,...args)}return primitive(name.toLowerCase()==='boolean'?'bool':name)}
}
export function tryParseTypeExpression(input,{fallback='unknown'}={}){try{return {ok:true,type:parseTypeExpression(input),error:null}}catch(error){return {ok:false,type:primitive(fallback),error}}}
