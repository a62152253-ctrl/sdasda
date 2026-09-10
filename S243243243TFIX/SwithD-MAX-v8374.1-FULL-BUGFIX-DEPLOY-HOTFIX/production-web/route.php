<?php
declare(strict_types=1);
$target=$SWITH_VIEW??'app.html';
$file=__DIR__.'/'.$target;
if(!is_file($file)){http_response_code(500);header('Content-Type:text/plain;charset=utf-8');echo 'Swith route target missing';exit;}
header('Content-Type:text/html; charset=utf-8');
header('Cache-Control:no-cache');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('X-Frame-Options: SAMEORIGIN');
readfile($file);
