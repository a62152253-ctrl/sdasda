export const testMeta=Object.freeze({id:'test-deploy-lifecycle-v5600',area:'platform',version:'5600.0'});
import assert from 'node:assert/strict';
import {validateTestSubdomain} from '../src/platform/test-deploy-service.js';

export function testTestDeployLifecycleV5600(){
  assert.equal(validateTestSubdomain('222'),'222');
  assert.equal(validateTestSubdomain('My-Test'),'my-test');
  assert.equal(validateTestSubdomain(null,{fallback:'project-42'}),'project-42');
  for(const value of ['', '-bad', 'bad-', 'bad name', 'x'.repeat(49)])assert.throws(()=>validateTestSubdomain(value),error=>error.code==='SWITH_SUBDOMAIN_INVALID');
  for(const value of ['www','api','preview','deploy'])assert.throws(()=>validateTestSubdomain(value),error=>error.code==='SWITH_SUBDOMAIN_RESERVED');
}
