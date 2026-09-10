-- Swith 2.0 account/security forward migration
-- Safe, additive migration for existing v3200 control databases.
ALTER TABLE users ADD COLUMN email_verified_at TEXT;
CREATE INDEX IF NOT EXISTS idx_security_events_user_time ON security_events(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_remembered_devices_user_time ON remembered_devices(user_id,last_seen_at DESC);
