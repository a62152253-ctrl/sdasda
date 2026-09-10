import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';

const root=process.cwd();
const web=path.join(root,'production-web');
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
assert.equal(pkg.version,'8374.0.0');
assert.equal(pkg.name,'swith-v8374-full-bugfix-parity-hardened');

const required=['index.php','route.php','_swith_bootstrap.php','swith-api.php','health.php','php-bridge.js','production-reset.js','style.css','app.js','robots.txt'];
for(const f of required)assert.ok(fs.existsSync(path.join(web,f)),`missing production file ${f}`);
assert.ok(!fs.existsSync(path.join(web,'.htaccess')),'production root must not depend on .htaccess');
assert.ok(!fs.existsSync(path.join(web,'storage')),'persistent SQLite/session data must not live in public webroot');

const bridge=fs.readFileSync(path.join(web,'php-bridge.js'),'utf8');
assert.match(bridge,/swith-api\.php\?route=/);
assert.match(bridge,/pathname\.startsWith\('\/__swith\/'\)/);

const bootstrap=fs.readFileSync(path.join(web,'_swith_bootstrap.php'),'utf8');
const api=fs.readFileSync(path.join(web,'swith-api.php'),'utf8');
const health=fs.readFileSync(path.join(web,'health.php'),'utf8');
const remote=fs.readFileSync(path.join(root,'REMOTE-DEPLOY-v8374.sh'),'utf8');
const deploy=fs.readFileSync(path.join(root,'DEPLOY-v8374.ps1'),'utf8');
const run=fs.readFileSync(path.join(root,'RUN-ME-v8374.cmd'),'utf8');

assert.match(bootstrap,/const SWITH_RELEASE = '8374'/);
assert.match(bootstrap,/swith_load_env\(\)/);
assert.match(bootstrap,/function_exists\('mb_strlen'\)/);
assert.match(bootstrap,/JSON_THROW_ON_ERROR/,'malformed JSON must fail closed');
assert.match(bootstrap,/function swith_clean_path/);
assert.match(bootstrap,/Account disabled|disabled_at/);
assert.match(bootstrap,/dirname\(__DIR__, 2\).*route\.php/,'dynamic project route must include root route.php');
assert.match(api,/php83-sqlite-v8374/);
assert.match(api,/NOT_IMPLEMENTED/);
assert.match(api,/runtimeMode'\s*=>\s*'php-shared-hosting'/);
assert.match(bootstrap,/INVALID_JSON/,'malformed JSON must return a stable INVALID_JSON code');
assert.match(api,/CSRF token invalid/);
assert.match(api,/ACCOUNT_DISABLED|disabled_at/);
assert.doesNotMatch(api,/not_implemented\([^)]*\).*ok\s*=>\s*true/s,'unsupported mutations must not emit fake success');
assert.match(health,/SWITH_RELEASE/);
assert.match(health,/php83-sqlite-v8374/);
assert.match(health,/PRAGMA quick_check/);

// Deployment invariants from the real home.pl failures.
for(const text of [remote,deploy]){
  assert.doesNotMatch(text,/\/usr\/bin\/nohup|127\.0\.0\.1:4173|node\s+src\/cli/);
  assert.doesNotMatch(text,/curl\s+-k|curl[^\n]*\s-k(?:\s|$)/,'TLS verification must not be disabled');
  assert.doesNotMatch(text,/-pw\s|SSH_PASSWORD\s*=|password\s*=\s*["'][^"']+["']/i,'no SSH password may be embedded');
}
assert.match(remote,/A="\$H\/public_html\/searchpoint"/);
assert.match(remote,/F="\$H\/public_html"/);
assert.match(remote,/SHARED_ROOT_DETECTED/);
assert.match(remote,/MAPPING_REQUIRED/);
assert.match(remote,/SWITH_PUBLIC_STATUS=ONLINE/);
assert.match(remote,/ROLLBACK_ROOT_OK/);
assert.match(remote,/ROLLBACK_DB_OK/);
assert.match(remote,/DB_BACKUP=/);
assert.match(remote,/PAYLOAD_SHA256=/);
assert.match(remote,/Stage \+ lint complete production payload|Stage \+ lint/);
assert.match(remote,/refusing destructive replace of unapproved root/);
assert.match(remote,/PARENT_HTACCESS_RESTORED/);
assert.doesNotMatch(remote,/find\s+"?\$H"?\s+-type/,'document-root discovery must remain bounded');
assert.match(deploy,/Get-FileHash/);
assert.match(deploy,/swith_homepl_ed25519/);
assert.match(deploy,/BatchMode=yes/);
assert.match(deploy,/advisory only/);
assert.match(run,/DEPLOY-v8374\.ps1/);

