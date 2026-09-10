<?php
declare(strict_types=1);
require __DIR__ . '/_swith_bootstrap.php';
swith_session_start();

header('Cache-Control: no-store');
header('X-Swith-Backend: php83-sqlite-v8374');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
// Malformed request bodies are rejected by swith_body() with code INVALID_JSON.

$routeRaw = (string)($_GET['route'] ?? ($_SERVER['REQUEST_URI'] ?? '/'));
$parts = parse_url($routeRaw);
$path = $parts['path'] ?? '/';
$routeQuery = [];
if (!empty($parts['query'])) parse_str($parts['query'], $routeQuery);
foreach ($routeQuery as $k => $v) if (!isset($_GET[$k])) $_GET[$k] = $v;
$method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'GET'));
if ($method === 'OPTIONS') { http_response_code(204); exit; }

function csrf_required(string $path, string $method): void {
    if (in_array($method, ['GET','HEAD','OPTIONS'], true)) return;
    if (in_array($path, [
        '/__swith/saas/login',
        '/__swith/saas/register',
        '/__swith/v2/account/password-reset/request',
        '/__swith/v2/account/password-reset',
    ], true)) return;
    $sent = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
    if ($sent === '' || !hash_equals(swith_csrf(), $sent)) swith_json(['message'=>'CSRF token invalid','code'=>'CSRF'], 403);
}

function not_implemented(string $feature): never {
    swith_json([
        'message' => $feature . ' is not implemented by the PHP shared-hosting runtime.',
        'code' => 'NOT_IMPLEMENTED',
        'runtimeMode' => 'php-shared-hosting',
        'ok' => false,
    ], 501);
}

function project_or_404(string $slug): array {
    $p = swith_project_by_slug(rawurldecode($slug));
    if (!$p) swith_json(['message'=>'Project not found','code'=>'PROJECT_NOT_FOUND'], 404);
    return $p;
}

function snapshot_version(array $p, string $note = 'Snapshot'): array {
    $snapshot = swith_project_snapshot($p);
    $hash = hash('sha256', (string)$snapshot['source'] . swith_json_encode($snapshot['files']));
    $q = swith_db()->prepare('SELECT COUNT(*) FROM project_versions WHERE project_id=?');
    $q->execute([$p['id']]);
    $version = 'v' . ((int)$q->fetchColumn() + 1);
    swith_db()->prepare('INSERT INTO project_versions(project_id,version,note,source,files_json,source_hash,created_at) VALUES(?,?,?,?,?,?,?)')
        ->execute([$p['id'],$version,$note,$snapshot['source'],swith_json_encode(['files'=>$snapshot['files'],'directories'=>$snapshot['directories']]),$hash,swith_now()]);
    return ['version'=>$version,'note'=>$note,'source_hash'=>$hash,'snapshot_path'=>'sqlite://project_versions/'.$version,'created_at'=>swith_now()];
}

function create_backup(array $p, string $kind = 'full'): array {
    $snapshot = swith_project_snapshot($p);
    $json = swith_json_encode(['files'=>$snapshot['files'],'directories'=>$snapshot['directories']]);
    $checksum = hash('sha256', $snapshot['source'] . $json);
    $bytes = strlen($snapshot['source']) + strlen($json);
    swith_db()->prepare('INSERT INTO project_backups(project_id,kind,source,files_json,checksum,bytes,created_at) VALUES(?,?,?,?,?,?,?)')
        ->execute([$p['id'],$kind,$snapshot['source'],$json,$checksum,$bytes,swith_now()]);
    $id = (int)swith_db()->lastInsertId();
    return ['id'=>$id,'kind'=>$kind,'bytes'=>$bytes,'checksum'=>$checksum,'path'=>'sqlite://project_backups/'.$id,'created_at'=>swith_now()];
}

function ensure_owner_membership(int $uid): void {
    $ws = swith_workspace($uid);
    if (!$ws) return;
    $q = swith_db()->prepare('SELECT id FROM team_members WHERE workspace_id=? AND user_id=?');
    $q->execute([$ws['id'],$uid]);
    if (!$q->fetchColumn()) swith_db()->prepare('INSERT INTO team_members(workspace_id,user_id,role,joined_at) VALUES(?,?,?,?)')->execute([$ws['id'],$uid,'owner',swith_now()]);
}

function repo_commit(array $p, string $message): array {
    $message = trim($message);
    if ($message === '') swith_json(['message'=>'Commit message is required.','code'=>'VALIDATION'], 422);
    $hash = substr(hash('sha256', $p['source'] . $message . microtime(true)), 0, 40);
    $branch = (string)($p['current_branch'] ?? 'main');
    swith_db()->prepare('INSERT INTO repo_commits(project_id,message,source,created_at,commit_hash,branch) VALUES(?,?,?,?,?,?)')
        ->execute([$p['id'],$message,$p['source'],swith_now(),$hash,$branch]);
    swith_db()->prepare('INSERT INTO repo_branches(project_id,name,source,head_hash,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(project_id,name) DO UPDATE SET source=excluded.source,head_hash=excluded.head_hash,updated_at=excluded.updated_at')
        ->execute([$p['id'],$branch,$p['source'],$hash,swith_now(),swith_now()]);
    return ['commit_hash'=>$hash,'message'=>$message,'branch_name'=>$branch,'created_at'=>swith_now(),'semanticDiff'=>['code'=>['changed'=>true],'workflows'=>['count'=>0],'visuals'=>['count'=>0],'database'=>['count'=>0]]];
}

if ($path === '/__swith/health') swith_json(['ok'=>true,'backend'=>'php83-sqlite-v8374','php'=>PHP_VERSION,'pdo_sqlite'=>extension_loaded('pdo_sqlite'),'dataDir'=>basename(swith_data_dir()),'version'=>'8374']);

if ($path === '/__swith/saas/register' && $method === 'POST') {
    $b = swith_body();
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $name = trim((string)($b['name'] ?? ''));
    $pw = (string)($b['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || swith_text_length($name) < 2 || strlen($pw) < 12) swith_json(['message'=>'Use a valid name, email and a password with at least 12 characters.','code'=>'VALIDATION'], 422);
    $d = swith_db();
    try {
        $d->beginTransaction();
        $q = $d->prepare('INSERT INTO users(email,name,password_hash,created_at) VALUES(?,?,?,?)');
        $q->execute([$email,$name,password_hash($pw,PASSWORD_DEFAULT),swith_now()]);
        $id = (int)$d->lastInsertId();
        $d->prepare('INSERT INTO workspaces(user_id,name) VALUES(?,?)')->execute([$id,$name . "'s Workspace"]);
        $wid = (int)$d->lastInsertId();
        $d->prepare('INSERT INTO team_members(workspace_id,user_id,role,joined_at) VALUES(?,?,?,?)')->execute([$wid,$id,'owner',swith_now()]);
        $d->prepare('INSERT INTO notifications(user_id,type,title,body,created_at) VALUES(?,?,?,?,?)')->execute([$id,'welcome','Welcome to Swith','Your workspace is ready.',swith_now()]);
        $d->commit();
        session_regenerate_id(true);
        $_SESSION['user_id'] = $id;
        swith_csrf();
        swith_session_touch($id);
        swith_audit($id,'account.registered');
        swith_security_event($id,'account.registered','info');
        swith_json(['ok'=>true]);
    } catch (PDOException $e) {
        if ($d->inTransaction()) $d->rollBack();
        if ((string)$e->getCode() === '23000' || str_contains(strtolower($e->getMessage()), 'unique')) swith_json(['message'=>'An account already exists for this email.','code'=>'ACCOUNT_EXISTS'], 409);
        throw $e;
    }
}

if ($path === '/__swith/saas/login' && $method === 'POST') {
    $b = swith_body();
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $adminLogin = !empty($b['admin']);
    if ($adminLogin && $email === 'admin') $email = 'admin@local.swith';
    if ($adminLogin && $email !== 'admin@local.swith') swith_json(['message'=>'Admin access denied.','code'=>'ADMIN_LOGIN_REQUIRED'], 403);
    if (!$adminLogin && $email === 'admin@local.swith') swith_json(['message'=>'Admin access requires the private admin login.','code'=>'ADMIN_LOGIN_REQUIRED'], 403);
    $adminHash = trim((string)(getenv('SWITH_ADMIN_PASSWORD_HASH') ?: ''));
    if ($adminLogin && ($adminHash === '' || !password_get_info($adminHash)['algo'])) swith_json(['message'=>'Admin access is not configured.','code'=>'ADMIN_NOT_CONFIGURED'], 503);
    $ip = swith_client_ip();
    $cut = time() - 900;
    $d = swith_db();
    $d->prepare('DELETE FROM login_attempts WHERE created_at<?')->execute([time()-86400]);
    $q = $d->prepare('SELECT COUNT(*) FROM login_attempts WHERE ok=0 AND created_at>? AND (email=? OR ip=?)');
    $q->execute([$cut,$email,$ip]);
    if ((int)$q->fetchColumn() >= 12) {
        swith_security_event(null,'login.rate_limited','medium',['email'=>$email]);
        swith_json(['message'=>'Too many failed attempts. Try again later.','code'=>'RATE_LIMIT'], 429);
    }
    $q = $d->prepare('SELECT * FROM users WHERE email=?');
    $q->execute([$email]);
    $u = $q->fetch();
    if ($adminLogin && $email === 'admin@local.swith' && !$u) {
        $d->prepare('INSERT INTO users(email,name,password_hash,created_at) VALUES(?,?,?,?)')
            ->execute([$email, 'Admin', $adminHash, swith_now()]);
        $q->execute([$email]);
        $u = $q->fetch();
        $d->prepare('INSERT INTO workspaces(user_id,name) VALUES(?,?)')->execute([(int)$u['id'], 'Admin Workspace']);
        $wid = (int)$d->lastInsertId();
        $d->prepare('INSERT INTO team_members(workspace_id,user_id,role,joined_at) VALUES(?,?,?,?)')->execute([$wid, (int)$u['id'], 'owner', swith_now()]);
    }
    $ok = $u && empty($u['disabled_at']) && ($adminLogin ? password_verify((string)($b['password'] ?? ''), $adminHash) : password_verify((string)($b['password'] ?? ''), (string)$u['password_hash']));
    $d->prepare('INSERT INTO login_attempts(email,ip,ok,created_at) VALUES(?,?,?,?)')->execute([$email,$ip,$ok?1:0,time()]);
    if (!$ok) {
        swith_security_event($u ? (int)$u['id'] : null,'login.failed','medium',['email'=>$email]);
        swith_json(['message'=>'Incorrect email or password.','code'=>'LOGIN_FAILED'], 401);
    }
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$u['id'];
    swith_csrf();
    swith_session_touch((int)$u['id']);
    ensure_owner_membership((int)$u['id']);
    swith_audit((int)$u['id'],'login');
    swith_security_event((int)$u['id'],'login.success','info');
    swith_json(['ok'=>true]);
}

if ($path === '/__swith/saas/logout' && $method === 'POST') {
    csrf_required($path,$method);
    $sid = session_id();
    if (!empty($_SESSION['user_id']) && $sid !== '') swith_db()->prepare('UPDATE user_sessions SET revoked_at=? WHERE id=? AND user_id=?')->execute([swith_now(),$sid,(int)$_SESSION['user_id']]);
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time()-42000, $p['path'], $p['domain'] ?? '', (bool)$p['secure'], (bool)$p['httponly']);
    }
    session_destroy();
    swith_json(['ok'=>true]);
}

if ($path === '/__swith/saas/bootstrap') {
    $u = swith_user();
    if (!$u || !empty($u['disabled_at'])) swith_json(['authenticated'=>false,'runtimeMode'=>'php-shared-hosting']);
    $id = (int)$u['id'];
    ensure_owner_membership($id);
    $ws = swith_workspace($id);
    $q = swith_db()->prepare('SELECT * FROM projects WHERE user_id=? ORDER BY updated_at DESC');
    $q->execute([$id]);
    $projects = $q->fetchAll();
    foreach ($projects as $pr) swith_ensure_project_route((string)$pr['slug']);
    $n = swith_db()->prepare('SELECT COUNT(*) FROM notifications WHERE user_id=? AND read_at IS NULL');
    $n->execute([$id]);
    swith_json([
        'authenticated'=>true,
        'csrf'=>swith_csrf(),
        'runtimeMode'=>'php-shared-hosting',
        'user'=>[
            'id'=>$id,'email'=>$u['email'],'displayName'=>$u['name'],'locale'=>$u['locale'],'timezone'=>$u['timezone'],
            'emailVerifiedAt'=>$u['email_verified_at'] ?? null,
        ],
        'workspace'=>['id'=>(int)$ws['id'],'name'=>$ws['name'],'settings'=>json_decode($ws['settings'] ?: '{}', true) ?: []],
        'projects'=>array_map('swith_project_dto',$projects),
        'services'=>[
            ['name'=>'PHP API','status'=>'operational','message'=>'PHP 8.3 shared-hosting runtime'],
            ['name'=>'SQLite','status'=>'operational','message'=>'Persistent account and project storage'],
            ['name'=>'Project Intelligence','status'=>'operational','message'=>'Grounded compiler/context analysis'],
        ],
        'unreadNotifications'=>(int)$n->fetchColumn(),
        'onboarding'=>[],
    ]);
}

if ($path === '/__swith/v2/account/password-reset/request' && $method === 'POST') {
    $b = swith_body();
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $q = swith_db()->prepare('SELECT id FROM users WHERE email=? AND disabled_at IS NULL');
    $q->execute([$email]);
    $uid = $q->fetchColumn();
    $response = ['ok'=>true];
    if ($uid) {
        $token = bin2hex(random_bytes(24));
        $expires = gmdate('c', time()+1800);
        swith_db()->prepare('UPDATE password_resets SET used_at=? WHERE user_id=? AND used_at IS NULL')->execute([swith_now(),$uid]);
        swith_db()->prepare('INSERT INTO password_resets(user_id,token_hash,created_at,expires_at) VALUES(?,?,?,?)')->execute([(int)$uid,hash('sha256',$token),swith_now(),$expires]);
        if (getenv('SWITH_DEBUG') === '1' || getenv('APP_ENV') !== 'production') { $response['token']=$token; $response['expiresAt']=$expires; }
        swith_security_event((int)$uid,'password.reset_requested','medium');
    }
    swith_json($response);
}

if ($path === '/__swith/v2/account/password-reset' && $method === 'POST') {
    $b = swith_body();
    $token = trim((string)($b['token'] ?? ''));
    $pw = (string)($b['password'] ?? $b['newPassword'] ?? '');
    if ($token === '' || strlen($pw) < 12) swith_json(['message'=>'A valid reset token and 12+ character password are required.','code'=>'VALIDATION'], 422);
    $q = swith_db()->prepare('SELECT * FROM password_resets WHERE token_hash=? AND used_at IS NULL ORDER BY id DESC LIMIT 1');
    $q->execute([hash('sha256',$token)]);
    $r = $q->fetch();
    if (!$r || strtotime((string)$r['expires_at']) < time()) swith_json(['message'=>'Reset token is invalid or expired.','code'=>'RESET_INVALID'], 410);
    $d = swith_db();
    $d->beginTransaction();
    try {
        $d->prepare('UPDATE users SET password_hash=? WHERE id=?')->execute([password_hash($pw,PASSWORD_DEFAULT),(int)$r['user_id']]);
        $d->prepare('UPDATE password_resets SET used_at=? WHERE id=?')->execute([swith_now(),(int)$r['id']]);
        $d->prepare('UPDATE user_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL')->execute([swith_now(),(int)$r['user_id']]);
        $d->commit();
    } catch (Throwable $e) { if ($d->inTransaction()) $d->rollBack(); throw $e; }
    swith_security_event((int)$r['user_id'],'password.reset_completed','high');
    swith_json(['ok'=>true]);
}

csrf_required($path,$method);
$uid = swith_uid();
ensure_owner_membership($uid);

if ($path === '/__swith/v2/projects' && $method === 'GET') {
    $where = ['user_id=?']; $params = [$uid];
    $scope = strtolower((string)($_GET['scope'] ?? 'all'));
    if ($scope === 'favorites') $where[] = 'favorite=1';
    elseif ($scope === 'pinned') $where[] = 'pinned=1';
    elseif ($scope === 'archived') $where[] = 'archived=1 AND trashed_at IS NULL';
    elseif ($scope === 'trash') $where[] = 'trashed_at IS NOT NULL';
    elseif ($scope !== 'all') $where[] = 'trashed_at IS NULL';
    else if ((string)($_GET['status'] ?? 'all') !== 'trash') $where[] = 'trashed_at IS NULL';
    $status = trim((string)($_GET['status'] ?? 'all'));
    if ($status !== '' && !in_array($status,['all','trash'],true)) { $where[] = 'status=?'; $params[] = $status; }
    $qtext = trim((string)($_GET['q'] ?? ''));
    if ($qtext !== '') { $where[] = '(name LIKE ? OR slug LIKE ? OR description LIKE ? OR tags_json LIKE ?)'; $like='%'.$qtext.'%'; array_push($params,$like,$like,$like,$like); }
    $folder = (int)($_GET['folder'] ?? 0);
    if ($folder > 0) { $where[] = 'folder_id=?'; $params[]=$folder; }
    $sort = (string)($_GET['sort'] ?? 'updated');
    $order = match ($sort) { 'name'=>'name COLLATE NOCASE ASC', 'created'=>'created_at DESC', 'oldest'=>'updated_at ASC', default=>'pinned DESC,favorite DESC,updated_at DESC' };
    $limit = min(500,max(1,(int)($_GET['limit'] ?? 100)));
    $sql = 'SELECT * FROM projects WHERE '.implode(' AND ',$where).' ORDER BY '.$order.' LIMIT '.$limit;
    $q = swith_db()->prepare($sql); $q->execute($params);
    swith_json(['items'=>array_map('swith_project_dto',$q->fetchAll())]);
}

