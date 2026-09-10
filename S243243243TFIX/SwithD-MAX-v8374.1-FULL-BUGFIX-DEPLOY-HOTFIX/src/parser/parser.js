import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'parser/parser.js',area:'parser',role:'parser',version:'7800.0.0'});
import {TokenType as T} from '../lexer/token-types.js';
import {Cursor} from './cursor.js';
import {parseExpression} from './expression.js';
import {node} from '../ast/node.js';
import {K} from '../ast/kinds.js';
import {error} from '../core/diagnostic.js';

const blockKinds=Object.freeze({app:K.APP,module:K.MODULE,page:K.PAGE,screen:K.SCREEN,component:K.COMPONENT,route:K.ROUTE,database:K.DATABASE,table:K.TABLE,model:K.MODEL,service:K.SERVICE,repository:K.REPOSITORY,query:K.QUERY,resource:K.RESOURCE,permission:K.PERMISSION,event:K.EVENT,job:K.JOB,task:K.TASK,workflow:K.WORKFLOW,test:K.TEST,command:K.COMMAND_DECL,state:K.STATE});
export class Parser {
  constructor(tokens,{maxStatements=250000}={}){this.c=new Cursor(tokens);this.diagnostics=[];this.maxStatements=maxStatements;this.stats={statements:0,recoveries:0,blocks:0,maxDepth:0};this.depth=0}
  parse(){const body=[];this.c.skipNewlines();while(!this.c.at(T.EOF)){if(this.stats.statements>=this.maxStatements){this.diagnostics.push(error(`Parser statement limit exceeded (${this.maxStatements})`,this.c.cur()?.span,'SWITH015'));break}if(this.c.at(T.RBRACE)){const t=this.c.take();this.diagnostics.push(error('Unexpected }',t.span,'SWITH012'));this.c.skipNewlines();continue}const before=this.c.i;const s=this.safeStatement(before);if(s){body.push(s);this.stats.statements++}else if(this.c.i===before)this.recover(before);this.c.skipNewlines()}return {ast:node(K.PROGRAM,{body}),diagnostics:this.diagnostics,stats:{...this.stats,tokens:this.c.t.length}}}
  safeStatement(before=this.c.i){try{return this.statement()}catch(e){this.diagnostics.push(error(e?.message||'Invalid expression',e?.token?.span||this.c.cur()?.span,'SWITH026'));this.recover(before);return null}}
  recover(before=-1){this.stats.recoveries++;const start=this.c.i;while(!this.c.at(T.NEWLINE)&&!this.c.at(T.RBRACE)&&!this.c.at(T.EOF))this.c.take();if(this.c.at(T.NEWLINE)||this.c.at(T.RBRACE))this.c.take();if(this.c.i===start&&this.c.i===before&&!this.c.at(T.EOF))this.c.take()}
  statement(){
    this.c.skipNewlines();const t=this.c.cur();if(t.type===T.RBRACE||t.type===T.EOF)return null;
    if(t.type===T.IDENT&&t.value==='import')return this.importStmt();
    if(t.type===T.IDENT&&t.value==='export')return this.exportStmt();
    if(t.type===T.IDENT&&['let','const'].includes(t.value))return this.letStmt(t.value==='const');
    if(t.type===T.IDENT&&t.value==='return')return this.returnStmt();
    if(t.type===T.IDENT&&t.value==='throw')return this.throwStmt();
    if(t.type===T.IDENT&&t.value==='assert')return this.assertStmt();
    if(t.type===T.IDENT&&t.value==='if')return this.ifStmt();
    if(t.type===T.IDENT&&t.value==='while')return this.whileStmt();
    if(t.type===T.IDENT&&t.value==='do')return this.doWhileStmt();
    if(t.type===T.IDENT&&t.value==='foreach')return this.foreachStmt();
    if(t.type===T.IDENT&&t.value==='for')return this.forInStmt();
    if(t.type===T.IDENT&&t.value==='switch'&&this.looksLikeControlSwitch())return this.switchStmt();
    if(t.type===T.IDENT&&t.value==='break')return this.breakStmt();
    if(t.type===T.IDENT&&t.value==='continue')return this.continueStmt();
    if(t.type===T.IDENT&&t.value==='try')return this.tryStmt();
    if(t.type===T.IDENT&&t.value==='server'&&this.c.peek().value==='function')return this.functionStmt(true,false);
    if(t.type===T.IDENT&&t.value==='async'&&this.c.peek().value==='function')return this.functionStmt(false,true);
    if(t.type===T.IDENT&&t.value==='async'&&this.c.peek().value==='server'&&this.c.peek(2).value==='function')return this.functionStmt(true,true);
    if(t.type===T.IDENT&&t.value==='function')return this.functionStmt(false,false);
    if(t.type===T.IDENT&&this.looksLikeUpdate())return this.updateStmt();
    if(t.type===T.IDENT&&this.looksLikeAssignment())return this.assignStmt();
    if(this.looksLikeExpressionStatement())return this.exprStmt();
    return this.blockOrGeneric();
  }

