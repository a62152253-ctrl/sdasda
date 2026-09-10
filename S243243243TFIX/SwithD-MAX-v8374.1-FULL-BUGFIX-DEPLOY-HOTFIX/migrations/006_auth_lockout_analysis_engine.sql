-- SWITH v8200 auth hardening
CREATE TABLE IF NOT EXISTS login_attempts(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 email TEXT NOT NULL COLLATE NOCASE,
 ip TEXT NOT NULL DEFAULT '',
 succeeded INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_identity_time ON login_attempts(email,ip,created_at DESC);
