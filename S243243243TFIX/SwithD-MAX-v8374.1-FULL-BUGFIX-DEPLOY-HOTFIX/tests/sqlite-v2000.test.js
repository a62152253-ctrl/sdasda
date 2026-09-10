export const testMeta=Object.freeze({id:'sqlite-v2000',area:'sqlite',version:'3200.0'});
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {ok,eq} from './assert.js';
import {SQLiteDriver,Repository} from '../src/novalite/index.js';

export async function testSQLiteV2000(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swith-sqlite-v2000-'));
  const file=path.join(dir,'app.sqlite');
  const schema=[{name:'MainDB',tables:[{name:'User',fields:[
    {name:'id',type:'uuid',mods:['primary','auto']},
    {name:'email',type:'email',mods:['unique','index']},
    {name:'active',type:'bool',mods:[],default:'true'},
    {name:'meta',type:'json',mods:[]}
  ],indexes:[{name:'idx_User_email',fields:['email'],unique:true}]}]}];
  const driver=new SQLiteDriver(file,{schema});
  await driver.connect();
  const User=new Repository(driver,'User');
  const a=await User.add({email:'a@example.com',active:true,meta:{tier:'pro'}});
  const b=await User.add({email:'b@example.com',active:false,meta:{tier:'free'}});
  ok(a.id&&b.id,'SQLite must assign ids');
  eq((await User.where('active',true).take(10))[0].email,'a@example.com');
  const updated=await User.update(a.id,{active:false});
  eq(updated.active,false,'bool decode/update must work');
  eq(await User.count({active:false}),2,'count must execute against SQLite');
  await User.remove(b.id);
  eq(await User.count({}),1,'delete must persist');
  const health=await driver.health(),stats=await driver.stats();
  ok(health.ok&&health.driver==='sqlite','SQLite quick_check must pass');
  ok(stats.queries>0&&stats.writes>=3&&stats.rows===1,'runtime stats must be real');
  await driver.close();
  ok(fs.existsSync(file),'database file must exist');
  fs.rmSync(dir,{recursive:true,force:true});
}
