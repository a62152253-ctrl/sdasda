$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Stamp = Get-Date -Format 'yyyyMMdd-HHmmss'

$Key = Join-Path $env:USERPROFILE '.ssh\swith_homepl_ed25519'
$HostName = 'serwer2665582.hosting-home.pl'
$User = 'serwer2665582'
$RemoteRoot = '/home/serwer2665582/public_html/searchpoint'

$Backup = Join-Path $Root ".AUTO-BUGFIX-$Stamp"
New-Item -ItemType Directory -Force $Backup | Out-Null

Write-Host ''
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host ' SWITH v8374 AUTO BUGFIX' -ForegroundColor Cyan
Write-Host '============================================================' -ForegroundColor Cyan

Write-Host '[1] LOCAL BACKUP' -ForegroundColor Yellow
Copy-Item (Join-Path $Root 'production-web') `
          (Join-Path $Backup 'production-web') `
          -Recurse -Force

Write-Host '[2] REMOTE BACKUP' -ForegroundColor Yellow
$RemoteBackup = "/home/$User/.autobugfix-$Stamp"
$RemoteScript = "mkdir -p '$RemoteBackup'; tar -czf '$RemoteBackup/searchpoint.tar.gz' -C '$RemoteRoot' .; echo REMOTE_BACKUP=$RemoteBackup"

ssh -p 22222 -i $Key "$User@$HostName" $RemoteScript

Write-Host '[3] SEARCH LOCAL BUG' -ForegroundColor Yellow

$FoundLocal = @()

Get-ChildItem (Join-Path $Root 'production-web') -Recurse -File |
    Where-Object {
        $_.Extension -in '.php','.js','.mjs','.html','.htm'
    } |
    ForEach-Object {
        try {
            $Text = [IO.File]::ReadAllText($_.FullName)

            if ($Text -match 'Visual mutation|PHP shared-hosting runtime') {
                $FoundLocal += $_.FullName

                Write-Host "FOUND: $($_.FullName)" -ForegroundColor Red

                [regex]::Matches(
                    $Text,
                    '(?is).{0,250}(Visual mutation|PHP shared-hosting runtime).{0,700}'
                ) |
                Select-Object -First 2 |
                ForEach-Object {
                    Write-Host ''
                    Write-Host $_.Value -ForegroundColor DarkYellow
                }
            }
        }
        catch {}
    }

Write-Host '[4] SEARCH REMOTE BUG' -ForegroundColor Yellow

$RemoteSearch = @"
grep -RniE 'Visual mutation|PHP shared-hosting runtime' '$RemoteRoot' \
--include='*.php' \
--include='*.js' \
--include='*.mjs' \
--include='*.html' \
2>/dev/null | head -100
"@

ssh -p 22222 -i $Key "$User@$HostName" $RemoteSearch

Write-Host '[5] PHP RUNTIME' -ForegroundColor Yellow

ssh -p 22222 -i $Key "$User@$HostName" `
    'php83-cli -v 2>/dev/null | head -1'

ssh -p 22222 -i $Key "$User@$HostName" `
    'php83-cli -r "echo extension_loaded(\"pdo_sqlite\") ? \"pdo_sqlite=YES\" : \"pdo_sqlite=NO\"; echo PHP_EOL;"'

Write-Host '[6] PHP SYNTAX' -ForegroundColor Yellow

$PhpFiles = Get-ChildItem (Join-Path $Root 'production-web') -Recurse -File -Filter *.php

foreach ($File in $PhpFiles) {
    php -l $File.FullName

    if ($LASTEXITCODE -ne 0) {
        Write-Host "PHP SYNTAX FAIL: $($File.FullName)" -ForegroundColor Red
    }
}

Write-Host '[7] LIVE HEALTH' -ForegroundColor Yellow

try {
    $Health = Invoke-WebRequest `
        'https://searchpoint.pl/health.php' `
        -UseBasicParsing

    Write-Host $Health.Content
}
catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
}

Write-Host '[8] LIVE ROOT' -ForegroundColor Yellow

try {
    $RootPage = Invoke-WebRequest `
        'https://searchpoint.pl/' `
        -UseBasicParsing

    if ($RootPage.Content -match 'v8374') {
        Write-Host 'ROOT v8374 = OK' -ForegroundColor Green
    }
    else {
        Write-Host 'ROOT v8374 = NOT FOUND' -ForegroundColor Red
    }
}
catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
}

Write-Host ''
Write-Host '============================================================' -ForegroundColor Green
Write-Host ' BUG SCAN FINISHED' -ForegroundColor Green
Write-Host '============================================================' -ForegroundColor Green
Write-Host "LOCAL BACKUP = $Backup"
Write-Host "LOCAL BUG HITS = $($FoundLocal.Count)"