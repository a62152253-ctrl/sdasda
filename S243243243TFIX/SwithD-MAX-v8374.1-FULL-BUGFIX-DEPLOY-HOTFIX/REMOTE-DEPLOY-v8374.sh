#!/bin/sh
set -eu
H="/home/serwer2665582"
DOMAIN="searchpoint.pl"
RELEASE="8374"
BUNDLE="$H/SWITH-v8374-server-bundle.tar.gz"
WORK="$H/.swith-v8374-deploy-$$"
PAYLOAD="$WORK/production-php-v8374.tar.gz"
PAYLOAD_SHA_FILE="$WORK/PAYLOAD.sha256"
TS="$(date +%Y%m%d-%H%M%S)"
DATA="$H/swith-data"
ENVFILE="$H/swith-production.env"
BACKUPS="$H/swith-backups"
PARENT="$H/public_html/.htaccess"
PARENT_TMP=""
TARGET=""
TARGET_LABEL=""
TARGET_BACKUP=""
DB_BACKUP=""
SWAPPED=0
COMMITTED=0
DB_TOUCHED=0
A="$H/public_html/searchpoint"
B="$H/andrzejsasraniec/SearchPoint-Invoices/SearchPoint-Invoices-V2-FINAL-TOTAL-FIX/public"
C="$H/searchpoint"
D="$H/public_html/searchpoint.pl"
E="$H/domains/searchpoint.pl/public_html"
F="$H/public_html"
cleanup() {
  rc=$?
  if [ "$rc" -ne 0 ] && [ "$SWAPPED" -eq 1 ] && [ "$COMMITTED" -ne 1 ] && [ -n "$TARGET" ]; then
    echo "ROLLBACK: restoring previous live root"
    FAILED="$TARGET.__swith_failed_$TS"
    [ ! -e "$TARGET" ] || mv "$TARGET" "$FAILED" 2>/dev/null || true
    if [ -n "$TARGET_BACKUP" ] && [ -e "$TARGET_BACKUP" ]; then
      mv "$TARGET_BACKUP" "$TARGET" 2>/dev/null || true
      echo "ROLLBACK_ROOT_OK=$TARGET"
    fi
  fi
  if [ "$rc" -ne 0 ] && [ "$COMMITTED" -ne 1 ] && [ "$DB_TOUCHED" -eq 1 ]; then
    if [ -n "$DB_BACKUP" ] && [ -f "$DB_BACKUP" ]; then
      rm -f "$DATA/swith.sqlite-wal" "$DATA/swith.sqlite-shm" 2>/dev/null || true
      cp -p "$DB_BACKUP" "$DATA/swith.sqlite" 2>/dev/null || true
      echo "ROLLBACK_DB_OK=$DB_BACKUP"
    elif [ -f "$DATA/swith.sqlite" ]; then
      rm -f "$DATA/swith.sqlite" "$DATA/swith.sqlite-wal" "$DATA/swith.sqlite-shm" 2>/dev/null || true
      echo "ROLLBACK_DB_OK=<removed fresh failed database>"
    fi
  fi
  if [ -n "$PARENT_TMP" ] && [ -f "$PARENT_TMP" ] && [ ! -f "$PARENT" ]; then
    mv "$PARENT_TMP" "$PARENT" 2>/dev/null || true
    echo "PARENT_HTACCESS_RESTORED"
  fi
  rm -rf "$WORK" 2>/dev/null || true
  rm -f /tmp/swith8374-* 2>/dev/null || true
  trap - EXIT
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
http_get() {
  url="$1"; body="$2"
  curl -sS -o "$body" -w '%{http_code}' --connect-timeout 2 --max-time 6 \
    -H 'Cache-Control: no-cache, no-store' -H 'Pragma: no-cache' "$url" 2>/dev/null || printf '000'
}
is_known_parent_rewrite() {
  [ -f "$PARENT" ] || return 1
  grep -Eq '^[[:space:]]*RewriteEngine[[:space:]]+On' "$PARENT" || return 1
  grep -Eq 'RewriteRule[[:space:]]+\^[[:space:]]+index\.php([[:space:]]|$)' "$PARENT" || return 1
  return 0
}
write_canaries() {
  PROBE="$1"
  for item in "A|$A" "B|$B" "C|$C" "D|$D" "E|$E" "F|$F"; do
    id=${item%%|*}; dir=${item#*|}
    [ -d "$dir" ] || continue
    [ -w "$dir" ] || continue
    printf 'SWITH8374-DOCROOT|%s\n' "$id" > "$dir/$PROBE" 2>/dev/null || true
    chmod 644 "$dir/$PROBE" 2>/dev/null || true
  done
}
remove_canaries() {
  PROBE="$1"
  for dir in "$A" "$B" "$C" "$D" "$E" "$F"; do rm -f "$dir/$PROBE" 2>/dev/null || true; done
}
identify_target() {
  case "$1" in
    *'SWITH8374-DOCROOT|A'*) TARGET="$A"; TARGET_LABEL="A" ;;
    *'SWITH8374-DOCROOT|B'*) TARGET="$B"; TARGET_LABEL="B" ;;
    *'SWITH8374-DOCROOT|C'*) TARGET="$C"; TARGET_LABEL="C" ;;
    *'SWITH8374-DOCROOT|D'*) TARGET="$D"; TARGET_LABEL="D" ;;
    *'SWITH8374-DOCROOT|E'*) TARGET="$E"; TARGET_LABEL="E" ;;
    *'SWITH8374-DOCROOT|F'*) TARGET="$F"; TARGET_LABEL="F" ;;
  esac
}
echo "============================================================"
echo " SWITH v8374 - FULL BUGFIX TRANSACTIONAL DEPLOY"
echo " Timestamp: $TS"
echo "============================================================"
echo "[R1/13] Runtime preflight"
command -v php83-cli >/dev/null 2>&1
command -v tar >/dev/null 2>&1
command -v curl >/dev/null 2>&1
php83-cli -r 'exit((version_compare(PHP_VERSION,"8.3","<")||!extension_loaded("pdo_sqlite"))?1:0);'
mkdir -p "$BACKUPS" "$DATA"
chmod 700 "$DATA"
echo "[R2/13] Verify uploaded bundle and payload"
test -f "$BUNDLE"
tar -tzf "$BUNDLE" >/dev/null
rm -rf "$WORK"; mkdir -p "$WORK"
tar -xzf "$BUNDLE" -C "$WORK"
test -f "$PAYLOAD"; test -f "$PAYLOAD_SHA_FILE"
tar -tzf "$PAYLOAD" >/dev/null
EXPECTED_SHA="$(tr -d '\r\n ' < "$PAYLOAD_SHA_FILE" | tr '[:upper:]' '[:lower:]')"
ACTUAL_SHA="$(php83-cli -r 'echo hash_file("sha256",$argv[1]);' "$PAYLOAD" | tr '[:upper:]' '[:lower:]')"
[ "$EXPECTED_SHA" = "$ACTUAL_SHA" ] || { echo "PAYLOAD SHA256 mismatch"; echo "EXPECTED=$EXPECTED_SHA"; echo "ACTUAL=$ACTUAL_SHA"; exit 1; }
echo "PAYLOAD_SHA256=$ACTUAL_SHA"
echo "[R3/13] Stage + lint complete production payload"
STAGE="$WORK/stage"
mkdir -p "$STAGE"
tar -xzf "$PAYLOAD" -C "$STAGE"
for f in index.php swith-api.php health.php _swith_bootstrap.php route.php; do test -f "$STAGE/$f"; done
find "$STAGE" -type f -name '*.php' -print | while IFS= read -r f; do php83-cli -l "$f" >/dev/null; done
if grep -RInE 'mb_[A-Za-z0-9_]+\(' "$STAGE" 2>/dev/null | grep -vE "function_exists\(['\"]mb_|swith_mb_" >/tmp/swith8374-mb 2>/dev/null; then
  echo "ERROR: direct mbstring dependency found"; cat /tmp/swith8374-mb; exit 21
