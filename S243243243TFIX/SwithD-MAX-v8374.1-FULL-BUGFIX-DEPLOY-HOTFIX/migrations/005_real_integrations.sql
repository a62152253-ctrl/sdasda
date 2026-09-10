-- Swith 2.0 v5300 — real integration transport, encrypted secrets and execution audit.
CREATE TABLE IF NOT EXISTS integration_secrets(
 integration_id INTEGER PRIMARY KEY REFERENCES integrations(id) ON DELETE CASCADE,
 alg TEXT NOT NULL,
 iv TEXT NOT NULL,
 tag TEXT NOT NULL,
 ciphertext TEXT NOT NULL,
 created_at TEXT NOT NULL,
 rotated_at TEXT
);
CREATE TABLE IF NOT EXISTS integration_runs(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 integration_id INTEGER NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
 action TEXT NOT NULL,
 status TEXT NOT NULL,
 request_id TEXT NOT NULL,
 latency_ms REAL,
 remote_status INTEGER,
 result_json TEXT NOT NULL DEFAULT '{}',
 error_code TEXT,
 error_message TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_integration_runs ON integration_runs(integration_id,created_at DESC);
CREATE TABLE IF NOT EXISTS integration_event_subscriptions(
 integration_id INTEGER NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
 event_type TEXT NOT NULL,
 enabled INTEGER NOT NULL DEFAULT 1,
 created_at TEXT NOT NULL,
 PRIMARY KEY(integration_id,event_type)
);

CREATE TABLE IF NOT EXISTS integration_inbound_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 integration_id INTEGER NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
 provider TEXT NOT NULL,
 delivery_id TEXT,
 event_type TEXT NOT NULL,
 signature_valid INTEGER NOT NULL DEFAULT 0,
 payload_json TEXT NOT NULL DEFAULT '{}',
 received_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_integration_inbound ON integration_inbound_events(integration_id,received_at DESC);
