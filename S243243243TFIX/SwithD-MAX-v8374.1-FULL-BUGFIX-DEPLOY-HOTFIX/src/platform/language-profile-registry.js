import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/language-profile-registry.js',area:'platform',role:'language-profile-registry',version:'7300.0.0',capabilities:['language-choice','compatibility-mode','feature-disclosure','external-scaffolds']});

const full=['editor','terminal','git','search','files','run','dist','typed-ast','semantic-kernel','diagnostics','screens','exact-target','trace','semantic-refactor','auto-docs','program-graph','impact-analysis'];
const compatible=['editor','terminal','git','search','files','run','workspace-history','source-control'];
const profile=(id,label,description,{kind='external',extensions=[],platform='web',files=[],capabilities=compatible,limitations=[]}={})=>Object.freeze({id,label,description,kind,extensions,platform,files,capabilities:Object.freeze(capabilities),limitations:Object.freeze(limitations),intelligence:kind==='swith'?'full':'compatibility'});
const limited=['Typed AST and Swith type inference','Semantic Kernel and effect graph','Screens auto-discovery and semantic states','Exact Target source binding','Trace Data / Trace Effect','Semantic refactors and impact analysis','Kernel-generated documentation','Swith-native DIST builder'];

export const LANGUAGE_PROFILES=Object.freeze([
 profile('swith','Swith','Native Swith workspace with the complete Project Intelligence Core.',{kind:'swith',extensions:['.swith','.nova'],platform:'fullstack',capabilities:full,files:['app.swith','pages/*.swith','data/*.swith','services/*.swith','tests/*.swith']}),
 profile('web','HTML + CSS + JavaScript','Classic browser project. Swith behaves as a compatible IDE instead of pretending it fully understands the program.',{extensions:['.html','.css','.js','.mjs'],platform:'web',files:['index.html','styles.css','app.js'],limitations:limited}),
 profile('php','PHP + HTML + CSS + JavaScript','Server-rendered PHP workspace with normal editor, files, search, Git and terminal support.',{extensions:['.php','.html','.css','.js'],platform:'fullstack',files:['public/index.php','public/styles.css','public/app.js'],limitations:limited}),
 profile('node','Node.js','JavaScript server workspace using Node.js.',{extensions:['.js','.mjs','.cjs','.json'],platform:'backend',files:['server.mjs','package.json'],limitations:limited}),
 profile('typescript','TypeScript','TypeScript workspace. Swith can edit and run the project, but does not substitute for the TypeScript compiler.',{extensions:['.ts','.tsx','.json'],platform:'fullstack',files:['src/index.ts','tsconfig.json','package.json'],limitations:limited}),
 profile('react','React','React workspace in compatibility mode.',{extensions:['.jsx','.tsx','.js','.ts','.css','.json'],platform:'web',files:['src/App.jsx','src/main.jsx','src/styles.css','package.json'],limitations:limited}),
 profile('python','Python','Python workspace in compatibility mode.',{extensions:['.py','.toml','.txt'],platform:'backend',files:['app.py','README.md'],limitations:limited}),
 profile('other','Other / existing stack','Open a normal folder as a first-class Compatibility Workspace without forcing Swith semantics onto it.',{extensions:[],platform:'fullstack',files:['README.md'],limitations:limited})
]);
const map=new Map(LANGUAGE_PROFILES.map(x=>[x.id,x]));
export function languageProfile(id='swith'){return map.get(String(id||'swith').toLowerCase())||map.get('other')}
export function languageProfiles(){return LANGUAGE_PROFILES}
export function languageFeatureMatrix(){return Object.freeze({full:Object.freeze(full),compatible:Object.freeze(compatible),swithOnly:Object.freeze(['typed-ast','semantic-kernel','diagnostics','screens','exact-target','trace','semantic-refactor','auto-docs','program-graph','impact-analysis','dist'])})}
