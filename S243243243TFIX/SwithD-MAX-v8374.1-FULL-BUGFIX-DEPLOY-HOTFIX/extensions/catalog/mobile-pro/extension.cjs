exports.activate=(api)=>{
  for(const c of ['haptics','backgroundTask','deepLink','secureStorage','appBadge','orientation','keyboard','statusBar','safeArea','networkState'])api.language.command(c,{category:'mobile-pro'});
  for(const x of ['camera.pro','location.background','biometric.strong','notification.channels','files.scoped','contacts.write','calendar.write'])api.mobile.api(x,{tier:'pro'});
  api.editor.panel({id:'device-lab',title:'Device Lab',location:'workspace',view:'device'});
  api.runtime.capability('mobile.background',{});
};

// v3200 extension lifecycle/diagnostic contract
exports.health=()=>({ok:true,name:'mobile-pro',version:'2.0.0',minimumSwith:'3200.0.0'});
exports.deactivate=async()=>{};
