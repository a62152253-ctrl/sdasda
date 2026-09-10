import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const NODE_MAJOR=Number(String(process.versions.node||'0').split('.')[0]||0);
let NativeDatabaseSync=null;
if(NODE_MAJOR>=22 && process.env.SWITH_FORCE_SQLITE_COMPAT!=='1'){
  try{({DatabaseSync:NativeDatabaseSync}=await import('node:sqlite'))}catch{}
}

function commandExists(cmd){
  const check=process.platform==='win32'?spawnSync('where',[cmd],{encoding:'utf8'}):spawnSync('sh',['-lc',`command -v ${cmd} >/dev/null 2>&1`],{encoding:'utf8'});
  return check.status===0;
}

function discoverBackend(){
  if(NativeDatabaseSync)return {kind:'native',command:null};
  const forced=String(process.env.SWITH_SQLITE_BACKEND||'').trim().toLowerCase();
  if((!forced||forced==='cli')&&commandExists('sqlite3'))return {kind:'cli',command:'sqlite3'};
  const phpCandidates=[process.env.SWITH_PHP_CLI,'php83-cli','php82-cli','php81-cli','php80-cli','php'].filter(Boolean);
  for(const php of phpCandidates){
    if(!commandExists(php))continue;
    const probe=spawnSync(php,['-r','exit((extension_loaded("pdo_sqlite")||extension_loaded("sqlite3"))?0:1);'],{encoding:'utf8'});
    if(probe.status===0)return {kind:'php',command:php};
  }
  return {kind:'missing',command:null};
}

const BACKEND=discoverBackend();
export function sqliteCompatibilityInfo(){return {node:process.version,backend:BACKEND.kind,command:BACKEND.command,native:Boolean(NativeDatabaseSync)}}

function sqlLiteral(value){
  if(value===null||value===undefined)return 'NULL';
  if(typeof value==='number')return Number.isFinite(value)?String(value):'NULL';
  if(typeof value==='bigint')return String(value);
  if(typeof value==='boolean')return value?'1':'0';
  if(Buffer.isBuffer(value))return `X'${value.toString('hex')}'`;
  return `'${String(value).replace(/'/g,"''")}'`;
}
function bindSQL(sql,params){
  let i=0,out='',quote=null;
  for(let p=0;p<sql.length;p++){
    const c=sql[p];
    if(quote){out+=c;if(c===quote){if(sql[p+1]===quote){out+=sql[++p]}else quote=null}continue}
    if(c==="'"||c==='"'||c==='`'){quote=c;out+=c;continue}
    if(c==='?'&&i<params.length){out+=sqlLiteral(params[i++]);continue}
    out+=c;
  }
  if(i!==params.length)throw new Error(`SQLite bind mismatch: used ${i} of ${params.length} parameters`);
  return out;
}

function parseJSON(text){const t=String(text||'').trim();if(!t)return [];try{return JSON.parse(t)}catch(e){throw new Error(`SQLite compatibility backend returned invalid JSON: ${t.slice(0,500)}`)}}
function cliCall(file,sql,{mode='all'}={}){
  const db=file===':memory:'?path.join(process.cwd(),'.swith','compat-memory.sqlite'):file;
  fs.mkdirSync(path.dirname(path.resolve(db)),{recursive:true});
  let statement=sql;
  if(mode==='run')statement=`${sql.replace(/;\s*$/,'')}; SELECT changes() AS changes, last_insert_rowid() AS lastInsertRowid;`;
  const args=['-json',db,statement];
  const r=spawnSync(BACKEND.command,args,{encoding:'utf8',maxBuffer:32*1024*1024});
  if(r.status!==0)throw new Error(`sqlite3: ${(r.stderr||r.stdout||'query failed').trim()}`);
  const rows=parseJSON(r.stdout);
  if(mode==='get')return rows[0];
  if(mode==='run'){const x=rows[rows.length-1]||{};return {changes:Number(x.changes||0),lastInsertRowid:x.lastInsertRowid??null,lastInsertRowidBigInt:BigInt(x.lastInsertRowid||0)}}
  return rows;
}