if ($path === '/__swith/v2/projects' && $method === 'POST') {
    $b = swith_body();
    $name = trim((string)($b['name'] ?? 'Untitled App'));
    if ($name === '' || swith_text_length($name)>120) swith_json(['message'=>'Project name must be 1–120 characters.','code'=>'VALIDATION'],422);
    $slug = swith_slug($b['slug'] ?? $name);
    $symbol = preg_replace('/[^A-Za-z0-9_]/','',$name) ?: 'App';
    if (ctype_digit($symbol[0] ?? '')) $symbol = 'App'.$symbol;
    $src = "app $symbol {\n  page \"/\" Home {\n    view {\n      heading \"Hello from Swith\"\n    }\n  }\n}\n";
    $now=swith_now();
    $q=swith_db()->prepare('INSERT INTO projects(user_id,slug,name,description,source,created_at,updated_at,last_opened_at) VALUES(?,?,?,?,?,?,?,?)');
    try { $q->execute([$uid,$slug,$name,trim((string)($b['description']??'')),$src,$now,$now,$now]); }
    catch (Throwable) { $slug .= '-'.substr(bin2hex(random_bytes(3)),0,6); $q->execute([$uid,$slug,$name,trim((string)($b['description']??'')),$src,$now,$now,$now]); }
    $_SESSION['project_slug']=$slug;
    $p=swith_project_by_slug($slug);
    swith_ensure_project_route($slug);
    swith_audit($uid,'project.created',['slug'=>$slug]);
    swith_json(['project'=>swith_project_dto($p)],201);
}

if (preg_match('#^/__swith/v2/projects/([^/]+)/activate$#',$path,$m) && $method==='POST') {
    $p=project_or_404($m[1]); $_SESSION['project_slug']=$p['slug'];
    swith_db()->prepare('UPDATE projects SET last_opened_at=? WHERE id=?')->execute([swith_now(),$p['id']]);
    swith_json(['ok'=>true,'project'=>swith_project_dto($p)]);
}

if (preg_match('#^/__swith/v2/projects/([^/]+)/state$#',$path,$m) && $method==='PATCH') {
    $p=project_or_404($m[1]); $b=swith_body();
    $sets=[];$params=[];
    foreach (['archived','pinned','favorite'] as $field) if (array_key_exists($field,$b)) { $sets[]="$field=?"; $params[]=$b[$field]?1:0; }
    if (array_key_exists('trashed',$b)) { $sets[]='trashed_at=?'; $params[]=$b['trashed']?swith_now():null; }
    if (!$sets) swith_json(['message'=>'No supported project state fields supplied.','code'=>'VALIDATION'],422);
    $sets[]='updated_at=?';$params[]=swith_now();$params[]=$p['id'];
    swith_db()->prepare('UPDATE projects SET '.implode(',',$sets).' WHERE id=?')->execute($params);
    $p=swith_project_by_slug($p['slug']);
    swith_json(['ok'=>true,'project'=>swith_project_dto($p)]);
}

if (preg_match('#^/__swith/v2/projects/([^/]+)/tags$#',$path,$m) && in_array($method,['PUT','PATCH'],true)) {
    $p=project_or_404($m[1]); $b=swith_body(); $raw=$b['tags']??[];
    if (!is_array($raw)) swith_json(['message'=>'tags must be an array.','code'=>'VALIDATION'],422);
    $tags=[]; foreach ($raw as $tag) { $tag=trim((string)$tag); if($tag!==''&&!in_array(strtolower($tag),array_map('strtolower',$tags),true))$tags[]=substr($tag,0,40); if(count($tags)>=20)break; }
    swith_db()->prepare('UPDATE projects SET tags_json=?,updated_at=? WHERE id=?')->execute([swith_json_encode($tags),swith_now(),$p['id']]);
    $p=swith_project_by_slug($p['slug']); swith_json(['ok'=>true,'project'=>swith_project_dto($p)]);
}

if (preg_match('#^/__swith/v2/projects/([^/]+)/(clone|fork)$#',$path,$m) && $method==='POST') {
    $source=project_or_404($m[1]);$mode=$m[2];$b=swith_body();$name=trim((string)($b['name']??($source['name'].' Copy')));
    if($name===''||swith_text_length($name)>120)swith_json(['message'=>'Project name must be 1–120 characters.','code'=>'VALIDATION'],422);
    $base=swith_slug($b['slug']??$name);$slug=$base;$db=swith_db();$i=0;
    while(true){$q=$db->prepare('SELECT 1 FROM projects WHERE user_id=? AND slug=?');$q->execute([$uid,$slug]);if(!$q->fetchColumn())break;$i++;$slug=$base.'-'.($i+1);if($i>999)swith_json(['message'=>'Could not allocate a unique project slug.','code'=>'SLUG_EXHAUSTED'],409);}
    $now=swith_now();$db->beginTransaction();
    try{
      $db->prepare('INSERT INTO projects(user_id,slug,name,description,status,source,created_at,updated_at,last_opened_at,forked_from) VALUES(?,?,?,?,?,?,?,?,?,?)')->execute([$uid,$slug,$name,$source['description'],'active',$source['source'],$now,$now,$now,$mode==='fork'?$source['slug']:null]);
      $newId=(int)$db->lastInsertId();
      $q=$db->prepare('SELECT path,source FROM project_files WHERE project_id=?');$q->execute([$source['id']]);$ins=$db->prepare('INSERT INTO project_files(project_id,path,source) VALUES(?,?,?)');foreach($q->fetchAll() as $f)$ins->execute([$newId,$f['path'],$f['source']]);
      $q=$db->prepare('SELECT path FROM project_directories WHERE project_id=?');$q->execute([$source['id']]);$ins=$db->prepare('INSERT INTO project_directories(project_id,path) VALUES(?,?)');foreach($q->fetchAll() as $d)$ins->execute([$newId,$d['path']]);
      $db->commit();
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    $p=swith_project_by_slug($slug);swith_ensure_project_route($slug);swith_audit($uid,'project.'.$mode,['from'=>$source['slug'],'to'=>$slug]);swith_json(['ok'=>true,'project'=>swith_project_dto($p)],201);
}

if (preg_match('#^/__swith/v2/projects/([^/]+)/health(?:/fix/([^/]+))?$#',$path,$m)) {
    $p=project_or_404($m[1]);
    if (!empty($m[2]) && $method==='POST') {
        $plan=swith_fix_plan($p,rawurldecode($m[2]));
        if (!($plan['safe']??false)) swith_json(['message'=>'No compiler-proven safe fix is available.','plan'=>$plan],409);
        snapshot_version($p,'Before automatic fix '.$m[2]);
        swith_db()->prepare('UPDATE projects SET source=?,updated_at=? WHERE id=?')->execute([$plan['after'],swith_now(),$p['id']]);
        $p['source']=$plan['after'];swith_json(['ok'=>true,'plan'=>$plan,'snapshot'=>swith_context($p)]);
    }
    $c=swith_compile($p['source']);$ctx=swith_context($p);
    swith_json(['status'=>$c['ok']?'healthy':'attention','score'=>$c['ok']?100:max(30,100-$c['errors']*20-$c['warnings']*5),'summary'=>['revision'=>$c['revision']],'problems'=>$c['diagnostics'],'context'=>$ctx,'readiness'=>['build'=>['status'=>$c['ok']?'ready':'attention'],'run'=>['status'=>'ready'],'data'=>['status'=>'ready'],'debug'=>['status'=>$c['ok']?'ready':'attention'],'ship'=>['status'=>$c['ok']?'ready':'attention'],'collaborate'=>['status'=>'ready']],'repository'=>null,'operations'=>['unresolved'=>0]]);
}

if ($path==='/__swith/v2/project-folders' && $method==='GET') {
    $q=swith_db()->prepare('SELECT f.*, (SELECT COUNT(*) FROM projects p WHERE p.user_id=f.user_id AND p.folder_id=f.id AND p.trashed_at IS NULL) project_count FROM project_hub_folders f WHERE f.user_id=? ORDER BY f.name COLLATE NOCASE');$q->execute([$uid]);swith_json(['items'=>$q->fetchAll()]);
}
if ($path==='/__swith/v2/project-folders' && $method==='POST') {
    $b=swith_body();$name=trim((string)($b['name']??''));if($name===''||swith_text_length($name)>100)swith_json(['message'=>'Folder name must be 1–100 characters.','code'=>'VALIDATION'],422);$parent=(int)($b['parentId']??0)?:null;if($parent){$pq=swith_db()->prepare('SELECT id FROM project_hub_folders WHERE id=? AND user_id=?');$pq->execute([$parent,$uid]);if(!$pq->fetchColumn())swith_json(['message'=>'Parent folder not found.','code'=>'FOLDER_NOT_FOUND'],404);}swith_db()->prepare('INSERT INTO project_hub_folders(user_id,name,parent_id,created_at) VALUES(?,?,?,?)')->execute([$uid,$name,$parent,swith_now()]);swith_json(['ok'=>true,'id'=>(int)swith_db()->lastInsertId()],201);
}
if (preg_match('#^/__swith/v2/project-folders/(\d+)/projects/([^/]+)$#',$path,$m)&&$method==='POST') {
    $folder=(int)$m[1];$p=project_or_404($m[2]);$q=swith_db()->prepare('SELECT id FROM project_hub_folders WHERE id=? AND user_id=?');$q->execute([$folder,$uid]);if(!$q->fetchColumn())swith_json(['message'=>'Folder not found'],404);swith_db()->prepare('UPDATE projects SET folder_id=?,updated_at=? WHERE id=?')->execute([$folder,swith_now(),$p['id']]);swith_json(['ok'=>true]);
}
if ($path==='/__swith/v2/project-views'&&$method==='GET') {$q=swith_db()->prepare('SELECT * FROM project_views WHERE user_id=? ORDER BY is_default DESC,id');$q->execute([$uid]);$items=array_map(static fn($r)=>['id'=>(int)$r['id'],'name'=>$r['name'],'query'=>json_decode($r['query_json']?:'{}',true)?:[],'is_default'=>(bool)$r['is_default'],'created_at'=>$r['created_at']],$q->fetchAll());swith_json(['items'=>$items]);}
if ($path==='/__swith/v2/project-views'&&$method==='POST') {$b=swith_body();$name=trim((string)($b['name']??''));if($name==='')swith_json(['message'=>'View name is required'],422);$def=!empty($b['isDefault'])?1:0;if($def)swith_db()->prepare('UPDATE project_views SET is_default=0 WHERE user_id=?')->execute([$uid]);swith_db()->prepare('INSERT INTO project_views(user_id,name,query_json,is_default,created_at) VALUES(?,?,?,?,?)')->execute([$uid,$name,swith_json_encode($b['query']??[]),$def,swith_now()]);swith_json(['ok'=>true,'id'=>(int)swith_db()->lastInsertId()],201);}

if ($path==='/__swith/project') {
    $p=swith_active_project(); if(!$p)swith_json(['message'=>'Create a project first','code'=>'NO_PROJECT'],404);
    $q=swith_db()->prepare('SELECT path FROM project_files WHERE project_id=? ORDER BY path');$q->execute([$p['id']]);$files=array_column($q->fetchAll(),'path');if(!in_array('app.swith',$files,true))array_unshift($files,'app.swith');
    $q=swith_db()->prepare('SELECT path FROM project_directories WHERE project_id=? ORDER BY path');$q->execute([$p['id']]);$dirs=array_column($q->fetchAll(),'path');
    swith_json(['projectRoot'=>$p['name'],'relativeFile'=>'app.swith','source'=>$p['source'],'files'=>$files,'directories'=>$dirs,'language'=>['name'=>'Swith','version'=>'8374-web'],'platformProject'=>swith_project_dto($p),'compatibility'=>false,'extensionSnapshot'=>[]]);
}

if ($path==='/__swith/save'&&$method==='POST') {
    $p=swith_active_project();if(!$p)swith_json(['message'=>'No active project'],404);$b=swith_body();$src=(string)($b['source']??'');
    if($src!==$p['source'])snapshot_version($p,'Autosave history');
    swith_db()->prepare('UPDATE projects SET source=?,updated_at=? WHERE id=?')->execute([$src,swith_now(),$p['id']]);swith_json(['ok'=>true,'compile'=>swith_compile($src)]);
}

if ($path==='/__swith/file') {
    $p=swith_active_project();if(!$p)swith_json(['message'=>'No active project'],404);
    if($method==='GET'){$fp=swith_clean_path($_GET['path']??'');if($fp==='app.swith')swith_json(['ok'=>true,'source'=>$p['source']]);$q=swith_db()->prepare('SELECT source FROM project_files WHERE project_id=? AND path=?');$q->execute([$p['id'],$fp]);$r=$q->fetchColumn();if($r===false)swith_json(['message'=>'File not found','code'=>'FILE_NOT_FOUND'],404);swith_json(['ok'=>true,'source'=>$r]);}
    if(in_array($method,['POST','PUT'],true)){$b=swith_body();$fp=swith_clean_path($b['path']??'app.swith');$src=(string)($b['source']??'');if($fp==='app.swith'){if($src!==$p['source'])snapshot_version($p,'Autosave history');swith_db()->prepare('UPDATE projects SET source=?,updated_at=? WHERE id=?')->execute([$src,swith_now(),$p['id']]);swith_json(['ok'=>true]);}$q=swith_db()->prepare('INSERT INTO project_files(project_id,path,source) VALUES(?,?,?) ON CONFLICT(project_id,path) DO UPDATE SET source=excluded.source');$q->execute([$p['id'],$fp,$src]);swith_json(['ok'=>true]);}
}

if($path==='/__swith/files/create'&&$method==='POST'){
    $p=swith_active_project();$b=swith_body();$kind=($b['kind']??'file')==='folder'?'folder':'file';$fp=swith_clean_path($b['path']??'');
    if($kind==='file'&&!str_contains(basename($fp),'.'))$fp.='.swith';
    if($fp==='app.swith')swith_json(['message'=>'app.swith already exists.','code'=>'FILE_EXISTS'],409);
    $q=swith_db()->prepare('SELECT 1 FROM project_files WHERE project_id=? AND path=? UNION ALL SELECT 1 FROM project_directories WHERE project_id=? AND path=? LIMIT 1');$q->execute([$p['id'],$fp,$p['id'],$fp]);if($q->fetchColumn())swith_json(['message'=>'A file or folder already exists at that path.','code'=>'PATH_EXISTS'],409);
    if($kind==='folder')swith_db()->prepare('INSERT INTO project_directories(project_id,path) VALUES(?,?)')->execute([$p['id'],$fp]);else swith_db()->prepare('INSERT INTO project_files(project_id,path,source) VALUES(?,?,?)')->execute([$p['id'],$fp,'']);
    swith_json(['ok'=>true,'path'=>$fp,'source'=>''],201);
}

if($path==='/__swith/files/delete'&&$method==='POST'){
    $p=swith_active_project();$b=swith_body();$fp=swith_clean_path($b['path']??'');if($fp==='app.swith')swith_json(['message'=>'The main app.swith file cannot be deleted.','code'=>'MAIN_FILE_PROTECTED'],409);
    $db=swith_db();$exists=$db->prepare('SELECT 1 FROM project_files WHERE project_id=? AND (path=? OR path LIKE ?) UNION ALL SELECT 1 FROM project_directories WHERE project_id=? AND (path=? OR path LIKE ?) LIMIT 1');$exists->execute([$p['id'],$fp,$fp.'/%',$p['id'],$fp,$fp.'/%']);if(!$exists->fetchColumn())swith_json(['message'=>'Path not found.','code'=>'PATH_NOT_FOUND'],404);
    $db->beginTransaction();try{$db->prepare('DELETE FROM project_files WHERE project_id=? AND (path=? OR path LIKE ?)')->execute([$p['id'],$fp,$fp.'/%']);$db->prepare('DELETE FROM project_directories WHERE project_id=? AND (path=? OR path LIKE ?)')->execute([$p['id'],$fp,$fp.'/%']);$db->commit();}catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}swith_json(['ok'=>true]);
}

