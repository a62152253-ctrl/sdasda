exports.activate=(api)=>{
  api.language.command('queryPlan',{category:'database'});
  api.language.command('analyzeQuery',{category:'database'});
  api.language.type('queryPlan',{category:'database'});
  api.editor.panel({id:'novalite-profiler',title:'NovaLite Profiler',location:'workspace',view:'database-profiler'});
  api.editor.completion({label:'queryPlan',kind:'database',detail:'NovaLite Plus'});
  api.novalite.driver('memory-plus',()=>({name:'memory-plus',connected:false,async connect(){this.connected=true},async close(){this.connected=false},async query(){return []}}),{embedded:true});
  api.runtime.capability('novalite.profiler',{});
  api.build.target('novalite-plus',()=>({'novalite-plus.manifest.json':JSON.stringify({driver:'memory-plus',profiler:true},null,2)}));
};

// v3200 extension lifecycle/diagnostic contract
exports.health=()=>({ok:true,name:'novalite-plus',version:'2.0.0',minimumSwith:'3200.0.0'});
exports.deactivate=async()=>{};
