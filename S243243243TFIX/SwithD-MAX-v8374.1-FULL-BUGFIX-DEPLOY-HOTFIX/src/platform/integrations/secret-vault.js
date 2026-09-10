import {registerModule} from '../../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/integrations/secret-vault.js',area:'platform',role:'integration-secret-vault',version:'5300.0.0'});
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const KEY_BYTES=32;
const b64=b=>Buffer.from(b).toString('base64url');
const unb64=s=>Buffer.from(String(s||''),'base64url');
function normalizeEnvKey(raw){
  if(!raw)return null;
  const s=String(raw).trim();
  if(/^[a-f0-9]{64}$/i.test(s))return Buffer.from(s,'hex');
  try{const b=unb64(s);if(b.length===KEY_BYTES)return b}catch{}
  return crypto.createHash('sha256').update(s).digest();
}
export class IntegrationSecretVault{
  constructor(projectRoot,{production=process.env.SWITH_REQUIRE_AUTH==='1'}={}){
    this.projectRoot=path.resolve(projectRoot);this.dir=path.join(this.projectRoot,'.swith');fs.mkdirSync(this.dir,{recursive:true});this.keyFile=path.join(this.dir,'integration-master.key');this.production=production;this.key=null;
  }
  loadKey(){
    const env=normalizeEnvKey(process.env.SWITH_INTEGRATION_MASTER_KEY);if(env)return env;
    if(fs.existsSync(this.keyFile)){const key=normalizeEnvKey(fs.readFileSync(this.keyFile,'utf8'));if(key)return key}
    if(this.production&&process.env.SWITH_ALLOW_LOCAL_SECRET_KEY!=='1'){
      const e=new Error('SWITH_INTEGRATION_MASTER_KEY is required before storing integration secrets in production');e.code='INTEGRATION_MASTER_KEY_REQUIRED';e.status=503;throw e;
    }
    const key=crypto.randomBytes(KEY_BYTES);fs.writeFileSync(this.keyFile,b64(key)+'\n',{mode:0o600});try{fs.chmodSync(this.keyFile,0o600)}catch{}return key;
  }
  ensureKey(){return this.key||(this.key=this.loadKey())}
  encrypt(value,aad='swith-integration'){
    const key=this.ensureKey(),iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from(String(aad)));const plain=Buffer.from(JSON.stringify(value??{}));const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);return {alg:'A256GCM',iv:b64(iv),tag:b64(cipher.getAuthTag()),ciphertext:b64(encrypted)};
  }
  decrypt(record,aad='swith-integration'){
    if(!record?.ciphertext)return {};
    const decipher=crypto.createDecipheriv('aes-256-gcm',this.ensureKey(),unb64(record.iv));decipher.setAAD(Buffer.from(String(aad)));decipher.setAuthTag(unb64(record.tag));const plain=Buffer.concat([decipher.update(unb64(record.ciphertext)),decipher.final()]);return JSON.parse(plain.toString('utf8'));
  }
}
