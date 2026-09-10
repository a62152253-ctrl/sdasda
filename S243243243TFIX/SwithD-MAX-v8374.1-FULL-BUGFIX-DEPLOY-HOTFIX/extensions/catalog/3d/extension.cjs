exports.activate=(api)=>{
  for(const b of ['scene','mesh','camera','light','material','physics','animation3d','rig','skeleton','particle3d'])api.language.block(b,{category:'3d'});
  for(const c of ['animate3d','translate3d','rotate3d','scale3d','lookAt','castShadow','receiveShadow','collider','rigidbody','gravity','raycast','spawn3d','destroy3d'])api.language.command(c,{category:'3d'});
  for(const t of ['vector2','vector3','vector4','quaternion','matrix4','meshRef','materialRef','sceneRef'])api.language.type(t,{category:'3d'});
  for(const p of [['3d-scene','3D Scene','scene'],['assets-3d','Assets','assets'],['materials-3d','Materials','materials'],['animation-3d','Animation','animation'],['physics-3d','Physics','physics']])api.editor.panel({id:p[0],title:p[1],location:'workspace',view:'webview',src:`/__swith/extension/3d/panels/${p[2]}.html`});
  for(const x of ['scene','mesh','camera','light','material','physics','animate3d'])api.editor.completion({label:x,kind:'3d',detail:'Swith 3D'});
  api.runtime.capability('3d.scenegraph',{renderer:'adapter',physics:'adapter'});
  api.runtime.capability('3d.animation',{});
  api.mobile.api('gpu.scene3d',{extension:'3d'});
  api.desktop.api('gpu.scene3d',{extension:'3d'});
  api.ui.component('SceneView',{category:'3d',render:(c,{esc})=>`<div class=\"extension-placeholder\"><b>SceneView</b> ${esc((c.args||[]).join(' '))}</div>`});
  api.ui.webBlockRenderer('scene',(node,{esc})=>`<div class="extension-placeholder"><b>3D Scene · ${esc(node.name||'Scene')}</b><br>Scene graph compiled by swith-3d extension.</div>`);
  api.compiler.pass('3d-metadata',(ir)=>{const found=[];const walk=n=>{if(n?.head?.[0]==='scene')found.push({name:n.name||'Scene'});for(const x of n?.body||[])walk(x)};for(const x of ir.body||[])walk(x);ir.extensionData||={};ir.extensionData['3d']={scenes:found};return ir},{phase:'ir'});
  api.build.target('scene3d',(ir)=>({'scene.manifest.json':JSON.stringify({runtime:'swith-3d',scenes:ir.extensionData?.['3d']?.scenes||[],capabilities:['materials','animation','physics']},null,2)}));
  api.debugger.panel({id:'scene-debugger',title:'3D Debugger',view:'scene-debug'});
  api.terminal.command('scene-info',({host})=>{console.log(JSON.stringify({extension:'3d',panels:host.snapshot().editor.panels.filter(x=>x.extension==='3d')},null,2));return 0},{description:'Inspect 3D extension registration'});
};

// v3200 extension lifecycle/diagnostic contract
exports.health=()=>({ok:true,name:'3d',version:'2.0.0',minimumSwith:'3200.0.0'});
exports.deactivate=async()=>{};
