import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'parser/expression.js',area:'parser',role:'expression',version:'7800.0.0',capabilities:['precedence','depth-limit','arrays','objects','calls','index-access','keyword-operators','lambdas','conditional-expressions','multiline-chaining']});
import {TokenType as T} from '../lexer/token-types.js';
import {node} from '../ast/node.js';
import {K} from '../ast/kinds.js';

const PREC=Object.freeze({[T.NULLISH]:1,[T.OROR]:2,[T.ANDAND]:3,[T.PIPE]:4,[T.CARET]:5,[T.AMP]:6,[T.EQEQ]:7,[T.NEQ]:7,[T.EQEQEQ]:7,[T.NEQEQ]:7,[T.LT]:8,[T.GT]:8,[T.LTE]:8,[T.GTE]:8,[T.SHL]:9,[T.SHR]:9,[T.PLUS]:10,[T.MINUS]:10,[T.STAR]:11,[T.SLASH]:11,[T.PERCENT]:11,[T.POW]:12});
const KEYWORD_PREC=Object.freeze({or:2,and:3,in:8,notin:8});
const precedence=t=>t?.type===T.IDENT?(KEYWORD_PREC[t.value]??-1):(PREC[t?.type]??-1);
const syntax=(message,c,token=c.cur())=>Object.assign(new SyntaxError(message),{token,index:c.index});
const requireToken=(c,type,message)=>{if(!c.match(type))throw syntax(message,c);};

export function parseExpression(c,min=0,depth=0){
  if(depth>192)throw new SyntaxError('Expression nesting exceeds 192 levels');
  let left=parseUnary(c,depth+1);
  while(precedence(c.cur())>=min){
    const op=c.take(),p=precedence(op),right=parseExpression(c,p+(op.type===T.POW?0:1),depth+1);
    left=node(K.BINARY,{op:op.value,left,right,span:op.span});
  }
  if(min===0&&c.at(T.QUESTION)){
    const q=c.take();
    const consequent=parseExpression(c,0,depth+1);
    if(!c.match(T.COLON))throw syntax("Expected ':' in conditional expression",c);
    const alternate=parseExpression(c,0,depth+1);
    left=node(K.CONDITIONAL,{test:left,consequent,alternate,span:q.span});
  }
  return left;
}

function parseUnary(c,depth){
  if(c.at(T.BANG)||c.at(T.TILDE)||c.at(T.MINUS)||c.at(T.PLUS)||(c.at(T.IDENT)&&['await','not'].includes(c.cur().value))){
    const t=c.take();return node(K.UNARY,{op:t.value,value:parseUnary(c,depth+1),span:t.span});
  }
  return parsePrimary(c,depth);
}

function tryParenLambda(c,t,depth){
  const mark=c.mark(),params=[];
  c.skipNewlines();
  if(c.at(T.RPAREN)){c.take();if(c.match(T.FATARROW))return node(K.LAMBDA,{params,body:parseExpression(c,0,depth+1),span:t.span});c.reset(mark);return null}
  while(!c.at(T.EOF)){
    if(!c.at(T.IDENT)){c.reset(mark);return null}
    const p=c.take();let type=null;
    if(c.match(T.COLON)){const parts=[];while(!c.at(T.COMMA)&&!c.at(T.RPAREN)&&!c.at(T.EOF)&&!c.at(T.NEWLINE))parts.push(c.take().value);type=parts.join('')||null}
    params.push({name:p.value,type,span:p.span});c.skipNewlines();
    if(c.match(T.COMMA)){c.skipNewlines();continue}
    if(c.match(T.RPAREN))break;
    c.reset(mark);return null;
  }
  if(!c.match(T.FATARROW)){c.reset(mark);return null}
  return node(K.LAMBDA,{params,body:parseExpression(c,0,depth+1),span:t.span});
}