  looksLikeControlSwitch(){for(let i=1;i<96;i++){const t=this.c.peek(i);if(!t||[T.NEWLINE,T.RBRACE,T.EOF].includes(t.type))return false;if(t.type===T.LBRACE)return true}return false}
  looksLikeUpdate(){
    if(this.c.cur()?.type!==T.IDENT)return false;let i=1;
    while(i<96){const t=this.c.peek(i);if(!t)return false;if(t.type===T.DOT&&this.c.peek(i+1)?.type===T.IDENT){i+=2;continue}if(t.type===T.LBRACKET){let depth=1;i++;while(i<96&&depth){const x=this.c.peek(i);if(!x||[T.NEWLINE,T.EOF].includes(x.type))return false;if(x.type===T.LBRACKET)depth++;else if(x.type===T.RBRACKET)depth--;i++}if(depth)return false;continue}return t.type===T.PLUSPLUS||t.type===T.MINUSMINUS}return false
  }
  looksLikeAssignment(){
    const assign=new Set([T.EQ,T.PLUSEQ,T.MINUSEQ,T.STAREQ,T.SLASHEQ,T.PERCENTEQ]);
    if(this.c.cur()?.type!==T.IDENT)return false;
    let i=1;
    while(i<96){
      const t=this.c.peek(i);if(!t)return false;
      if(t.type===T.DOT&&this.c.peek(i+1)?.type===T.IDENT){i+=2;continue}
      if(t.type===T.LBRACKET){let depth=1;i++;while(i<96&&depth){const x=this.c.peek(i);if(!x||[T.NEWLINE,T.EOF].includes(x.type))return false;if(x.type===T.LBRACKET)depth++;else if(x.type===T.RBRACKET)depth--;i++}if(depth)return false;continue}
      return assign.has(t.type);
    }
    return false
  }
  looksLikeExpressionStatement(){
    const t=this.c.cur(),p=this.c.peek();if(t.type!==T.IDENT)return false;
    if(['index','unique','relation','constraint','policy'].includes(t.value))return false;
    if(t.value==='await'||p?.type===T.LPAREN)return true;
    if(p?.type!==T.DOT)return false;
    let i=1;while(this.c.peek(i)?.type===T.DOT&&this.c.peek(i+1)?.type===T.IDENT)i+=2;
    const after=this.c.peek(i);
    // A dotted name followed by arguments or a block is a semantic command (ui.card, input.email, ...).
    // A dotted name followed by '(' or '[' remains a normal member-call/member-expression.
    return after?.type===T.LPAREN||after?.type===T.LBRACKET;
  }
  exprStmt(){const start=this.c.cur();const value=parseExpression(this.c);this.consumeLine();return node(K.EXPR_STMT,{value,span:start.span})}

