import {registerModule} from '../../core/module-registry.js';
import {atomicWriteText} from '../workspace-fs.js';
registerModule(import.meta.url,{id:'cli/commands/init.js',area:'cli',role:'init',version:'3200.0.0',capabilities:['templates','workspace-files','safe-create']});
import fs from 'node:fs';import path from 'node:path';
const TEMPLATES=Object.freeze({
 minimal:`app MySwithApp {\n  page "/" Home {\n    view {\n      heading "Hello from Swith"\n    }\n  }\n}\n`,
 saas:`app MySwithApp {\n  auth AppAuth { provider database login email + password sessions 30d }\n  database MainDB {\n    model User { id uuid primary auto email email unique index password hash createdAt datetime }\n    model Workspace { id uuid primary auto name string slug string unique ownerId uuid createdAt datetime }\n  }\n  page "/" Home { view { heading "My Swith SaaS" text "Production-ready starter" } }\n  page "/app" Dashboard { guard auth view { heading "Workspace" } }\n}\n`
});

const WORKSPACE_TEMPLATES=Object.freeze({
 minimal:Object.freeze({
  'app.swith':'app MySwithApp {\n  meta { architecture multi-file }\n}\n',
  'pages/home.swith':'page "/" Home {\n  view {\n    heading "Hello from Swith"\n    text "This page lives in pages/home.swith"\n  }\n}\n'
 }),
 saas:Object.freeze({
  'app.swith':'app MySwithApp {\n  meta { architecture multi-file }\n}\n',
  'auth/auth.swith':'auth AppAuth { provider database login email + password sessions 30d }\n',
  'data/models.swith':'database MainDB {\n  model User { id uuid primary auto email email unique index password hash createdAt datetime }\n  model Workspace { id uuid primary auto name string slug string unique ownerId uuid createdAt datetime }\n}\n',
  'pages/home.swith':'page "/" Home { view { heading "My Swith SaaS" text "Production-ready multi-file starter" } }\n',
  'pages/dashboard.swith':'page "/app" Dashboard { guard auth view { heading "Workspace" } }\n'
 })
});
export function init(subject=null,opts={}){const root=path.resolve(opts.project||process.cwd()),explicitFile=Boolean(subject&&/\.(swith|nova)$/i.test(subject)),file=path.join(root,explicitFile?subject:'app.swith'),template=String(opts.template||'saas').toLowerCase();if(!TEMPLATES[template])throw new Error(`Unknown template '${template}'. Available: ${Object.keys(TEMPLATES).join(', ')}`);fs.mkdirSync(root,{recursive:true});fs.mkdirSync(path.join(root,'.swith'),{recursive:true});if(explicitFile){if(fs.existsSync(file)&&!opts.force)throw new Error(`SWITH1010 ${file} already exists. Use --force to replace it.`);fs.mkdirSync(path.dirname(file),{recursive:true});atomicWriteText(file,TEMPLATES[template]);console.log(`Created ${file} using '${template}' template`)}else{const files=WORKSPACE_TEMPLATES[template];for(const [rel,body] of Object.entries(files)){const target=path.join(root,rel);if(fs.existsSync(target)&&!opts.force)throw new Error(`SWITH1010 ${target} already exists. Use --force to replace it.`)}for(const [rel,body] of Object.entries(files)){const target=path.join(root,rel);fs.mkdirSync(path.dirname(target),{recursive:true});atomicWriteText(target,body)}console.log(`Created multi-file Swith workspace (${Object.keys(files).length} source files)`)}const env=path.join(root,'.env.example');if(!fs.existsSync(env))atomicWriteText(env,'APP_ENV=development\nSWITH_MODE=LOCAL\nSWITH_ROOT_DOMAIN=searchpoint.pl\nSWITH_REQUIRE_AUTH=0\n');const ignore=path.join(root,'.gitignore');if(!fs.existsSync(ignore))atomicWriteText(ignore,'node_modules/\ndist/\n.swith/*.sqlite*\n.env\n');console.log('Swith compiles the whole workspace source graph, not one monolithic file.');console.log('Next: swith doctor && swith dev');return 0}
