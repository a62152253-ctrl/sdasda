<?php
declare(strict_types=1);

ini_set('display_errors', '0');
error_reporting(E_ALL);

const SWITH_RELEASE = '8374';

function swith_load_env(): void {
    static $loaded = false;
    if ($loaded) return;
    $loaded = true;
    $home = getenv('HOME') ?: getenv('USERPROFILE') ?: '/home/serwer2665582';
    $file = rtrim($home, '/') . '/swith-production.env';
    if (!is_file($file) || !is_readable($file)) return;
    $lines = file($file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) continue;
        [$key, $value] = explode('=', $line, 2);
        $key = trim($key);
        $value = trim($value);
        if (!preg_match('/^[A-Z][A-Z0-9_]*$/', $key)) continue;
        if (getenv($key) !== false) continue;
        putenv($key . '=' . $value);
        $_ENV[$key] = $value;
        $_SERVER[$key] = $value;
    }
}
swith_load_env();

function swith_text_length(string $value): int {
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function swith_json_encode(mixed $value): string {
    $json = json_encode($value, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($json === false) throw new RuntimeException('JSON encoding failed: ' . json_last_error_msg());
    return $json;
}

function swith_json(mixed $value, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('X-Swith-Release: ' . SWITH_RELEASE);
    if (!empty($_SERVER['HTTP_X_SWITH_REQUEST_ID'])) {
        header('X-Swith-Request-Id: ' . preg_replace('/[^A-Za-z0-9._:-]/', '', (string)$_SERVER['HTTP_X_SWITH_REQUEST_ID']));
    }
    echo swith_json_encode($value);
    exit;
}

function swith_now(): string { return gmdate('c'); }

function swith_data_dir(): string {
    $base = getenv('SWITH_DATA_DIR');
    if (!$base) {
        $home = getenv('HOME') ?: '/home/serwer2665582';
        $base = rtrim($home, '/') . '/swith-data';
    }
    $base = rtrim((string)$base, '/');
    if ($base === '' || $base === '/' || $base === '/home') throw new RuntimeException('Unsafe Swith data directory');
    if (!is_dir($base) && !mkdir($base, 0700, true) && !is_dir($base)) throw new RuntimeException('Cannot create Swith data directory');
    if (!is_writable($base)) throw new RuntimeException('Swith data directory is not writable');
    return $base;
}

function swith_table_columns(PDO $db, string $table): array {
    $safe = preg_replace('/[^A-Za-z0-9_]/', '', $table);
    $rows = $db->query("PRAGMA table_info($safe)")->fetchAll();
    return array_column($rows, 'name');
}

function swith_ensure_column(PDO $db, string $table, string $name, string $definition): void {
    if (in_array($name, swith_table_columns($db, $table), true)) return;
    $safeTable = preg_replace('/[^A-Za-z0-9_]/', '', $table);
    $safeName = preg_replace('/[^A-Za-z0-9_]/', '', $name);
    $db->exec("ALTER TABLE $safeTable ADD COLUMN $safeName $definition");
}

function swith_migrate(PDO $db): void {
    $db->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  locale TEXT DEFAULT 'en',
  timezone TEXT DEFAULT 'UTC',
  created_at TEXT NOT NULL,
  disabled_at TEXT
);
CREATE TABLE IF NOT EXISTS workspaces(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER UNIQUE NOT NULL,
  name TEXT NOT NULL,
  settings TEXT DEFAULT '{}',
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS projects(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  status TEXT DEFAULT 'active',
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(user_id,slug),
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS project_files(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  path TEXT NOT NULL,
  source TEXT DEFAULT '',
  UNIQUE(project_id,path),
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS project_directories(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  path TEXT NOT NULL,
  UNIQUE(project_id,path),
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS project_hub_folders(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  parent_id INTEGER,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS project_views(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  query_json TEXT DEFAULT '{}',
  is_default INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS project_versions(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  version TEXT NOT NULL,
  note TEXT DEFAULT '',
  source TEXT NOT NULL,
  files_json TEXT DEFAULT '{}',
  source_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS project_backups(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  kind TEXT DEFAULT 'full',
  source TEXT NOT NULL,
  files_json TEXT DEFAULT '{}',
  checksum TEXT NOT NULL,
  bytes INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS notifications(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT,
  title TEXT,
  body TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS audit(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  event TEXT,
  details TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS login_attempts(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT,
  ip TEXT,
  ok INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_lookup ON login_attempts(created_at,email,ip,ok);
CREATE TABLE IF NOT EXISTS repo_commits(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  message TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS repo_branches(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  source TEXT NOT NULL,
  head_hash TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(project_id,name),
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS app_tables(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  schema_json TEXT DEFAULT '[]',
  UNIQUE(project_id,name),
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS app_rows(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_id INTEGER NOT NULL,
  data_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(table_id) REFERENCES app_tables(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS user_sessions(
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  ip TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  revoked_at TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS trusted_devices(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  ip TEXT,
  user_agent TEXT,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS api_keys(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  prefix TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  scopes_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL,
  last_used_at TEXT,
  revoked_at TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS team_members(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  role TEXT NOT NULL,
  joined_at TEXT NOT NULL,
  UNIQUE(workspace_id,user_id),
  FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS team_invites(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id INTEGER NOT NULL,
  project_id INTEGER,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  revoked_at TEXT,
  FOREIGN KEY(workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE,
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS project_messages(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS password_resets(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS verification_tokens(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS security_events(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  event_type TEXT NOT NULL,
  severity TEXT DEFAULT 'info',
  ip TEXT,
  user_agent TEXT,
  details_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS integrations(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  provider TEXT NOT NULL,
  name TEXT NOT NULL,
  config_json TEXT DEFAULT '{}',
  verified_at TEXT,
  last_run_json TEXT DEFAULT '{}',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
SQL);

    swith_ensure_column($db, 'users', 'preferences_json', "TEXT DEFAULT '{}'");
    swith_ensure_column($db, 'users', 'email_verified_at', 'TEXT');
    swith_ensure_column($db, 'projects', 'archived', 'INTEGER DEFAULT 0');
    swith_ensure_column($db, 'projects', 'pinned', 'INTEGER DEFAULT 0');
    swith_ensure_column($db, 'projects', 'favorite', 'INTEGER DEFAULT 0');
    swith_ensure_column($db, 'projects', 'trashed_at', 'TEXT');
    swith_ensure_column($db, 'projects', 'tags_json', "TEXT DEFAULT '[]'");
    swith_ensure_column($db, 'projects', 'folder_id', 'INTEGER');
    swith_ensure_column($db, 'projects', 'forked_from', 'TEXT');
    swith_ensure_column($db, 'projects', 'last_opened_at', 'TEXT');
    swith_ensure_column($db, 'projects', 'current_branch', "TEXT DEFAULT 'main'");
    swith_ensure_column($db, 'repo_commits', 'commit_hash', 'TEXT');
    swith_ensure_column($db, 'repo_commits', 'branch', "TEXT DEFAULT 'main'");
}

function swith_db(): PDO {
    static $db = null;
    if ($db instanceof PDO) return $db;
    $db = new PDO('sqlite:' . swith_data_dir() . '/swith.sqlite');
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $db->exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA synchronous=NORMAL;');
    swith_migrate($db);
    return $db;
}

function swith_is_https(): bool {
    $cf = (string)($_SERVER['HTTP_CF_VISITOR'] ?? '');
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https'
        || str_contains($cf, '"scheme":"https"');
}

function swith_client_ip(): string {
    foreach (['HTTP_CF_CONNECTING_IP', 'HTTP_TRUE_CLIENT_IP'] as $key) {
        $candidate = trim((string)($_SERVER[$key] ?? ''));
        if ($candidate !== '' && filter_var($candidate, FILTER_VALIDATE_IP)) return $candidate;
    }
    $xff = trim((string)($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ''));
    if ($xff !== '') {
        foreach (explode(',', $xff) as $candidate) {
            $candidate = trim($candidate);
            if (filter_var($candidate, FILTER_VALIDATE_IP)) return $candidate;
        }
    }
    $candidate = trim((string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
    return filter_var($candidate, FILTER_VALIDATE_IP) ? $candidate : 'unknown';
}

function swith_session_start(): void {
    $dir = swith_data_dir() . '/sessions';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    if (is_writable($dir)) session_save_path($dir);
    session_name('swith_session');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 30,
        'path' => '/',
        'secure' => swith_is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    if (session_status() !== PHP_SESSION_ACTIVE) session_start();
    if (!empty($_SESSION['user_id'])) swith_session_touch((int)$_SESSION['user_id']);
}

function swith_body(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') return [];
    try {
        $value = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $e) {
        swith_json(['message' => 'Malformed JSON request body.', 'code' => 'INVALID_JSON', 'detail' => $e->getMessage()], 400);
    }
    if (!is_array($value)) swith_json(['message' => 'JSON request body must be an object.', 'code' => 'INVALID_JSON_SHAPE'], 400);
    return $value;
}

function swith_slug(mixed $value): string {
    $value = strtolower(trim((string)$value));
    $value = preg_replace('/[^a-z0-9]+/', '-', $value) ?? '';
    return trim($value, '-') ?: 'project';
}

function swith_clean_path(mixed $value, bool $allowEmpty = false): string {
    $path = str_replace('\\', '/', trim((string)$value));
    $path = preg_replace('#/+#', '/', $path) ?? '';
    $path = trim($path, '/');
    if ($path === '' && $allowEmpty) return '';
    if ($path === '' || strlen($path) > 240 || str_contains($path, "\0")) swith_json(['message' => 'Invalid project path.', 'code' => 'INVALID_PATH'], 422);
    $segments = explode('/', $path);
    $reserved = ['.swith', '.git', 'node_modules'];
    foreach ($segments as $segment) {
        if ($segment === '' || $segment === '.' || $segment === '..' || in_array(strtolower($segment), $reserved, true)) {
            swith_json(['message' => 'Unsafe or reserved project path.', 'code' => 'INVALID_PATH'], 422);
        }
        if (!preg_match('/^[A-Za-z0-9._ -]+$/u', $segment)) swith_json(['message' => 'Project path contains unsupported characters.', 'code' => 'INVALID_PATH'], 422);
    }
    return $path;
}

function swith_csrf(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
    return (string)$_SESSION['csrf'];
}

function swith_session_touch(int $uid): void {
    if (session_status() !== PHP_SESSION_ACTIVE) return;
    $sid = session_id();
    if ($sid === '') return;
    $db = swith_db();
    $q = $db->prepare('SELECT revoked_at FROM user_sessions WHERE id=? AND user_id=?');
    $q->execute([$sid, $uid]);
    $row = $q->fetch();
    if ($row && !empty($row['revoked_at'])) {
        $_SESSION = [];
        session_destroy();
        swith_json(['message' => 'Session revoked.', 'code' => 'SESSION_REVOKED'], 401);
    }
    $now = swith_now();
    $db->prepare('INSERT INTO user_sessions(id,user_id,ip,user_agent,created_at,last_seen_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET user_id=excluded.user_id,ip=excluded.ip,user_agent=excluded.user_agent,last_seen_at=excluded.last_seen_at')
        ->execute([$sid, $uid, swith_client_ip(), substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 500), $now, $now]);
}

function swith_user(): ?array {
    if (empty($_SESSION['user_id'])) return null;
    $q = swith_db()->prepare('SELECT id,email,name,locale,timezone,created_at,disabled_at,email_verified_at,preferences_json FROM users WHERE id=?');
    $q->execute([(int)$_SESSION['user_id']]);
    $user = $q->fetch();
    return $user ?: null;
}

function swith_uid(): int {
    $user = swith_user();
    if (!$user) swith_json(['message' => 'Authentication required', 'code' => 'AUTH_REQUIRED'], 401);
    if (!empty($user['disabled_at'])) swith_json(['message' => 'Account disabled', 'code' => 'ACCOUNT_DISABLED'], 403);
    return (int)$user['id'];
}

function swith_security_event(?int $uid, string $event, string $severity = 'info', array $details = []): void {
    $q = swith_db()->prepare('INSERT INTO security_events(user_id,event_type,severity,ip,user_agent,details_json,created_at) VALUES(?,?,?,?,?,?,?)');
    $q->execute([$uid, $event, $severity, swith_client_ip(), substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 500), swith_json_encode($details), swith_now()]);
}

function swith_audit(int $uid, string $event, array $details = []): void {
    $q = swith_db()->prepare('INSERT INTO audit(user_id,event,details,created_at) VALUES(?,?,?,?)');
    $q->execute([$uid, $event, swith_json_encode($details), swith_now()]);
}

function swith_workspace(int $uid): array {
    $q = swith_db()->prepare('SELECT * FROM workspaces WHERE user_id=?');
    $q->execute([$uid]);
    $ws = $q->fetch();
    if ($ws) return $ws;
    $u = swith_user();
    swith_db()->prepare('INSERT INTO workspaces(user_id,name,settings) VALUES(?,?,?)')->execute([$uid, ($u['name'] ?? 'Swith') . "'s Workspace", '{}']);
    $q->execute([$uid]);
    return $q->fetch() ?: [];
}

function swith_project_by_slug(string $slug): ?array {
    $q = swith_db()->prepare('SELECT * FROM projects WHERE user_id=? AND slug=?');
    $q->execute([swith_uid(), $slug]);
    $p = $q->fetch();
    return $p ?: null;
}

function swith_project_by_ref(string $ref): ?array {
    $ref = trim($ref);
    if ($ref === '') return null;
    if (ctype_digit($ref)) {
        $q = swith_db()->prepare('SELECT * FROM projects WHERE user_id=? AND id=?');
        $q->execute([swith_uid(), (int)$ref]);
        $p = $q->fetch();
        if ($p) return $p;
    }
    return swith_project_by_slug($ref);
}

function swith_project_for_request(?array $body = null, bool $createIfMissing = true): ?array {
    $ref = (string)($_GET['project'] ?? ($body['project'] ?? ''));
    if ($ref !== '') {
        $p = swith_project_by_ref($ref);
        if (!$p) swith_json(['message' => 'Project not found', 'code' => 'PROJECT_NOT_FOUND'], 404);
        return $p;
    }
    return swith_active_project($createIfMissing);
}

function swith_active_project(bool $createIfMissing = true): ?array {
    if (!empty($_SESSION['project_slug'])) {
        $p = swith_project_by_slug((string)$_SESSION['project_slug']);
        if ($p && empty($p['trashed_at'])) return $p;
    }
    $uid = swith_uid();
    $q = swith_db()->prepare('SELECT * FROM projects WHERE user_id=? AND trashed_at IS NULL ORDER BY COALESCE(last_opened_at,updated_at) DESC LIMIT 1');
    $q->execute([$uid]);
    $p = $q->fetch();
    if (!$p && $createIfMissing) {
        $now = swith_now();
        $slug = 'my-app';
        $src = "app MyApp {\n  page \"/\" Home {\n    view {\n      heading \"Hello from Swith\"\n    }\n  }\n}\n";
        $q = swith_db()->prepare('INSERT INTO projects(user_id,slug,name,description,status,source,created_at,updated_at,last_opened_at) VALUES(?,?,?,?,?,?,?,?,?)');
        try {
            $q->execute([$uid, $slug, 'My App', 'Starter project created automatically.', 'active', $src, $now, $now, $now]);
        } catch (Throwable) {
            $slug = 'my-app-' . substr(bin2hex(random_bytes(3)), 0, 6);
            $q->execute([$uid, $slug, 'My App', 'Starter project created automatically.', 'active', $src, $now, $now, $now]);
        }
        $p = swith_project_by_slug($slug);
        swith_ensure_project_route($slug);
    }
    if ($p) {
        $_SESSION['project_slug'] = $p['slug'];
        swith_db()->prepare('UPDATE projects SET last_opened_at=? WHERE id=?')->execute([swith_now(), $p['id']]);
    }
    return $p ?: null;
}

function swith_project_tags(array $p): array {
    $tags = json_decode((string)($p['tags_json'] ?? '[]'), true);
    if (!is_array($tags)) return [];
    return array_values(array_filter(array_map(static function ($tag) {
        if (is_array($tag)) return ['tag' => trim((string)($tag['tag'] ?? ''))];
        return ['tag' => trim((string)$tag)];
    }, $tags), static fn($tag) => $tag['tag'] !== ''));
}

function swith_project_dto(array $p): array {
    $db = swith_db();
    $versions = $db->prepare('SELECT COUNT(*) FROM project_versions WHERE project_id=?');
    $versions->execute([(int)$p['id']]);
    $messages = $db->prepare('SELECT COUNT(*) FROM project_messages WHERE project_id=?');
    $messages->execute([(int)$p['id']]);
    $ws = swith_workspace((int)$p['user_id']);
    $members = $db->prepare('SELECT COUNT(*) FROM team_members WHERE workspace_id=?');
    $members->execute([(int)($ws['id'] ?? 0)]);
    return [
        'id' => (int)$p['id'],
        'slug' => $p['slug'],
        'name' => $p['name'],
        'description' => $p['description'],
        'status' => $p['status'],
        'archived' => (bool)($p['archived'] ?? 0),
        'pinned' => (bool)($p['pinned'] ?? 0),
        'favorite' => (bool)($p['favorite'] ?? 0),
        'trashed_at' => $p['trashed_at'] ?? null,
        'folder_id' => isset($p['folder_id']) ? ($p['folder_id'] === null ? null : (int)$p['folder_id']) : null,
        'forked_from' => $p['forked_from'] ?? null,
        'tags' => swith_project_tags($p),
        'team_count' => max(1, (int)$members->fetchColumn()),
        'versions' => (int)$versions->fetchColumn(),
        'chat_count' => (int)$messages->fetchColumn(),
        'last_opened_at' => $p['last_opened_at'] ?? null,
        'created_at' => $p['created_at'],
        'updated_at' => $p['updated_at'],
    ];
}

function swith_project_snapshot(array $p): array {
    $q = swith_db()->prepare('SELECT path,source FROM project_files WHERE project_id=? ORDER BY path');
    $q->execute([(int)$p['id']]);
    $files = [];
    foreach ($q->fetchAll() as $row) $files[$row['path']] = $row['source'];
    $d = swith_db()->prepare('SELECT path FROM project_directories WHERE project_id=? ORDER BY path');
    $d->execute([(int)$p['id']]);
    return ['source' => $p['source'], 'files' => $files, 'directories' => array_column($d->fetchAll(), 'path')];
}

function swith_restore_snapshot(array $p, array $snapshot): void {
    $db = swith_db();
    $db->beginTransaction();
    try {
        $db->prepare('UPDATE projects SET source=?,updated_at=? WHERE id=?')->execute([(string)($snapshot['source'] ?? ''), swith_now(), $p['id']]);
        $db->prepare('DELETE FROM project_files WHERE project_id=?')->execute([$p['id']]);
        $db->prepare('DELETE FROM project_directories WHERE project_id=?')->execute([$p['id']]);
        $ins = $db->prepare('INSERT INTO project_files(project_id,path,source) VALUES(?,?,?)');
        foreach (($snapshot['files'] ?? []) as $path => $source) $ins->execute([$p['id'], swith_clean_path($path), (string)$source]);
        $insD = $db->prepare('INSERT OR IGNORE INTO project_directories(project_id,path) VALUES(?,?)');
        foreach (($snapshot['directories'] ?? []) as $path) $insD->execute([$p['id'], swith_clean_path($path)]);
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
}

function swith_compile(string $src): array {
    $stack = [];
    $line = 1;
    $col = 0;
    $quote = null;
    $esc = false;
    $diags = [];
    for ($i = 0, $n = strlen($src); $i < $n; $i++) {
        $c = $src[$i];
        $col++;
        if ($c === "\n") { $line++; $col = 0; continue; }
        if ($quote) {
            if ($esc) { $esc = false; continue; }
            if ($c === '\\') { $esc = true; continue; }
            if ($c === $quote) $quote = null;
            continue;
        }
        if ($c === '"' || $c === "'") { $quote = $c; continue; }
        if ($c === '{') $stack[] = [$line, $col];
        elseif ($c === '}') {
            if (!$stack) { $diags[] = ['code'=>'SWITH012','level'=>'error','message'=>'Unexpected }','line'=>$line,'column'=>$col]; break; }
            array_pop($stack);
        }
    }
    if (!$diags && $quote) $diags[] = ['code'=>'SWITH013','level'=>'error','message'=>'Unclosed string','line'=>$line,'column'=>$col];
    if (!$diags && $stack) { $x = end($stack); $diags[] = ['code'=>'SWITH011','level'=>'error','message'=>'Missing }','line'=>$x[0],'column'=>$x[1]]; }
    $routes = [];
    if (preg_match_all('/\bpage\s+["\']([^"\']+)["\']/', $src, $m, PREG_OFFSET_CAPTURE)) {
        foreach ($m[1] as $r) {
            $route = $r[0];
            if (isset($routes[$route])) $diags[] = ['code'=>'SWITH220','level'=>'error','message'=>'Duplicate page route ' . $route,'line'=>substr_count(substr($src,0,$r[1]),"\n")+1,'column'=>1];
            $routes[$route] = true;
        }
    }
    if (preg_match('/class\s+["\'][^"\']*:(?:focus|hover|active)[^"\']*["\']/', $src)) $diags[] = ['code'=>'SWITHSTYLE01','level'=>'warning','message'=>'Pseudo-state detected inside a class name. Prefer element-local style states in this runtime.','line'=>1,'column'=>1];
    $errors = count(array_filter($diags, static fn($d) => $d['level'] === 'error'));
    return ['ok'=>$errors===0,'diagnostics'=>$diags,'errors'=>$errors,'warnings'=>count($diags)-$errors,'revision'=>substr(hash('sha256',$src),0,12),'screens'=>['compileMs'=>1]];
}

function swith_context(array $p): array {
    $src = $p['source'];
    $pages = $models = $flows = $states = [];
    if (preg_match_all('/\bpage\s+["\']([^"\']+)["\'](?:\s+([A-Za-z_][A-Za-z0-9_]*))?/', $src, $m, PREG_SET_ORDER)) foreach ($m as $x) $pages[] = ['route'=>$x[1],'name'=>$x[2]??$x[1],'file'=>'app.swith'];
    if (preg_match_all('/\bmodel\s+([A-Za-z_][A-Za-z0-9_]*)/', $src, $m)) $models = array_values(array_unique($m[1]));
    if (preg_match_all('/\b(?:workflow|flow)\s+([A-Za-z_][A-Za-z0-9_]*)/', $src, $m)) $flows = array_values(array_unique($m[1]));
    if (preg_match_all('/\bstate\s+([A-Za-z_][A-Za-z0-9_]*)/', $src, $m)) $states = array_values(array_unique($m[1]));
    $c = swith_compile($src);
    return ['project'=>swith_project_dto($p),'revision'=>$c['revision'],'pages'=>$pages,'models'=>$models,'workflows'=>$flows,'states'=>$states,'problems'=>$c['diagnostics'],'summary'=>['pages'=>count($pages),'models'=>count($models),'workflows'=>count($flows),'states'=>count($states),'errors'=>$c['errors'],'warnings'=>$c['warnings']]];
}

function swith_helper(array $p): array {
    $ctx = swith_context($p);
    $problems = $ctx['problems'];
    $actions = [];
    if ($problems) {
        $d = $problems[0];
        $actions[] = ['id'=>'fix-'.$d['code'],'title'=>'Fix '.$d['code'].' in your code','reason'=>$d['message'],'code'=>$d['code'],'target'=>'app.swith'];
    } else {
        if (count($ctx['pages']) === 0) $actions[] = ['id'=>'add-page','title'=>'Add your first page','reason'=>'This project currently has no page declaration.'];
        if (!str_contains(strtolower($p['source']), 'login')) $actions[] = ['id'=>'auth','title'=>'Add an authentication flow','reason'=>'No login/auth screen is visible in the current project.'];
        if (count($ctx['models']) === 0) $actions[] = ['id'=>'data','title'=>'Add a data model when the app needs persistence','reason'=>'The current project has no model declaration.'];
    }
    $summary = $problems ? ('Your project has '.count($problems).' finding(s). The first is grounded at app.swith:'.($problems[0]['line']??1).'.') : 'Your current project compiles in the PHP production analyzer. Suggestions are based only on code that exists or is missing in this project.';
    return ['summary'=>$summary,'autopilot'=>$actions,'context'=>$ctx,'capabilities'=>['compile','project-files','screens','data','guide','fix-plan']];
}

function swith_fix_plan(array $p, string $code): array {
    $src = $p['source'];
    $c = swith_compile($src);
    $target = null;
    foreach ($c['diagnostics'] as $d) if (($d['code'] ?? '') === $code) { $target = $d; break; }
    if (!$target) return ['supported'=>false,'safe'=>false,'message'=>'That diagnostic is not present in the current project.'];
    $after = $src;
    $operation = 'review';
    if ($code === 'SWITH012') {
        $lines = preg_split('/\R/', $src);
        $ln = max(1, (int)$target['line']) - 1;
        if (isset($lines[$ln])) {
            $pos = strpos($lines[$ln], '}');
            if ($pos !== false) { $lines[$ln] = substr_replace($lines[$ln], '', $pos, 1); $after = implode("\n", $lines); $operation = 'remove-extra-brace'; }
        }
    } elseif ($code === 'SWITH011') {
        $after = rtrim($src) . "\n}\n";
        $operation = 'append-missing-brace';
    }
    $pre = swith_compile($after);
    $safe = $pre['errors'] < $c['errors'];
    return ['supported'=>$operation!=='review','safe'=>$safe,'code'=>$code,'file'=>'app.swith','line'=>$target['line']??1,'column'=>$target['column']??1,'operation'=>$operation,'before'=>$src,'after'=>$after,'preflight'=>['errorsBefore'=>$c['errors'],'errorsAfter'=>$pre['errors'],'ok'=>$pre['ok']]];
}

function swith_ensure_project_route(string $slug): void {
    $safeSlug = preg_replace('/[^a-zA-Z0-9_-]/', '', $slug) ?: 'project';
    $root = __DIR__;
    $dir = $root . '/project/' . $safeSlug;
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir)) return;
    $code = "<?php\ndeclare(strict_types=1);\n\$SWITH_VIEW='app.html';\nrequire dirname(__DIR__, 2).'/route.php';\n";
    @file_put_contents($dir . '/index.php', $code, LOCK_EX);
    @chmod($dir, 0755);
    @chmod($dir . '/index.php', 0644);
}
