export const testMeta=Object.freeze({id:'deploy-public-verification-v6000',area:'platform',version:'6000.0'});
import assert from 'node:assert/strict';
import http from 'node:http';
import {verifyPublicRuntime} from '../src/platform/test-deploy-service.js';

const listen=handler=>new Promise((resolve,reject)=>{const server=http.createServer(handler);server.once('error',reject);server.listen(0,'127.0.0.1',()=>resolve(server))});
const close=server=>new Promise(resolve=>server.close(()=>resolve()));

export async function testDeployPublicVerificationV6000(){
  const id='991';
  const server=await listen((req,res)=>{
    res.setHeader('x-swith-app-runtime','1');
    res.setHeader('x-swith-deployment-id',id);
    if(req.url==='/__swith/deploy/health'){
      res.setHeader('content-type','application/json');
      res.end(JSON.stringify({ok:true,mode:'app-only',runtime:'healthy',deploymentId:id,pageCount:1,appBytes:200}));
      return;
    }
    res.setHeader('content-type','text/html; charset=utf-8');
    res.end('<!doctype html><html><body><div id="sw-app"><section class="sw-page active">Live deployment</section></div></body></html>');
  });
  try{
    const {port}=server.address(),url=`http://127.0.0.1:${port}`;
    const good=await verifyPublicRuntime(url,{expectedDeploymentId:id,timeoutMs:1500});
    assert.equal(good.ok,true,'exact app-only deployment identity and usable #sw-app must verify');
    assert.equal(good.identityOk,true);
    assert.equal(good.hasAppRoot,true);
    const wrong=await verifyPublicRuntime(url,{expectedDeploymentId:'992',timeoutMs:1500});
    assert.equal(wrong.ok,false,'a different deployment must never be marked LIVE');
    assert.equal(wrong.identityOk,false);
  }finally{await close(server)}

  const blank=await listen((req,res)=>{
    res.setHeader('x-swith-app-runtime','1');res.setHeader('x-swith-deployment-id','5');
    if(req.url==='/__swith/deploy/health'){res.setHeader('content-type','application/json');res.end(JSON.stringify({ok:true,mode:'app-only',runtime:'healthy',deploymentId:'5'}));return}
    res.end('<!doctype html><html><body></body></html>');
  });
  try{
    const {port}=blank.address(),check=await verifyPublicRuntime(`http://127.0.0.1:${port}`,{expectedDeploymentId:'5',timeoutMs:1500});
    assert.equal(check.ok,false,'HTTP 200 without a usable application root must not become LIVE');
    assert.equal(check.hasAppRoot,false);
  }finally{await close(blank)}
}
