$ErrorActionPreference = 'Stop'
try { $Host.UI.RawUI.WindowTitle = 'SWITH v8374.1 - DEPLOY HOTFIX' } catch {}

$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$Bundle = Join-Path $Here 'SWITH-v8374-server-bundle.tar.gz'
$ExpectedShaFile = Join-Path $Here 'SWITH-v8374-server-bundle.sha256'
$SshHost = 'serwer2665582.hosting-home.pl'
$SshPort = '22222'
$SshUser = 'serwer2665582'
$RemoteBundle = '/home/serwer2665582/SWITH-v8374-server-bundle.tar.gz'
$KeyDir = Join-Path $env:USERPROFILE '.ssh'
$KeyPath = Join-Path $KeyDir 'swith_homepl_ed25519'
$LogPath = Join-Path $Here ('DEPLOY-v8374-{0}.log' -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
$script:LastSshCode = 255

function Stop-Deploy([string]$Message, [int]$Code = 1) {
    Write-Host ''
    Write-Host '============================================================' -ForegroundColor Red
    Write-Host ' SWITH v8374 DEPLOY FAILED' -ForegroundColor Red
    Write-Host '============================================================' -ForegroundColor Red
    Write-Host $Message -ForegroundColor Red
    Write-Host "Log: $LogPath" -ForegroundColor DarkGray
    try { Stop-Transcript | Out-Null } catch {}
    exit $Code
}

function Invoke-SwithSsh([string]$RemoteCommand, [switch]$Tty, [switch]$Quiet) {
    $args = @(
        '-o','ConnectTimeout=10',
        '-o','ConnectionAttempts=1',
        '-o','ServerAliveInterval=10',
        '-o','ServerAliveCountMax=2',
        '-o','StrictHostKeyChecking=accept-new',
        '-i',$KeyPath,
        '-o','BatchMode=yes',
        '-o','IdentitiesOnly=yes'
    )
    if ($Tty) { $args += '-t' }
    $args += @('-p',$SshPort,("{0}@{1}" -f $SshUser,$SshHost),$RemoteCommand)
    if ($Quiet) { & ssh.exe @args *> $null } else { & ssh.exe @args }
    $script:LastSshCode = [int]$LASTEXITCODE
}

try { Start-Transcript -Path $LogPath -Force | Out-Null } catch {}
Clear-Host
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host ' SWITH v8374 - FULL BUGFIX / TRANSACTIONAL DEPLOY — SSH PASSWORD MODE' -ForegroundColor Cyan
Write-Host '============================================================' -ForegroundColor Cyan
Write-Host ' Bounded docroot detection. No recursive account scan.'
Write-Host ' Existing SQLite is snapshotted. Live swap has automatic rollback.'
Write-Host ''

Write-Host '[1/7] Local integrity + OpenSSH preflight' -ForegroundColor Yellow
foreach ($tool in @('ssh.exe','scp.exe','ssh-keygen.exe')) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { Stop-Deploy "Missing Windows OpenSSH tool: $tool" }
}
if (-not (Test-Path -LiteralPath $KeyPath -PathType Leaf)) { Stop-Deploy "Missing deploy key: $KeyPath. Authorize this public key on the hosting account before deploying." }
if (-not (Test-Path -LiteralPath $Bundle -PathType Leaf)) { Stop-Deploy "Missing bundle: $Bundle" }
if (-not (Test-Path -LiteralPath $ExpectedShaFile -PathType Leaf)) { Stop-Deploy "Missing SHA-256 file: $ExpectedShaFile" }
$expected = (Get-Content -LiteralPath $ExpectedShaFile -Raw).Trim().ToLowerInvariant()
$actual = (Get-FileHash -LiteralPath $Bundle -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $expected) { Stop-Deploy "Bundle SHA-256 mismatch.`nExpected: $expected`nActual:   $actual" }
Write-Host ("Bundle OK: {0} bytes / SHA-256 {1}" -f (Get-Item $Bundle).Length,$actual) -ForegroundColor Green

Write-Host ''
Write-Host '[2/7] SSH key authentication' -ForegroundColor Yellow
Invoke-SwithSsh 'printf SWITH_SSH_OK'
if ($script:LastSshCode -ne 0) {
    Stop-Deploy "SSH key authentication failed (exit $($script:LastSshCode))."
}
Write-Host 'SSH authentication OK.' -ForegroundColor Green

