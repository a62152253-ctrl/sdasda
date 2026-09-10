exports.activate=(api)=>{
  for(const [name,detail] of Object.entries({switch:'Navigate to a Swith page or route',back:'Go back',forward:'Go forward',reload:'Reload current route',replace:'Replace current route',open:'Open modal/sheet/window',close:'Close modal/sheet/window'}))api.language.command(name,{detail,category:'navigation',overload:true});
  api.language.type('route',{detail:'Typed Swith route reference'});
  for(const label of ['switch','back','forward','replace','open','close'])api.editor.completion({label,kind:'keyword',detail:'switch extension'});
  api.editor.panel({id:'routes-plus',title:'Routes+',location:'inspector',view:'routes'});
  api.debugger.panel({id:'navigation-flow',title:'Navigation Flow',view:'flow'});
  api.compiler.pass('navigation-intents',(ir)=>{const pages=new Set();const walkPages=n=>{if(n?.op==='page'){pages.add(n.route);if(n.head?.[2])pages.add(String(n.head[2]).replaceAll('\"',''))}for(const x of n?.body||[])walkPages(x)};for(const x of ir.body||[])walkPages(x);const intents=[];const walk=n=>{if(n?.op==='command'&&['switch','back','forward','reload','replace','open','close'].includes(n.command)){const target=String(n.args?.[0]||'').replaceAll('\"','');if(n.command!=='switch'||pages.has(target))intents.push({command:n.command,args:n.args||[]})}for(const x of n?.body||[])walk(x)};for(const x of ir.body||[])walk(x);ir.extensionData||={};ir.extensionData.navigation={intents};return ir},{phase:'ir'});
  api.runtime.capability('navigation.transitions',{supports:['fade','slide-left','slide-right','scale','none']});
  api.language.docs({symbol:'switch',summary:'Navigate between Swith pages without manual router plumbing.',example:'switch Dashboard animation fade'});
};

// v3200 extension lifecycle/diagnostic contract
exports.health=()=>({ok:true,name:'switch',version:'2.0.0',minimumSwith:'3200.0.0'});
exports.deactivate=async()=>{};
