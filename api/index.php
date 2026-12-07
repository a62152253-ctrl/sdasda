<?php

declare(strict_types=1);

$config = require __DIR__ . '/config.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/canvas_helpers.php';
require_once __DIR__ . '/workspace_helpers.php';

$corsOrigin = (string) ($config['cors_origin'] ?? '*');
$maxBodyBytes = (int) ($config['max_body_bytes'] ?? 8388608);
header("Access-Control-Allow-Origin: {$corsOrigin}");
header('Access-Control-Allow-Headers: Content-Type, Authorization, Accept');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'));
$requestPath = parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH) ?: '/';

// Normalize relative path when hosted in a subdirectory (e.g. /api/auth/login -> /auth/login)
$apiPos = strpos($requestPath, '/api');
$route = $apiPos !== false ? substr($requestPath, $apiPos + 4) : $requestPath;
$route = '/' . ltrim($route, '/');

try {
    $pdo = createAuthPdo((string) $config['db_path']);

    if ($method === 'GET' && $route === '/health') {
        [$status, $payload] = handleHealth($pdo);
        sendJson($status, $payload);
    }

    if ($method === 'POST' && $route === '/auth/register') {
        [$status, $payload] = handleRegister($pdo, readJsonBody($maxBodyBytes), $config);
        if ($status === 201 && isset($payload['accessToken'])) {
            syncSessionCookie((string) $payload['accessToken'], (int) ($config['token_ttl_remember'] ?? 604800));
        }
        sendJson($status, $payload);
    }

    if ($method === 'POST' && $route === '/auth/login') {
        $body = readJsonBody($maxBodyBytes);
        [$status, $payload] = handleLogin($pdo, $body, $config);
        if ($status === 200 && isset($payload['accessToken'])) {
            $remember = (bool) ($body['rememberMe'] ?? true);
            $ttl = $remember
                ? (int) ($config['token_ttl_remember'] ?? 604800)
                : (int) ($config['token_ttl_default'] ?? 86400);
            syncSessionCookie((string) $payload['accessToken'], $ttl);
        }
        sendJson($status, $payload);
    }

    if ($method === 'GET' && $route === '/auth/me') {
        [$status, $payload] = handleMe($pdo, getBearerToken());
        sendJson($status, $payload);
    }

    if ($method === 'PUT' && $route === '/auth/profile') {
        [$status, $payload] = handleUpdateProfile($pdo, getBearerToken(), readJsonBody($maxBodyBytes));
        sendJson($status, $payload);
    }

    if ($method === 'GET' && $route === '/auth/sessions') {
        [$status, $payload] = handleListSessions($pdo, getBearerToken());
        sendJson($status, $payload);
    }

    if ($method === 'POST' && $route === '/auth/logout-others') {
        [$status, $payload] = handleLogoutOtherSessions($pdo, getBearerToken());
        sendJson($status, $payload);
    }

    if ($method === 'DELETE' && $route === '/auth/account') {
        [$status, $payload] = handleDeleteAccount($pdo, getBearerToken(), readJsonBody($maxBodyBytes));
        if ($status === 204) {
            syncSessionCookie(null);
        }
        sendJson($status, $payload);
    }

    if ($method === 'POST' && $route === '/auth/logout') {
        [$status, $payload] = handleLogout($pdo, getBearerToken());
        syncSessionCookie(null);
        sendJson($status, $payload);
    }

    if ($method === 'GET' && $route === '/canvases') {
        [$status, $payload] = handleListCanvases($pdo, getBearerToken());
        sendJson($status, $payload);
    }

    if ($method === 'POST' && $route === '/canvases') {
        [$status, $payload] = handleCreateCanvas($pdo, getBearerToken(), readJsonBody($maxBodyBytes));
        sendJson($status, $payload);
    }

    if ($method === 'POST' && preg_match('#^/canvases/(\d+)/duplicate$#', $route, $matches)) {
        $canvasId = (int) $matches[1];
        [$status, $payload] = handleDuplicateCanvas($pdo, getBearerToken(), $canvasId);
        sendJson($status, $payload);
    }

    if (preg_match('#^/canvases/(\d+)$#', $route, $matches)) {
        $canvasId = (int) $matches[1];

        if ($method === 'GET') {
            [$status, $payload] = handleGetCanvas($pdo, getBearerToken(), $canvasId);
            sendJson($status, $payload);
        }

        if ($method === 'PUT') {
            [$status, $payload] = handleUpdateCanvas($pdo, getBearerToken(), $canvasId, readJsonBody($maxBodyBytes));
            sendJson($status, $payload);
        }

        if ($method === 'DELETE') {
            [$status, $payload] = handleDeleteCanvas($pdo, getBearerToken(), $canvasId);
            sendJson($status, $payload);
        }
    }

    // Unified Workspace Objects API (Projects, Notes, Databases, IDE, Keep, Canvases)
    if ($method === 'GET' && $route === '/workspace/objects') {
        [$status, $payload] = handleListWorkspaceObjects($pdo, getBearerToken(), $_GET);
        sendJson($status, $payload);
    }

    if ($method === 'POST' && $route === '/workspace/objects') {
        [$status, $payload] = handleCreateWorkspaceObject($pdo, getBearerToken(), readJsonBody($maxBodyBytes));
        sendJson($status, $payload);
    }

    if ($method === 'POST' && preg_match('#^/workspace/objects/([a-zA-Z0-9_-]+)/duplicate$#', $route, $matches)) {
        [$status, $payload] = handleDuplicateWorkspaceObject($pdo, getBearerToken(), $matches[1]);
        sendJson($status, $payload);
    }

    if ($method === 'GET' && preg_match('#^/workspace/objects/([a-zA-Z0-9_-]+)/versions$#', $route, $matches)) {
        [$status, $payload] = handleListWorkspaceObjectVersions($pdo, getBearerToken(), $matches[1]);
        sendJson($status, $payload);
    }

    if ($method === 'POST' && preg_match('#^/workspace/objects/([a-zA-Z0-9_-]+)/restore/([a-zA-Z0-9_-]+)$#', $route, $matches)) {
        [$status, $payload] = handleRestoreWorkspaceObjectVersion($pdo, getBearerToken(), $matches[1], $matches[2]);
        sendJson($status, $payload);
    }

    if (preg_match('#^/workspace/objects/([a-zA-Z0-9_-]+)$#', $route, $matches)) {
        $objId = $matches[1];

        if ($method === 'GET') {
            [$status, $payload] = handleGetWorkspaceObject($pdo, getBearerToken(), $objId);
            sendJson($status, $payload);
        }

        if ($method === 'PUT') {
            [$status, $payload] = handleUpdateWorkspaceObject($pdo, getBearerToken(), $objId, readJsonBody($maxBodyBytes));
            sendJson($status, $payload);
        }

        if ($method === 'DELETE') {
            [$status, $payload] = handleDeleteWorkspaceObject($pdo, getBearerToken(), $objId);
            sendJson($status, $payload);
        }
    }

    if ($method === 'GET' && $route === '/workspace/relations') {
        [$status, $payload] = handleListWorkspaceRelations($pdo, getBearerToken(), $_GET);
        sendJson($status, $payload);
    }

    if ($method === 'POST' && $route === '/workspace/relations') {
        [$status, $payload] = handleCreateWorkspaceRelation($pdo, getBearerToken(), readJsonBody($maxBodyBytes));
        sendJson($status, $payload);
    }

    if ($method === 'DELETE' && preg_match('#^/workspace/relations/([a-zA-Z0-9_-]+)$#', $route, $matches)) {
        [$status, $payload] = handleDeleteWorkspaceRelation($pdo, getBearerToken(), $matches[1]);
        sendJson($status, $payload);
    }

    if (method_exists($pdo, 'prepare') && ($route === '/search' || $route === '/search/fetch')) {
        // Handled below without requiring auth DB, kept inside try/catch for consistent JSON error handling
    }

    if (($method === 'GET' || $method === 'POST') && $route === '/search') {
        $searchIndex = dirname(__DIR__) . '/searchapi/api/Search.php';
        $searchConfigPath = dirname(__DIR__) . '/searchapi/api/config.php';
        if (!is_file($searchIndex) || !is_file($searchConfigPath)) {
            sendJson(503, [
                'unavailable' => true,
                'message' => 'Moduł wyszukiwarki searchapi nie jest dostępny na serwerze.',
                'code' => 'SEARCH_UNAVAILABLE',
            ]);
        }
        $body = $method === 'POST' ? readJsonBody($maxBodyBytes) : [];
        $q = trim((string) ($body['q'] ?? $_GET['q'] ?? ''));
        if ($q === '') {
            sendJson(400, ['message' => 'Brak zapytania wyszukiwania (q).', 'code' => 'BAD_REQUEST']);
        }
        $skipCache = ((string) ($body['nocache'] ?? $_GET['nocache'] ?? '')) === '1';
        $searchConfig = require $searchConfigPath;
        require_once $searchIndex;
        $engine = new Search($searchConfig);
        $res = $engine->run($q, $skipCache);
        sendJson(200, $res);
    }

    if ($method === 'POST' && $route === '/search/fetch') {
        $body = readJsonBody($maxBodyBytes);
        $targetUrl = trim((string) ($body['url'] ?? ''));
        $parsed = $targetUrl !== '' ? parse_url($targetUrl) : false;
        $scheme = is_array($parsed) ? strtolower((string) ($parsed['scheme'] ?? '')) : '';
        $host = is_array($parsed) ? strtolower((string) ($parsed['host'] ?? '')) : '';
        if ($parsed === false || !in_array($scheme, ['http', 'https'], true) || $host === '') {
            sendJson(400, ['message' => 'Nieprawidłowy adres URL (wymagany http/https).', 'code' => 'INVALID_URL']);
        }
        if (in_array($host, ['localhost', '127.0.0.1', '::1', '0.0.0.0'], true) || str_ends_with($host, '.local') || str_ends_with($host, '.internal')) {
            sendJson(403, ['message' => 'Adres lokalny lub wewnętrzny jest zablokowany.', 'code' => 'SSRF_BLOCKED']);
        }
        $resolvedIp = gethostbyname($host);
        if (filter_var($resolvedIp, FILTER_VALIDATE_IP) && !filter_var($resolvedIp, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            sendJson(403, ['message' => 'Adres sieci prywatnej jest zablokowany.', 'code' => 'SSRF_BLOCKED']);
        }
        if (!function_exists('curl_init')) {
            sendJson(503, ['message' => 'Rozszerzenie cURL nie jest dostępne.', 'code' => 'CURL_UNAVAILABLE']);
        }
        $ch = curl_init($targetUrl);
        if ($ch === false) {
            sendJson(502, ['message' => 'Nie udało się zainicjować żądania HTTP.', 'code' => 'FETCH_FAILED']);
        }
        $opts = [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_MAXREDIRS => 3,
            CURLOPT_CONNECTTIMEOUT_MS => 2500,
            CURLOPT_TIMEOUT_MS => 5000,
            CURLOPT_USERAGENT => 'ExcaliCanvas-LiveSearch/1.0',
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
        ];
        if (PHP_OS_FAMILY === 'Windows' && ini_get('curl.cainfo') === '' && defined('CURLSSLOPT_NATIVE_CA')) {
            $opts[CURLOPT_SSL_OPTIONS] = CURLSSLOPT_NATIVE_CA;
        }
        curl_setopt_array($ch, $opts);
        $rawHtml = curl_exec($ch);
        $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $ct = strtolower((string) curl_getinfo($ch, CURLINFO_CONTENT_TYPE));
        curl_close($ch);
        if (!is_string($rawHtml) || $rawHtml === '' || $httpCode >= 400 || $httpCode === 0) {
            sendJson(502, ['message' => "Nie udało się pobrać strony (HTTP {$httpCode}).", 'code' => 'FETCH_FAILED']);
        }
        if ($ct !== '' && !str_contains($ct, 'text/') && !str_contains($ct, 'json') && !str_contains($ct, 'xml') && !str_contains($ct, 'html')) {
            sendJson(415, ['message' => 'Nieobsługiwany typ treści (wymagany tekst lub HTML).', 'code' => 'UNSUPPORTED_MEDIA']);
        }
        $title = '';
        if (preg_match('/<title[^>]*>(.*?)<\/title>/is', $rawHtml, $tm)) {
            $title = trim(html_entity_decode(strip_tags($tm[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
        }
        $cleaned = preg_replace('/<(script|style|noscript|svg|nav|footer|header)[^>]*>[\s\S]*?<\/\1>/i', ' ', $rawHtml) ?? $rawHtml;
        $plain = trim((string) preg_replace('/\s+/u', ' ', html_entity_decode(strip_tags($cleaned), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
        $excerpt = mb_substr($plain, 0, 8000, 'UTF-8');
        sendJson(200, [
            'url' => $targetUrl,
            'title' => $title,
            'text' => $excerpt,
            'length' => mb_strlen($excerpt, 'UTF-8'),
            'fetchedAt' => gmdate('c'),
        ]);
    }

    sendJson(404, [
        'message' => "Nie znaleziono endpointu: {$method} {$route}",
        'code' => 'NOT_FOUND',
    ]);
} catch (Throwable $e) {
    sendJson(500, [
        'message' => 'Wystąpił wewnętrzny błąd serwera PHP.',
        'code' => 'INTERNAL_ERROR',
    ]);
}
