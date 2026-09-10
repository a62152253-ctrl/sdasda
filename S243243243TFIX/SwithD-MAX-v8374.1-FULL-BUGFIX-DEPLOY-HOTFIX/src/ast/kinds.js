import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ast/kinds.js',area:'ast',role:'kinds',version:'7300.0.0',capabilities:['kind-groups','first-class-architecture-declarations']});
export const K=Object.freeze({
  PROGRAM:'Program',BLOCK:'Block',APP:'App',MODULE:'Module',IMPORT:'Import',EXPORT:'Export',
  PAGE:'Page',SCREEN:'Screen',COMPONENT:'Component',ROUTE:'Route',
  DATABASE:'Database',TABLE:'Table',MODEL:'Model',SERVICE:'Service',REPOSITORY:'Repository',QUERY:'Query',RESOURCE:'Resource',
  PERMISSION:'Permission',EVENT:'Event',JOB:'Job',TASK:'Task',WORKFLOW:'Workflow',TEST:'Test',COMMAND_DECL:'CommandDecl',
  FUNCTION:'Function',STATE:'State',LET:'Let',CONST:'Const',ASSIGN:'Assign',RETURN:'Return',THROW:'Throw',ASSERT:'Assert',IF:'If',WHILE:'While',DO_WHILE:'DoWhile',FOREACH:'Foreach',SWITCH:'Switch',BREAK:'Break',CONTINUE:'Continue',TRY:'Try',
  EXPR_STMT:'ExprStmt',GENERIC:'Generic',EXPR:'Expr',LITERAL:'Literal',IDENT:'Identifier',CALL:'Call',MEMBER:'Member',INDEX:'Index',BINARY:'Binary',UNARY:'Unary',LAMBDA:'Lambda',CONDITIONAL:'Conditional'
});
export const STATEMENT_KINDS=Object.freeze(new Set([K.IMPORT,K.EXPORT,K.LET,K.CONST,K.ASSIGN,K.RETURN,K.THROW,K.ASSERT,K.IF,K.WHILE,K.DO_WHILE,K.FOREACH,K.SWITCH,K.BREAK,K.CONTINUE,K.TRY,K.EXPR_STMT,K.GENERIC]));
export const DECLARATION_KINDS=Object.freeze(new Set([K.IMPORT,K.EXPORT,K.APP,K.MODULE,K.PAGE,K.SCREEN,K.COMPONENT,K.ROUTE,K.DATABASE,K.TABLE,K.MODEL,K.SERVICE,K.REPOSITORY,K.QUERY,K.RESOURCE,K.PERMISSION,K.EVENT,K.JOB,K.TASK,K.WORKFLOW,K.TEST,K.COMMAND_DECL,K.FUNCTION,K.STATE]));
export const EXPRESSION_KINDS=Object.freeze(new Set([K.EXPR,K.LITERAL,K.IDENT,K.CALL,K.MEMBER,K.INDEX,K.BINARY,K.UNARY,K.LAMBDA,K.CONDITIONAL]));
export const ARCHITECTURE_KINDS=Object.freeze(new Set([K.MODULE,K.SCREEN,K.COMPONENT,K.SERVICE,K.REPOSITORY,K.QUERY,K.RESOURCE,K.PERMISSION,K.EVENT,K.JOB,K.TASK,K.WORKFLOW,K.TEST]));
export const isKind=(value,kind)=>Boolean(value?.kind===kind);
