import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'lexer/token-types.js',area:'lexer',role:'token-types',version:'7800.0.0',capabilities:['classification','strict-equality','bitwise','shifts','power','semicolon']});
export const TokenType=Object.freeze({
  IDENT:'IDENT',STRING:'STRING',NUMBER:'NUMBER',COLOR:'COLOR',NEWLINE:'NEWLINE',SEMICOLON:';',
  LBRACE:'{',RBRACE:'}',LPAREN:'(',RPAREN:')',LBRACKET:'[',RBRACKET:']',COLON:':',COMMA:',',DOT:'.',RANGE:'..',
  ARROW:'->',FATARROW:'=>',EQ:'=',PLUS:'+',MINUS:'-',STAR:'*',SLASH:'/',PERCENT:'%',POW:'**',
  LT:'<',GT:'>',LTE:'<=',GTE:'>=',SHL:'<<',SHR:'>>',EQEQ:'==',NEQ:'!=',EQEQEQ:'===',NEQEQ:'!==',
  ANDAND:'&&',OROR:'||',BANG:'!',TILDE:'~',CARET:'^',NULLISH:'??',QUESTION:'?',PIPE:'|',AMP:'&',
  PLUSEQ:'+=',MINUSEQ:'-=',STAREQ:'*=',SLASHEQ:'/=',PERCENTEQ:'%=',PLUSPLUS:'++',MINUSMINUS:'--',EOF:'EOF'
});
export const PUNCTUATION_TYPES=Object.freeze(new Set(['{','}','(',')','[',']',':',',','.',';']));
export const OPERATOR_TYPES=Object.freeze(new Set(['->','=>','=','+','-','*','/','%','**','<','>','<=','>=','<<','>>','==','!=','===','!==','&&','||','!','~','^','??','?','|','&','+=','-=','*=','/=','%=','++','--','..']));
export const isOperatorToken=t=>OPERATOR_TYPES.has(t?.type||t);
