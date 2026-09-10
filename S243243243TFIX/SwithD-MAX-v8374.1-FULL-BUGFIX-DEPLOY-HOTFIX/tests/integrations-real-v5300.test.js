export const testMeta=Object.freeze({id:'integrations-real-v5300',area:'integrations',version:'5300.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import assert from 'node:assert/strict';
import {ControlDatabase} from '../src/platform/control-db.js';
import {SaasService} from '../src/platform/saas-service.js';
import {IntegrationService} from '../src/platform/integrations/service.js';

const listen=server=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve(server.address().port))});
const close=server=>new Promise(resolve=>server.close(()=>resolve()));
export async function testIntegrationsRealV5300(){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'swith-integrations-')),received=[];
  const httpServer=http.createServer(async(req,res)=>{let raw='';for await(const c of req)raw+=c;received.push({url:req.url,method:req.method,headers:req.headers,raw});if(req.url==='/health'){res.setHeader('content-type','application/json');res.end(JSON.stringify({status:'ok',service:'fixture'}));return}if(req.url==='/v1/traces'){res.setHeader('content-type','application/json');res.end('{}');return}res.end('accepted')});
  const smtpServer=net.createServer(socket=>{socket.write('220 smtp.test ESMTP\r\n');let buf='';socket.on('data',d=>{buf+=d.toString();for(;;){const i=buf.indexOf('\r\n');if(i<0)break;const line=buf.slice(0,i);buf=buf.slice(i+2);if(/^EHLO /i.test(line))socket.write('250-smtp.test\r\n250 SIZE 1000000\r\n');else if(/^QUIT/i.test(line)){socket.write('221 bye\r\n');socket.end()}else socket.write('250 ok\r\n')}})});
  let control;
  try{
    const hp=await listen(httpServer),sp=await listen(smtpServer);fs.writeFileSync(path.join(root,'app.swith'),'app Test { page "/" Home { text "ok" } }');
    control=new ControlDatabase(root);const saas=new SaasService(control),auth=saas.register({email:'owner@example.com',password:'this-is-a-real-password',name:'Owner'}),session=saas.session(auth.session.token),svc=new IntegrationService(control,saas);
    const custom=await svc.connect(session,'custom',{name:'Local API',baseUrl:`http://127.0.0.1:${hp}`,healthPath:'/health',allowPrivate:true,token:'secret-token'});assert.equal(custom.status,'connected');assert.equal(custom.config.verified.sample.status,'ok');
    const customRun=await svc.execute(session,custom.id,'request',{path:'/health'});assert.equal(customRun.ok,true);assert.equal(customRun.result.data.status,'ok');
    const webhook=await svc.connect(session,'webhook',{name:'Events',url:`http://127.0.0.1:${hp}/hooks`,allowPrivate:true,signingSecret:'super-secret-signing'});assert.equal(webhook.status,'connected');assert.ok(received.some(x=>x.url==='/hooks'&&x.headers['x-swith-signature']?.startsWith('sha256=')));
    const otel=await svc.connect(session,'opentelemetry',{name:'OTLP',endpoint:`http://127.0.0.1:${hp}`,allowPrivate:true,serviceName:'swith-test'});assert.equal(otel.status,'connected');assert.ok(received.some(x=>x.url==='/v1/traces'&&x.raw.includes('swith.integration.verify')));
    const smtp=await svc.connect(session,'smtp',{name:'SMTP',host:'127.0.0.1',port:sp,secure:false,starttls:false});assert.equal(smtp.status,'connected');assert.equal(smtp.config.verified.host,'127.0.0.1');
    const t=new Date().toISOString(),gid=Number(control.db.prepare("INSERT INTO integrations(workspace_id,provider,name,status,config_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?)").run(session.workspace_id,'github','GitHub Fixture','connected','{\"owner\":\"acme\",\"repo\":\"demo\"}',t,t).lastInsertRowid);svc.saveSecrets(gid,'github',{token:'not-used-in-inbound',webhookSecret:'github-hook-secret'});const raw=JSON.stringify({ref:'refs/heads/main',repository:{full_name:'acme/demo'}}),sig='sha256='+await import('node:crypto').then(m=>m.default.createHmac('sha256','github-hook-secret').update(raw).digest('hex'));const inbound=svc.receiveGitHubWebhook(gid,{'x-hub-signature-256':sig,'x-github-event':'push','x-github-delivery':'delivery-1'},raw);assert.equal(inbound.event,'push');assert.equal(svc.inboundHistory(session,gid).length,1);assert.throws(()=>svc.receiveGitHubWebhook(gid,{'x-hub-signature-256':'sha256=bad','x-github-event':'push'},raw),e=>e.code==='GITHUB_WEBHOOK_SIGNATURE_INVALID');
    const secrets=control.db.prepare('SELECT ciphertext FROM integration_secrets').all().map(x=>x.ciphertext).join(' ');assert.ok(!secrets.includes('secret-token'));assert.ok(!secrets.includes('super-secret-signing'));
    const rows=svc.list(session);assert.equal(rows.length,5);assert.ok(rows.every(x=>x.status==='connected'));assert.ok(svc.history(session,custom.id).length>=2);
    await assert.rejects(()=>svc.connect(session,'custom',{name:'Blocked',baseUrl:`http://127.0.0.1:${hp}`,healthPath:'/health'}),e=>e.code==='INTEGRATION_PRIVATE_URL');
    const failed=control.db.prepare("SELECT status FROM integrations WHERE name='Blocked'").get();assert.equal(failed.status,'error','failed live verification must never be shown as connected');
  }finally{try{control?.close()}catch{}await close(httpServer).catch(()=>{});await close(smtpServer).catch(()=>{});fs.rmSync(root,{recursive:true,force:true})}
}