function parsePrimary(c,depth){
  const t=c.take();if(!t)return node(K.LITERAL,{value:null,valueType:'null'});let e;
  if(t.type===T.STRING)e=node(K.LITERAL,{value:t.value,valueType:'string',span:t.span});
  else if(t.type===T.NUMBER){const num=Number(t.value);e=node(K.LITERAL,{value:Number.isFinite(num)?num:0,valueType:'number',span:t.span})}
  else if(t.type===T.COLOR)e=node(K.LITERAL,{value:t.value,valueType:'color',span:t.span});
  else if(t.type===T.IDENT){
    if(c.match(T.FATARROW))e=node(K.LAMBDA,{params:[{name:t.value,type:null,span:t.span}],body:parseExpression(c,0,depth+1),span:t.span});
    else {const known=t.value==='true'?true:t.value==='false'?false:t.value==='null'?null:undefined;e=known!==undefined?node(K.LITERAL,{value:known,valueType:known===null?'null':typeof known,span:t.span}):node(K.IDENT,{name:t.value,span:t.span})}
  }
  else if(t.type===T.LPAREN){
    const lambda=tryParenLambda(c,t,depth);
    if(lambda)e=lambda;
    else {c.skipNewlines();e=parseExpression(c,0,depth+1);c.skipNewlines();requireToken(c,T.RPAREN,"Expected ')' to close grouped expression")}
  }
  else if(t.type===T.LBRACKET)e=parseArray(c,t,depth+1);
  else if(t.type===T.LBRACE)e=parseObject(c,t,depth+1);
  else e=node(K.LITERAL,{value:t.value,valueType:'raw',span:t.span});

  while(true){
    if(c.at(T.NEWLINE)&&c.peek()?.type===T.DOT)c.take();
    if(c.at(T.QUESTION)&&c.peek()?.type===T.DOT){c.take();c.take();const p=c.take();e=node(K.MEMBER,{object:e,property:p?.value||'',optional:true,span:p?.span||t.span});continue}
    if(c.at(T.DOT)){c.take();const p=c.take();e=node(K.MEMBER,{object:e,property:p?.value||'',span:p?.span||t.span});continue}
    if(c.at(T.LBRACKET)){const open=c.take();c.skipNewlines();const index=parseExpression(c,0,depth+1);c.skipNewlines();requireToken(c,T.RBRACKET,"Expected ']' to close index expression");e=node(K.INDEX,{object:e,index,span:open.span});continue}
    if(c.at(T.LPAREN)){
      c.take();const args=[];c.skipNewlines();
      while(!c.at(T.RPAREN)&&!c.at(T.EOF)){
        args.push(parseExpression(c,0,depth+1));c.skipNewlines();
        if(c.match(T.COMMA)){c.skipNewlines();continue}
        if(c.at(T.RPAREN))break;
        if([T.IDENT,T.STRING,T.NUMBER,T.COLOR,T.LBRACKET,T.LBRACE,T.LPAREN].includes(c.cur()?.type))continue;
        break;
      }
      requireToken(c,T.RPAREN,"Expected ')' to close function call");e=node(K.CALL,{callee:e,args,span:t.span});continue;
    }
    break;
  }
  return e;
}

function parseArray(c,t,depth){const items=[];c.skipNewlines();while(!c.at(T.RBRACKET)&&!c.at(T.EOF)){if(c.at(T.RBRACE))throw syntax("Expected ']' to close array literal",c);items.push(parseExpression(c,0,depth+1));c.skipNewlines();if(c.match(T.COMMA))c.skipNewlines();else if(!c.at(T.RBRACKET))break}requireToken(c,T.RBRACKET,"Expected ']' to close array literal");return node(K.EXPR,{form:'array',items,span:t.span})}
function parseObject(c,t,depth){const entries=[];c.skipNewlines();while(!c.at(T.RBRACE)&&!c.at(T.EOF)){const key=c.take();requireToken(c,T.COLON,"Expected ':' after object key");c.skipNewlines();const value=parseExpression(c,0,depth+1);entries.push({key:key?.value,value,span:key?.span});c.skipNewlines();if(c.match(T.COMMA))c.skipNewlines();else if(c.at(T.RBRACE))break;else if(c.cur()?.type===T.IDENT)continue;else break}requireToken(c,T.RBRACE,"Expected '}' to close object literal");return node(K.EXPR,{form:'object',entries,span:t.span})}
export const expressionPrecedence=()=>({...PREC,...KEYWORD_PREC});
