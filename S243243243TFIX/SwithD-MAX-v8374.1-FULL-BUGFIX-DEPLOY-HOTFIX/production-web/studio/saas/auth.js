import {registerStudioModule,reportStudioError} from '../js/studio-registry.js';
registerStudioModule('saas/auth.js',{area:'saas',capabilities:['login','register','password-strength','redirect-safety','busy-state','inline-validation','password-visibility','auth-tabs']});
import {get,post} from './api.js';

const $=q=>document.querySelector(q);
const $$=q=>[...document.querySelectorAll(q)];
const login=$('#authLogin'),register=$('#authRegister'),error=$('#authError');
const safeNext=()=>{const raw=new URLSearchParams(location.search).get('next');if(!raw||!raw.startsWith('/')||raw.startsWith('//')||raw.includes('\\'))return '/app';try{const target=new URL(raw,location.origin);if(target.origin!==location.origin)return '/app';return `${target.pathname}${target.search}${target.hash}`||'/app'}catch{return '/app'}};

const setMode=mode=>{
  const isLogin=mode==='login';
  login.hidden=!isLogin;register.hidden=isLogin;
  $('#loginTab')?.setAttribute('aria-selected',String(isLogin));
  $('#registerTab')?.setAttribute('aria-selected',String(!isLogin));
  history.replaceState({},'',`${isLogin?'/login':'/register'}${location.search}`);
  if(error)error.hidden=true;
  document.title=`Swith — ${isLogin?'Sign in':'Create account'}`;
  requestAnimationFrame(()=>$(isLogin?'#loginEmail':'#registerName')?.focus());
};
if(location.pathname==='/register')setMode('register');
$$('[data-auth-mode]').forEach(btn=>btn.addEventListener('click',()=>setMode(btn.dataset.authMode)));

const errorText=e=>{
  if(e?.code==='ACCOUNT_EXISTS')return 'An account already exists for this email. Try signing in instead.';
  if(e?.code==='LOGIN_FAILED')return 'Incorrect email or password. Check your details and try again.';
  if(e?.code==='ACCOUNT_DISABLED')return 'This account is disabled. Contact your workspace administrator.';
  if(e?.code==='RATE_LIMIT'||e?.code==='ACCOUNT_TEMPORARILY_LOCKED')return 'Too many failed attempts. Sign-in is temporarily locked for this account or network.';
  if(e?.code==='SWITH_HTTP_TIMEOUT')return 'The local Swith service did not respond in time. Check that Studio is still running.';
  return e?.message||'Request failed. Please try again.';
};
const fail=e=>{
  reportStudioError(e,{screen:'auth'});
  if(!error)return;
  const p=error.querySelector('p');if(p)p.textContent=errorText(e);else error.textContent=errorText(e);
  error.hidden=false;error.focus?.();
};
const clearFieldErrors=form=>{
  form.querySelectorAll('.field-v8100').forEach(x=>x.classList.remove('invalid'));
  form.querySelectorAll('.field-error').forEach(x=>x.textContent='');
};
const fieldError=(form,name,message)=>{
  const input=form.elements[name];const wrap=input?.closest('.field-v8100');wrap?.classList.add('invalid');
  const el=form.querySelector(`[data-error-for="${CSS.escape(name)}"]`);if(el)el.textContent=message;
};
const validEmail=v=>/^\S+@\S+\.\S+$/.test(String(v||'').trim());
const validate=form=>{
  clearFieldErrors(form);let ok=true;const d=Object.fromEntries(new FormData(form));
  if(form.id==='loginForm'){
    if(!validEmail(d.email)){fieldError(form,'email','Enter a valid email address.');ok=false}
    if(!String(d.password||'')){fieldError(form,'password','Enter your password.');ok=false}
  }else{
    const n=String(d.name||'').trim(),pw=String(d.password||''),confirm=String(d.confirmPassword||'');
    if(n.length<2){fieldError(form,'name','Use at least 2 characters.');ok=false}
    if(!validEmail(d.email)){fieldError(form,'email','Enter a valid email address.');ok=false}
    if(pw.length<12){fieldError(form,'password','Use at least 12 characters.');ok=false}
    if(confirm!==pw){fieldError(form,'confirmPassword','Passwords do not match.');ok=false}
    if(!form.elements.terms?.checked){form.elements.terms?.focus();ok=false}
  }
  return {ok,data:d};
};
const submit=handler=>async e=>{
  e.preventDefault();if(error)error.hidden=true;const form=e.currentTarget;const {ok,data}=validate(form);if(!ok)return;
  const button=e.submitter||form.querySelector('[type=submit]');button.disabled=true;button.dataset.busy='true';form.setAttribute('aria-busy','true');
  try{await handler(data,form)}catch(err){fail(err)}finally{button.disabled=false;button.dataset.busy='false';form.removeAttribute('aria-busy')}
};
$('#loginForm')?.addEventListener('submit',submit(async(data,form)=>{await post('/__swith/saas/login',{email:String(data.email||'').trim(),password:data.password,remember:form.elements.remember?.checked!==false},{timeoutMs:12000});location.assign(safeNext())}));
$('#registerForm')?.addEventListener('submit',submit(async(data,form)=>{await post('/__swith/saas/register',{name:String(data.name||'').trim(),email:String(data.email||'').trim(),password:data.password},{timeoutMs:15000});form.reset();location.assign('/onboarding')}));

$$('[data-password-toggle]').forEach(btn=>btn.addEventListener('click',()=>{const input=$(btn.dataset.passwordToggle);if(!input)return;const show=input.type==='password';input.type=show?'text':'password';btn.textContent=show?'Hide':'Show';btn.setAttribute('aria-label',show?'Hide password':'Show password')}));
const password=$('#registerPassword'),meter=$('.password-meter'),strength=$('#passwordStrength');
const updateStrength=()=>{if(!password||!meter||!strength)return;const v=password.value;const score=[v.length>=12,v.length>=16,/[A-Z]/.test(v)&&/[a-z]/.test(v),/\d/.test(v),/[^\w\s]/.test(v)].filter(Boolean).length;meter.dataset.score=String(score);strength.textContent=!v?'Use 12+ characters':['Very weak','Weak','Fair','Good','Strong','Excellent'][score]};
password?.addEventListener('input',updateStrength);updateStrength();
$$('.field-v8100 input').forEach(input=>input.addEventListener('input',()=>{input.closest('.field-v8100')?.classList.remove('invalid');const e=input.closest('.field-v8100')?.querySelector('.field-error');if(e)e.textContent=''}));

get('/__swith/saas/bootstrap',{timeoutMs:5000}).then(b=>{if(b.authenticated)location.assign(safeNext())}).catch(()=>{});
