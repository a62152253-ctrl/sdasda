import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'ir/opcodes.js',area:'ir',role:'opcodes',version:'7800.0.0',capabilities:['opcode-groups']});
export const OP=Object.freeze({APP:'app',BLOCK:'block',PAGE:'page',DB:'database',TABLE:'table',MODEL:'model',STATE:'state',FUNC:'function',LET:'let',CONST:'const',ASSIGN:'assign',RETURN:'return',THROW:'throw',ASSERT:'assert',IF:'if',WHILE:'while',DO_WHILE:'do-while',FOREACH:'foreach',SWITCH:'switch',BREAK:'break',CONTINUE:'continue',TRY:'try',EXPR:'expression',CMD:'command'});
export const CONTROL_OPS=Object.freeze(new Set([OP.IF,OP.WHILE,OP.DO_WHILE,OP.FOREACH,OP.SWITCH,OP.BREAK,OP.CONTINUE,OP.TRY,OP.RETURN,OP.THROW]));
export const DECLARATION_OPS=Object.freeze(new Set([OP.APP,OP.PAGE,OP.DB,OP.TABLE,OP.MODEL,OP.STATE,OP.FUNC]));
export const MUTATION_OPS=Object.freeze(new Set([OP.LET,OP.CONST,OP.ASSIGN]));
export const isOpcode=value=>Object.values(OP).includes(value);
