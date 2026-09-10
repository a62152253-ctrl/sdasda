<?php
declare(strict_types=1);
require __DIR__ . '/local-security.php';
sp_security_gate();

$root=__DIR__.'/production-web';
$uri=(string)(parse_url($_SERVER['REQUEST_URI'] ?? '/',PHP_URL_PATH) ?: '/');
$uri='/' . ltrim(rawurldecode($uri),'/');

// Never expose project internals through the local web root.
if (preg_match('~^/(?:\.swith|src|tests|migrations|scripts|docs|dist|config|node_modules|production-php-v|SWITH-|.*\.tar\.gz|.*\.zip)(?:/|$)~i',$uri)) {
    http_response_code(404); exit;
}

$routes=[
 '/' => $root.'/index.html',
 '/ide' => $root.'/ide.html',
 '/ide-v2' => $root.'/ide-v2.html',
 '/app' => $root.'/app.html',
 '/docs' => $root.'/docs.html',
 '/tutorial' => $root.'/docs.html',
 '/login' => $root.'/auth.html',
 '/register' => $root.'/auth.html',
 '/account-recovery' => $root.'/account-recovery.html',
 '/onboarding' => $root.'/onboarding.html',
 '/admin' => $root.'/admin/index.php',
 '/admin/' => $root.'/admin/index.php',
];

if (isset($routes[$uri])) { $file=$routes[$uri]; }
elseif (preg_match('~^/(projects|app|docs|tutorial|search|activity|settings|profile|notifications|packages|organizations|pipelines|dist|repositories|team|issues|monitoring|integrations|usage|account|change-requests)(?:/)?$~',$uri,$m)) {
    $dir=$root.'/'.$m[1];
    $file=is_file($dir.'/index.php') ? $dir.'/index.php' : $root.'/app.html';
} elseif ($uri==='/swith-api.php' || $uri==='/health.php' || $uri==='/php-bridge.php') {
    $file=$root.$uri;
} else {
    $candidate=realpath($root.$uri);
    if ($candidate!==false && str_starts_with($candidate,realpath($root)) && is_file($candidate)) $file=$candidate;
    else { http_response_code(404); echo 'Not Found'; exit; }
}

$real=realpath($file);
if ($real===false || !str_starts_with($real,realpath(__DIR__))) { http_response_code(404); exit; }

$ext=strtolower(pathinfo($real,PATHINFO_EXTENSION));
if ($ext==='php') { require $real; exit; }
if ($ext==='html') header('Content-Type: text/html; charset=utf-8');
elseif ($ext==='css') header('Content-Type: text/css; charset=utf-8');
elseif ($ext==='js' || $ext==='mjs') header('Content-Type: application/javascript; charset=utf-8');
elseif ($ext==='json') header('Content-Type: application/json; charset=utf-8');
readfile($real);
