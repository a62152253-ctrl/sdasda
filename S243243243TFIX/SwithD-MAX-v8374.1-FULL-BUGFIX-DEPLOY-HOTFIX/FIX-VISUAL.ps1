$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$local = Join-Path $root 'production-web\swith-api.php'

$hostName = 'serwer2665582.hosting-home.pl'
$user = 'serwer2665582'
$port = 22222
$key = Join-Path $env:USERPROFILE '.ssh\swith_homepl_ed25519'
$remote = '/home/serwer2665582/public_html/searchpoint/swith-api.php'

Write-Host '============================================================' -ForegroundColor Cyan
Write-Host ' SWITH v8374 - VISUAL BACKEND FIX' -ForegroundColor Cyan
Write-Host '============================================================' -ForegroundColor Cyan

if (!(Test-Path $local)) {
    throw "Brak lokalnego pliku: $local"
}

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backup = Join-Path $root ".VISUAL-FIX-BACKUP-$stamp"
New-Item -ItemType Directory -Force $backup | Out-Null

Write-Host '[1] BACKUP LOCAL' -ForegroundColor Yellow
Copy-Item $local (Join-Path $backup 'swith-api.php') -Force

Write-Host '[2] BACKUP REMOTE' -ForegroundColor Yellow
ssh -p $port -i $key "$user@$hostName" "cp '$remote' '$remote.before-visual-$stamp'"

Write-Host '[3] PATCH LOCAL API' -ForegroundColor Yellow

$text = [IO.File]::ReadAllText($local)

$marker = "if(str_starts_with(`$path,'/__swith/v2/visual/'))not_implemented('Visual mutation');"

if ($text.Contains($marker)) {

    $replacement = @'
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
'@

    $text = $text.Replace($marker, $replacement.Trim())
}
else {
    throw 'Nie znaleziono oczekiwanego fallbacku Visual mutation. Niczego nie zmieniam.'
}

[IO.File]::WriteAllText(
    $local,
    $text,
    (New-Object Text.UTF8Encoding($false))
)

Write-Host '[4] PHP LINT LOCAL' -ForegroundColor Yellow
php -l $local

if ($LASTEXITCODE -ne 0) {
    throw 'LOCAL PHP LINT FAILED'
}

Write-Host '[5] UPLOAD API' -ForegroundColor Yellow
scp -P $port -i $key $local "$user@$hostName`:$remote"

if ($LASTEXITCODE -ne 0) {
    throw 'SCP FAILED'
}

Write-Host '[6] PHP LINT LIVE' -ForegroundColor Yellow
ssh -p $port -i $key "$user@$hostName" "php83-cli -l '$remote'"

if ($LASTEXITCODE -ne 0) {
    Write-Host 'LIVE LINT FAILED - ROLLBACK' -ForegroundColor Red
    ssh -p $port -i $key "$user@$hostName" "cp '$remote.before-visual-$stamp' '$remote'"
    throw 'LIVE PHP LINT FAILED'
}

Write-Host '[7] CHECK ROUTES' -ForegroundColor Yellow
ssh -p $port -i $key "$user@$hostName" "grep -nE '/__swith/v2/visuals|/__swith/v2/visual/|Visual mutation' '$remote' | tail -30"

Write-Host '[8] HEALTH' -ForegroundColor Yellow
$health = (Invoke-WebRequest 'https://searchpoint.pl/health.php' -UseBasicParsing).Content
Write-Host $health

if ($health -notmatch '"version"\s*:\s*"8374"') {
    throw 'LIVE HEALTH VERSION != 8374'
}

Write-Host '[9] VERIFY 501 FALLBACK GONE' -ForegroundColor Yellow
$check = ssh -p $port -i $key "$user@$hostName" "grep -n `"if(str_starts_with(`$path,'/__swith/v2/visual/'))not_implemented('Visual mutation')`" '$remote' || true"

if ($check) {
    throw 'VISUAL 501 FALLBACK STILL EXISTS'
}

Write-Host ''
Write-Host '============================================================' -ForegroundColor Green
Write-Host ' VISUAL BACKEND FIX DEPLOYED' -ForegroundColor Green
Write-Host ' POST /__swith/v2/visuals    = IMPLEMENTED' -ForegroundColor Green
Write-Host ' PATCH /__swith/v2/visual/*  = IMPLEMENTED' -ForegroundColor Green
Write-Host ' DELETE /__swith/v2/visual/* = IMPLEMENTED' -ForegroundColor Green
Write-Host ' STATUS = PHP 8.3 / SQLite / v8374' -ForegroundColor Green
Write-Host " BACKUP = $backup" -ForegroundColor DarkGray
Write-Host '============================================================' -ForegroundColor Green