const PHP_WORKER=String.raw`
$req=json_decode(stream_get_contents(STDIN),true); if(!$req){fwrite(STDERR,'bad request'); exit(2);} $file=$req['file']; $sql=$req['sql']; $mode=$req['mode'];
try {
 if(extension_loaded('pdo_sqlite')){
  $pdo=new PDO('sqlite:'.$file); $pdo->setAttribute(PDO::ATTR_ERRMODE,PDO::ERRMODE_EXCEPTION);
  if($mode==='exec'){ $pdo->exec($sql); echo json_encode(['ok'=>true]); exit; }
  $st=$pdo->prepare($sql); $st->execute();
  if($mode==='all'){ echo json_encode($st->fetchAll(PDO::FETCH_ASSOC)); exit; }
  if($mode==='get'){ $r=$st->fetch(PDO::FETCH_ASSOC); echo json_encode($r===false?null:$r); exit; }
  echo json_encode(['changes'=>$st->rowCount(),'lastInsertRowid'=>$pdo->lastInsertId()]); exit;
 }
 if(extension_loaded('sqlite3')){
  $db=new SQLite3($file); $db->busyTimeout(5000);
  if($mode==='exec'){ if(!$db->exec($sql))throw new Exception($db->lastErrorMsg()); echo json_encode(['ok'=>true]); exit; }
  if($mode==='run'){ if(!$db->exec($sql))throw new Exception($db->lastErrorMsg()); echo json_encode(['changes'=>$db->changes(),'lastInsertRowid'=>$db->lastInsertRowID()]); exit; }
  $res=$db->query($sql); if($res===false)throw new Exception($db->lastErrorMsg()); $rows=[]; while($r=$res->fetchArray(SQLITE3_ASSOC))$rows[]=$r;
  if($mode==='all'){echo json_encode($rows);exit;} if($mode==='get'){echo json_encode($rows[0]??null);exit;}
  echo json_encode(['changes'=>$db->changes(),'lastInsertRowid'=>$db->lastInsertRowID()]); exit;
 }
 throw new Exception('PHP SQLite extension is unavailable');
} catch(Throwable $e){fwrite(STDERR,$e->getMessage()); exit(3);}
`;
function phpCall(file,sql,{mode='all'}={}){
  if(file===':memory:')file=path.join(process.cwd(),'.swith','compat-memory.sqlite');
  fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
  const r=spawnSync(BACKEND.command,['-r',PHP_WORKER],{input:JSON.stringify({file:path.resolve(file),sql,mode}),encoding:'utf8',maxBuffer:32*1024*1024});
  if(r.status!==0)throw new Error(`PHP SQLite bridge: ${(r.stderr||r.stdout||'query failed').trim()}`);
  const val=String(r.stdout||'').trim();return val?JSON.parse(val):null;
}
function compatCall(file,sql,mode){
  if(BACKEND.kind==='cli')return cliCall(file,sql,{mode});
  if(BACKEND.kind==='php')return phpCall(file,sql,{mode});
  throw new Error('SQLite unavailable: Swith needs Node 22+ node:sqlite, sqlite3 CLI, or PHP with SQLite support.');
}

class CompatStatement{
  constructor(file,sql){this.file=file;this.sql=sql}
  all(...params){return compatCall(this.file,bindSQL(this.sql,params),'all')||[]}
  get(...params){return compatCall(this.file,bindSQL(this.sql,params),'get')??undefined}
  run(...params){const r=compatCall(this.file,bindSQL(this.sql,params),'run')||{};return {changes:Number(r.changes||0),lastInsertRowid:r.lastInsertRowid??null}}
}
class CompatDatabaseSync{
  constructor(file=':memory:'){
    this.file=file;
    if(file!==':memory:')fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
    if(BACKEND.kind==='missing')throw new Error('No SQLite backend available for this Node version. Install sqlite3 CLI or enable PHP SQLite.');
  }
  exec(sql){
    const text=String(sql||'').trim();
    if(!text)return;
    if(/^(BEGIN(?:\s+IMMEDIATE)?|COMMIT|ROLLBACK)\s*;?$/i.test(text))return; // compatibility backend executes each statement atomically
    compatCall(this.file,text,'exec');
  }
  prepare(sql){return new CompatStatement(this.file,String(sql))}
  close(){}
}

export class DatabaseSync{
  constructor(file=':memory:',options={}){
    if(NativeDatabaseSync)return new NativeDatabaseSync(file,options);
    return new CompatDatabaseSync(file,options);
  }
}
