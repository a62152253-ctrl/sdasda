import {SWITH_VERSION} from '../core/version.js';
import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'cli/help.js',area:'cli',role:'help',version:'3200.0.0',capabilities:['grouped-help','examples']});
const GROUPS=[
 ['Develop',['swith dev [file] [--port 4173] [--open]','swith check [file] [--strict] [--json]','swith build [file] [--out dist]','swith format · stats · routes · models · symbols · graph','swith optimize · security · test · doctor']],
 ['Language',['swith commands [query]','swith explain <command>','swith find <query>','swith categories','swith new <kind> <Name>','swith generate <feature> [Name]']],
 ['Projects',['swith project create|open|build|dist|export|version','swith env list|set','swith backup create|list|restore']],
 ['Distribution',['swith build --out dist','swith dist','swith server doctor','swith platform status']],
 ['Extensions',['swith install <extension>','swith uninstall <extension>','swith extensions · catalog · extension <name>']],
 ['Platform routes',['/ · public homepage','/app · Developer Home','/repositories · repository index','/repository/:slug · Repository Hub','/projects · workspace projects','/issues · workspace issue queue','/change-requests · review queue','/pipelines · pipeline history','/dist · production distribution artifacts','/packages · native package registry','/organizations · teams and ownership','/search · semantic project search','/profile · developer identity','/tutorial · interactive language tutorial','/ide · full-screen Studio']]
];
export function help(){console.log(`Swith Universal Platform v${SWITH_VERSION.split('.')[0]}\n`);console.log('Usage: swith <command> [subject] [options]\n');for(const [name,items] of GROUPS){console.log(name);for(const item of items)console.log(`  ${item}`);console.log('')}console.log('Global options: --project <dir> · --json · --quiet · --help · --version');console.log('Root domain defaults to searchpoint.pl and can be overridden with SWITH_ROOT_DOMAIN.');}
export function helpData(){return Object.freeze(GROUPS.map(([group,items])=>Object.freeze({group,items:Object.freeze([...items])})))}
