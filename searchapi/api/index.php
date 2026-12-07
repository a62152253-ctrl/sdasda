<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$config = require __DIR__ . '/config.php';
require_once __DIR__ . '/Search.php';

$action = (string)($_GET['action'] ?? 'search');
$search = new Search($config);

if ($action === 'health') {
    echo json_encode([
        'status' => 'ok',
        'engine' => $config['app_name'],
        'version' => $config['version'],
        'php_version' => PHP_VERSION,
        'extensions' => [
            'curl' => extension_loaded('curl'),
            'pdo_sqlite' => extension_loaded('pdo_sqlite'),
            'mbstring' => extension_loaded('mbstring'),
        ],
        'cache' => $search->cacheStats(),
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$q = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $rawBody = file_get_contents('php://input');
    $json = is_string($rawBody) ? json_decode($rawBody, true) : null;
    $q = is_array($json) ? (string)($json['q'] ?? '') : (string)($_POST['q'] ?? '');
} else {
    $q = (string)($_GET['q'] ?? '');
}

$q = trim($q);
if ($q === '') {
    http_response_code(400);
    echo json_encode([
        'error' => 'Missing query parameter ?q=',
        'usage' => '/api/?q=ile+kosztuje+euro',
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

$skipCache = isset($_GET['nocache']) && $_GET['nocache'] === '1';

try {
    $result = $search->run($q, $skipCache);
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'error' => 'Internal engine error',
        'message' => $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE);
}
