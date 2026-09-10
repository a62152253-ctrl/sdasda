<?php
declare(strict_types=1);

/** Lightweight local-dev security gate. File-backed so it also works with PHP builds without SQLite. */
function sp_sec_file(): string { return __DIR__ . '/.swith/local-security.json'; }
function sp_sec_state(): array {
    $f=sp_sec_file(); $dir=dirname($f); if(!is_dir($dir)) @mkdir($dir,0755,true);
    if(!is_file($f)) { $state=['events'=>[],'bans'=>[],'hits'=>[]]; @file_put_contents($f,json_encode($state,JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES)); return $state; }
    $raw=@file_get_contents($f); $v=json_decode($raw?:'',true); return is_array($v)?array_replace(['events'=>[],'bans'=>[],'hits'=>[]],$v):['events'=>[],'bans'=>[],'hits'=>[]];
}
function sp_sec_save(array $state): void { @file_put_contents(sp_sec_file(),json_encode($state,JSON_PRETTY_PRINT|JSON_UNESCAPED_SLASHES),LOCK_EX); }
function sp_client_ip(): string { return (string)($_SERVER['REMOTE_ADDR'] ?? '127.0.0.1'); }
function sp_user_agent(): string { return substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''),0,255); }
function sp_path(): string { return (string)(parse_url($_SERVER['REQUEST_URI'] ?? '/',PHP_URL_PATH) ?: '/'); }
function sp_security_key(): string { return hash('sha256',sp_client_ip()."\n".sp_user_agent()); }
function sp_log_security(string $threat,string $severity,string $action): void {
    $s=sp_sec_state(); array_unshift($s['events'],['created_at'=>gmdate('c'),'ip'=>sp_client_ip(),'method'=>$_SERVER['REQUEST_METHOD']??'GET','path'=>sp_path(),'threat'=>$threat,'severity'=>$severity,'action'=>$action,'user_agent'=>sp_user_agent()]); $s['events']=array_slice($s['events'],0,500); sp_sec_save($s);
}
function sp_is_banned(): bool { foreach(sp_sec_state()['bans'] as $b) if(($b['active']??1) && hash_equals((string)($b['ban_key']??''),sp_security_key())) return true; return false; }
function sp_perm_ban(string $reason): void {
    $s=sp_sec_state(); $key=sp_security_key(); $found=false; foreach($s['bans'] as &$b){if(($b['ban_key']??'')===$key){$b['active']=1;$found=true;break;}} unset($b);
    if(!$found) array_unshift($s['bans'],['id'=>bin2hex(random_bytes(6)),'ban_key'=>$key,'ip'=>sp_client_ip(),'user_agent'=>sp_user_agent(),'reason'=>$reason,'created_at'=>gmdate('c'),'permanent'=>1,'active'=>1]);
    $s['bans']=array_slice($s['bans'],0,500); array_unshift($s['events'],['created_at'=>gmdate('c'),'ip'=>sp_client_ip(),'method'=>$_SERVER['REQUEST_METHOD']??'GET','path'=>sp_path(),'threat'=>$reason,'severity'=>'critical','action'=>'permanent_ban','user_agent'=>sp_user_agent()]); $s['events']=array_slice($s['events'],0,500); sp_sec_save($s);
}
function sp_rate_limit(string $kind,int $limit,int $window): bool {
    $s=sp_sec_state(); $now=time(); $key=sp_client_ip().'|'.$kind; $hits=array_values(array_filter($s['hits'],fn($h)=>($now-(int)$h['t'])<=$window)); $count=0; foreach($hits as $h) if(($h['key']??'')===$key)$count++; $hits[]=['key'=>$key,'t'=>$now]; $s['hits']=array_slice($hits,-2000); sp_sec_save($s); if($count+1>$limit){
        sp_log_security('rate_limit_'.$kind,'high','blocked');
        if($kind==='auth'){
            $recent=0; foreach($hits as $h) if(($h['key']??'')===$key && $now-(int)$h['t']<=600) $recent++;
            if($recent>=3) sp_perm_ban('brute_force_auth');
        }
        return false;
    } return true;
}
function sp_security_gate(): void {
    $path=sp_path(); $ip=sp_client_ip(); if(sp_is_banned()){http_response_code(403);header('Content-Type:text/plain; charset=utf-8');echo 'Forbidden';exit;}
    $decoded=rawurldecode($path); $query=rawurldecode((string)($_SERVER['QUERY_STRING']??''));
    $suspicious=preg_match('~(?:^|/)(?:\.env(?:\.[^/]*)?|\.git(?:/|$)|\.svn(?:/|$)|\.hg(?:/|$)|composer\.(?:json|lock)|phpunit\.xml|docker-compose\.ya?ml)(?:/|$)~i',$decoded)
        || preg_match('~(?:^|/)(?:wp-admin|wp-login\.php|phpmyadmin|server-status)(?:/|$)~i',$decoded)
        || preg_match('~(?:union(?:\s|%20)+select|/etc/passwd|cmd=|exec=|system\(|shell_exec\(|base64_decode\(|<script|\.\./)~i',$decoded.' '.$query);
    if($suspicious){ sp_perm_ban(in_array($ip,['127.0.0.1','::1'],true)?'suspicious_local_request':'suspicious_request'); http_response_code(403);header('Content-Type:text/plain; charset=utf-8');echo 'Forbidden';exit; }
    if(preg_match('~^/(?:login|register|account-recovery)(?:/|$)~i',$decoded) && !sp_rate_limit('auth',30,60)){http_response_code(429);header('Retry-After: 60');header('Content-Type:text/plain; charset=utf-8');echo 'Too many requests';exit;}
}
