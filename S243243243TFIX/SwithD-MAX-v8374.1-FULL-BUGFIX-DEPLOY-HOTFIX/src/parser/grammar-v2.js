export const DECLARATION_HEADS=Object.freeze(new Set(['app','module','model','service','repository','screen','component','route','permission','event','job','task','workflow','test','command','state','resource','database','table','query']));
export const CONTROL_HEADS=Object.freeze(new Set(['if','else','while','foreach','switch','case','default','try','catch','return','throw','break','continue']));
export const MODIFIER_HEADS=Object.freeze(new Set(['public','private','internal','async','server','pure','unsafe','readonly','mutable','static','export']));
export const TYPE_PRIMITIVES=Object.freeze(new Set(['any','never','void','null','bool','int','float','number','decimal','string','text','bytes','date','datetime','duration','id','uuid','email','url','json','unknown']));
export function classifyHead(value){if(DECLARATION_HEADS.has(value))return 'declaration';if(CONTROL_HEADS.has(value))return 'control';if(MODIFIER_HEADS.has(value))return 'modifier';return 'expression'}
export const ASSIGNMENT_OPERATORS=Object.freeze(new Set(['=','+=','-=','*=','/=','%=','??=','&&=','||=']));
export const BINARY_PRECEDENCE=Object.freeze({pipeline:0,nullish:1,or:2,and:3,equality:4,comparison:5,range:6,additive:7,multiplicative:8,power:9});
