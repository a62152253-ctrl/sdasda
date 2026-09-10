<?php
declare(strict_types=1);

// Route: /projects/api -> delegate to API handler
if (strpos($_SERVER['REQUEST_URI'] ?? '/', '/api') !== false || $_SERVER['REQUEST_METHOD'] !== 'GET') {
    require __DIR__.'/api.php';
    exit;
}

// Route: /projects -> serve project list view
$SWITH_VIEW='app.html';
require dirname(__DIR__).'/route.php';
