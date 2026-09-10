<?php
declare(strict_types=1);
require __DIR__.'/_swith_bootstrap.php';

try {
    $db = swith_db();
    $db->query('SELECT 1')->fetchColumn();
    $integrity = (string)($db->query('PRAGMA quick_check(1)')->fetchColumn() ?: 'unknown');
    $dbFile = swith_data_dir().'/swith.sqlite';
    swith_json([
        'ok' => $integrity === 'ok',
        'version' => SWITH_RELEASE,
        'backend' => 'php83-sqlite-v8374',
        'php' => PHP_VERSION,
        'pdo_sqlite' => extension_loaded('pdo_sqlite'),
        'sqlite3' => extension_loaded('sqlite3'),
        'data_writable' => is_writable(swith_data_dir()),
        'database_exists' => is_file($dbFile),
        'database_bytes' => is_file($dbFile) ? (int)filesize($dbFile) : 0,
        'database_integrity' => $integrity,
        'rewrite_required' => false,
        'runtime' => 'php83-shared-hosting'
    ], $integrity === 'ok' ? 200 : 503);
} catch (Throwable $e) {
    swith_json([
        'ok' => false,
        'version' => SWITH_RELEASE,
        'backend' => 'php83-sqlite-v8374',
        'error' => $e->getMessage()
    ], 500);
}