Write-Host ''
Write-Host '[3/7] Upload one verified bundle' -ForegroundColor Yellow
$scpArgs = @(
    '-o','ConnectTimeout=10',
    '-o','ConnectionAttempts=1',
    '-o','StrictHostKeyChecking=accept-new',
    '-i',$KeyPath,
    '-o','BatchMode=yes',
    '-o','IdentitiesOnly=yes',
    '-P',$SshPort,
    $Bundle,
    ("{0}@{1}:{2}" -f $SshUser,$SshHost,$RemoteBundle)
)
& scp.exe @scpArgs
if ($LASTEXITCODE -ne 0) { Stop-Deploy "Upload failed with exit code $LASTEXITCODE." $LASTEXITCODE }

Write-Host ''
Write-Host '[4/7] Server transaction: detect root, migrate, swap, verify' -ForegroundColor Yellow
$remoteCommand = "tar -xOzf '$RemoteBundle' REMOTE-DEPLOY-v8374.sh | /bin/sh"
Invoke-SwithSsh $remoteCommand -Tty
$remoteCode = $script:LastSshCode

Write-Host ''
Write-Host '[5/7] Server result' -ForegroundColor Yellow
switch ($remoteCode) {
    0 { Write-Host 'Server public verification confirms Swith v8374 ONLINE.' -ForegroundColor Green }
    3 { Write-Host 'Release is locally healthy and installed to the safe fallback root, but domain mapping is not proven.' -ForegroundColor DarkYellow }
    4 { Write-Host 'Domain maps to a shared/unapproved root. It was intentionally NOT erased.' -ForegroundColor DarkYellow }
    41 { Stop-Deploy 'New release failed public verification after a proven-root swap. Automatic rollback was triggered.' 41 }
    default { Stop-Deploy "Remote deploy failed with exit code $remoteCode." $remoteCode }
}

Write-Host ''
Write-Host '[6/7] Independent Windows HTTPS check (advisory only)' -ForegroundColor Yellow
try {
    $nonce = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    $r = Invoke-WebRequest -UseBasicParsing -Uri ("https://searchpoint.pl/health.php?_swith={0}" -f $nonce) -TimeoutSec 8 -Headers @{'Cache-Control'='no-cache'}
    Write-Host ("Windows HTTP {0}" -f [int]$r.StatusCode)
    if ($r.Content -match '"ok"\s*:\s*true' -and $r.Content -match '"version"\s*:\s*"8374"') {
        Write-Host 'Windows also confirms v8374 health.' -ForegroundColor Green
    } else {
        Write-Host 'Windows received a response, but it is not the v8374 health payload.' -ForegroundColor DarkYellow
    }
} catch {
    Write-Host ("Windows-side check could not verify the endpoint: {0}" -f $_.Exception.Message) -ForegroundColor DarkYellow
    Write-Host 'This is advisory; the server-side result above remains authoritative.' -ForegroundColor DarkGray
}

Write-Host ''
Write-Host '[7/7] Final status' -ForegroundColor Yellow
if ($remoteCode -eq 0) {
    Write-Host '============================================================' -ForegroundColor Green
    Write-Host ' SWITH v8374.1 DEPLOY HOTFIX — ONLINE' -ForegroundColor Green
    Write-Host '============================================================' -ForegroundColor Green
    Write-Host 'https://searchpoint.pl/'
    $finalCode = 0
} elseif ($remoteCode -eq 4) {
    Write-Host '============================================================' -ForegroundColor DarkYellow
    Write-Host ' SHARED ROOT DETECTED - NO DESTRUCTIVE REPLACE' -ForegroundColor DarkYellow
    Write-Host '============================================================' -ForegroundColor DarkYellow
    $finalCode = 4
} else {
    Write-Host '============================================================' -ForegroundColor DarkYellow
    Write-Host ' RELEASE READY - HOME.PL DOMAIN MAPPING REQUIRED' -ForegroundColor DarkYellow
    Write-Host '============================================================' -ForegroundColor DarkYellow
    $finalCode = 3
}
Write-Host "Log: $LogPath" -ForegroundColor DarkGray
try { Stop-Transcript | Out-Null } catch {}
exit $finalCode
