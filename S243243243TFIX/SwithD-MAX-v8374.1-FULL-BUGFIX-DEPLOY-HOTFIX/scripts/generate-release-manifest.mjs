import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DAILY_LANGUAGE_COUNT,DAILY_LANGUAGE_FAMILIES} from '../src/language/daily-library.js';
import {GENERAL_PURPOSE_LANGUAGE_COUNT,GENERAL_PURPOSE_LANGUAGE_FAMILIES,GENERAL_PURPOSE_CANONICAL_COUNT} from '../src/language/general-purpose-library.js';
import {APPLICATION_DAILY_COUNT,APPLICATION_DAILY_FAMILIES} from '../src/language/application-daily-pack.js';
import {languageStats} from '../src/language/catalog.js';
import {LANGUAGE_KERNEL_COUNT} from '../src/language/kernel.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const excludedFiles=new Set(['FULL_RELEASE_MANIFEST.json','FULL_RELEASE_MANIFEST.md']);
const excludedDirectories=new Set(['.git','.swith','node_modules']);
const textExtensions=new Set(['.bat','.cjs','.cmd','.conf','.css','.csv','.env','.example','.html','.ini','.js','.json','.jsx','.md','.mjs','.nova','.properties','.sh','.sql','.swith','.toml','.ts','.tsx','.txt','.xml','.yaml','.yml']);
const textNames=new Set(['Dockerfile','LICENSE','Makefile']);
function collect(directory,relative=''){
  const files=[];
  for(const entry of fs.readdirSync(directory,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
    const rel=relative?`${relative}/${entry.name}`:entry.name;
    if(entry.isDirectory()){if(!excludedDirectories.has(entry.name))files.push(...collect(path.join(directory,entry.name),rel));continue}
    if(entry.isFile()&&!excludedFiles.has(rel))files.push(rel);
  }
  return files;
}
function isText(relative,buffer){if(buffer.includes(0))return false;const base=path.basename(relative),extension=path.extname(relative).toLowerCase();return textNames.has(base)||textExtensions.has(extension)||base.startsWith('.env')}
const files=collect(root).map(relative=>{const buffer=fs.readFileSync(path.join(root,relative));return {path:relative,bytes:buffer.length,sha256:crypto.createHash('sha256').update(buffer).digest('hex'),textLines:isText(relative,buffer)?buffer.toString('utf8').split(/\r?\n/).length:0}});
const payloadBytes=files.reduce((sum,file)=>sum+file.bytes,0),textLinesApprox=files.reduce((sum,file)=>sum+file.textLines,0);
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const testSuites=fs.readdirSync(path.join(root,'tests')).filter(x=>x.endsWith('.test.js')).length;
const kernel=JSON.parse(fs.readFileSync(path.join(root,'src/capabilities/generated/manifest.json'),'utf8'));
const language=languageStats();const dailyFamilies=new Set([...DAILY_LANGUAGE_FAMILIES,...GENERAL_PURPOSE_LANGUAGE_FAMILIES,...APPLICATION_DAILY_FAMILIES]);
const release={
  release:`Swith 2.0 v${pkg.version.split('.')[0]} — Full Bugfix / Parity Hardened`,
  version:pkg.version,
  createdAt:new Date().toISOString(),
  architecture:{language:'small kernel + capabilities + daily/general-purpose/curated application libraries',corePrimitives:LANGUAGE_KERNEL_COUNT,capabilityFamilies:8,dailyLibraryEntries:language.dailyUse.entries,baseDailyEntries:DAILY_LANGUAGE_COUNT,generalPurposeEntries:GENERAL_PURPOSE_LANGUAGE_COUNT,generalPurposeCanonicalEntries:GENERAL_PURPOSE_CANONICAL_COUNT,curatedApplicationEntries:APPLICATION_DAILY_COUNT,curatedApplicationNewEntries:language.dailyUse.curatedApplicationNewEntries,curatedApplicationOverlap:language.dailyUse.curatedApplicationOverlap,dailyLibraryFamilies:dailyFamilies.size,compatibilityCatalogEntries:kernel.count,programModel:'unified graph with Code / Visual / Workflow projections'},
  qa:{command:'npm run qa',discoveredTestSuites:testSuites,note:'Pass/fail is intentionally not hardcoded into the generated manifest; run the release gate for current evidence.'},
  stabilityUpgrades:[
    'Canonical project filesystem confinement blocks traversal into reserved .swith metadata across editor and file operations',
    'Production control-plane reads and mutations share authentication, workspace/project access, CSRF and request-rate boundaries',
    'CSP nonce injection keeps Studio bootstrap and frozen Screen snapshots executable without enabling unsafe-inline scripts',
    'Production account recovery and verification responses do not expose one-time secret tokens',
    'Remember Me now changes both database session lifetime and browser cookie persistence',
    'Malformed cookies and malformed percent-encoded route segments fail safely without crashing request handling',
    'Structured production API errors suppress stack traces under APP_ENV=production as well as NODE_ENV=production',
    'User-controlled list/history limits are clamped to positive bounded values across SaaS, collaboration and integrations',
    'Whole-IDE v8270 hardening remains active across Explorer, Code, Screens, terminal, Problems, Debugger, Profiler, Database and responsive docks',
    'New-file and editor fail-visible protections from v8260 remain enforced',
    'Windows launcher recovery, strict compiler, runtime, package/module, type-system and DIST regressions remain covered by the unified release suite'
  ],

  fileCount:files.length,payloadBytes,textLinesApprox,files:files.map(({textLines,...file})=>file)
};
fs.writeFileSync(path.join(root,'FULL_RELEASE_MANIFEST.json'),`${JSON.stringify(release,null,2)}\n`);
const markdown=`# ${release.release}\n\n- Version: **${release.version}**\n- Test suites discovered: **${release.qa.discoveredTestSuites}**\n- Release gate: \`${release.qa.command}\`\n- Files: **${release.fileCount}**\n- Payload: **${release.payloadBytes.toLocaleString('en-US')} bytes**\n- Approx. text lines: **${release.textLinesApprox.toLocaleString('en-US')}**\n\n## Architecture\n\n- Language: **${release.architecture.language}**\n- Capability families: **${release.architecture.capabilityFamilies}**\n- Daily / General Purpose Library: **${release.architecture.dailyLibraryEntries} entries / ${release.architecture.dailyLibraryFamilies} families**
- General-purpose v7600 pack: **${release.architecture.generalPurposeEntries} entries / ${release.architecture.generalPurposeCanonicalEntries} canonical calls**
- Curated application v7700 pack: **${release.architecture.curatedApplicationEntries} supplied / ${release.architecture.curatedApplicationNewEntries} new exact names / ${release.architecture.curatedApplicationOverlap} promoted overlaps**
- Core primitives: **${release.architecture.corePrimitives}**\n- Compatibility catalog entries: **${release.architecture.compatibilityCatalogEntries.toLocaleString('en-US')}** (not a language-core KPI)\n- Program Model: **${release.architecture.programModel}**\n\n## Stability upgrades\n\n${release.stabilityUpgrades.map(item=>`- ${item}`).join('\n')}\n`;
fs.writeFileSync(path.join(root,'FULL_RELEASE_MANIFEST.md'),markdown);
console.log(`Release manifest: ${release.fileCount} files, ${release.payloadBytes} bytes, ${testSuites} test suites discovered`);