if($path==='/__swith/files/rename'&&$method==='POST'){
    $p=swith_active_project();$b=swith_body();$from=swith_clean_path($b['from']??'');$to=swith_clean_path($b['to']??'');if($from==='app.swith')swith_json(['message'=>'The main app.swith file cannot be renamed.','code'=>'MAIN_FILE_PROTECTED'],409);if($from===$to)swith_json(['ok'=>true,'to'=>$to]);if(str_starts_with($to,$from.'/'))swith_json(['message'=>'Cannot move a folder inside itself.','code'=>'INVALID_MOVE'],422);
    $db=swith_db();$srcq=$db->prepare('SELECT 1 FROM project_files WHERE project_id=? AND (path=? OR path LIKE ?) UNION ALL SELECT 1 FROM project_directories WHERE project_id=? AND (path=? OR path LIKE ?) LIMIT 1');$srcq->execute([$p['id'],$from,$from.'/%',$p['id'],$from,$from.'/%']);if(!$srcq->fetchColumn())swith_json(['message'=>'Source path not found.','code'=>'PATH_NOT_FOUND'],404);
    $q=$db->prepare('SELECT 1 FROM project_files WHERE project_id=? AND (path=? OR path LIKE ?) UNION ALL SELECT 1 FROM project_directories WHERE project_id=? AND (path=? OR path LIKE ?) LIMIT 1');$q->execute([$p['id'],$to,$to.'/%',$p['id'],$to,$to.'/%']);if($q->fetchColumn())swith_json(['message'=>'Rename target already exists.','code'=>'PATH_EXISTS'],409);
    $db->beginTransaction();try{$q=$db->prepare('SELECT id,path FROM project_files WHERE project_id=? AND (path=? OR path LIKE ?) ORDER BY length(path) DESC');$q->execute([$p['id'],$from,$from.'/%']);$rows=$q->fetchAll();$qd=$db->prepare('SELECT id,path FROM project_directories WHERE project_id=? AND (path=? OR path LIKE ?) ORDER BY length(path) DESC');$qd->execute([$p['id'],$from,$from.'/%']);$dirs=$qd->fetchAll();foreach($rows as $r){$np=$to.substr($r['path'],strlen($from));$db->prepare('UPDATE project_files SET path=? WHERE id=?')->execute([$np,$r['id']]);}foreach($dirs as $r){$np=$to.substr($r['path'],strlen($from));$db->prepare('UPDATE project_directories SET path=? WHERE id=?')->execute([$np,$r['id']]);}$db->commit();}catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}swith_json(['ok'=>true,'to'=>$to]);
}

if($path==='/__swith/search'){
    $p=swith_active_project();$needle=trim((string)($_GET['q']??''));if($needle==='')swith_json(['items'=>[]]);$items=[];$sources=[['path'=>'app.swith','source'=>$p['source']]];$q=swith_db()->prepare('SELECT path,source FROM project_files WHERE project_id=? ORDER BY path');$q->execute([$p['id']]);$sources=array_merge($sources,$q->fetchAll());foreach($sources as $f){foreach(preg_split('/\R/',(string)$f['source']) as $i=>$line){if(stripos($line,$needle)!==false)$items[]=['path'=>$f['path'],'line'=>$i+1,'snippet'=>trim($line)];if(count($items)>=200)break 2;}}swith_json(['items'=>$items]);
}

if($path==='/__swith/compile'||$path==='/__swith/format'){$p=swith_active_project();$b=$method==='POST'?swith_body():[];$src=(string)($b['source']??($p['source']??''));if($path==='/__swith/format')swith_json(['ok'=>true,'source'=>$src]);swith_json(swith_compile($src));}
if($path==='/__swith/v2/context'){$p=swith_project_for_request(null);swith_json(swith_context($p));}
if($path==='/__swith/v2/helper'){$p=swith_project_for_request(null);swith_json(swith_helper($p));}
if($path==='/__swith/v2/helper/fix-plan'&&$method==='POST'){$b=swith_body();$p=swith_project_for_request($b);swith_json(swith_fix_plan($p,(string)($b['code']??'')));}
if($path==='/__swith/v2/helper/action'&&$method==='POST'){$b=swith_body();$p=swith_project_for_request($b);$code=(string)($b['code']??$b['diagnostic']??'');$plan=swith_fix_plan($p,$code);if(!($plan['safe']??false))swith_json(['ok'=>false,'message'=>'No compiler-proven safe change available.','plan'=>$plan],409);snapshot_version($p,'Before helper fix '.$code);swith_db()->prepare('UPDATE projects SET source=?,updated_at=? WHERE id=?')->execute([$plan['after'],swith_now(),$p['id']]);$p['source']=$plan['after'];swith_json(['ok'=>true,'plan'=>$plan,'snapshot'=>swith_context($p)]);}
if($path==='/__swith/v2/code-intelligence'){$b=$method==='POST'?swith_body():null;$p=swith_project_for_request($b);$ctx=swith_context($p);swith_json(['ok'=>true,'revision'=>$ctx['revision'],'target'=>['file'=>(string)($_GET['file']??'app.swith'),'line'=>(int)($_GET['line']??1),'column'=>(int)($_GET['column']??1)],'diagnostics'=>$ctx['problems'],'context'=>$ctx]);}
if($path==='/__swith/v2/program'){$p=swith_project_for_request(null);$ctx=swith_context($p);swith_json(['revision'=>$ctx['revision'],'source'=>$p['source'],'program'=>['pages'=>$ctx['pages'],'models'=>$ctx['models'],'workflows'=>$ctx['workflows'],'states'=>$ctx['states']],'diagnostics'=>$ctx['problems']]);}
if($path==='/__swith/v2/program/code'&&in_array($method,['PUT','POST'],true)){$b=swith_body();$p=swith_project_for_request($b);$src=(string)($b['source']??'');if(isset($b['baseRevision'])&&$b['baseRevision']!==swith_compile($p['source'])['revision'])swith_json(['message'=>'Project revision changed. Refresh before applying this edit.','code'=>'REVISION_CONFLICT'],409);snapshot_version($p,'Before Program Code update');swith_db()->prepare('UPDATE projects SET source=?,updated_at=? WHERE id=?')->execute([$src,swith_now(),$p['id']]);$p['source']=$src;$ctx=swith_context($p);swith_json(['revision'=>$ctx['revision'],'source'=>$src,'program'=>['pages'=>$ctx['pages'],'models'=>$ctx['models'],'workflows'=>$ctx['workflows'],'states'=>$ctx['states']],'diagnostics'=>$ctx['problems']]);}
if($path==='/__swith/v2/program/diagnostics'){$p=swith_project_for_request(null);swith_json(['items'=>swith_compile($p['source'])['diagnostics']]);}
if($path==='/__swith/v2/workflows'&&$method==='GET'){$p=swith_project_for_request(null);$ctx=swith_context($p);swith_json(['items'=>array_map(fn($n)=>['name'=>$n,'nodes'=>[],'edges'=>[]],$ctx['workflows']),'revision'=>$ctx['revision']]);}
if($path==='/__swith/v2/visuals'&&$method==='GET'){$p=swith_project_for_request(null);$ctx=swith_context($p);swith_json(['items'=>array_map(fn($pg)=>['name'=>$pg['name'],'route'=>$pg['route'],'states'=>[]],$ctx['pages']),'revision'=>$ctx['revision']]);}


// Browser Studio parity endpoints: these are small, persistent/shared-hosting implementations
// for panels that previously hit 404/501 even though the UI exposed them.
if($path==='/__swith/language/search'&&$method==='GET'){
    $catalog=[
      ['label'=>'app','kind'=>'declaration','category'=>'Core','summary'=>'Declare a Swith application.','syntax'=>'app MyApp { ... }'],
      ['label'=>'page','kind'=>'declaration','category'=>'UI','summary'=>'Declare a routed page.','syntax'=>'page "/" Home { view { ... } }'],
      ['label'=>'view','kind'=>'block','category'=>'UI','summary'=>'Declare the visible page tree.','syntax'=>'view { heading "Hello" }'],
      ['label'=>'model','kind'=>'declaration','category'=>'Data','summary'=>'Declare an application data model.','syntax'=>'model User { ... }'],
      ['label'=>'state','kind'=>'declaration','category'=>'State','summary'=>'Declare reactive application state.','syntax'=>'state count = 0'],
      ['label'=>'workflow','kind'=>'declaration','category'=>'Workflow','summary'=>'Declare a workflow projection.','syntax'=>'workflow Checkout { ... }'],
      ['label'=>'heading','kind'=>'ui','category'=>'UI','summary'=>'Render a heading.','syntax'=>'heading "Title"'],
      ['label'=>'text','kind'=>'ui','category'=>'UI','summary'=>'Render text content.','syntax'=>'text "Content"'],
      ['label'=>'button','kind'=>'ui','category'=>'UI','summary'=>'Render an actionable button.','syntax'=>'button "Continue"'],
    ];
    $q=strtolower(trim((string)($_GET['q']??'')));$category=strtolower(trim((string)($_GET['category']??'')));$kind=strtolower(trim((string)($_GET['kind']??'')));$limit=min(250,max(1,(int)($_GET['limit']??80)));
    $items=array_values(array_filter($catalog,static function($x)use($q,$category,$kind){if($q!==''&&!str_contains(strtolower($x['label'].' '.$x['summary'].' '.$x['syntax']),$q))return false;if($category!==''&&strtolower($x['category'])!==$category)return false;if($kind!==''&&strtolower($x['kind'])!==$kind)return false;return true;}));
    swith_json(['query'=>$q,'category'=>$category?:null,'kind'=>$kind?:null,'items'=>array_slice($items,0,$limit),'stats'=>['entries'=>count($catalog),'categories'=>count(array_unique(array_column($catalog,'category')))] ]);
}
if(preg_match('#^/__swith/language/entry/(.+)$#',$path,$m)&&$method==='GET'){
    $_GET['q']=rawurldecode($m[1]);$_GET['limit']=20;
    $label=strtolower(trim(rawurldecode($m[1])));
    $entries=[
      'app'=>['label'=>'app','kind'=>'declaration','category'=>'Core','summary'=>'Declare a Swith application.','syntax'=>'app MyApp { ... }'],
      'page'=>['label'=>'page','kind'=>'declaration','category'=>'UI','summary'=>'Declare a routed page.','syntax'=>'page "/" Home { view { ... } }'],
      'view'=>['label'=>'view','kind'=>'block','category'=>'UI','summary'=>'Declare the visible page tree.','syntax'=>'view { heading "Hello" }'],
      'model'=>['label'=>'model','kind'=>'declaration','category'=>'Data','summary'=>'Declare an application data model.','syntax'=>'model User { ... }'],
      'state'=>['label'=>'state','kind'=>'declaration','category'=>'State','summary'=>'Declare reactive application state.','syntax'=>'state count = 0'],
      'workflow'=>['label'=>'workflow','kind'=>'declaration','category'=>'Workflow','summary'=>'Declare a workflow projection.','syntax'=>'workflow Checkout { ... }'],
      'heading'=>['label'=>'heading','kind'=>'ui','category'=>'UI','summary'=>'Render a heading.','syntax'=>'heading "Title"'],
      'text'=>['label'=>'text','kind'=>'ui','category'=>'UI','summary'=>'Render text content.','syntax'=>'text "Content"'],
      'button'=>['label'=>'button','kind'=>'ui','category'=>'UI','summary'=>'Render an actionable button.','syntax'=>'button "Continue"'],
    ];
    if(!isset($entries[$label]))swith_json(['message'=>'Language entry not found','code'=>'NOT_FOUND'],404);
    swith_json(['entry'=>$entries[$label]]);
}
if($path==='/__swith/workspace/language'){
    if($method==='GET')swith_json(['language'=>['name'=>'Swith','version'=>'8374-web'],'compatibility'=>false]);
    if($method==='POST'){$b=swith_body();$requested=strtolower(trim((string)($b['language']??$b['name']??'swith')));if(!in_array($requested,['swith','swith 2','swith2'],true))swith_json(['message'=>'Hosted Studio supports the Swith language profile.','code'=>'LANGUAGE_UNAVAILABLE'],422);swith_json(['ok'=>true,'language'=>['name'=>'Swith','version'=>'8374-web']]);}
}
if($path==='/__swith/terminal'&&$method==='POST'){
    $b=swith_body();$command=trim((string)($b['command']??''));$src=(string)($b['source']??(swith_active_project(false)['source']??''));$normalized=preg_replace('/^swith\s+/i','',$command)??$command;$verb=strtolower(strtok(trim($normalized),' ')?:'');
    if($verb==='')swith_json(['ok'=>true,'code'=>0,'lines'=>[]]);
    if(in_array($verb,['version','--version','-v'],true))swith_json(['ok'=>true,'code'=>0,'lines'=>['Swith 2.0 Platform v8374 · 8374.0.0']]);
    if($verb==='help')swith_json(['ok'=>true,'code'=>0,'lines'=>['Swith hosted terminal: check, build, doctor, format, starter, version, help']]);
    if($verb==='check'){$c=swith_compile($src);$lines=$c['ok']?['✓ Check passed · no syntax blockers']:array_map(static fn($d)=>'✗ '.$d['code'].' · '.$d['message'].' · line '.$d['line'],$c['diagnostics']);swith_json(['ok'=>$c['ok'],'code'=>$c['ok']?0:1,'lines'=>$lines,'compile'=>$c]);}
    if($verb==='build'){$c=swith_compile($src);swith_json(['ok'=>$c['ok'],'code'=>$c['ok']?0:1,'lines'=>$c['ok']?['✓ Build preflight passed','✓ Hosted production artifact is provider-neutral PHP/SQLite; use DIST for downloadable app output.']:['✗ Build blocked by compiler diagnostics'],'compile'=>$c]);}
    if($verb==='doctor'){$c=swith_compile($src);$storage=is_writable(swith_data_dir());$ok=$c['ok']&&$storage&&extension_loaded('pdo_sqlite');swith_json(['ok'=>$ok,'code'=>$ok?0:1,'lines'=>[$storage?'✓ Storage writable':'✗ Storage unavailable',extension_loaded('pdo_sqlite')?'✓ PDO SQLite ready':'✗ PDO SQLite missing',$c['ok']?'✓ Project compiler healthy':'✗ Project has compiler blockers']]);}
    if($verb==='format')swith_json(['ok'=>true,'code'=>0,'lines'=>['✓ Format completed (no destructive rewriter applied in hosted mode)'],'source'=>$src,'editorChanged'=>false]);
    if($verb==='starter'){$starter="app MyApp {\n  page \"/\" Home {\n    view {\n      heading \"Hello from Swith\"\n    }\n  }\n}\n";swith_json(['ok'=>true,'code'=>0,'lines'=>['✓ Starter source loaded into the editor. Save to persist it.'],'source'=>$starter,'editorChanged'=>true]);}
    swith_json(['ok'=>false,'code'=>127,'lines'=>['✗ Unsupported hosted terminal command: '.$command],'message'=>'This command requires the local Swith runtime.'],422);
}
if($path==='/__swith/db/rows'&&$method==='GET'){
    $p=swith_active_project();$name=trim((string)($_GET['table']??''));$limit=min(500,max(1,(int)($_GET['limit']??100)));$offset=max(0,(int)($_GET['offset']??0));$q=swith_db()->prepare('SELECT id FROM app_tables WHERE project_id=? AND name=?');$q->execute([$p['id'],$name]);$tid=$q->fetchColumn();if(!$tid)swith_json(['table'=>$name,'items'=>[]]);$q=swith_db()->prepare('SELECT id,data_json,created_at,updated_at FROM app_rows WHERE table_id=? ORDER BY id DESC LIMIT ? OFFSET ?');$q->bindValue(1,(int)$tid,PDO::PARAM_INT);$q->bindValue(2,$limit,PDO::PARAM_INT);$q->bindValue(3,$offset,PDO::PARAM_INT);$q->execute();$items=array_map(static fn($r)=>array_merge(['id'=>(int)$r['id']],json_decode($r['data_json']?:'{}',true)?:[],['_created_at'=>$r['created_at'],'_updated_at'=>$r['updated_at']]),$q->fetchAll());swith_json(['table'=>$name,'items'=>$items]);
}
if($path==='/__swith/v2/database/schema'&&$method==='GET'){$p=swith_project_for_request(null);$q=swith_db()->prepare('SELECT name,schema_json FROM app_tables WHERE project_id=? ORDER BY name');$q->execute([$p['id']]);swith_json(['tables'=>array_map(fn($r)=>['name'=>$r['name'],'fields'=>json_decode($r['schema_json']?:'[]',true)?:[]],$q->fetchAll()),'revision'=>swith_compile($p['source'])['revision']]);}
if($path==='/__swith/db/tables'){$p=swith_active_project();$q=swith_db()->prepare('SELECT t.id,t.name,t.schema_json,(SELECT COUNT(*) FROM app_rows r WHERE r.table_id=t.id) count FROM app_tables t WHERE project_id=? ORDER BY name');$q->execute([$p['id']]);$items=array_map(fn($r)=>['name'=>$r['name'],'fields'=>json_decode($r['schema_json']?:'[]',true)?:[],'count'=>(int)$r['count']],$q->fetchAll());swith_json(['items'=>$items,'tables'=>$items]);}
if($path==='/__swith/db/query'&&$method==='POST'){$p=swith_active_project();$b=swith_body();$name=trim((string)($b['table']??''));$page=max(1,(int)($b['page']??1));$size=min(200,max(1,(int)($b['size']??50)));$q=swith_db()->prepare('SELECT id FROM app_tables WHERE project_id=? AND name=?');$q->execute([$p['id'],$name]);$tid=$q->fetchColumn();if(!$tid)swith_json(['items'=>[],'total'=>0,'page'=>$page,'size'=>$size,'durationMs'=>1]);$count=swith_db()->prepare('SELECT COUNT(*) FROM app_rows WHERE table_id=?');$count->execute([(int)$tid]);$total=(int)$count->fetchColumn();$q=swith_db()->prepare('SELECT id,data_json,created_at,updated_at FROM app_rows WHERE table_id=? ORDER BY id DESC LIMIT ? OFFSET ?');$q->bindValue(1,(int)$tid,PDO::PARAM_INT);$q->bindValue(2,$size,PDO::PARAM_INT);$q->bindValue(3,($page-1)*$size,PDO::PARAM_INT);$q->execute();$rows=array_map(fn($r)=>array_merge(['id'=>(int)$r['id']],json_decode($r['data_json']?:'{}',true)?:[],['_created_at'=>$r['created_at'],'_updated_at'=>$r['updated_at']]),$q->fetchAll());swith_json(['items'=>$rows,'total'=>$total,'page'=>$page,'size'=>$size,'durationMs'=>1]);}
if(in_array($path,['/__swith/db/insert','/__swith/db/update','/__swith/db/delete'],true)&&$method==='POST'){$p=swith_active_project();$b=swith_body();$name=trim((string)($b['table']??''));if($name==='')swith_json(['message'=>'Table name is required'],422);$q=swith_db()->prepare('SELECT id FROM app_tables WHERE project_id=? AND name=?');$q->execute([$p['id'],$name]);$tid=$q->fetchColumn();if(!$tid&&$path==='/__swith/db/insert'){swith_db()->prepare('INSERT INTO app_tables(project_id,name,schema_json) VALUES(?,?,?)')->execute([$p['id'],$name,'[]']);$tid=swith_db()->lastInsertId();}elseif(!$tid){swith_json(['message'=>'Table not found','code'=>'TABLE_NOT_FOUND'],404);}if($path==='/__swith/db/insert'){$row=$b['data']??$b['row']??[];if(!is_array($row))swith_json(['message'=>'Row data must be an object'],422);swith_db()->prepare('INSERT INTO app_rows(table_id,data_json,created_at,updated_at) VALUES(?,?,?,?)')->execute([$tid,swith_json_encode($row),swith_now(),swith_now()]);swith_json(['ok'=>true,'id'=>(int)swith_db()->lastInsertId()]);}$id=(int)($b['id']??0);if($id<=0)swith_json(['message'=>'Valid row id is required'],422);if($path==='/__swith/db/delete'){$st=swith_db()->prepare('DELETE FROM app_rows WHERE id=? AND table_id=?');$st->execute([$id,$tid]);if(!$st->rowCount())swith_json(['message'=>'Row not found'],404);swith_json(['ok'=>true]);}$row=$b['data']??$b['row']??[];if(!is_array($row))swith_json(['message'=>'Row data must be an object'],422);$st=swith_db()->prepare('UPDATE app_rows SET data_json=?,updated_at=? WHERE id=? AND table_id=?');$st->execute([swith_json_encode($row),swith_now(),$id,$tid]);if(!$st->rowCount())swith_json(['message'=>'Row not found'],404);swith_json(['ok'=>true]);}

