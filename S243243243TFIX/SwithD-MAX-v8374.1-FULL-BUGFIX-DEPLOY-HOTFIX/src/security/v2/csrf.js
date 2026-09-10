import crypto from 'node:crypto';
const b64=b=>Buffer.from(b).toString('base64url');
export function createCsrfToken({bytes=32}={}){return b64(crypto.randomBytes(Math.max(16,Math.min(128,Number(bytes)||32))))}
export function verifyCsrfToken(expected,actual){const a=Buffer.from(String(expected||'')),b=Buffer.from(String(actual||''));return a.length===b.length&&a.length>=16&&crypto.timingSafeEqual(a,b)}
export function csrfPair(){const token=createCsrfToken();return Object.freeze({token,cookie:{name:'swith_csrf',value:token,sameSite:'strict',secure:true,httpOnly:false}})}
