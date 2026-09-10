-- v3200 audit note: migration 001 is intentionally semantically unchanged because applied migrations are immutable. The comment documents its role; forward changes belong in later migrations.
-- Swith Platform control-plane schema is created by src/platform/control-db.js.
-- This migration marker exists so deployments can track the introduction of Projects,
-- Environments, Domains, Deployments, Backups, Audit Logs, Resources, Monitoring,
-- Automations, API tokens and Webhooks as one relational subsystem.
PRAGMA foreign_keys=ON;
