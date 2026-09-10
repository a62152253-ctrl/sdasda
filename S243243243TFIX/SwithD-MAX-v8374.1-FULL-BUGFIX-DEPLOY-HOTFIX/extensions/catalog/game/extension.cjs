exports.activate=(api)=>{
  for(const b of ['game','world','entity','system','sprite','tilemap','collision','gameInput'])api.language.block(b,{category:'game'});
  for(const c of ['spawn','despawn','updateFrame','fixedUpdate','onCollision','playSound','loadLevel','pauseGame'])api.language.command(c,{category:'game'});
  for(const t of ['entityId','deltaTime','spriteRef','levelRef'])api.language.type(t,{});
  api.editor.panel({id:'game-world',title:'Game World',location:'workspace',view:'game'});
  api.runtime.capability('game.loop',{});
  api.build.target('game',(ir)=>({'game.manifest.json':JSON.stringify({runtime:'swith-game'},null,2)}));
};

// v3200 extension lifecycle/diagnostic contract
exports.health=()=>({ok:true,name:'game',version:'2.0.0',minimumSwith:'3200.0.0'});
exports.deactivate=async()=>{};