fi
echo "[R4/13] Detect public document root using bounded canaries"
PROBE="__swith_docroot_${TS}_$$.txt"
write_canaries "$PROBE"
CODE="$(http_get "https://$DOMAIN/$PROBE?_swith=$TS" /tmp/swith8374-probe)"
BODY="$(head -c 256 /tmp/swith8374-probe 2>/dev/null || true)"
echo "DOCROOT_PROBE_HTTP=$CODE"
identify_target "$BODY"
if [ -z "$TARGET" ] && [ "$CODE" = "500" ] && is_known_parent_rewrite; then
  PARENT_TMP="$PARENT.SWITH-v8374-$TS"
  mv "$PARENT" "$PARENT_TMP"
  echo "KNOWN_PARENT_REWRITE_TEMPORARILY_DISABLED=1"
  CODE="$(http_get "https://$DOMAIN/$PROBE?_swith=$TS-2" /tmp/swith8374-probe2)"
  BODY="$(head -c 256 /tmp/swith8374-probe2 2>/dev/null || true)"
  identify_target "$BODY"
  mv "$PARENT_TMP" "$PARENT"
  PARENT_TMP=""
  echo "PARENT_HTACCESS_RESTORED"
  echo "DOCROOT_RETRY_HTTP=$CODE"
fi
remove_canaries "$PROBE"
if [ -n "$TARGET" ]; then
  TARGET="$(cd "$TARGET" && pwd -P)"
  echo "AUTODOCROOT_FOUND=$TARGET"
