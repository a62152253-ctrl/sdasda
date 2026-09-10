import {diffSchemas,planMigration,reverseMigration} from '../src/migrations2/index.js';
const assert=(x,m)=>{if(!x)throw new Error(m)};
export const testMeta={id:'migrations-depth-v7800',area:'database-migrations',version:'7800.0.0'};
export async function testMigrationsDepthV7800(){
 const before={tables:[{name:'users',columns:[{name:'id',type:'INTEGER',nullable:false},{name:'mail',type:'TEXT',nullable:true}],indexes:[]}]};
 const after={tables:[{name:'accounts',columns:[{name:'id',type:'BIGINT',nullable:false},{name:'email',type:'TEXT',nullable:true},{name:'name',type:'TEXT',nullable:true}],indexes:[{name:'idx_email',columns:['email'],unique:true}]}]};
 const diff=diffSchemas(before,after,{renameHints:{tables:{users:'accounts'},columns:{users:{mail:'email'}}}});assert(diff.operations.some(x=>x.kind==='renameTable')&&diff.operations.some(x=>x.kind==='renameColumn'),'rename hints');assert(diff.operations.some(x=>x.kind==='addIndex'),'index diff');
 const plan=planMigration(before,after,{name:'accounts',allowDangerous:true,renameHints:{tables:{users:'accounts'},columns:{users:{mail:'email'}}}});assert(plan.ok&&plan.steps.some(x=>x.sql.includes('RENAME TO')),'migration SQL rename');const reverse=reverseMigration(plan);assert(reverse.ok&&reverse.steps.length===plan.steps.length,'reversible migration');
 const dangerous=diffSchemas({tables:[{name:'x',columns:[{name:'a',type:'TEXT',nullable:true}]}]},{tables:[]});assert(dangerous.dangerous.length===1,'drop table dangerous');
}
