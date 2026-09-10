import crypto from 'node:crypto';
const ignored=new Set(['id','span','semantic','resolution','source']);
export function structuralHash(value,{algorithm='sha256'}={}){const seen=new WeakSet();const normalize=v=>{if(v===null||typeof v!=='object')return v;if(seen.has(v))return '[Circular]';seen.add(v);if(Array.isArray(v))return v.map(normalize);const out={};for(const k of Object.keys(v).sort()){if(!ignored.has(k))out[k]=normalize(v[k])}return out};return crypto.createHash(algorithm).update(JSON.stringify(normalize(value))).digest('hex')}
export function nodeFingerprint(node){return `${node?.kind||'Unknown'}:${structuralHash(node).slice(0,20)}`}
