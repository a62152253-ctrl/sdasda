exports.activate=(api)=>{
  for(const b of ['agent','aiModel','prompt','toolset','embeddingIndex'])api.language.block(b,{category:'ai'});
  for(const c of ['generate','streamGenerate','embed','rerank','toolCall','structuredOutput','moderate'])api.language.command(c,{category:'ai'});
  for(const t of ['embedding','tokenCount','modelRef','promptRef'])api.language.type(t,{category:'ai'});
  api.editor.panel({id:'ai-lab',title:'AI Lab',location:'workspace',view:'ai'});
  api.editor.panel({id:'prompt-inspector',title:'Prompts',location:'inspector',view:'prompts'});
  for(const x of ['agent','generate','streamGenerate','embed','toolCall'])api.editor.completion({label:x,kind:'ai',detail:'Swith AI'});
  api.runtime.capability('ai.inference',{provider:'adapter'});
  api.build.target('ai',(ir)=>({'ai.manifest.json':JSON.stringify({runtime:'swith-ai',enabled:true},null,2)}));
};

// v3200 extension lifecycle/diagnostic contract
exports.health=()=>({ok:true,name:'ai',version:'2.0.0',minimumSwith:'3200.0.0'});
exports.deactivate=async()=>{};