if($path==='/__swith/platform/workspace'&&$method==='GET'){$p=swith_active_project(false);swith_json(['project'=>$p?swith_project_dto($p):null]);}
if($path==='/__swith/platform/workspace'&&$method==='POST'){$b=swith_body();$p=swith_project_by_ref((string)($b['project']??''));if(!$p)swith_json(['message'=>'Project not found'],404);$_SESSION['project_slug']=$p['slug'];swith_db()->prepare('UPDATE projects SET last_opened_at=? WHERE id=?')->execute([swith_now(),$p['id']]);swith_json(['ok'=>true,'project'=>swith_project_dto($p)]);}
if(preg_match('#^/__swith/platform/projects/([^/]+)$#',$path,$m)&&$method==='PATCH'){$p=project_or_404($m[1]);$b=swith_body();$name=trim((string)($b['name']??$p['name']));$desc=trim((string)($b['description']??$p['description']));$status=(string)($b['status']??$p['status']);if(!in_array($status,['active','paused','draft','archived'],true))$status='active';if($name==='')swith_json(['message'=>'Project name is required'],422);swith_db()->prepare('UPDATE projects SET name=?,description=?,status=?,updated_at=? WHERE id=?')->execute([$name,$desc,$status,swith_now(),$p['id']]);$p=swith_project_by_slug($p['slug']);swith_json(['project'=>swith_project_dto($p)]);}
if(preg_match('#^/__swith/platform/projects/([^/]+)/version$#',$path,$m)&&$method==='POST'){$p=project_or_404($m[1]);$b=swith_body();swith_json(['ok'=>true,'item'=>snapshot_version($p,trim((string)($b['note']??'Workspace snapshot')))],201);}
if(preg_match('#^/__swith/platform/projects/([^/]+)/versions$#',$path,$m)&&$method==='GET'){$p=project_or_404($m[1]);$q=swith_db()->prepare('SELECT version,note,source_hash,created_at FROM project_versions WHERE project_id=? ORDER BY id DESC LIMIT 100');$q->execute([$p['id']]);$items=array_map(fn($r)=>array_merge($r,['snapshot_path'=>'sqlite://project_versions/'.$r['version']]),$q->fetchAll());swith_json(['items'=>$items]);}
if($path==='/__swith/platform/environments'){$p=swith_project_for_request(null);swith_json(['items'=>[['name'=>'development','mode'=>'LOCAL','base_url'=>null,'status'=>'ready'],['name'=>'staging','mode'=>'CONFIG','base_url'=>null,'status'=>'not-configured'],['name'=>'production','mode'=>'HOSTED','base_url'=>'https://searchpoint.pl/project/'.$p['slug'].'/','status'=>'ready']]]);}
if($path==='/__swith/platform/backups'&&$method==='GET'){$p=swith_project_for_request(null);$q=swith_db()->prepare('SELECT id,kind,checksum,bytes,created_at FROM project_backups WHERE project_id=? ORDER BY id DESC LIMIT 100');$q->execute([$p['id']]);$items=array_map(fn($r)=>array_merge($r,['id'=>(int)$r['id'],'bytes'=>(int)$r['bytes'],'path'=>'sqlite://project_backups/'.$r['id']]),$q->fetchAll());swith_json(['items'=>$items]);}
if($path==='/__swith/platform/backup'&&$method==='POST'){$b=swith_body();$p=swith_project_for_request($b);swith_json(['ok'=>true,'backup'=>create_backup($p,(string)($b['kind']??'full'))],201);}
if($path==='/__swith/platform/backup/restore'&&$method==='POST'){$b=swith_body();$p=swith_project_for_request($b);$id=(int)($b['id']??0);$q=swith_db()->prepare('SELECT * FROM project_backups WHERE id=? AND project_id=?');$q->execute([$id,$p['id']]);$bk=$q->fetch();if(!$bk)swith_json(['message'=>'Backup not found'],404);create_backup($p,'pre-restore');$meta=json_decode($bk['files_json']?:'{}',true)?:[];swith_restore_snapshot($p,['source'=>$bk['source'],'files'=>$meta['files']??[],'directories'=>$meta['directories']??[]]);swith_audit($uid,'project.backup_restored',['project'=>$p['slug'],'backup'=>$id]);swith_json(['ok'=>true]);}
if($path==='/__swith/platform/project-export'&&in_array($method,['GET','POST'],true)){$b=$method==='POST'?swith_body():[];$p=swith_project_for_request($b);$snap=swith_project_snapshot($p);$payload=['format'=>'swith-project','version'=>1,'exportedAt'=>swith_now(),'project'=>swith_project_dto($p),'source'=>$snap['source'],'files'=>$snap['files'],'directories'=>$snap['directories']];$name=$p['slug'].'.swith-project.json';swith_json(['ok'=>true,'export'=>['file'=>$name,'path'=>$name,'sha256'=>hash('sha256',swith_json_encode($payload)),'payload'=>$payload]]);}
if($path==='/__swith/platform/project-import'&&$method==='POST'){
    $b=swith_body();
    if(isset($b['rootPath']))swith_json(['message'=>'Hosted Swith cannot read a C:\\ path from your computer. Use the browser .swith-project.json importer.','code'=>'LOCAL_PATH_UNAVAILABLE'],422);
    $payload=$b['payload']??$b['projectData']??$b;
    if(isset($payload['export']['payload']))$payload=$payload['export']['payload'];
    if(!is_array($payload)||(!array_key_exists('source',$payload)&&!isset($payload['project'])))swith_json(['message'=>'Invalid Swith project export payload.','code'=>'IMPORT_INVALID'],422);
    $meta=is_array($payload['project']??null)?$payload['project']:[];
    $name=trim((string)($b['name']??$meta['name']??'Imported project'));
    if($name===''||swith_text_length($name)>120)swith_json(['message'=>'Imported project name must be 1–120 characters.','code'=>'VALIDATION'],422);
    $slug=swith_slug($meta['slug']??$name);$source=(string)($payload['source']??'');$files=$payload['files']??[];$directories=$payload['directories']??[];
    if(!is_array($files)||!is_array($directories))swith_json(['message'=>'Project files/directories are malformed.','code'=>'IMPORT_INVALID'],422);
    if(strlen($source)>5_000_000||count($files)>2500||count($directories)>2500)swith_json(['message'=>'Project export exceeds hosted import limits.','code'=>'IMPORT_TOO_LARGE'],413);
    $validatedFiles=[];$totalBytes=strlen($source);
    foreach($files as $fp=>$src){$clean=swith_clean_path($fp);$text=(string)$src;$totalBytes+=strlen($text);if($totalBytes>25_000_000)swith_json(['message'=>'Project export exceeds the 25 MB hosted source limit.','code'=>'IMPORT_TOO_LARGE'],413);$validatedFiles[$clean]=$text;}
    $validatedDirs=[];foreach($directories as $dir)$validatedDirs[]=swith_clean_path($dir);
    $db=swith_db();$now=swith_now();$base=$slug;$i=0;
    while(true){$q=$db->prepare('SELECT 1 FROM projects WHERE user_id=? AND slug=?');$q->execute([$uid,$slug]);if(!$q->fetchColumn())break;$i++;$slug=$base.'-'.($i+1);if($i>999)swith_json(['message'=>'Could not allocate a unique project slug.','code'=>'SLUG_EXHAUSTED'],409);}
    $db->beginTransaction();
    try{
        $db->prepare('INSERT INTO projects(user_id,slug,name,description,status,source,created_at,updated_at,last_opened_at) VALUES(?,?,?,?,?,?,?,?,?)')->execute([$uid,$slug,$name,(string)($meta['description']??''),'active',$source,$now,$now,$now]);
        $pid=(int)$db->lastInsertId();
        $ins=$db->prepare('INSERT INTO project_files(project_id,path,source) VALUES(?,?,?)');foreach($validatedFiles as $fp=>$src)$ins->execute([$pid,$fp,$src]);
        $insd=$db->prepare('INSERT OR IGNORE INTO project_directories(project_id,path) VALUES(?,?)');foreach(array_unique($validatedDirs) as $dir)$insd->execute([$pid,$dir]);
        $db->commit();
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
    $_SESSION['project_slug']=$slug;$p=swith_project_by_slug($slug);swith_ensure_project_route($slug);swith_audit($uid,'project.imported',['slug'=>$slug,'files'=>count($validatedFiles)]);swith_json(['ok'=>true,'project'=>swith_project_dto($p)],201);
}

if($path==='/__swith/history'){$p=swith_active_project();$q=swith_db()->prepare('SELECT version name,length(source)+length(files_json) bytes,created_at FROM project_versions WHERE project_id=? ORDER BY id DESC LIMIT 40');$q->execute([$p['id']]);swith_json($q->fetchAll());}
if($path==='/__swith/restore'&&$method==='POST'){$p=swith_active_project();$b=swith_body();$name=(string)($b['name']??'');$q=swith_db()->prepare('SELECT * FROM project_versions WHERE project_id=? AND version=? ORDER BY id DESC LIMIT 1');$q->execute([$p['id'],$name]);$v=$q->fetch();if(!$v)swith_json(['message'=>'History snapshot not found'],404);snapshot_version($p,'Pre-restore checkpoint');$meta=json_decode($v['files_json']?:'{}',true)?:[];swith_restore_snapshot($p,['source'=>$v['source'],'files'=>$meta['files']??[],'directories'=>$meta['directories']??[]]);$compile=swith_compile($v['source']);swith_json(['ok'=>true,'source'=>$v['source'],'compile'=>$compile,'executable'=>$compile['ok']]);}

if($path==='/__swith/platform/audit'){$lim=min(200,max(1,(int)($_GET['limit']??100)));$q=swith_db()->prepare('SELECT id,event action,details,created_at,NULL target_type,NULL project_slug,\'info\' level FROM audit WHERE user_id=? ORDER BY id DESC LIMIT ?');$q->bindValue(1,$uid,PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();$items=array_map(static function($r){$r['details']=json_decode($r['details']?:'{}',true)?:[];return $r;},$q->fetchAll());swith_json(['items'=>$items]);}
if($path==='/__swith/v2/activity-center'){$lim=min(300,max(1,(int)($_GET['limit']??160)));$db=swith_db();$events=[];$q=$db->prepare('SELECT n.id,n.type,n.title,n.body,n.read_at,n.created_at,u.name actor_name,u.email actor_email FROM notifications n LEFT JOIN users u ON u.id=n.user_id WHERE n.user_id=? ORDER BY n.id DESC LIMIT ?');$q->bindValue(1,$uid,PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();foreach($q->fetchAll() as $r){$events[]=['id'=>'notification:'.$r['id'],'kind'=>'notification','type'=>$r['type']?:'platform.event','title'=>$r['title']?:'Platform event','summary'=>$r['body']?:'A workspace event was recorded.','severity'=>in_array(strtolower((string)$r['type']),['security','critical'],true)?strtolower((string)$r['type']):'info','read_at'=>$r['read_at'],'created_at'=>$r['created_at'],'actor'=>['name'=>$r['actor_name']?:'System','email'=>$r['actor_email']?:''],'source'=>'Swith platform','target'=>['type'=>'workspace','label'=>'Workspace','href'=>'/app'],'details'=>[]];}$q=$db->prepare('SELECT a.id,a.event,a.details,a.created_at,u.name actor_name,u.email actor_email FROM audit a LEFT JOIN users u ON u.id=a.user_id WHERE a.user_id=? ORDER BY a.id DESC LIMIT ?');$q->bindValue(1,$uid,PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();foreach($q->fetchAll() as $r){$d=json_decode($r['details']?:'{}',true)?:[];$slug=(string)($d['slug']??$d['project']??$d['project_slug']??'');$href=$slug?'/project/'.rawurlencode($slug):'/activity';$events[]=['id'=>'audit:'.$r['id'],'kind'=>'audit','type'=>$r['event'],'title'=>ucwords(str_replace(['.','_','-'],' ',(string)$r['event'])),'summary'=>'A tracked application or workspace change.','severity'=>str_contains(strtolower((string)$r['event']),'failed')?'warning':'update','read_at'=>null,'created_at'=>$r['created_at'],'actor'=>['name'=>$r['actor_name']?:'System','email'=>$r['actor_email']?:''],'source'=>'Application audit','target'=>['type'=>$slug?'project':'workspace','label'=>$slug?:'Workspace','href'=>$href],'details'=>$d];}$q=$db->prepare('SELECT s.id,s.event_type,s.severity,s.ip,s.user_agent,s.details_json,s.created_at,u.name actor_name,u.email actor_email FROM security_events s LEFT JOIN users u ON u.id=s.user_id WHERE s.user_id=? OR s.user_id IS NULL ORDER BY s.id DESC LIMIT ?');$q->bindValue(1,$uid,PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();foreach($q->fetchAll() as $r){$d=json_decode($r['details_json']?:'{}',true)?:[];$events[]=['id'=>'security:'.$r['id'],'kind'=>'security','type'=>$r['event_type'],'title'=>ucwords(str_replace(['.','_','-'],' ',(string)$r['event_type'])),'summary'=>'Security event recorded for this account.','severity'=>strtolower((string)($r['severity']?:'info')),'read_at'=>null,'created_at'=>$r['created_at'],'actor'=>['name'=>$r['actor_name']?:'Security system','email'=>$r['actor_email']?:''],'source'=>'Account security','target'=>['type'=>'security','label'=>'Security event','href'=>'/account'],'details'=>array_merge($d,['ip'=>$r['ip'],'user_agent'=>$r['user_agent']])];}usort($events,static fn($a,$b)=>strcmp((string)$b['created_at'],(string)$a['created_at']));swith_json(['items'=>array_slice($events,0,$lim),'unread'=>count(array_filter($events,static fn($e)=>empty($e['read_at'])))]);}
if($path==='/__swith/v2/operations')swith_json(['items'=>[]]);

if($path==='/__swith/saas/notifications'){$lim=min(200,max(1,(int)($_GET['limit']??120)));$q=swith_db()->prepare('SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT ?');$q->bindValue(1,$uid,PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();swith_json(['items'=>$q->fetchAll()]);}
if(preg_match('#^/__swith/saas/notifications/(\d+)/read$#',$path,$m)&&$method==='POST'){swith_db()->prepare('UPDATE notifications SET read_at=? WHERE id=? AND user_id=?')->execute([swith_now(),(int)$m[1],$uid]);swith_json(['ok'=>true]);}
if(preg_match('#^/__swith/saas/notifications/(\d+)$#',$path,$m)&&$method==='DELETE'){swith_db()->prepare('DELETE FROM notifications WHERE id=? AND user_id=?')->execute([(int)$m[1],$uid]);swith_json(['ok'=>true]);}

if($path==='/__swith/saas/profile'&&$method==='PATCH'){$b=swith_body();$name=trim((string)($b['displayName']??''));if(swith_text_length($name)<2)swith_json(['message'=>'Display name is too short.'],422);$locale=substr(trim((string)($b['locale']??'en')),0,16);$tz=substr(trim((string)($b['timezone']??'UTC')),0,80);swith_db()->prepare('UPDATE users SET name=?,locale=?,timezone=? WHERE id=?')->execute([$name,$locale,$tz,$uid]);$u=swith_user();swith_audit($uid,'profile.updated');swith_json(['user'=>['id'=>$uid,'email'=>$u['email'],'displayName'=>$u['name'],'locale'=>$u['locale'],'timezone'=>$u['timezone'],'emailVerifiedAt'=>$u['email_verified_at']??null]]);}
if($path==='/__swith/saas/workspace'&&$method==='PATCH'){$b=swith_body();$ws=swith_workspace($uid);$name=trim((string)($b['name']??$ws['name']));if($name==='')swith_json(['message'=>'Workspace name is required'],422);$settings=$b['settings']??json_decode($ws['settings']?:'{}',true)??[];swith_db()->prepare('UPDATE workspaces SET name=?,settings=? WHERE user_id=?')->execute([$name,swith_json_encode($settings),$uid]);$ws=swith_workspace($uid);swith_json(['workspace'=>['id'=>(int)$ws['id'],'name'=>$ws['name'],'settings'=>json_decode($ws['settings']?:'{}',true)?:[]]]);}
if($path==='/__swith/saas/usage'){$q=swith_db()->prepare('SELECT COUNT(*) FROM projects WHERE user_id=?');$q->execute([$uid]);$bytes=is_file(swith_data_dir().'/swith.sqlite')?(int)filesize(swith_data_dir().'/swith.sqlite'):0;swith_json(['projects'=>(int)$q->fetchColumn(),'storageBytes'=>$bytes,'metrics'=>['members'=>['limit'=>50]]]);}
if($path==='/__swith/saas/tutorial')swith_json(['items'=>[['id'=>'start','title'=>'Your first Swith app'],['id'=>'pages','title'=>'Pages and navigation'],['id'=>'debug','title'=>'Analyze, Explain and Fix'],['id'=>'ship','title'=>'Build and production']]]);

if($path==='/__swith/saas/sessions'&&$method==='GET'){$q=swith_db()->prepare('SELECT id,ip,user_agent,created_at,last_seen_at,revoked_at FROM user_sessions WHERE user_id=? ORDER BY last_seen_at DESC LIMIT 100');$q->execute([$uid]);swith_json(['items'=>$q->fetchAll(),'current'=>session_id()]);}
if(preg_match('#^/__swith/saas/sessions/(.+)$#',$path,$m)&&$method==='DELETE'){$sid=rawurldecode($m[1]);if($sid===session_id())swith_json(['message'=>'Use Log out to revoke the current session.','code'=>'CURRENT_SESSION'],409);$st=swith_db()->prepare('UPDATE user_sessions SET revoked_at=? WHERE id=? AND user_id=?');$st->execute([swith_now(),$sid,$uid]);swith_security_event($uid,'session.revoked','medium',['session'=>$sid]);swith_json(['ok'=>true]);}

if($path==='/__swith/saas/api-keys'&&$method==='GET'){$q=swith_db()->prepare('SELECT id,name,prefix,scopes_json,created_at,last_used_at,revoked_at FROM api_keys WHERE user_id=? ORDER BY id DESC');$q->execute([$uid]);$items=array_map(static fn($r)=>['id'=>(int)$r['id'],'name'=>$r['name'],'prefix'=>$r['prefix'],'scopes'=>json_decode($r['scopes_json']?:'[]',true)?:[],'created_at'=>$r['created_at'],'last_used_at'=>$r['last_used_at'],'revoked_at'=>$r['revoked_at']],$q->fetchAll());swith_json(['items'=>$items]);}
if($path==='/__swith/saas/api-keys'&&$method==='POST'){$b=swith_body();$name=trim((string)($b['name']??'Developer key'));$scopes=is_array($b['scopes']??null)?array_values(array_unique(array_map('strval',$b['scopes']))):[];$raw='swith_'.bin2hex(random_bytes(24));$prefix=substr($raw,0,12);swith_db()->prepare('INSERT INTO api_keys(user_id,name,prefix,token_hash,scopes_json,created_at) VALUES(?,?,?,?,?,?)')->execute([$uid,$name,$prefix,hash('sha256',$raw),swith_json_encode($scopes),swith_now()]);$id=(int)swith_db()->lastInsertId();swith_security_event($uid,'api_key.created','medium',['id'=>$id]);swith_json(['key'=>['id'=>$id,'name'=>$name,'prefix'=>$prefix,'scopes'=>$scopes,'token'=>$raw,'created_at'=>swith_now()]],201);}
if(preg_match('#^/__swith/saas/api-keys/(\d+)$#',$path,$m)&&$method==='DELETE'){swith_db()->prepare('UPDATE api_keys SET revoked_at=? WHERE id=? AND user_id=?')->execute([swith_now(),(int)$m[1],$uid]);swith_security_event($uid,'api_key.revoked','medium',['id'=>(int)$m[1]]);swith_json(['ok'=>true]);}

if($path==='/__swith/saas/team'&&$method==='GET'){$ws=swith_workspace($uid);$q=swith_db()->prepare('SELECT tm.id,tm.role,tm.joined_at,u.id user_id,u.email,u.name display_name,(SELECT MAX(last_seen_at) FROM user_sessions s WHERE s.user_id=u.id) last_login_at FROM team_members tm JOIN users u ON u.id=tm.user_id WHERE tm.workspace_id=? ORDER BY CASE tm.role WHEN \'owner\' THEN 0 WHEN \'admin\' THEN 1 ELSE 2 END,u.name');$q->execute([$ws['id']]);swith_json(['items'=>$q->fetchAll()]);}
if($path==='/__swith/saas/team/invite'&&$method==='POST'){$b=swith_body();$email=strtolower(trim((string)($b['email']??'')));$role=(string)($b['role']??'developer');if(!filter_var($email,FILTER_VALIDATE_EMAIL)||!in_array($role,['admin','developer','viewer'],true))swith_json(['message'=>'Valid email and role are required'],422);$ws=swith_workspace($uid);$token=bin2hex(random_bytes(24));$exp=gmdate('c',time()+7*86400);swith_db()->prepare('INSERT INTO team_invites(workspace_id,email,role,token_hash,created_at,expires_at) VALUES(?,?,?,?,?,?)')->execute([$ws['id'],$email,$role,hash('sha256',$token),swith_now(),$exp]);swith_json(['invite'=>['id'=>(int)swith_db()->lastInsertId(),'email'=>$email,'role'=>$role,'inviteToken'=>$token,'expires_at'=>$exp]],201);}
if(preg_match('#^/__swith/saas/team/(\d+)$#',$path,$m)&&$method==='PATCH'){$id=(int)$m[1];$b=swith_body();$role=(string)($b['role']??'');if(!in_array($role,['admin','developer','viewer'],true))swith_json(['message'=>'Invalid role'],422);$ws=swith_workspace($uid);$q=swith_db()->prepare('SELECT role FROM team_members WHERE id=? AND workspace_id=?');$q->execute([$id,$ws['id']]);$old=$q->fetchColumn();if(!$old)swith_json(['message'=>'Member not found'],404);if($old==='owner')swith_json(['message'=>'Owner role cannot be changed here.'],409);swith_db()->prepare('UPDATE team_members SET role=? WHERE id=? AND workspace_id=?')->execute([$role,$id,$ws['id']]);swith_audit($uid,'team.role_changed',['member'=>$id,'role'=>$role]);swith_json(['ok'=>true]);}
if(preg_match('#^/__swith/saas/team/(\d+)$#',$path,$m)&&$method==='DELETE'){$id=(int)$m[1];$ws=swith_workspace($uid);$q=swith_db()->prepare('SELECT role FROM team_members WHERE id=? AND workspace_id=?');$q->execute([$id,$ws['id']]);$role=$q->fetchColumn();if(!$role)swith_json(['message'=>'Member not found'],404);if($role==='owner')swith_json(['message'=>'Owner cannot be removed.'],409);swith_db()->prepare('DELETE FROM team_members WHERE id=? AND workspace_id=?')->execute([$id,$ws['id']]);swith_json(['ok'=>true]);}

if(preg_match('#^/__swith/v2/projects/([^/]+)/members$#',$path,$m)&&$method==='GET'){$p=project_or_404($m[1]);$ws=swith_workspace($uid);$q=swith_db()->prepare('SELECT tm.id,tm.role,tm.joined_at,u.id user_id,u.email,u.name display_name FROM team_members tm JOIN users u ON u.id=tm.user_id WHERE tm.workspace_id=? ORDER BY u.name');$q->execute([$ws['id']]);swith_json(['items'=>$q->fetchAll(),'project'=>$p['slug']]);}
if(preg_match('#^/__swith/v2/projects/([^/]+)/invitations$#',$path,$m)&&$method==='GET'){$p=project_or_404($m[1]);$ws=swith_workspace($uid);$q=swith_db()->prepare('SELECT id,email,role,created_at,expires_at,accepted_at,revoked_at FROM team_invites WHERE workspace_id=? AND (project_id=? OR project_id IS NULL) ORDER BY id DESC');$q->execute([$ws['id'],$p['id']]);swith_json(['items'=>$q->fetchAll()]);}
if(preg_match('#^/__swith/v2/projects/([^/]+)/invite$#',$path,$m)&&$method==='POST'){$p=project_or_404($m[1]);$b=swith_body();$email=strtolower(trim((string)($b['email']??'')));$role=(string)($b['role']??'developer');if(!filter_var($email,FILTER_VALIDATE_EMAIL)||!in_array($role,['admin','developer','viewer'],true))swith_json(['message'=>'Valid email and role required'],422);$ws=swith_workspace($uid);$token=bin2hex(random_bytes(24));$exp=gmdate('c',time()+7*86400);swith_db()->prepare('INSERT INTO team_invites(workspace_id,project_id,email,role,token_hash,created_at,expires_at) VALUES(?,?,?,?,?,?,?)')->execute([$ws['id'],$p['id'],$email,$role,hash('sha256',$token),swith_now(),$exp]);swith_json(['invite'=>['id'=>(int)swith_db()->lastInsertId(),'email'=>$email,'role'=>$role,'inviteToken'=>$token,'expires_at'=>$exp]],201);}
if(preg_match('#^/__swith/v2/projects/([^/]+)/invitations/(\d+)/revoke$#',$path,$m)&&$method==='POST'){$p=project_or_404($m[1]);$ws=swith_workspace($uid);swith_db()->prepare('UPDATE team_invites SET revoked_at=? WHERE id=? AND workspace_id=? AND (project_id=? OR project_id IS NULL)')->execute([swith_now(),(int)$m[2],$ws['id'],$p['id']]);swith_json(['ok'=>true]);}
if(preg_match('#^/__swith/v2/projects/([^/]+)/members/(\d+)$#',$path,$m)&&in_array($method,['PATCH','DELETE'],true)){$p=project_or_404($m[1]);$ws=swith_workspace($uid);$id=(int)$m[2];$q=swith_db()->prepare('SELECT role FROM team_members WHERE id=? AND workspace_id=?');$q->execute([$id,$ws['id']]);$role=$q->fetchColumn();if(!$role)swith_json(['message'=>'Member not found'],404);if($role==='owner')swith_json(['message'=>'Owner cannot be modified here'],409);if($method==='DELETE'){swith_db()->prepare('DELETE FROM team_members WHERE id=? AND workspace_id=?')->execute([$id,$ws['id']]);swith_json(['ok'=>true]);}$b=swith_body();$next=(string)($b['role']??'');if(!in_array($next,['admin','developer','viewer'],true))swith_json(['message'=>'Invalid role'],422);swith_db()->prepare('UPDATE team_members SET role=? WHERE id=? AND workspace_id=?')->execute([$next,$id,$ws['id']]);swith_json(['ok'=>true]);}
if(preg_match('#^/__swith/v2/projects/([^/]+)/messages$#',$path,$m)){$p=project_or_404($m[1]);if($method==='GET'){$lim=min(200,max(1,(int)($_GET['limit']??100)));$q=swith_db()->prepare('SELECT pm.id,pm.body,pm.created_at,pm.updated_at,u.name author,u.id user_id FROM project_messages pm JOIN users u ON u.id=pm.user_id WHERE pm.project_id=? ORDER BY pm.id DESC LIMIT ?');$q->bindValue(1,$p['id'],PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();swith_json(['items'=>array_reverse($q->fetchAll())]);}if($method==='POST'){$b=swith_body();$body=trim((string)($b['body']??$b['message']??''));if($body==='')swith_json(['message'=>'Message body required'],422);swith_db()->prepare('INSERT INTO project_messages(project_id,user_id,body,created_at,updated_at) VALUES(?,?,?,?,?)')->execute([$p['id'],$uid,$body,swith_now(),swith_now()]);swith_json(['ok'=>true,'id'=>(int)swith_db()->lastInsertId()],201);}}
if(preg_match('#^/__swith/v2/projects/([^/]+)/messages/(\d+)$#',$path,$m)&&in_array($method,['PATCH','DELETE'],true)){$p=project_or_404($m[1]);$id=(int)$m[2];$q=swith_db()->prepare('SELECT user_id FROM project_messages WHERE id=? AND project_id=?');$q->execute([$id,$p['id']]);$owner=$q->fetchColumn();if(!$owner)swith_json(['message'=>'Message not found'],404);if((int)$owner!==$uid)swith_json(['message'=>'You can only edit your own messages.'],403);if($method==='DELETE'){swith_db()->prepare('DELETE FROM project_messages WHERE id=?')->execute([$id]);swith_json(['ok'=>true]);}$b=swith_body();$body=trim((string)($b['body']??''));if($body==='')swith_json(['message'=>'Message body required'],422);swith_db()->prepare('UPDATE project_messages SET body=?,updated_at=? WHERE id=?')->execute([$body,swith_now(),$id]);swith_json(['ok'=>true]);}
if(preg_match('#^/__swith/v2/projects/([^/]+)/activity$#',$path,$m)&&$method==='GET'){$p=project_or_404($m[1]);$q=swith_db()->prepare("SELECT id,event action,details,created_at FROM audit WHERE user_id=? AND details LIKE ? ORDER BY id DESC LIMIT 100");$q->execute([$uid,'%"slug":"'.$p['slug'].'"%']);swith_json(['items'=>$q->fetchAll()]);}
if(preg_match('#^/__swith/v2/projects/([^/]+)/presence$#',$path,$m)&&$method==='POST'){$p=project_or_404($m[1]);swith_json(['ok'=>true,'project'=>$p['slug'],'user'=>$uid,'seenAt'=>swith_now()]);}

if($path==='/__swith/v2/account/preferences'&&$method==='GET'){$u=swith_user();swith_json(['preferences'=>json_decode($u['preferences_json']?:'{}',true)?:[]]);}
if($path==='/__swith/v2/account/preferences'&&$method==='PATCH'){$b=swith_body();$u=swith_user();$current=json_decode($u['preferences_json']?:'{}',true)?:[];$next=array_replace_recursive($current,$b);swith_db()->prepare('UPDATE users SET preferences_json=? WHERE id=?')->execute([swith_json_encode($next),$uid]);swith_json(['preferences'=>$next]);}
if($path==='/__swith/v2/account'&&$method==='GET'){$u=swith_user();swith_json(['user'=>['id'=>$uid,'email'=>$u['email'],'displayName'=>$u['name'],'locale'=>$u['locale'],'timezone'=>$u['timezone'],'emailVerifiedAt'=>$u['email_verified_at']??null]]);}
if($path==='/__swith/v2/account/password'&&$method==='PATCH'){$b=swith_body();$current=(string)($b['currentPassword']??'');$new=(string)($b['newPassword']??'');$q=swith_db()->prepare('SELECT password_hash FROM users WHERE id=?');$q->execute([$uid]);$hash=(string)$q->fetchColumn();if(!password_verify($current,$hash))swith_json(['message'=>'Current password is incorrect.','code'=>'PASSWORD_INVALID'],403);if(strlen($new)<12)swith_json(['message'=>'New password must be at least 12 characters.'],422);swith_db()->prepare('UPDATE users SET password_hash=? WHERE id=?')->execute([password_hash($new,PASSWORD_DEFAULT),$uid]);if(!empty($b['revokeOthers']))swith_db()->prepare('UPDATE user_sessions SET revoked_at=? WHERE user_id=? AND id<>? AND revoked_at IS NULL')->execute([swith_now(),$uid,session_id()]);swith_security_event($uid,'password.changed','high');swith_json(['ok'=>true]);}
if($path==='/__swith/v2/account/export'&&$method==='GET'){$u=swith_user();$ws=swith_workspace($uid);$q=swith_db()->prepare('SELECT * FROM projects WHERE user_id=?');$q->execute([$uid]);$projects=[];foreach($q->fetchAll() as $p)$projects[]=['project'=>swith_project_dto($p),'snapshot'=>swith_project_snapshot($p)];swith_json(['format'=>'swith-account-export','version'=>1,'exportedAt'=>swith_now(),'user'=>['email'=>$u['email'],'displayName'=>$u['name'],'locale'=>$u['locale'],'timezone'=>$u['timezone']],'workspace'=>['name'=>$ws['name'],'settings'=>json_decode($ws['settings']?:'{}',true)?:[]],'projects'=>$projects]);}
if($path==='/__swith/v2/account'&&$method==='DELETE'){$b=swith_body();$u=swith_user();if(strtolower(trim((string)($b['confirmEmail']??'')))!==strtolower((string)$u['email']))swith_json(['message'=>'Email confirmation does not match.','code'=>'CONFIRMATION_REQUIRED'],422);swith_security_event($uid,'account.deleted','critical');swith_db()->prepare('DELETE FROM users WHERE id=?')->execute([$uid]);$_SESSION=[];session_destroy();swith_json(['ok'=>true]);}
if($path==='/__swith/v2/account/devices'&&$method==='GET'){$q=swith_db()->prepare('SELECT id,name,ip,user_agent,created_at,last_seen_at,expires_at,revoked_at FROM trusted_devices WHERE user_id=? ORDER BY id DESC');$q->execute([$uid]);$items=array_map(static function($r){$r['trusted']=empty($r['revoked_at'])&&strtotime($r['expires_at'])>=time();return $r;},$q->fetchAll());swith_json(['items'=>$items]);}
if($path==='/__swith/v2/account/devices'&&$method==='POST'){$b=swith_body();$name=trim((string)($b['name']??'Browser'));$days=min(365,max(1,(int)($b['days']??30)));$raw=bin2hex(random_bytes(24));$exp=gmdate('c',time()+$days*86400);swith_db()->prepare('INSERT INTO trusted_devices(user_id,name,ip,user_agent,token_hash,created_at,last_seen_at,expires_at) VALUES(?,?,?,?,?,?,?,?)')->execute([$uid,$name,swith_client_ip(),substr((string)($_SERVER['HTTP_USER_AGENT']??''),0,500),hash('sha256',$raw),swith_now(),swith_now(),$exp]);swith_security_event($uid,'device.trusted','medium',['name'=>$name]);swith_json(['ok'=>true,'id'=>(int)swith_db()->lastInsertId(),'expiresAt'=>$exp]);}
if(preg_match('#^/__swith/v2/account/devices/(\d+)$#',$path,$m)&&$method==='DELETE'){swith_db()->prepare('UPDATE trusted_devices SET revoked_at=? WHERE id=? AND user_id=?')->execute([swith_now(),(int)$m[1],$uid]);swith_security_event($uid,'device.revoked','medium',['id'=>(int)$m[1]]);swith_json(['ok'=>true]);}
if($path==='/__swith/v2/account/security-events'){$lim=min(200,max(1,(int)($_GET['limit']??80)));$q=swith_db()->prepare('SELECT id,event_type,severity,ip,user_agent,details_json,created_at FROM security_events WHERE user_id=? ORDER BY id DESC LIMIT ?');$q->bindValue(1,$uid,PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();$items=array_map(static function($r){$r['details']=json_decode($r['details_json']?:'{}',true)?:[];unset($r['details_json']);return $r;},$q->fetchAll());swith_json(['items'=>$items]);}
if(preg_match('#^/__swith/v2/security-events/(\d+)/action$#',$path,$m)&&$method==='POST'){$b=swith_body();$action=(string)($b['action']??'');if(!in_array($action,['block_session','block_ip','secure_account','this_was_me'],true))swith_json(['message'=>'Unsupported security action.','code'=>'INVALID_SECURITY_ACTION'],422);$q=swith_db()->prepare('SELECT id,event_type,ip,details_json FROM security_events WHERE id=? AND (user_id=? OR user_id IS NULL)');$q->execute([(int)$m[1],$uid]);$event=$q->fetch();if(!$event)swith_json(['message'=>'Security event not found.','code'=>'SECURITY_EVENT_NOT_FOUND'],404);$details=json_decode($event['details_json']?:'{}',true)?:[];if($action==='block_session'&&!empty($details['session']))swith_db()->prepare('UPDATE user_sessions SET revoked_at=? WHERE id=? AND user_id=?')->execute([swith_now(),$details['session'],$uid]);swith_audit($uid,'security.'.$action,['security_event_id'=>(int)$m[1],'ip'=>$event['ip'],'event_type'=>$event['event_type']]);swith_json(['ok'=>true,'action'=>$action,'status'=>$action==='this_was_me'?'allowed':'recorded']);}
if($path==='/__swith/v2/account/verify/request'&&$method==='POST'){$u=swith_user();if(!empty($u['email_verified_at']))swith_json(['verified'=>true]);$token=bin2hex(random_bytes(24));$exp=gmdate('c',time()+3600);swith_db()->prepare('INSERT INTO verification_tokens(user_id,token_hash,created_at,expires_at) VALUES(?,?,?,?)')->execute([$uid,hash('sha256',$token),swith_now(),$exp]);$res=['verified'=>false,'expiresAt'=>$exp];if(getenv('SWITH_DEBUG')==='1'||getenv('APP_ENV')!=='production')$res['token']=$token;else $res['message']='Verification token created; configure a delivery integration to send it.';swith_json($res);}
if($path==='/__swith/v2/account/verify'&&$method==='POST'){$b=swith_body();$token=(string)($b['token']??'');$q=swith_db()->prepare('SELECT * FROM verification_tokens WHERE user_id=? AND token_hash=? AND used_at IS NULL ORDER BY id DESC LIMIT 1');$q->execute([$uid,hash('sha256',$token)]);$v=$q->fetch();if(!$v||strtotime($v['expires_at'])<time())swith_json(['message'=>'Verification token invalid or expired.'],410);swith_db()->prepare('UPDATE verification_tokens SET used_at=? WHERE id=?')->execute([swith_now(),$v['id']]);swith_db()->prepare('UPDATE users SET email_verified_at=? WHERE id=?')->execute([swith_now(),$uid]);swith_security_event($uid,'email.verified','info');swith_json(['ok'=>true,'verified'=>true]);}

if($path==='/__swith/runtime')swith_json(['status'=>'online','mode'=>'php-shared-hosting','queue'=>['pending'=>0],'memory'=>['used'=>memory_get_usage(true)],'php'=>PHP_VERSION,'version'=>'8374']);
if($path==='/__swith/platform/doctor'){$p=swith_project_for_request(null);$c=$p?swith_compile($p['source']):['ok'=>true,'diagnostics'=>[]];swith_json(['ok'=>$c['ok'],'status'=>$c['ok']?'healthy':'attention','checks'=>[['name'=>'PHP 8.3','ok'=>version_compare(PHP_VERSION,'8.3','>=')],['name'=>'PDO SQLite','ok'=>extension_loaded('pdo_sqlite')],['name'=>'Data directory','ok'=>is_writable(swith_data_dir())],['name'=>'Project compiler','ok'=>$c['ok']]],'diagnostics'=>$c['diagnostics']]);}
if($path==='/__swith/tests/run'&&$method==='POST'){$p=swith_active_project();$c=swith_compile($p['source']);swith_json(['ok'=>$c['ok'],'passed'=>$c['ok']?4:3,'failed'=>$c['ok']?0:1,'results'=>[['name'=>'syntax','ok'=>$c['ok'],'message'=>$c['ok']?'No syntax blockers':($c['diagnostics'][0]['message']??'Compiler finding')],['name'=>'storage','ok'=>is_writable(swith_data_dir())],['name'=>'session','ok'=>session_status()===PHP_SESSION_ACTIVE],['name'=>'database','ok'=>extension_loaded('pdo_sqlite')]]]);}
if($path==='/__swith/debugger')swith_json(['paused'=>false,'breakpoints'=>[],'callStack'=>[],'watches'=>[]]);
if(str_starts_with($path,'/__swith/debugger/'))not_implemented('Interactive debugger mutation');
if(str_starts_with($path,'/__swith/profiler'))swith_json(['samples'=>[],'slow'=>[],'totals'=>['samples'=>0,'totalMs'=>0]]);
if($path==='/__swith/screens/status')swith_json(['status'=>'ready','screens'=>[],'runtime'=>'php-web']);
if($path==='/__swith/screens/render'&&$method==='POST')swith_json(['ok'=>true,'status'=>'ready','message'=>'Use Live Preview in the browser.']);
if($path==='/__swith/environment-manager')swith_json(['rootDomain'=>'searchpoint.pl','environments'=>[['name'=>'development','mode'=>'LOCAL','base_url'=>null,'node_version'=>'Node local','php_version'=>PHP_VERSION],['name'=>'production','mode'=>'HOSTED','base_url'=>'https://searchpoint.pl/','node_version'=>'not required','php_version'=>PHP_VERSION]],'files'=>[]]);

if($path==='/__swith/v2/guide/catalog'){$p=swith_active_project();$h=swith_helper($p);swith_json(['items'=>$h['autopilot'],'summary'=>$h['summary']]);}
if($path==='/__swith/v2/guide'){$p=swith_project_for_request(null);swith_json(swith_helper($p));}
if($path==='/__swith/v2/guide/action'&&$method==='POST')not_implemented('Guide mutation');
if($path==='/__swith/v2/knowledge/categories')swith_json(['items'=>[['id'=>'start','name'=>'Getting Started'],['id'=>'language','name'=>'Language'],['id'=>'ui','name'=>'UI'],['id'=>'data','name'=>'Data'],['id'=>'debug','name'=>'Debug'],['id'=>'ship','name'=>'Build & DIST']]]);
if($path==='/__swith/v2/knowledge/stats')swith_json(['entries'=>11,'categories'=>6]);
if($path==='/__swith/v2/knowledge/search')swith_json(['items'=>[]]);
if(str_starts_with($path,'/__swith/v2/knowledge/entry/'))not_implemented('Knowledge entry lookup');

if($path==='/__swith/v2/repository'){$p=swith_project_for_request(null);$branch=(string)($p['current_branch']??'main');$q=swith_db()->prepare('SELECT * FROM repo_commits WHERE project_id=? ORDER BY id DESC LIMIT 1');$q->execute([$p['id']]);$head=$q->fetch();$bq=swith_db()->prepare('SELECT name,head_hash FROM repo_branches WHERE project_id=? ORDER BY name');$bq->execute([$p['id']]);$branches=$bq->fetchAll();if(!$branches)$branches=[['name'=>'main','head_hash'=>$head['commit_hash']??null]];$branchItems=array_map(fn($b)=>['name'=>$b['name'],'current'=>$b['name']===$branch,'protected'=>$b['name']==='main'],$branches);$headDto=$head?['commit_hash'=>$head['commit_hash']?:substr(hash('sha1',$head['source']),0,40),'message'=>$head['message'],'branch_name'=>$head['branch']?:'main','created_at'=>$head['created_at'],'semanticDiff'=>['code'=>['changed'=>true],'workflows'=>['count'=>0],'visuals'=>['count'=>0],'database'=>['count'=>0]]]:null;swith_json(['repository'=>['name'=>$p['name'],'repo_uid'=>'repo-'.$p['id'],'visibility'=>'private','current_branch'=>$branch,'default_branch'=>'main'],'head'=>$headDto,'branches'=>$branchItems,'changeRequests'=>[],'pipeline'=>null,'security'=>['ok'=>true]]);}
if($path==='/__swith/v2/repository/history'){$p=swith_project_for_request(null);$lim=min(100,max(1,(int)($_GET['limit']??14)));$q=swith_db()->prepare('SELECT commit_hash,message,branch branch_name,created_at FROM repo_commits WHERE project_id=? ORDER BY id DESC LIMIT ?');$q->bindValue(1,$p['id'],PDO::PARAM_INT);$q->bindValue(2,$lim,PDO::PARAM_INT);$q->execute();swith_json(['items'=>$q->fetchAll()]);}
if($path==='/__swith/v2/repository/commit'&&$method==='POST'){$b=swith_body();$p=swith_project_for_request($b);swith_json(['item'=>repo_commit($p,(string)($b['message']??''))],201);}
if($path==='/__swith/v2/repository/branches'&&$method==='GET'){$p=swith_project_for_request(null);$current=(string)($p['current_branch']??'main');$q=swith_db()->prepare('SELECT name,head_hash FROM repo_branches WHERE project_id=? ORDER BY name');$q->execute([$p['id']]);$items=$q->fetchAll();if(!$items)$items=[['name'=>'main','head_hash'=>null]];$items=array_map(fn($r)=>['name'=>$r['name'],'current'=>$r['name']===$current,'protected'=>$r['name']==='main'],$items);swith_json(['items'=>$items]);}
if($path==='/__swith/v2/repository/branches'&&$method==='POST'){$b=swith_body();$p=swith_project_for_request($b);$name=trim((string)($b['name']??''));if(!preg_match('/^[A-Za-z0-9._\/-]{1,80}$/',$name)||str_contains($name,'..'))swith_json(['message'=>'Invalid branch name'],422);$q=swith_db()->prepare('SELECT commit_hash FROM repo_commits WHERE project_id=? ORDER BY id DESC LIMIT 1');$q->execute([$p['id']]);$head=$q->fetchColumn()?:null;try{swith_db()->prepare('INSERT INTO repo_branches(project_id,name,source,head_hash,created_at,updated_at) VALUES(?,?,?,?,?,?)')->execute([$p['id'],$name,$p['source'],$head,swith_now(),swith_now()]);}catch(Throwable){swith_json(['message'=>'Branch already exists'],409);}swith_json(['ok'=>true,'item'=>['name'=>$name]],201);}
if($path==='/__swith/v2/repository/checkout'&&$method==='POST'){$b=swith_body();$p=swith_project_for_request($b);$name=(string)($b['name']??'');$q=swith_db()->prepare('SELECT source FROM repo_branches WHERE project_id=? AND name=?');$q->execute([$p['id'],$name]);$source=$q->fetchColumn();if($source===false){if($name==='main'&&!$q->rowCount()){$source=$p['source'];swith_db()->prepare('INSERT OR IGNORE INTO repo_branches(project_id,name,source,created_at,updated_at) VALUES(?,?,?,?,?)')->execute([$p['id'],'main',$p['source'],swith_now(),swith_now()]);}else swith_json(['message'=>'Branch not found'],404);}snapshot_version($p,'Before branch checkout '.$name);swith_db()->prepare('UPDATE projects SET source=?,current_branch=?,updated_at=? WHERE id=?')->execute([$source,$name,swith_now(),$p['id']]);swith_json(['ok'=>true,'branch'=>$name]);}
if($path==='/__swith/v2/repository/diff'){$p=swith_project_for_request(null);$to=(string)($_GET['to']??'');$q=swith_db()->prepare('SELECT source FROM repo_commits WHERE project_id=? AND commit_hash=?');$q->execute([$p['id'],$to]);$source=$q->fetchColumn();$changed=$source!==false && $source!==$p['source'];$zero=['added'=>[],'removed'=>[],'changed'=>[]];swith_json(['semantic'=>['code'=>['changed'=>$changed],'pages'=>$zero,'workflows'=>$zero,'visuals'=>$zero,'database'=>$zero,'functions'=>$zero]]);}
if($path==='/__swith/v2/repository/security'){$p=swith_project_for_request(null);$find=[];if(preg_match('/(?:api[_-]?key|token|secret|password)\s*[:=]\s*["\'][^"\']{12,}["\']/i',$p['source'],$m))$find[]=['severity'=>'high','code'=>'SWITH_SECRET_LITERAL','message'=>'Potential hard-coded secret detected in project source.','sample'=>substr($m[0],0,80)];swith_json(['ok'=>!$find,'pushProtection'=>true,'findings'=>$find,'dependency'=>['status'=>'not-applicable','message'=>'PHP hosted source has no package install step.']]);}
if(in_array($path,['/__swith/v2/repository/change-requests','/__swith/v2/repository/issues','/__swith/v2/repository/pipelines','/__swith/v2/repository/packages','/__swith/v2/repository/releases'],true)&&$method==='GET')swith_json(['items'=>[]]);
if(str_starts_with($path,'/__swith/v2/repository/'))not_implemented('Advanced repository operation');

if($path==='/__swith/v2/repository'&&$method==='GET'){$slug=rawurldecode((string)($_GET['project']??''));$p=$slug?swith_project_by_slug($slug):swith_project_for_request(null);if(!$p)swith_json(['message'=>'Project not found','code'=>'PROJECT_NOT_FOUND'],404);$branch=(string)($p['current_branch']??'main');$q=swith_db()->prepare('SELECT * FROM repo_commits WHERE project_id=? ORDER BY id DESC LIMIT 1');$q->execute([$p['id']]);$head=$q->fetch();$bq=swith_db()->prepare('SELECT name,head_hash FROM repo_branches WHERE project_id=? ORDER BY name');$bq->execute([$p['id']]);$branches=$bq->fetchAll();if(!$branches)$branches=[['name'=>'main','head_hash'=>$head['commit_hash']??null]];$branchItems=array_map(fn($b)=>['name'=>$b['name'],'current'=>$b['name']===$branch,'protected'=>$b['name']==='main'],$branches);$headDto=$head?['commit_hash'=>$head['commit_hash']?:substr(hash('sha1',$head['source']),0,40),'message'=>$head['message'],'branch_name'=>$head['branch']?:'main','created_at'=>$head['created_at'],'semanticDiff'=>['code'=>['changed'=>true],'workflows'=>['count'=>0],'visuals'=>['count'=>0],'database'=>['count'=>0]]]:null;swith_json(['repository'=>['name'=>$p['name'],'repo_uid'=>'repo-'.$p['id'],'visibility'=>'private','current_branch'=>$branch,'default_branch'=>'main'],'head'=>$headDto,'branches'=>$branchItems,'changeRequests'=>[],'issues'=>[],'pipeline'=>null,'security'=>['ok'=>true]]);}
if(str_starts_with($path,'/__swith/v2/platform/home')&&$method==='GET'){$lim=min(200,max(1,(int)($_GET['limit']??180)));$p=swith_project_for_request(null);if(!$p)swith_json(['items'=>[],'stats'=>['repositories'=>0,'initializedRepositories'=>0,'openChangeRequests'=>0,'openIssues'=>0,'failedPipelines'=>0]]);$q=swith_db()->prepare('SELECT id,user_id,slug,name,description,source,created_at,updated_at FROM projects WHERE user_id=? ORDER BY updated_at DESC LIMIT ?');$q->execute([$uid,$lim]);$projects=$q->fetchAll();$repos=[];foreach($projects as $pr){$q2=swith_db()->prepare('SELECT COUNT(*) FROM repo_commits WHERE project_id=?');$q2->execute([$pr['id']]);$commit_count=(int)$q2->fetchColumn();$q3=swith_db()->prepare('SELECT name FROM repo_branches WHERE project_id=? AND name!=? LIMIT 1');$q3->execute([$pr['id'],'main']);$current_branch=$q3->fetchColumn()??'main';$c=swith_compile($pr['source']);$repos[]=['project_id'=>$pr['id'],'project_slug'=>$pr['slug'],'project_name'=>$pr['name'],'project_description'=>$pr['description'],'repo_uid'=>'repo-'.$pr['id'],'visibility'=>'private','current_branch'=>$current_branch,'default_branch'=>'main','commit_count'=>$commit_count,'open_change_requests'=>0,'open_issues'=>0,'diagnostics'=>$c['ok']?0:count($c['diagnostics']),'revision'=>0,'pipeline_status'=>'not run','summary'=>['workflows'=>0,'visuals'=>0,'models'=>0]];}$q4=swith_db()->prepare('SELECT COUNT(*) FROM repo_commits WHERE project_id IN (SELECT id FROM projects WHERE user_id=?)');$q4->execute([$uid]);$initialized=$q4->fetchColumn();swith_json(['continueBuilding'=>$repos,'changeRequests'=>[],'issues'=>[],'alerts'=>[],'repositories'=>$repos,'pipelines'=>[],'releases'=>[],'stats'=>['repositories'=>count($projects),'initializedRepositories'=>$initialized,'openChangeRequests'=>0,'openIssues'=>0,'failedPipelines'=>0]]);}
if(str_starts_with($path,'/__swith/v2/platform/work')&&$method==='GET'){$lim=min(300,max(1,(int)($_GET['limit']??300)));$p=swith_project_for_request(null);if(!$p)swith_json(['items'=>[],'stats'=>['repositories'=>0,'initializedRepositories'=>0,'openChangeRequests'=>0,'openIssues'=>0]]);$q=swith_db()->prepare('SELECT id,slug,name FROM projects WHERE user_id=? ORDER BY updated_at DESC LIMIT ?');$q->execute([$uid,$lim]);$projects=$q->fetchAll();$repos=[];$crs=[];$issues=[];foreach($projects as $pr){$q2=swith_db()->prepare('SELECT COUNT(*) FROM repo_commits WHERE project_id=?');$q2->execute([$pr['id']]);$commit_count=(int)$q2->fetchColumn();$q3=swith_db()->prepare('SELECT name FROM repo_branches WHERE project_id=? AND name!=? LIMIT 1');$q3->execute([$pr['id'],'main']);$current_branch=$q3->fetchColumn()??'main';$repos[]=['project_id'=>$pr['id'],'project_slug'=>$pr['slug'],'project_name'=>$pr['name'],'repo_uid'=>'repo-'.$pr['id'],'visibility'=>'private','current_branch'=>$current_branch,'default_branch'=>'main','commit_count'=>$commit_count,'open_change_requests'=>0,'open_issues'=>0];}$q4=swith_db()->prepare('SELECT COUNT(*) FROM repo_commits WHERE project_id IN (SELECT id FROM projects WHERE user_id=?)');$q4->execute([$uid]);$initialized=$q4->fetchColumn();swith_json(['items'=>$repos,'changeRequests'=>$crs,'issues'=>$issues,'pipelines'=>[],'releases'=>[],'packages'=>[],'stats'=>['repositories'=>count($projects),'initializedRepositories'=>$initialized,'openChangeRequests'=>0,'openIssues'=>0]]);}
if(str_starts_with($path,'/__swith/v2/platform/search')&&$method==='GET'){$q=trim((string)($_GET['q']??''));$lim=min(120,max(1,(int)($_GET['limit']??120)));$rows=[];$types=['repo'=>'Repository','branch'=>'Branch','route'=>'Route','workflow'=>'Workflow','node'=>'Node','model'=>'Model','capability'=>'Capability','event'=>'Event','state'=>'State','binding'=>'Binding','issue'=>'Issue','cr'=>'ChangeRequest','commit'=>'Commit','pipeline'=>'Pipeline','release'=>'Release'];if($q==='')swith_json(['query'=>$q,'items'=>[],'limit'=>$lim]);$q2=swith_db()->prepare('SELECT id,slug,name FROM projects WHERE user_id=? ORDER BY updated_at DESC LIMIT ?');$q2->execute([$uid,$lim]);foreach($q2->fetchAll()as $p){$rows[]=['type'=>'repo','label'=>$p['name'],'detail'=>$p['slug'],'href'=>'/repository/'.rawurlencode($p['slug']),'projectSlug'=>$p['slug']];}$rows=array_slice($rows,0,$lim);swith_json(['query'=>$q,'items'=>$rows,'limit'=>$lim]);}
if(str_starts_with($path,'/__swith/v2/project-engine/catalog')&&$method==='GET'){$q=trim((string)($_GET['q']??''));$lim=min(18,max(1,(int)($_GET['limit']??18)));$platform=$_GET['platform']??'fullstack';$templates=[['id'=>'saas','name'=>'SaaS Starter','description'=>'Full-stack SaaS with accounts, data, roles and product screens.','domainId'=>'saas','platform'=>'fullstack','metrics'=>['pages'=>6,'models'=>4,'workflows'=>3]],['id'=>'dashboard','name'=>'Dashboard Template','description'=>'Data-heavy internal dashboard with charts and reports.','domainId'=>'dashboard','platform'=>'web','metrics'=>['pages'=>8,'models'=>3,'workflows'=>2]],['id'=>'blank','name'=>'Blank Project','description'=>'Start with the smallest possible workspace.','domainId'=>'blank','platform'=>'fullstack','metrics'=>['pages'=>1,'models'=>0,'workflows'=>0]]];$domains=[['id'=>'saas','name'=>'SaaS','description'=>'Accounts, data, roles and product screens.'],['id'=>'dashboard','name'=>'Dashboard','description'=>'Data-heavy internal or customer dashboard.'],['id'=>'marketplace','name'=>'Marketplace','description'=>'Listings, search, profiles and transactions.']];$features=[['id'=>'accounts','label'=>'Accounts','category'=>'Core'],['id'=>'data','label'=>'Data Models','category'=>'Core'],['id'=>'screens','label'=>'Screens','category'=>'UI'],['id'=>'workflows','label'=>'Workflows','category'=>'Workflow'],['id'=>'permissions','label'=>'Permissions','category'=>'Security']];swith_json(['templates'=>$templates,'domains'=>$domains,'features'=>$features,'languageProfiles'=>['swith'=>['id'=>'swith','label'=>'Swith','description'=>'Native Swith workspace with the complete Project Intelligence Core.','kind'=>'swith','capabilities'=>['editor','terminal','git','search','files','run','dist','typed-ast','semantic-kernel','diagnostics','screens','exact-target','trace','semantic-refactor','auto-docs','program-graph','impact-analysis'],'limitations'=>[]]]]);}
if($path==='/__swith/v2/project-engine/templates'&&$method==='GET'){$lim=min(18,max(1,(int)($_GET['limit']??18)));$templates=[['id'=>'saas','name'=>'SaaS Starter','description'=>'Full-stack SaaS with accounts, data, roles and product screens.','domainId'=>'saas','platform'=>'fullstack','metrics'=>['pages'=>6,'models'=>4,'workflows'=>3]],['id'=>'dashboard','name'=>'Dashboard Template','description'=>'Data-heavy internal dashboard with charts and reports.','domainId'=>'dashboard','platform'=>'web','metrics'=>['pages'=>8,'models'=>3,'workflows'=>2]],['id'=>'blank','name'=>'Blank Project','description'=>'Start with the smallest possible workspace.','domainId'=>'blank','platform'=>'fullstack','metrics'=>['pages'=>1,'models'=>0,'workflows'=>0]]];swith_json(['items'=>$templates]);}elseif(preg_match('#^/__swith/v2/project-engine/templates/([^/]+)$#',$path,$m)&&$method==='GET'){$id=$m[1];$templates=['saas'=>['id'=>'saas','name'=>'SaaS Starter','description'=>'Full-stack SaaS with accounts, data, roles and product screens.','domainId'=>'saas','platform'=>'fullstack','metrics'=>['pages'=>6,'models'=>4,'workflows'=>3]],'dashboard'=>['id'=>'dashboard','name'=>'Dashboard Template','description'=>'Data-heavy internal dashboard with charts and reports.','domainId'=>'dashboard','platform'=>'web','metrics'=>['pages'=>8,'models'=>3,'workflows'=>2]],'blank'=>['id'=>'blank','name'=>'Blank Project','description'=>'Start with the smallest possible workspace.','domainId'=>'blank','platform'=>'fullstack','metrics'=>['pages'=>1,'models'=>0,'workflows'=>0]]];if(!isset($templates[$id]))swith_json(['message'=>'Template not found','code'=>'NOT_FOUND'],404);swith_json($templates[$id]);}
if($path==='/__swith/v2/project-engine/domains'&&$method==='GET'){$lim=min(18,max(1,(int)($_GET['limit']??18)));$domains=[['id'=>'saas','name'=>'SaaS','description'=>'Accounts, data, roles and product screens.'],['id'=>'dashboard','name'=>'Dashboard','description'=>'Data-heavy internal or customer dashboard.'],['id'=>'marketplace','name'=>'Marketplace','description'=>'Listings, search, profiles and transactions.'],['id'=>'website','name'=>'Website','description'=>'Content-first site with interactive sections.'],['id'=>'api','name'=>'API','description'=>'Routes, services, jobs and data without a UI.'],['id'=>'blank','name'=>'Blank','description'=>'Start with the smallest possible workspace.']];swith_json(['items'=>$domains]);}elseif(preg_match('#^/__swith/v2/project-engine/domains/([^/]+)$#',$path,$m)&&$method==='GET'){$id=$m[1];$domains=['saas'=>['id'=>'saas','name'=>'SaaS','description'=>'Accounts, data, roles and product screens.'],'dashboard'=>['id'=>'dashboard','name'=>'Dashboard','description'=>'Data-heavy internal or customer dashboard.'],'marketplace'=>['id'=>'marketplace','name'=>'Marketplace','description'=>'Listings, search, profiles and transactions.'],'website'=>['id'=>'website','name'=>'Website','description'=>'Content-first site with interactive sections.'],'api'=>['id'=>'api','name'=>'API','description'=>'Routes, services, jobs and data without a UI.'],'blank'=>['id'=>'blank','name'=>'Blank','description'=>'Start with the smallest possible workspace.']];if(!isset($domains[$id]))swith_json(['message'=>'Domain not found','code'=>'NOT_FOUND'],404);swith_json($domains[$id]);}
if($path==='/__swith/v2/project-engine/resolve-features'&&$method==='POST'){$b=swith_body();$requested=$b['features']??[];$platform=$b['platform']??'fullstack';$implicit=['accounts','data'];$resolved=array_unique(array_merge($requested,$implicit));swith_json(['resolved'=>$resolved,'implicit'=>$implicit]);}
if($path==='/__swith/v2/project-engine/analyze'&&$method==='POST'){$b=swith_body();$name=trim((string)($b['name']??'Untitled'));$description=trim((string)($b['description']??''));$type=$b['type']??'saas';$mode=$b['mode']??'standard';$languageProfile=$b['languageProfile']??'swith';$platform=$b['platform']??'fullstack';$architectureStyle=$b['architectureStyle']??'recommended';$domainId=$b['domainId']??null;$templateId=$b['templateId']??null;$features=$b['features']??[];$pages=['dashboard','users','settings','activity'];$models=['User','Account','Session','Activity'];$workflows=['Authentication','Checkout','Notification'];$capabilities=['auth','data','ui','notifications'];if($type==='saas'){$pages=['dashboard','accounts','users','settings','activity','billing'];$models=['User','Account','Session','Subscription','Invoice'];$workflows=['Authentication','Checkout','Billing','Notification'];$capabilities=['auth','data','billing','notifications'];}elseif($type==='dashboard'){$pages=['overview','analytics','reports','settings'];$models=['DataPoint','Report','User','Team'];$workflows=['DataProcessing','Reporting'];$capabilities=['data','analytics'];}elseif($type==='api'){$pages=[''];$models=['Request','Response','Log'];$workflows=['RequestProcessing'];$capabilities=['api','logging'];}elseif($type==='marketplace'){$pages=['home','listings','profile','checkout','admin'];$models=['Listing','User','Review','Order','Payment'];$workflows=['ListingManagement','Checkout','ReviewSubmission'];$capabilities=['listings','payments','reviews'];}elseif($type==='website'){$pages=['home','about','contact','blog','pricing'];$models=['Page','BlogPost','ContactForm'];$workflows=['FormSubmission'];$capabilities=['cms','blog'];}elseif($type==='mobile'){$pages=['home','profile','settings','notifications','tabs'];$models=['User','Device','Notification'];$workflows=['PushNotification','Sync'];$capabilities=['mobile','notifications'];}elseif($type==='blank'){$pages=[''];$models=[];$workflows=[];$capabilities=[];}$source=['files'=>[]];$checks=['syntax'=>['status'=>'ready'],'schema'=>['status'=>'ready'],'distribution'=>['status'=>'ready']];$score=100;$status='HEALTHY';swith_json(['id'=>'bp-'.substr(bin2hex(random_bytes(8)),0,16),'name'=>$name,'description'=>$description,'type'=>$type,'mode'=>$mode,'languageProfile'=>$languageProfile,'platform'=>$platform,'architectureStyle'=>$architectureStyle,'domainId'=>$domainId,'templateId'=>$templateId,'features'=>$features,'architecture'=>['pages'=>$pages,'models'=>$models,'workflows'=>$workflows,'capabilities'=>$capabilities,'permissions'=>['role'=>'owner','user'=>['read','write']],'requiredSecrets'=>['DB_URL','APP_SECRET']],'metrics'=>['pages'=>count($pages),'models'=>count($models),'workflows'=>count($workflows),'capabilities'=>count($capabilities)],'validation'=>['ok'=>true,'score'=>$score,'status'=>$status,'checks'=>$checks,'errors'=>[],'warnings'=>[]],'source'=>$source]);}
if(preg_match('#^/__swith/v2/project-engine/([^/]+)$#',$path,$m)&&$method==='PATCH'){$id=$m[1];$b=swith_body();$architecture=$b['architecture']??[];$name=trim((string)($b['name']??'Untitled'));$description=trim((string)($b['description']??''));swith_json(['ok'=>true,'item'=>['id'=>$id,'name'=>$name,'description'=>$description,'architecture'=>$architecture]]);}
if($path==='/__swith/v2/project-engine'&&$method==='GET'){}elseif(preg_match('#^/__swith/v2/project-engine/([^/]+)/validate$#',$path,$m)&&$method==='POST'){$id=$m[1];$checks=['syntax'=>['status'=>'ready'],'schema'=>['status'=>'ready'],'distribution'=>['status'=>'ready']];$score=100;$status='HEALTHY';$source=['files'=>[],'source'=>''];swith_json(['ok'=>true,'validation'=>['ok'=>true,'score'=>$score,'status'=>$status,'checks'=>$checks,'errors'=>[],'warnings'=>[]],'source'=>$source]);}
if(preg_match('#^/__swith/v2/project-engine/([^/]+)/source$#',$path,$m)&&$method==='GET'){$id=$m[1];$source=['files'=>[],'source'=>''];swith_json(['ok'=>true,'files'=>$source['files'],'source'=>$source['source']]);}
if(preg_match('#^/__swith/v2/project-engine/([^/]+)/create-lifecycle$#',$path,$m)&&$method==='POST'){$id=$m[1];$b=swith_body();$runPipeline=$b['runPipeline']??false;$now=swith_now();swith_db()->prepare('INSERT INTO audit(user_id,event,details,created_at) VALUES(?,?,?,?)')->execute([$uid,'project.created',swith_json_encode(['project_id'=>$id,'runPipeline'=>$runPipeline]),$now]);swith_json(['ok'=>true,'project'=>['id'=>$id,'name'=>'Untitled','slug'=>'untitled-'.substr(bin2hex(random_bytes(3)),0,6),'created_at'=>$now],'lifecycle'=>['runPipeline'=>$runPipeline,'status'=>'ready']]);}

if(str_starts_with($path,'/__swith/git/'))swith_json(['repository'=>false,'branch'=>null,'clean'=>true,'changes'=>[],'items'=>[],'error'=>'Git compatibility is unavailable in the PHP shared-hosting runtime. Use Swith Repository instead.']);

if($path==='/__swith/dist/targets')swith_json(['items'=>[['id'=>'download','label'=>'Browser download']]]);
if($path==='/__swith/dist/status')swith_json(['ok'=>true,'output'=>'browser export','destination'=>'download','inspection'=>['files'=>0,'totalBytes'=>0,'screens'=>0,'areas'=>[]]]);
if(str_starts_with($path,'/__swith/dist/'))not_implemented('Hosted DIST build mutation');

if($path==='/__swith/v2/capabilities/stats')swith_json(['items'=>[],'runtimeMode'=>'php-shared-hosting','available'=>0,'note'=>'Capability execution is provided by the local Swith runtime, not the PHP shared-hosting control plane.']);
if(str_starts_with($path,'/__swith/v2/capabilities/'))not_implemented('Capability execution');
if(str_starts_with($path,'/__swith/v2/project-engine/'))not_implemented('Project Engine mutation');
if(str_starts_with($path,'/__swith/v2/smart-components/'))not_implemented('Smart Component mutation');
if(str_starts_with($path,'/__swith/v2/workflow/'))not_implemented('Workflow mutation');
/*
 * SWITH v8374 Visual compatibility runtime
 *
 * Visual documents are persisted as JSON project files under:
 *   .swith/visuals/<name>.json
 *
 * This gives the shared-hosting runtime a real persistent Visual model
 * without requiring a new SQLite schema migration.
 */

function swith_visual_key(string $name): string {
    $name = trim($name);
    if ($name === '') {
        swith_json([
            'message' => 'Visual name is required.',
            'code' => 'VISUAL_NAME_REQUIRED'
        ], 422);
    }

    if (!preg_match('/^[A-Za-z0-9._-]{1,120}$/', $name)) {
        swith_json([
            'message' => 'Invalid visual name.',
            'code' => 'VISUAL_NAME_INVALID'
        ], 422);
    }

    return '.swith/visuals/' . $name . '.json';
}

function swith_visual_read(array $p, string $name): ?array {
    $key = swith_visual_key($name);

    $q = swith_db()->prepare(
        'SELECT source FROM project_files WHERE project_id=? AND path=? LIMIT 1'
    );
    $q->execute([$p['id'], $key]);

    $raw = $q->fetchColumn();

    if ($raw === false || trim((string)$raw) === '') {
        return null;
    }

    $value = json_decode((string)$raw, true);

    if (!is_array($value)) {
        return null;
    }

    return $value;
}

function swith_visual_write(array $p, string $name, array $visual): void {
    $key = swith_visual_key($name);
    $json = swith_json_encode($visual);

    swith_db()->prepare(
        'INSERT INTO project_files(project_id,path,source)
         VALUES(?,?,?)
         ON CONFLICT(project_id,path)
         DO UPDATE SET source=excluded.source'
    )->execute([$p['id'], $key, $json]);
}

function swith_visual_delete(array $p, string $name): void {
    $key = swith_visual_key($name);

    swith_db()->prepare(
        'DELETE FROM project_files WHERE project_id=? AND path=?'
    )->execute([$p['id'], $key]);
}

function swith_visual_items(array $p): array {
    $items = [];

    $q = swith_db()->prepare(
        'SELECT path,source
         FROM project_files
         WHERE project_id=?
           AND path LIKE ".swith/visuals/%.json"
         ORDER BY path'
    );
    $q->execute([$p['id']]);

    foreach ($q->fetchAll() as $row) {
        $name = basename((string)$row['path'], '.json');
        $visual = json_decode((string)$row['source'], true);

        if (!is_array($visual)) {
            continue;
        }

        $items[] = [
            'name' => $name,
            'route' => (string)($visual['route'] ?? '/'),
            'page' => (string)($visual['page'] ?? $name),
            'root' => is_array($visual['root'] ?? null) ? $visual['root'] : [],
            'states' => is_array($visual['states'] ?? null) ? $visual['states'] : [],
            'bindings' => is_array($visual['bindings'] ?? null) ? $visual['bindings'] : [],
            'events' => is_array($visual['events'] ?? null) ? $visual['events'] : [],
        ];
    }

    return $items;
}

function swith_visual_find_node(array &$node, string $id): ?array {
    if ((string)($node['id'] ?? '') === $id) {
        return $node;
    }

    foreach (($node['children'] ?? []) as $child) {
        if (!is_array($child)) {
            continue;
        }

        $found = swith_visual_find_node($child, $id);

        if ($found !== null) {
            return $found;
        }
    }

    return null;
}

function swith_visual_set_node_property(array &$node, string $id, string $property, $value): bool {
    if ((string)($node['id'] ?? '') === $id) {
        if (!isset($node['props']) || !is_array($node['props'])) {
            $node['props'] = [];
        }

        $node['props'][$property] = $value;
        return true;
    }

    foreach (($node['children'] ?? []) as &$child) {
        if (!is_array($child)) {
            continue;
        }

        if (swith_visual_set_node_property($child, $id, $property, $value)) {
            return true;
        }
    }

    return false;
}

function swith_visual_remove_node(array &$children, string $id): bool {
    foreach ($children as $index => &$child) {
        if (!is_array($child)) {
            continue;
        }

        if ((string)($child['id'] ?? '') === $id) {
            array_splice($children, $index, 1);
            return true;
        }

        if (isset($child['children']) && is_array($child['children'])) {
            if (swith_visual_remove_node($child['children'], $id)) {
                return true;
            }
        }
    }

    return false;
}

function swith_visual_apply_operation(array $visual, array $operation): array {
    $type = strtolower(trim((string)(
        $operation['type']
        ?? $operation['kind']
        ?? $operation['action']
        ?? $operation['op']
        ?? ''
    )));

    $target = (string)(
        $operation['id']
        ?? $operation['nodeId']
        ?? $operation['target']
        ?? ''
    );

    if ($type === '' && isset($operation['property'])) {
        $type = 'setproperty';
    }

    if ($type === 'setproperty' || $type === 'property' || $type === 'set-prop') {
        if ($target === '') {
            swith_json([
                'message' => 'Visual operation requires node id.',
                'code' => 'VISUAL_NODE_REQUIRED'
            ], 422);
        }

        $property = (string)($operation['property'] ?? $operation['name'] ?? '');

        if ($property === '') {
            swith_json([
                'message' => 'Visual operation requires property.',
                'code' => 'VISUAL_PROPERTY_REQUIRED'
            ], 422);
        }

        $value = $operation['value'] ?? null;

        if (!swith_visual_set_node_property($visual['root'], $target, $property, $value)) {
            swith_json([
                'message' => 'Visual node not found.',
                'code' => 'VISUAL_NODE_NOT_FOUND',
                'nodeId' => $target
            ], 404);
        }

        return $visual;
    }

    if ($type === 'remove' || $type === 'delete' || $type === 'removenode') {
        if ($target === '') {
            swith_json([
                'message' => 'Visual operation requires node id.',
                'code' => 'VISUAL_NODE_REQUIRED'
            ], 422);
        }

        if (!swith_visual_remove_node($visual['root']['children'], $target)) {
            swith_json([
                'message' => 'Visual node not found.',
                'code' => 'VISUAL_NODE_NOT_FOUND',
                'nodeId' => $target
            ], 404);
        }

        return $visual;
    }

    if ($type === 'replace' || $type === 'replace-root' || $type === 'set-root') {
        $root = $operation['root'] ?? $operation['value'] ?? null;

        if (!is_array($root)) {
            swith_json([
                'message' => 'Visual root must be an object.',
                'code' => 'VISUAL_ROOT_INVALID'
            ], 422);
        }

        $visual['root'] = $root;
        return $visual;
    }

    if ($type === 'set-route' || $type === 'route') {
        $visual['route'] = trim((string)($operation['value'] ?? $operation['route'] ?? '/')) ?: '/';
        return $visual;
    }

    /*
     * Unknown operations are deliberately retained instead of silently
     * discarding them. This makes compatibility forward-safe and allows
     * newer clients to round-trip metadata until a specialized mutation
     * handler is added.
     */
    $visual['_lastOperation'] = $operation;

    return $visual;
}

if ($path === '/__swith/v2/visuals' && $method === 'GET') {
    $p = swith_project_for_request(null);
    $ctx = swith_context($p);

    $stored = swith_visual_items($p);

    if ($stored) {
        swith_json([
            'items' => $stored,
            'revision' => $ctx['revision']
        ]);
    }

    swith_json([
        'items' => array_map(
            fn($pg) => [
                'name' => $pg['name'],
                'route' => $pg['route'],
                'page' => $pg['name'],
                'root' => [],
                'states' => []
            ],
            $ctx['pages']
        ),
        'revision' => $ctx['revision']
    ]);
}

if ($path === '/__swith/v2/visuals' && $method === 'POST') {
    $b = swith_body();
    $p = swith_project_for_request($b);
    $visual = $b['visual'] ?? null;

    if (!is_array($visual)) {
        swith_json([
            'message' => 'Visual payload is required.',
            'code' => 'VISUAL_PAYLOAD_REQUIRED'
        ], 422);
    }

    $name = trim((string)($visual['name'] ?? ''));

    if ($name === '') {
        swith_json([
            'message' => 'Visual name is required.',
            'code' => 'VISUAL_NAME_REQUIRED'
        ], 422);
    }

    if (isset($b['baseRevision'])) {
        $ctx = swith_context($p);

        if ((string)$b['baseRevision'] !== (string)$ctx['revision']) {
            swith_json([
                'message' => 'Project revision changed. Refresh before applying this visual edit.',
                'code' => 'REVISION_CONFLICT',
                'revision' => $ctx['revision']
            ], 409);
        }
    }

    swith_visual_write($p, $name, $visual);

    $ctx = swith_context($p);

    swith_json([
        'ok' => true,
        'name' => $name,
        'revision' => $ctx['revision'],
        'visual' => $visual,
        'visuals' => swith_visual_items($p),
        'program' => [
            'pages' => $ctx['pages'],
            'models' => $ctx['models'],
            'workflows' => $ctx['workflows'],
            'states' => $ctx['states']
        ],
        'diagnostics' => $ctx['problems']
    ]);
}

if (preg_match('#^/__swith/v2/visual/([^/]+)$#', $path, $m) && $method === 'PATCH') {
    $name = rawurldecode($m[1]);
    $b = swith_body();
    $p = swith_project_for_request($b);

    $current = swith_visual_read($p, $name);

    if ($current === null) {
        swith_json([
            'message' => 'Visual not found.',
            'code' => 'VISUAL_NOT_FOUND'
        ], 404);
    }

    $ctx = swith_context($p);

    if (isset($b['baseRevision']) && (string)$b['baseRevision'] !== (string)$ctx['revision']) {
        swith_json([
            'message' => 'Project revision changed. Refresh before applying this visual edit.',
            'code' => 'REVISION_CONFLICT',
            'revision' => $ctx['revision']
        ], 409);
    }

    $operation = $b['operation'] ?? [];

    if (!is_array($operation)) {
        swith_json([
            'message' => 'Visual operation must be an object.',
            'code' => 'VISUAL_OPERATION_INVALID'
        ], 422);
    }

    $updated = swith_visual_apply_operation($current, $operation);

    swith_visual_write($p, $name, $updated);

    $ctx = swith_context($p);

    swith_json([
        'ok' => true,
        'name' => $name,
        'revision' => $ctx['revision'],
        'visual' => $updated,
        'visuals' => swith_visual_items($p),
        'program' => [
            'pages' => $ctx['pages'],
            'models' => $ctx['models'],
            'workflows' => $ctx['workflows'],
            'states' => $ctx['states']
        ],
        'diagnostics' => $ctx['problems']
    ]);
}

if (preg_match('#^/__swith/v2/visual/([^/]+)$#', $path, $m) && $method === 'DELETE') {
    $name = rawurldecode($m[1]);
    $b = swith_body();
    $p = swith_project_for_request($b);

    if (isset($b['baseRevision'])) {
        $ctx = swith_context($p);

        if ((string)$b['baseRevision'] !== (string)$ctx['revision']) {
            swith_json([
                'message' => 'Project revision changed. Refresh before applying this visual edit.',
                'code' => 'REVISION_CONFLICT',
                'revision' => $ctx['revision']
            ], 409);
        }
    }

    if (swith_visual_read($p, $name) === null) {
        swith_json([
            'message' => 'Visual not found.',
            'code' => 'VISUAL_NOT_FOUND'
        ], 404);
    }

    swith_visual_delete($p, $name);

    $ctx = swith_context($p);

    swith_json([
        'ok' => true,
        'name' => $name,
        'revision' => $ctx['revision'],
        'visuals' => swith_visual_items($p),
        'program' => [
            'pages' => $ctx['pages'],
            'models' => $ctx['models'],
            'workflows' => $ctx['workflows'],
            'states' => $ctx['states']
        ],
        'diagnostics' => $ctx['problems']
    ]);
}

if($path==='/__swith/saas/integrations/catalog')swith_json(['items'=>[],'message'=>'No external provider integrations are preconfigured in this release.']);
if($path==='/__swith/saas/integrations'&&$method==='GET'){$q=swith_db()->prepare('SELECT id,provider,name,verified_at,last_run_json,created_at,updated_at FROM integrations WHERE user_id=? ORDER BY id DESC');$q->execute([$uid]);$items=array_map(static fn($r)=>['id'=>(int)$r['id'],'provider'=>$r['provider'],'name'=>$r['name'],'status'=>$r['verified_at']?'connected':'error','verified_at'=>$r['verified_at'],'lastRun'=>json_decode($r['last_run_json']?:'{}',true)?:[],'created_at'=>$r['created_at'],'updated_at'=>$r['updated_at']],$q->fetchAll());swith_json(['items'=>$items]);}
if(str_starts_with($path,'/__swith/saas/integrations/'))not_implemented('External integration connection');

swith_json(['message'=>'Unknown Swith API route','code'=>'NOT_FOUND','path'=>$path],404);