  importStmt(){
    const start=this.c.take(),specifiers=[];let source=null,sideEffect=false;
    if(this.c.at(T.STRING)){source=this.c.take().value;sideEffect=true;this.consumeLine();return node(K.IMPORT,{specifiers,source,sideEffect,span:start.span})}
    if(this.c.at(T.STAR)){this.c.take();let local='*';if(this.c.at(T.IDENT,'as')){this.c.take();local=this.c.take()?.value||'*'}specifiers.push({kind:'namespace',imported:'*',local})}
    else if(this.c.at(T.LBRACE)){this.c.take();while(!this.c.at(T.RBRACE)&&!this.c.at(T.EOF)){const imported=this.c.take();let local=imported?.value||'';if(this.c.at(T.IDENT,'as')){this.c.take();local=this.c.take()?.value||local}specifiers.push({kind:'named',imported:imported?.value||'',local,span:imported?.span});if(this.c.at(T.COMMA))this.c.take();else break}if(this.c.at(T.RBRACE))this.c.take();else this.diagnostics.push(error('Missing } in import specifier list',start.span,'SWITH019'))}
    else if(this.c.at(T.IDENT)){const local=this.c.take();specifiers.push({kind:'default',imported:'default',local:local.value,span:local.span});if(this.c.at(T.COMMA)){this.c.take();if(this.c.at(T.LBRACE)){this.c.take();while(!this.c.at(T.RBRACE)&&!this.c.at(T.EOF)){const imported=this.c.take();let alias=imported?.value||'';if(this.c.at(T.IDENT,'as')){this.c.take();alias=this.c.take()?.value||alias}specifiers.push({kind:'named',imported:imported?.value||'',local:alias,span:imported?.span});if(this.c.at(T.COMMA))this.c.take();else break}this.c.match(T.RBRACE)}}}
    if(this.c.at(T.IDENT,'from'))this.c.take();else this.diagnostics.push(error("Expected 'from' in import",this.c.cur()?.span||start.span,'SWITH020'));
    if(this.c.at(T.STRING))source=this.c.take().value;else this.diagnostics.push(error('Expected module string in import',this.c.cur()?.span||start.span,'SWITH021'));
    this.consumeLine();return node(K.IMPORT,{specifiers,source,sideEffect,span:start.span})
  }
  exportStmt(){
    const start=this.c.take();
    let declaration=null;
    if(this.c.at(T.IDENT,'function'))declaration=this.functionStmt(false,false);
    else if(this.c.at(T.IDENT,'server')&&this.c.peek().value==='function')declaration=this.functionStmt(true,false);
    else if(this.c.at(T.IDENT,'async')&&this.c.peek().value==='function')declaration=this.functionStmt(false,true);
    else if(this.c.at(T.IDENT,'async')&&this.c.peek().value==='server'&&this.c.peek(2).value==='function')declaration=this.functionStmt(true,true);
    else if(this.c.at(T.IDENT,'let'))declaration=this.letStmt(false);
    else if(this.c.at(T.IDENT,'const'))declaration=this.letStmt(true);
    else if(this.c.at(T.IDENT)&&blockKinds[this.c.cur().value])declaration=this.blockOrGeneric();
    if(declaration){
      const local=declaration.name||declaration.command||'default';
      return node(K.EXPORT,{declaration,specifiers:[{kind:'declaration',local,exported:local}],source:null,span:start.span});
    }
    const specifiers=[];let source=null;
    if(this.c.at(T.LBRACE)){
      this.c.take();
      while(!this.c.at(T.RBRACE)&&!this.c.at(T.EOF)){
        const local=this.c.take();let exported=local?.value||'';
        if(this.c.at(T.IDENT,'as')){this.c.take();exported=this.c.take()?.value||exported}
        specifiers.push({kind:'named',local:local?.value||'',exported,span:local?.span});
        if(this.c.at(T.COMMA))this.c.take();else break;
      }
      this.c.match(T.RBRACE);
      if(this.c.at(T.IDENT,'from')){this.c.take();if(this.c.at(T.STRING))source=this.c.take().value;else this.diagnostics.push(error('Expected module string after export from',this.c.cur()?.span||start.span,'SWITH023'))}
    }else{
      const name=this.c.take();
      if(name?.type===T.IDENT)specifiers.push({kind:'named',local:name.value,exported:name.value,span:name.span});
      else this.diagnostics.push(error('Invalid export declaration',start.span,'SWITH022'));
    }
    this.consumeLine();
    return node(K.EXPORT,{specifiers,source,span:start.span});
  }

