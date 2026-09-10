<?php
declare(strict_types=1);

/**
 * Swith v8374 – Projects API Handler (HARDENED)
 * Unified endpoint for project configuration, listing, and management
 * Route: /projects/api.php or /projects/api/*
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: https://searchpoint.pl');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('X-XSS-Protection: 1; mode=block');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    // ===== AUTHENTICATION =====
    if (!isset($_SERVER['HTTP_AUTHORIZATION'])) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'code' => 'UNAUTHORIZED']);
        exit;
    }

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH);
    $query = $_GET ?? [];
    
    // Parse request body for POST/PUT
    $input = [];
    if (in_array($method, ['POST', 'PUT', 'PATCH'], true)) {
        $raw = file_get_contents('php://input');
        if (is_string($raw) && !empty($raw)) {
            $input = json_decode($raw, true) ?? [];
        }
    }

    // Route: GET /projects/api -> list all projects
    if ($method === 'GET' && empty($query['id'] ?? false)) {
        $projects = listProjects();
        http_response_code(200);
        echo json_encode([
            'status' => 'ok',
            'data' => $projects,
            'count' => count($projects),
            'timestamp' => date('c'),
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // Route: GET /projects/api?id=<id> -> fetch specific project config
    if ($method === 'GET' && !empty($query['id'] ?? false)) {
        $id = sanitizeId((string)$query['id']);
        if (empty($id)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'code' => 'INVALID_ID']);
            exit;
        }
        
        $project = getProjectConfig($id);
        if (!$project) {
            http_response_code(404);
            echo json_encode([
                'status' => 'error',
                'code' => 'PROJECT_NOT_FOUND',
                'message' => "Project not found",
            ]);
            exit;
        }
        http_response_code(200);
        echo json_encode([
            'status' => 'ok',
            'data' => $project,
            'timestamp' => date('c'),
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // Route: POST /projects/api -> create new project
    if ($method === 'POST') {
        $name = isset($input['name']) ? (string)$input['name'] : null;
        $config = isset($input['config']) && is_array($input['config']) ? $input['config'] : [];
        
        if (empty($name) || strlen($name) > 255 || strlen($name) < 2) {
            http_response_code(422);
            echo json_encode([
                'status' => 'error',
                'code' => 'VALIDATION_ERROR',
                'message' => 'Project name required (2-255 chars)',
            ]);
            exit;
        }

        $result = createProject($name, $config);
        if (!$result['ok']) {
            http_response_code(409);
            echo json_encode($result);
            exit;
        }

        http_response_code(201);
        echo json_encode([
            'status' => 'created',
            'data' => $result['data'],
            'timestamp' => date('c'),
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // Route: PUT/PATCH /projects/api?id=<id> -> update project config
    if (in_array($method, ['PUT', 'PATCH'], true) && !empty($query['id'] ?? false)) {
        $id = sanitizeId((string)$query['id']);
        if (empty($id)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'code' => 'INVALID_ID']);
            exit;
        }

        $result = updateProjectConfig($id, $input);
        
        if (!$result['ok']) {
            $status = $result['code'] === 'NOT_FOUND' ? 404 : 422;
            http_response_code($status);
            echo json_encode($result);
            exit;
        }

        http_response_code(200);
        echo json_encode([
            'status' => 'updated',
            'data' => $result['data'],
            'timestamp' => date('c'),
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
        exit;
    }

    // Route: DELETE /projects/api?id=<id> -> delete project
    if ($method === 'DELETE' && !empty($query['id'] ?? false)) {
        $id = sanitizeId((string)$query['id']);
        if (empty($id)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'code' => 'INVALID_ID']);
            exit;
        }

        $result = deleteProject($id);
        
        if (!$result['ok']) {
            http_response_code(404);
            echo json_encode($result);
            exit;
        }

        http_response_code(204);
        exit;
    }

    // 404 – no matching route
    http_response_code(404);
    echo json_encode([
        'status' => 'error',
        'code' => 'NOT_FOUND',
        'message' => "Endpoint not found",
    ]);
    exit;

} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'status' => 'error',
        'code' => 'INTERNAL_ERROR',
        'message' => 'Internal server error',
    ]);
    error_log("API Error: " . $e->getMessage());
    exit;
}

/**
 * ============== Helper Functions ==============
 */