// Explorer internals must be hidden by default, including upgrades from old localStorage.
for(const f of [path.join(web,'js','main.js'),path.join(root,'studio','js','main.js')]){
  const js=fs.readFileSync(f,'utf8');
  assert.match(js,/INTERNALS_DEFAULT_MIGRATION='swith\.studio\.internalsDefault\.v8374'/);
  assert.match(js,/localStorage\.setItem\('swith\.studio\.showInternals','0'\)/);
  assert.match(js,/\/\^tests\\\//,'tests directory must be hidden by the internal-file filter');
  assert.match(js,/RELEASE_NOTES_/);
}

const routeDirs=['login','register','app','projects','repositories','issues','change-requests','pipelines','packages','organizations','profile','search','tutorial','dist','monitoring','team','usage','integrations','activity','settings','notifications','account','onboarding','ide','account-recovery','docs'];
for(const d of routeDirs)assert.ok(fs.existsSync(path.join(web,d,'index.php')),`missing route shim ${d}`);

// Syntax gate every production PHP and JS file, not just root files.
const walk=(dir,pred)=>{const out=[];for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())out.push(...walk(p,pred));else if(pred(p))out.push(p)}return out};
for(const f of walk(web,p=>p.endsWith('.php')))execFileSync('php',['-l',f],{stdio:'pipe'});
for(const f of walk(web,p=>p.endsWith('.js')||p.endsWith('.mjs')))execFileSync(process.execPath,['--check',f],{stdio:'pipe'});
execFileSync('sh',['-n',path.join(root,'REMOTE-DEPLOY-v8374.sh')],{stdio:'pipe'});

// Absolute local asset references in shipped HTML must resolve.
for(const f of walk(web,p=>p.endsWith('.html'))){
  const html=fs.readFileSync(f,'utf8');
  for(const m of html.matchAll(/(?:href|src)=["'](\/[^"'#?]+)/g)){
    const rel=m[1].slice(1);
    assert.ok(fs.existsSync(path.join(web,rel)),`${path.relative(web,f)} references missing ${m[1]}`);
  }
}

// Final one-click artifacts are mandatory for a release build.
const payload=path.join(root,'production-php-v8374.tar.gz');
const bundle=path.join(root,'SWITH-v8374-server-bundle.tar.gz');
const payloadShaFile=path.join(root,'PAYLOAD.sha256');
const bundleShaFile=path.join(root,'SWITH-v8374-server-bundle.sha256');
for(const f of [payload,bundle,payloadShaFile,bundleShaFile])assert.ok(fs.existsSync(f),`missing release artifact ${path.basename(f)}`);
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
assert.equal(fs.readFileSync(payloadShaFile,'utf8').trim().toLowerCase(),sha(payload));
assert.equal(fs.readFileSync(bundleShaFile,'utf8').trim().toLowerCase(),sha(bundle));
const bundleList=execFileSync('tar',['-tzf',bundle],{encoding:'utf8'}).trim().split(/\r?\n/);
for(const entry of ['production-php-v8374.tar.gz','REMOTE-DEPLOY-v8374.sh','PAYLOAD.sha256'])assert.ok(bundleList.includes(entry),`server bundle missing ${entry}`);

console.log('PASS production-web-v8374');
