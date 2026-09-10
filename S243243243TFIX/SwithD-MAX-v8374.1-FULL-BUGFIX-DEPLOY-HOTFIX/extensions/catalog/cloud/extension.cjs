exports.activate=(api)=>{
  for(const b of ['cloud','service','autoscale','secretStore','cdn','region','cluster'])api.language.block(b,{category:'cloud'});
  for(const c of ['deployCloud','rollback','scaleTo','healthCheck','secret','replica','edgeCache'])api.language.command(c,{category:'cloud'});
  api.editor.panel({id:'cloud-center',title:'Cloud',location:'workspace',view:'cloud'});
  api.editor.panel({id:'deployments',title:'Deployments',location:'inspector',view:'deployments'});
  api.runtime.capability('cloud.deploy',{provider:'adapter'});
  api.build.target('cloud',(ir)=>({'cloud.manifest.json':JSON.stringify({runtime:'swith-cloud',provider:'adapter',source:'SwithIR'},null,2)}));
};

// v3200 extension lifecycle/diagnostic contract
exports.health=()=>({ok:true,name:'cloud',version:'2.0.0',minimumSwith:'3200.0.0'});
exports.deactivate=async()=>{};