function getProjectsDir(): string {
    static $dir = null;
    if ($dir === null) {
        $base = dirname(__DIR__);
        $dir = $base . '/.swith/projects';
        if (!is_dir($dir)) {
            @mkdir($dir, 0750, true);
        }
    }
    return $dir;
}

function sanitizeId(string $id): string {
    $id = preg_replace('/[^a-zA-Z0-9_-]/', '', $id);
    return strlen($id) > 64 ? substr($id, 0, 64) : $id;
}

function listProjects(): array {
    $dir = getProjectsDir();
    $projects = [];
    
    if (!is_dir($dir)) {
        return $projects;
    }

    foreach (scandir($dir) ?: [] as $file) {
        if ($file === '.' || $file === '..') continue;
        if (!str_ends_with($file, '.json')) continue;
        
        $id = substr($file, 0, -5);
        $config = getProjectConfig($id);
        if ($config) {
            $projects[] = $config;
        }
    }

    return $projects;
}

function getProjectConfig(string $id): ?array {
    $file = getProjectsDir() . '/' . sanitizeId($id) . '.json';
    
    if (!is_file($file) || !is_readable($file)) {
        return null;
    }

    $data = json_decode(file_get_contents($file), true);
    return is_array($data) ? $data : null;
}

function createProject(string $name, array $config = []): array {
    $id = sanitizeId(strtolower(str_replace(' ', '-', $name)));
    if (empty($id)) {
        return [
            'ok' => false,
            'code' => 'INVALID_NAME',
            'message' => "Invalid project name",
        ];
    }

    $file = getProjectsDir() . '/' . $id . '.json';

    if (is_file($file)) {
        return [
            'ok' => false,
            'code' => 'CONFLICT',
            'message' => "Project already exists",
        ];
    }

    $project = [
        'id' => $id,
        'name' => $name,
        'config' => $config,
        'createdAt' => date('c'),
        'updatedAt' => date('c'),
        'version' => '8374.0.0',
    ];

    if (!@file_put_contents($file, json_encode($project, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX)) {
        return [
            'ok' => false,
            'code' => 'WRITE_ERROR',
            'message' => "Failed to create project",
        ];
    }

    @chmod($file, 0640);
    return ['ok' => true, 'data' => $project];
}

function updateProjectConfig(string $id, array $updates): array {
    $file = getProjectsDir() . '/' . sanitizeId($id) . '.json';

    if (!is_file($file) || !is_readable($file)) {
        return [
            'ok' => false,
            'code' => 'NOT_FOUND',
            'message' => "Project not found",
        ];
    }

    $project = json_decode(file_get_contents($file), true);
    if (!is_array($project)) {
        return [
            'ok' => false,
            'code' => 'CORRUPT_FILE',
            'message' => "Project file corrupted",
        ];
    }

    if (isset($updates['name']) && is_string($updates['name']) && strlen($updates['name']) > 0 && strlen($updates['name']) <= 255) {
        $project['name'] = $updates['name'];
    }
    
    if (isset($updates['config']) && is_array($updates['config'])) {
        $project['config'] = array_merge($project['config'] ?? [], $updates['config']);
    }
    
    $project['updatedAt'] = date('c');

    if (!@file_put_contents($file, json_encode($project, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX)) {
        return [
            'ok' => false,
            'code' => 'WRITE_ERROR',
            'message' => "Failed to update project",
        ];
    }

    return ['ok' => true, 'data' => $project];
}

function deleteProject(string $id): array {
    $file = getProjectsDir() . '/' . sanitizeId($id) . '.json';

    if (!is_file($file)) {
        return [
            'ok' => false,
            'code' => 'NOT_FOUND',
            'message' => "Project not found",
        ];
    }

    if (!@unlink($file)) {
        return [
            'ok' => false,
            'code' => 'DELETE_ERROR',
            'message' => "Failed to delete project",
        ];
    }

    return ['ok' => true];
}
