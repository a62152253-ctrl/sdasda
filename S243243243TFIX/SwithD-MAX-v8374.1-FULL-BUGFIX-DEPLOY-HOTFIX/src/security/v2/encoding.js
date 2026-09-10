const HTML={"&":'&amp;',"<":'&lt;',">":'&gt;',"\"":'&quot;',"'":'&#39;'};
export const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>HTML[c]);
export const stripControls=value=>String(value??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'');
export function safeHeaderValue(value){const out=stripControls(value).replace(/[\r\n]+/g,' ').trim();if(out.length>8192)throw new RangeError('Header value too long');return out}
export function redactSecrets(value,{keys=/pass(word)?|token|secret|authorization|cookie|api[-_]?key/i,replacement='[REDACTED]'}={}){const seen=new WeakSet();const visit=v=>{if(!v||typeof v!=='object')return v;if(seen.has(v))return '[Circular]';seen.add(v);if(Array.isArray(v))return v.map(visit);const out={};for(const [k,x] of Object.entries(v))out[k]=keys.test(k)?replacement:visit(x);return out};return visit(value)}
