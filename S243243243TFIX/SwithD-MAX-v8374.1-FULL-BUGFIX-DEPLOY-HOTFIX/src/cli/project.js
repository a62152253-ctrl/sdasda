import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/project.js',area:'cli',role:'project',version:'7300.0.0',capabilities:['safe-discovery','ignore-rules','project-stats','language-profile-workspaces']});
import fs from 'node:fs';
import path from 'node:path';
import {findProjectRoot} from '../extensions/paths.js';

const CANDIDATES=Object.freeze(['app.swith','main.swith','index.swith','app.nova','main.nova','examples/fullstack.swith','examples/extensions-demo.swith','examples/fullstack.nova']);
const DEFAULT_IGNORE=new Set(['node_modules','.git','.swith','dist','build','.idea','.vscode','.cache','coverage','vendor']);
const SOURCE_RE=/\.(swith|nova)$/i,PROJECT_FILE_RE=/\.(swith|nova|json|md|yaml|yml|toml|env|js|jsx|mjs|cjs|ts|tsx|css|html|htm|php|py|sql|xml|ini|sh|bash|bat|cmd|ps1|go|rs|rb|java|cs|vue|svelte)$/i;
const EXTERNAL_PRIMARY=Object.freeze({web:['index.html','app.js'],php:['public/index.php','index.php'],node:['server.mjs','index.mjs','index.js'],typescript:['src/index.ts','index.ts'],react:['src/App.jsx','src/main.jsx','src/App.tsx','src/main.tsx'],python:['app.py','main.py'],other:['README.md']});
function existsFile(p){try{return fs.statSync(p).isFile()}catch{return false}}
function existsDir(p){try{return fs.statSync(p).isDirectory()}catch{return false}}
function safeEntries(dir){try{return fs.readdirSync(dir,{withFileTypes:true})}catch{return []}}


function inferredLanguageProfile(root){
  const base=path.resolve(root),files=projectFiles(base,{limit:4000,maxDepth:16}).map(x=>x.toLowerCase()),has=re=>files.some(x=>re.test(x));
  if(has(/\.(swith|nova)$/))return 'swith';
  try{const pkg=JSON.parse(fs.readFileSync(path.join(base,'package.json'),'utf8')),deps={...(pkg.dependencies||{}),...(pkg.devDependencies||{})};if(deps.react||deps['react-dom'])return 'react'}catch{}
  if(has(/\.(jsx|tsx)$/))return 'react';
  if(has(/\.php$/))return 'php';
  if(has(/\.py$/))return 'python';
  if(has(/\.ts$/))return 'typescript';
  if(has(/(^|\/)index\.html?$/)||has(/\.html?$/))return 'web';
  if(has(/(^|\/)(server|index)\.(mjs|cjs|js)$/)||files.includes('package.json'))return 'node';
  return 'other';
}
export function workspaceMetadata(root){
  const base=path.resolve(root),file=path.join(base,'.swith','workspace.json');
  try{const value=JSON.parse(fs.readFileSync(file,'utf8')),languageProfile=String(value.languageProfile||'swith').toLowerCase();return {languageProfile,intelligence:String(value.intelligence||value.intelligenceTier||(languageProfile!=='swith'?'compatibility':'full')),primaryFile:value.primaryFile?String(value.primaryFile).replaceAll('\\','/'):null,configured:true,needsLanguageChoice:false,...value}}
  catch{const languageProfile=inferredLanguageProfile(base);return {languageProfile,intelligence:languageProfile==='swith'?'full':'compatibility',primaryFile:null,configured:false,needsLanguageChoice:true,inferred:true}}
}
function externalPrimary(root,meta=workspaceMetadata(root)){
  const configured=meta.primaryFile&&path.join(root,meta.primaryFile);if(configured&&existsFile(configured))return configured;
  for(const rel of EXTERNAL_PRIMARY[meta.languageProfile]||EXTERNAL_PRIMARY.other){const p=path.join(root,rel);if(existsFile(p))return p}
  const files=projectFiles(root,{limit:5000,maxDepth:24});for(const rel of files){const p=path.join(root,rel);if(existsFile(p)&&!SOURCE_RE.test(p))return p}return null;
}