else
  echo "AUTODOCROOT_FOUND=<none>"
fi
if [ "$TARGET_LABEL" = "F" ]; then
  echo "SWITH_PUBLIC_STATUS=SHARED_ROOT_DETECTED"
  echo "The domain maps to the account-wide public_html root; it will not be erased."
  exit 4
fi
echo "[R5/13] Write production environment"
cat > "$ENVFILE.tmp" <<'EOF'
APP_ENV=production
APP_URL=https://searchpoint.pl
SWITH_MODE=PRODUCTION
SWITH_DEBUG=0
SWITH_REQUIRE_AUTH=1
SWITH_EXPOSE_LOCAL_TOKENS=0
SWITH_DATA_DIR=/home/serwer2665582/swith-data
SWITH_ROOT_DOMAIN=searchpoint.pl
EOF
chmod 600 "$ENVFILE.tmp"; mv "$ENVFILE.tmp" "$ENVFILE"
echo "[R6/13] Snapshot persistent SQLite before migrations"
if [ -f "$DATA/swith.sqlite" ]; then
  php83-cli -r '$p=$argv[1]; try{$d=new PDO("sqlite:".$p);$d->exec("PRAGMA wal_checkpoint(FULL)");}catch(Throwable $e){}' "$DATA/swith.sqlite"
  DB_BACKUP="$BACKUPS/swith-data-$TS.sqlite"
  cp -p "$DATA/swith.sqlite" "$DB_BACKUP"
  echo "DB_BACKUP=$DB_BACKUP"
else
  echo "DB_BACKUP=<fresh database>"
fi
echo "[R7/13] Initialize schema against staged release"
DB_TOUCHED=1
SWITH_DATA_DIR="$DATA" APP_ENV=production SWITH_DEBUG=0 php83-cli "$STAGE/health.php" >/tmp/swith8374-local-health
cat /tmp/swith8374-local-health
grep -Eq '"ok"[[:space:]]*:[[:space:]]*true' /tmp/swith8374-local-health
grep -Eq '"version"[[:space:]]*:[[:space:]]*"8374"' /tmp/swith8374-local-health
echo "[R8/13] Choose deployment target"
if [ -z "$TARGET" ]; then
  # Only dedicated, historically known roots are prepared. No shared root is touched.
  TARGET="$A"
  TARGET_LABEL="A-FALLBACK"
  echo "DOMAIN_MAPPING_UNPROVEN=1"
  echo "SAFE_FALLBACK_TARGET=$TARGET"
fi
case "$TARGET" in
  "$A"|"$B"|"$C"|"$D"|"$E") ;;
  *) echo "ERROR: refusing destructive replace of unapproved root $TARGET"; exit 4 ;;
