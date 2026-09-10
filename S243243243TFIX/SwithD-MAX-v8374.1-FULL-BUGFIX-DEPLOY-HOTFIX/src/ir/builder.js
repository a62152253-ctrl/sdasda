import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ir/builder.js',area:'ir',role:'builder',version:'7600.0.0'});
import {OP} from './opcodes.js';import {ir} from './ir-node.js';import {K} from '../ast/kinds.js';
export class IRBuilder {
  build(ast){return {version:2,kind:'NovaIR',body:ast.body.map(n=>this.lower(n))}}
  lower(n){const children=n.body?.map(x=>this.lower(x))||[];switch(n.kind){
    case K.APP:return ir(OP.APP,{name:n.name,body:children});
    case K.PAGE:return ir(OP.PAGE,{route:n.name,head:n.head,body:children,semanticKind:'page'});
    case K.SCREEN:return ir(OP.PAGE,{route:n.name,head:n.head,body:children,semanticKind:'screen'});
    case K.DATABASE:return ir(OP.DB,{name:n.name,head:n.head,body:children});
    case K.TABLE:return ir(OP.TABLE,{name:n.name,head:n.head,body:children});
    case K.MODEL:return ir(OP.MODEL,{name:n.name,head:n.head,body:children});
    case K.STATE:return ir(OP.STATE,{name:n.name,body:children});
    case K.MODULE:case K.COMPONENT:case K.ROUTE:case K.SERVICE:case K.REPOSITORY:case K.QUERY:case K.RESOURCE:case K.PERMISSION:case K.EVENT:case K.JOB:case K.TASK:case K.WORKFLOW:case K.TEST:case K.COMMAND_DECL:return ir(OP.BLOCK,{name:n.name,head:n.head,body:children,semanticKind:n.kind});
    case K.FUNCTION:return ir(OP.FUNC,{name:n.name,params:n.params,returnType:n.returnType,server:n.server,async:Boolean(n.async),body:children});
    case K.LET:return ir(OP.LET,{name:n.name,type:n.type,value:n.value});
    case K.CONST:return ir(OP.CONST,{name:n.name,type:n.type,value:n.value});
    case K.ASSIGN:return ir(OP.ASSIGN,{target:n.target,value:n.value,operator:n.operator||'='});
    case K.RETURN:return ir(OP.RETURN,{value:n.value});
    case K.THROW:return ir(OP.THROW,{value:n.value});
    case K.ASSERT:return ir(OP.ASSERT,{test:n.test,message:n.message});
    case K.IF:return ir(OP.IF,{test:n.test,body:(n.consequent||[]).map(x=>this.lower(x)),alternate:(n.alternate||[]).map(x=>this.lower(x))});
    case K.WHILE:return ir(OP.WHILE,{test:n.test,body:children});
    case K.DO_WHILE:return ir(OP.DO_WHILE,{test:n.test,body:children});
    case K.FOREACH:return ir(OP.FOREACH,{item:n.item,iterable:n.iterable,body:children});
    case K.SWITCH:return ir(OP.SWITCH,{test:n.test,cases:(n.cases||[]).map(c=>({test:c.test,body:(c.body||[]).map(x=>this.lower(x))})),defaultBody:(n.defaultBody||[]).map(x=>this.lower(x))});
    case K.BREAK:return ir(OP.BREAK,{});
    case K.CONTINUE:return ir(OP.CONTINUE,{});
    case K.TRY:return ir(OP.TRY,{body:children,catchName:n.catchName,catchBody:(n.catchBody||[]).map(x=>this.lower(x)),finallyBody:(n.finallyBody||[]).map(x=>this.lower(x))});
    case K.EXPR_STMT:return ir(OP.EXPR,{value:n.value});
    case K.GENERIC:return ir(OP.CMD,{command:n.command,args:n.args,raw:n.raw});
    default:return ir(OP.BLOCK,{name:n.name,head:n.head,body:children});
  }}
}
