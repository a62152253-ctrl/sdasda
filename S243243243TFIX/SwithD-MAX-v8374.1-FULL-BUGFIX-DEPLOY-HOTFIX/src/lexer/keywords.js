import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'lexer/keywords.js',area:'lexer',role:'keywords',version:'3200.0.0',capabilities:['lookup','groups']});
const WORDS=['app','config','meta','theme','database','table','model','state','page','view','server','function','auth','role','permission','policy','mobile','desktop','web','worker','queue','schedule','style','module','test','let','const','return','throw','require','if','else','foreach','while','in','try','catch','async','await','migration','cache','watch','parallel','spawn','package','use','export','component','responsive','animate','api','service','controller','event','socket','upload','transaction','computed','global','persist','match','enum','type','native','namespace','feature','infra','mock','fixture','benchmark','environment','secret','integration','workflow','job','monitor','alert'];
export const KEYWORDS=new Set(WORDS);
export const KEYWORD_LIST=Object.freeze([...KEYWORDS].sort());
export const isKeyword=value=>KEYWORDS.has(String(value));
