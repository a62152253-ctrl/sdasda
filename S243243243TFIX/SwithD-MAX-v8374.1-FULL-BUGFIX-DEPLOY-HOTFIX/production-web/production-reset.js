(()=>{
  const VERSION='8374';
  const syncVersionUi=()=>{
    document.querySelectorAll('[data-swith-version]').forEach((node)=>{node.dataset.swithVersion='8374.0'});
    if(document.title) document.title=document.title.replace(/v\d+(?:\.\d+)?/gi,'v8374');
    document.querySelectorAll('.hero-pill').forEach((node)=>{node.textContent=node.textContent.replace(/v\d+(?:\.\d+)?/gi,'v8374')});
    document.querySelectorAll('.onboarding-page .eyebrow').forEach((node)=>{node.textContent=node.textContent.replace(/v\d+(?:\.\d+)?/gi,'v8374')});
    const statusVersion=document.querySelector('#statusVersion');
    if(statusVersion) statusVersion.textContent='Swith 2.0 · v8374';
    document.querySelectorAll('[data-view="usage"] .eyebrow').forEach((node)=>{node.textContent='USAGE & PLANS'});
    document.querySelectorAll('[data-view="usage"] .page-head p').forEach((node)=>{node.textContent='Plan limits and resource usage. Billing provider integration is not enabled in this deployment.'});
    document.querySelectorAll('.auth-head-v8100 p').forEach((node)=>{node.textContent='Request a reset token for your account. Email delivery is not configured in this deployment, so the token is shown here.'});
    if(document.body.classList.contains('saas-app')){
      const primary=document.querySelector('#primaryNav');
      if(primary) primary.innerHTML='<a href="/app" data-route="dashboard">Home</a><a href="/projects" data-route="projects">Create</a><a href="/search" data-route="search">Understand</a><a href="/pipelines" data-route="pipelines">Ship</a><a href="/tutorial" data-route="tutorial">Knowledge</a>';
      const secondary=document.querySelector('#secondaryNav');
      if(secondary) secondary.innerHTML='<a href="/repositories" data-route="repositories">Repository Hub</a><a href="/issues" data-route="issues">Work</a><a href="/organizations" data-route="organizations">People</a><a href="/integrations" data-route="integrations">Connections</a><a href="/settings" data-route="settings">Settings</a>';
      const command=document.querySelector('#commandButton b');
      if(command) command.textContent='Ask Swith or find anything';
    }
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',syncVersionUi,{once:true}); else syncVersionUi();
  try{
    const key='swith.production.version';
    if(localStorage.getItem(key)!==VERSION){
      localStorage.setItem(key,VERSION);
      if('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});
      if('caches' in window) caches.keys().then(keys=>Promise.all(keys.map(k=>caches.delete(k)))).catch(()=>{});
    }
  }catch{}
})();