export function resolveProjectRoot(input=null,opts={}){
  const explicit=opts.project||input;if(explicit){const p=path.resolve(String(explicit));if(fs.existsSync(p))return findProjectRoot(p);if(opts.project)throw new Error(`SWITH1000 Project path not found: ${p}`)}
  return findProjectRoot(process.cwd());
}

export function resolveSourceFile(input=null,opts={}){
  if(input){const p=path.resolve(String(input));if(!fs.existsSync(p))throw new Error(`SWITH1001 Source file not found: ${p}`);if(existsDir(p)){const root=resolveProjectRoot(p,opts),meta=workspaceMetadata(root);if(meta.languageProfile!=='swith'){const primary=externalPrimary(root,meta);if(primary)return primary}for(const rel of CANDIDATES){const candidate=path.join(root,rel);if(existsFile(candidate))return candidate}const discovered=discoverSourceFiles(root,{limit:30,maxDepth:4});if(discovered.length)return discovered[0].absolute;throw new Error(`SWITH1003 No editable source found in ${root}`)}const root=resolveProjectRoot(p,opts),meta=workspaceMetadata(root);if(meta.languageProfile!=='swith')return p;if(!SOURCE_RE.test(p))throw new Error(`SWITH1004 Expected .swith or .nova source: ${p}`);return p}
  const root=resolveProjectRoot(null,opts),meta=workspaceMetadata(root);if(meta.languageProfile!=='swith'){const primary=externalPrimary(root,meta);if(primary)return primary;throw new Error(`SWITH1005 Compatibility workspace '${meta.languageProfile}' has no editable primary file in ${root}`)}for(const rel of CANDIDATES){const p=path.join(root,rel);if(existsFile(p))return p}
  const discovered=discoverSourceFiles(root,{limit:30,maxDepth:4});if(discovered.length)return discovered[0].absolute;
  throw new Error(`SWITH1003 No .swith/.nova source found in ${root}. Create one or more .swith files or run: swith init`);
}

export function discoverSourceFiles(root,{limit=200,maxDepth=6,ignore=DEFAULT_IGNORE}={}){
  const base=path.resolve(root),out=[];
  const visit=(dir,depth)=>{if(depth>maxDepth||out.length>=limit)return;for(const e of safeEntries(dir)){
    if(ignore.has(e.name)||e.isSymbolicLink())continue;const absolute=path.join(dir,e.name),relative=path.relative(base,absolute).replaceAll('\\','/');
    if(e.isDirectory())visit(absolute,depth+1);else if(SOURCE_RE.test(e.name)){let stat;try{stat=fs.statSync(absolute)}catch{continue}out.push({absolute,relative,bytes:stat.size,mtimeMs:stat.mtimeMs});}
    if(out.length>=limit)return;
  }};visit(base,0);return out.sort((a,b)=>a.relative.localeCompare(b.relative));
}

export function projectFiles(root,{limit=1200,maxDepth=8,includeHidden=false}={}){
  const base=path.resolve(root),out=[];
  const visit=(dir,depth)=>{if(depth>maxDepth||out.length>=limit)return;for(const e of safeEntries(dir)){
    if(DEFAULT_IGNORE.has(e.name)||e.isSymbolicLink()||(!includeHidden&&e.name.startsWith('.')&&e.name!=='.env.example'))continue;const p=path.join(dir,e.name),rel=path.relative(base,p).replaceAll('\\','/');
    if(e.isDirectory())visit(p,depth+1);else if(PROJECT_FILE_RE.test(e.name))out.push(rel);if(out.length>=limit)return;
  }};visit(base,0);return out.sort();
}

export function projectStats(root){
  const base=path.resolve(root),files=projectFiles(base,{limit:50_000,maxDepth:20,includeHidden:true});let bytes=0,sourceFiles=0;
  for(const rel of files){try{const s=fs.statSync(path.join(base,rel));bytes+=s.size;if(SOURCE_RE.test(rel))sourceFiles++}catch{}}
  let primary=null;try{primary=resolveSourceFile(null,{project:base})}catch{}return Object.freeze({root:base,files:files.length,sourceFiles,bytes,primary,workspace:workspaceMetadata(base)});
}
