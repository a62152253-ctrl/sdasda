import assert from 'node:assert/strict';
import fs from 'node:fs';

export default async function testFrontendAuthV8100(){
  const auth=fs.readFileSync('studio/auth.html','utf8');
  const authJs=fs.readFileSync('studio/saas/auth.js','utf8');
  const css=fs.readFileSync('studio/css/v8100-product.css','utf8');
  const pages=['studio/index.html','studio/auth.html','studio/app.html','studio/onboarding.html','studio/ide.html','studio/ide-v2.html'];
  for(const page of pages)assert.match(fs.readFileSync(page,'utf8'),/\/css\/v8100-product\.css/,`${page} must use v8100 product styles`);
  assert.match(auth,/id="loginTab"/);assert.match(auth,/id="registerTab"/);assert.match(auth,/name="confirmPassword"/);assert.match(auth,/data-password-toggle/);assert.match(auth,/password-meter/);
  assert.match(authJs,/ACCOUNT_EXISTS/);assert.match(authJs,/LOGIN_FAILED/);assert.match(authJs,/confirmPassword/);assert.match(authJs,/safeNext/);
  assert.match(css,/\.auth-shell-v8100/);assert.match(css,/html\[data-theme="light"\]/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/\.visual-canvas/);assert.match(css,/\.workflow-canvas/);
  const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));assert.match(pkg.version,/^(?:8(?:2[89][0-9]|3[0-9]{2}))\.0\.0$/);
}