  readType(stopTypes=new Set([T.EQ,T.COMMA,T.RPAREN,T.LBRACE,T.NEWLINE,T.RBRACE])){
    const parts=[];let angle=0,square=0,paren=0;
    while(!this.c.at(T.EOF)){
      const t=this.c.cur();
      if(angle===0&&square===0&&paren===0&&stopTypes.has(t.type))break;
      if(t.type===T.LT)angle++;
      else if(t.type===T.GT)angle=Math.max(0,angle-1);
      else if(t.type===T.SHR)angle=Math.max(0,angle-2);
      else if(t.type===T.LBRACKET)square++;
      else if(t.type===T.RBRACKET)square=Math.max(0,square-1);
      else if(t.type===T.LPAREN)paren++;
      else if(t.type===T.RPAREN){if(paren===0&&stopTypes.has(T.RPAREN))break;paren=Math.max(0,paren-1)}
      parts.push(this.c.take().value);
    }
    return parts.join('').trim()||null;
  }
  letStmt(isConst=false){const start=this.c.take();const name=this.c.take();let type=null;if(this.c.at(T.COLON)){this.c.take();type=this.readType(new Set([T.EQ,T.NEWLINE,T.SEMICOLON,T.RBRACE]))}let value=null;if(this.c.at(T.EQ)){this.c.take();value=parseExpression(this.c)}this.consumeLine();return node(isConst?K.CONST:K.LET,{name:name.value,type,value,span:start.span})}
  updateStmt(){const target=parseExpression(this.c),op=this.c.take();this.consumeLine();return node(K.ASSIGN,{target,value:node(K.LITERAL,{value:1,valueType:'number',span:op?.span}),operator:op?.type===T.MINUSMINUS?'-=':'+=',span:op?.span||target?.span})}
  assignStmt(){const target=parseExpression(this.c);const op=this.c.take();const value=parseExpression(this.c);this.consumeLine();return node(K.ASSIGN,{target,value,operator:op?.value||'=',span:op?.span||target?.span})}
  returnStmt(){const t=this.c.take();let value=null;if(!this.c.at(T.NEWLINE)&&!this.c.at(T.SEMICOLON)&&!this.c.at(T.RBRACE))value=parseExpression(this.c);this.consumeLine();return node(K.RETURN,{value,span:t.span})}
  throwStmt(){const t=this.c.take();let value=null;if(!this.c.at(T.NEWLINE)&&!this.c.at(T.SEMICOLON)&&!this.c.at(T.RBRACE))value=parseExpression(this.c);this.consumeLine();return node(K.THROW,{value,span:t.span})}
  assertStmt(){const t=this.c.take();const test=parseExpression(this.c);let message=null;if(this.c.at(T.COMMA)){this.c.take();message=parseExpression(this.c)}this.consumeLine();return node(K.ASSERT,{test,message,span:t.span})}
  ifStmt(){const t=this.c.take();const test=parseExpression(this.c);const consequent=this.parseRequiredBlock();this.c.skipNewlines();let alternate=[];if(this.c.at(T.IDENT,'else')){this.c.take();if(this.c.at(T.IDENT,'if'))alternate=[this.ifStmt()];else alternate=this.parseRequiredBlock()}return node(K.IF,{test,consequent,alternate,span:t.span})}
  whileStmt(){const t=this.c.take();const test=parseExpression(this.c);const body=this.parseRequiredBlock();return node(K.WHILE,{test,body,span:t.span})}
  doWhileStmt(){const t=this.c.take();const body=this.parseRequiredBlock();this.c.skipNewlines();if(!this.c.at(T.IDENT,'while')){this.diagnostics.push(error("Expected 'while' after do block",this.c.cur()?.span||t.span,'SWITH022'));return node(K.DO_WHILE,{test:node(K.LITERAL,{value:false,valueType:'boolean',span:t.span}),body,span:t.span})}this.c.take();const test=parseExpression(this.c);this.consumeLine();return node(K.DO_WHILE,{test,body,span:t.span})}
  foreachStmt(){const t=this.c.take(),item=this.c.take();if(!(this.c.at(T.IDENT)&&this.c.cur().value==='in'))this.diagnostics.push(error("Expected 'in' in foreach",this.c.cur().span,'SWITH014'));else this.c.take();const iterable=parseExpression(this.c);const body=this.parseRequiredBlock();return node(K.FOREACH,{item:item.value,iterable,body,span:t.span})}
  forInStmt(){const t=this.c.take(),item=this.c.take();if(!item||item.type!==T.IDENT)this.diagnostics.push(error("Expected iterator name after 'for'",item?.span||t.span,'SWITH023'));if(!(this.c.at(T.IDENT)&&this.c.cur().value==='in'))this.diagnostics.push(error("Expected 'in' in for loop",this.c.cur()?.span||t.span,'SWITH024'));else this.c.take();const iterable=parseExpression(this.c);const body=this.parseRequiredBlock();return node(K.FOREACH,{item:item?.value||'_',iterable,body,syntax:'for-in',span:t.span})}
  switchStmt(){const t=this.c.take(),test=parseExpression(this.c);this.c.skipNewlines();if(!this.c.at(T.LBRACE)){this.diagnostics.push(error('Expected { after switch expression',this.c.cur().span,'SWITH016'));return node(K.SWITCH,{test,cases:[],defaultBody:[],span:t.span})}this.c.take();const cases=[];let defaultBody=[];this.c.skipNewlines();while(!this.c.at(T.RBRACE)&&!this.c.at(T.EOF)){if(this.c.at(T.IDENT,'case')){const c=this.c.take(),value=parseExpression(this.c);const body=this.parseRequiredBlock();cases.push(node(K.BLOCK,{name:'case',test:value,body,span:c.span}))}else if(this.c.at(T.IDENT,'default')){const d=this.c.take();if(defaultBody.length) this.diagnostics.push(error('Duplicate default case in switch',d.span,'SWITH027'));const parsedDefault=this.parseRequiredBlock();if(!defaultBody.length)defaultBody=parsedDefault}else{this.diagnostics.push(error("Expected 'case' or 'default' in switch",this.c.cur().span,'SWITH017'));this.recover(this.c.i)}this.c.skipNewlines()}if(this.c.at(T.RBRACE))this.c.take();else this.diagnostics.push(error('Missing } for switch',t.span,'SWITH018'));return node(K.SWITCH,{test,cases,defaultBody,span:t.span})}
  breakStmt(){const t=this.c.take();this.consumeLine();return node(K.BREAK,{span:t.span})}
  continueStmt(){const t=this.c.take();this.consumeLine();return node(K.CONTINUE,{span:t.span})}
  tryStmt(){const t=this.c.take();const body=this.parseRequiredBlock();this.c.skipNewlines();let catchName='error',catchBody=[],finallyBody=[];if(this.c.at(T.IDENT,'catch')){this.c.take();if(this.c.at(T.LPAREN)){this.c.take();if(this.c.at(T.IDENT))catchName=this.c.take().value;if(this.c.at(T.RPAREN))this.c.take()}catchBody=this.parseRequiredBlock();this.c.skipNewlines()}if(this.c.at(T.IDENT,'finally')){this.c.take();finallyBody=this.parseRequiredBlock()}if(!catchBody.length&&!finallyBody.length)this.diagnostics.push(error("Try requires catch and/or finally",t.span,'SWITH025'));return node(K.TRY,{body,catchName,catchBody,finallyBody,span:t.span})}
  functionStmt(server,async){const start=this.c.take();if(async&&start.value==='async'){if(server)this.c.take();this.c.take()}else if(server)this.c.take();const name=this.c.take();const params=[];if(this.c.at(T.LPAREN)){this.c.take();while(!this.c.at(T.RPAREN)&&!this.c.at(T.EOF)){const p=this.c.take();let type=null;if(this.c.at(T.COLON)){this.c.take();type=this.readType(new Set([T.COMMA,T.RPAREN]))}params.push({name:p.value,type,span:p.span});if(this.c.at(T.COMMA))this.c.take();else break}if(this.c.at(T.RPAREN))this.c.take();else this.diagnostics.push(error(`Missing ) in function ${name?.value||'<anonymous>'}`,this.c.cur()?.span||start.span,'SWITH028'))}let returnType=null;if(this.c.at(T.COLON)||this.c.at(T.ARROW)){this.c.take();returnType=this.readType(new Set([T.LBRACE,T.NEWLINE]))}const body=this.parseRequiredBlock();return node(K.FUNCTION,{name:name.value,params,returnType,server,async,body,span:start.span})}
  blockOrGeneric(){
    const start=this.c.take();let command=start.value;
    while(this.c.at(T.DOT)&&this.c.peek()?.type===T.IDENT){this.c.take();command+=`.${this.c.take().value}`}
    const words=[command];let quotedName=null;
    while(!this.c.at(T.LBRACE)&&!this.c.at(T.NEWLINE)&&!this.c.at(T.RBRACE)&&!this.c.at(T.EOF)){const x=this.c.take();words.push(x.type===T.STRING?JSON.stringify(x.value):x.value);if(quotedName===null&&x.type===T.STRING)quotedName=x.value}
    if(this.c.at(T.LBRACE)){this.c.take();const body=[];this.c.skipNewlines();while(!this.c.at(T.RBRACE)&&!this.c.at(T.EOF)){const before=this.c.i,s=this.safeStatement(before);if(s)body.push(s);else if(this.c.i===before)this.recover(before);this.c.skipNewlines()}if(this.c.at(T.RBRACE))this.c.take();else this.diagnostics.push(error(`Missing } for ${command}`,start.span,'SWITH010'));const kind=blockKinds[command]||K.BLOCK;return node(kind,{name:this.blockName(command,words,quotedName),head:words,body,span:start.span})}
    this.consumeLine();return node(K.GENERIC,{command,args:words.slice(1),raw:words.join(' '),span:start.span})
  }
  blockName(cmd,words,q){if(['app','module','database','table','model','service','repository','query','resource','permission','event','job','task','workflow','test','command','component'].includes(cmd))return words[1]||null;if(cmd==='page'||cmd==='screen'||cmd==='route')return q||words[1]||null;return words[1]||null}
  parseRequiredBlock(){this.stats.blocks++;this.depth++;this.stats.maxDepth=Math.max(this.stats.maxDepth,this.depth);this.c.skipNewlines();if(!this.c.at(T.LBRACE)){this.depth--;this.diagnostics.push(error('Expected {',this.c.cur().span,'SWITH011'));return []}this.c.take();const b=[];this.c.skipNewlines();while(!this.c.at(T.RBRACE)&&!this.c.at(T.EOF)){const before=this.c.i,s=this.safeStatement(before);if(s)b.push(s);else if(this.c.i===before)this.recover(before);this.c.skipNewlines()}if(this.c.at(T.RBRACE))this.c.take();else this.diagnostics.push(error('Missing } for block',this.c.cur().span,'SWITH013'));this.depth=Math.max(0,this.depth-1);return b}
  consumeLine(){while(!this.c.at(T.NEWLINE)&&!this.c.at(T.SEMICOLON)&&!this.c.at(T.RBRACE)&&!this.c.at(T.EOF))this.c.take();if(this.c.at(T.NEWLINE)||this.c.at(T.SEMICOLON))this.c.take()}
}
