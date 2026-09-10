export const testMeta=Object.freeze({id:'editor-writing-v3000',area:'editor',version:'3200.0'});
import {eq,ok} from './assert.js';
import {indentSelection,smartEnter,expandSnippet,rankCompletions,inferCompletionContext,symbolsFromSource,bracketMatch,isEmptyPair,canSkipClosing,lexicalContextAt,adjustSnippetStops,lineColumnAt,offsetAtLineColumn} from '../studio/js/editor-core.js';
import {formatSwith} from '../src/language/format.js';
import {languageSnapshot} from '../src/language/service.js';

export async function testEditorWritingV3000(){
  const ind=indentSelection('a\nb',0,3,{unit:'  '});eq(ind.source,'  a\n  b','multiline indent');
  const out=indentSelection(ind.source,0,ind.source.length,{unit:'  ',outdent:true});eq(out.source,'a\nb','multiline outdent');
  const enter=smartEnter('{}',1,1,{unit:'  '});eq(enter.text,'\n  \n','smart block enter');eq(enter.cursorOffset,3,'smart block cursor');
  const snippet=expandSnippet('server function ${1:name}(${2:id}: uuid) {\n  $0\n}');eq(snippet.text,'server function name(id: uuid) {\n  \n}','snippet expansion');eq(snippet.stops.map(x=>x.index),[1,2,0],'snippet tab order');
  const ranked=rankCompletions([
    {label:'database.find',category:'database'},
    {label:'platform.database.find',category:'platform-runtime-api'},
    {label:'findUser',category:'workspace',kind:'symbol'}
  ],'find',{categories:new Set(['database'])},3);eq(ranked[0].label,'findUser','workspace symbols should be useful while typing');ok(ranked.some(x=>x.label==='database.find'),'context completion missing');
  const ctx=inferCompletionContext('database Main {\n  model User {\n    ',34);ok(ctx.categories.has('database'),'database context');
  const syms=symbolsFromSource('model User {\n}\nserver function getUser(id: uuid) {\n}\nstate count = 0');eq(syms.map(x=>x.label),['User','getUser','count'],'workspace symbols');
  eq(bracketMatch('a(b[c])',2),{from:1,to:6},'bracket matching');ok(isEmptyPair('()',1),'empty pair');ok(canSkipClosing('()',1,')'),'skip closing');
  ok(lexicalContextAt('text \"hello',11).inString,'string context');ok(lexicalContextAt('// comment',8).inComment,'comment context');
  const adjusted=adjustSnippetStops([{index:1,start:10,end:14},{index:2,start:20,end:22}],0,10,14,-2);eq(adjusted,[{index:1,start:10,end:12},{index:2,start:18,end:20}],'snippet stop adjustment');
  eq(lineColumnAt('ab\ncde',5),{line:2,column:3},'line column mapping');eq(offsetAtLineColumn('ab\ncde',2,3),5,'offset mapping');
  eq(formatSwith('app X{\npage "/" Home{\ntext "x"\n}\n}'),'app X {\n  page "/" Home {\n    text "x"\n  }\n}\n','formatter');
  eq(languageSnapshot().version,'3200.0','language snapshot version');
}
