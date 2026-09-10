const form=document.querySelector('#adminLoginForm');
const error=document.querySelector('#adminError');
const username=document.querySelector('#adminUsername');
const password=document.querySelector('#adminPassword');
const params=new URLSearchParams(location.search);
const next=params.get('next');
const safeNext=next&&next.startsWith('/')&&!next.startsWith('//')&&!next.includes('\\')?next:'/admin';

form?.addEventListener('submit',async event=>{
  event.preventDefault();
  error.hidden=true;
  const login=username.value.trim().toLowerCase();
  if(login!=='admin'||!password.value){
    error.textContent='Use the admin login and enter the password.';
    error.hidden=false;
    return;
  }
  const button=form.querySelector('button[type="submit"]');
  button.disabled=true;
  try{
    const response=await fetch('/__swith/saas/login',{method:'POST',credentials:'same-origin',headers:{'accept':'application/json','content-type':'application/json'},body:JSON.stringify({email:'admin',password:password.value,remember:true,admin:true})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.message||'Admin login failed.');
    location.assign(safeNext);
  }catch(exception){
    error.textContent=exception.message||'Admin login failed.';
    error.hidden=false;
  }finally{
    button.disabled=false;
  }
});