esac
echo "[R9/13] Build sibling release directory"
PARENT_DIR="$(dirname "$TARGET")"
BASE="$(basename "$TARGET")"
mkdir -p "$PARENT_DIR"
NEW="$PARENT_DIR/.${BASE}.swith-v8374-new-$TS"
rm -rf "$NEW"; mkdir -p "$NEW"
tar -xzf "$PAYLOAD" -C "$NEW"
printf 'SWITH-8374|%s|%s\n' "$TARGET_LABEL" "$TS" > "$NEW/__swith_release_8374.txt"
find "$NEW" -type d -exec chmod 755 {} \;
find "$NEW" -type f -exec chmod 644 {} \;
find "$NEW" -type f -name '*.php' -print | while IFS= read -r f; do php83-cli -l "$f" >/dev/null; done
echo "[R10/13] Transactional live-root swap"
TARGET_BACKUP="$PARENT_DIR/.${BASE}.swith-backup-$TS"
rm -rf "$TARGET_BACKUP"
HAD_OLD=0
if [ -e "$TARGET" ]; then
  if ! mv "$TARGET" "$TARGET_BACKUP"; then echo "ERROR: could not move current root to backup"; exit 31; fi
  HAD_OLD=1
fi
if ! mv "$NEW" "$TARGET"; then
  echo "ERROR: new root activation failed; restoring immediately"
  [ "$HAD_OLD" -eq 0 ] || mv "$TARGET_BACKUP" "$TARGET" 2>/dev/null || true
  exit 32
fi
SWAPPED=1
echo "[R11/13] Validate activated release locally"
SWITH_DATA_DIR="$DATA" APP_ENV=production SWITH_DEBUG=0 php83-cli "$TARGET/health.php" >/tmp/swith8374-live-health
cat /tmp/swith8374-live-health
grep -Eq '"ok"[[:space:]]*:[[:space:]]*true' /tmp/swith8374-live-health
grep -Eq '"version"[[:space:]]*:[[:space:]]*"8374"' /tmp/swith8374-live-health
echo "[R12/13] Public verification with TLS validation"
REL_CODE="$(http_get "https://$DOMAIN/__swith_release_8374.txt?_swith=$TS" /tmp/swith8374-release)"
HEALTH_CODE="$(http_get "https://$DOMAIN/health.php?_swith=$TS" /tmp/swith8374-health)"
ROOT_CODE="$(http_get "https://$DOMAIN/?_swith=$TS" /tmp/swith8374-root)"
LOGIN_CODE="$(http_get "https://$DOMAIN/login/?_swith=$TS" /tmp/swith8374-login)"
echo "PUBLIC_RELEASE_HTTP=$REL_CODE"
echo "PUBLIC_HEALTH_HTTP=$HEALTH_CODE"
echo "PUBLIC_ROOT_HTTP=$ROOT_CODE"
echo "PUBLIC_LOGIN_HTTP=$LOGIN_CODE"
if [ "$TARGET_LABEL" != "A-FALLBACK" ] && \
   [ "$REL_CODE" = "200" ] && [ "$HEALTH_CODE" = "200" ] && \
   grep -q '^SWITH-8374|' /tmp/swith8374-release 2>/dev/null && \
   grep -Eq '"ok"[[:space:]]*:[[:space:]]*true' /tmp/swith8374-health 2>/dev/null && \
   grep -Eq '"version"[[:space:]]*:[[:space:]]*"8374"' /tmp/swith8374-health 2>/dev/null; then
  COMMITTED=1
  SWAPPED=0
  echo "[R13/13] COMMIT"
  echo "SWITH_PUBLIC_STATUS=ONLINE"
  echo "LIVE_ROOT=$TARGET"
  echo "PREVIOUS_ROOT=$TARGET_BACKUP"
  rm -f "$BUNDLE"
  exit 0
fi
if [ "$TARGET_LABEL" = "A-FALLBACK" ]; then
  # Keep the safe fallback installed; there was no proven live target to roll back.
  COMMITTED=1
  SWAPPED=0
  echo "[R13/13] SAFE FALLBACK COMMIT"
  echo "SWITH_PUBLIC_STATUS=MAPPING_REQUIRED"
  echo "INSTALLED_ROOT=$TARGET"
  echo "The release is locally healthy, but searchpoint.pl does not map to a proven dedicated root."
  rm -f "$BUNDLE"
  exit 3
fi
# A real public root was detected but new release failed public proof -> cleanup trap restores root + DB.
echo "[R13/13] PUBLIC VALIDATION FAILED - automatic rollback requested"
echo "SWITH_PUBLIC_STATUS=ROLLBACK"
exit 41