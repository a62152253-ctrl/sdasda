-- Swith v3200 forward migration: operational indexes and workspace-scoped lookup paths.
PRAGMA foreign_keys=ON;

CREATE INDEX IF NOT EXISTS idx_workspace_projects_project ON workspace_projects(project_id,workspace_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON user_sessions(expires_at,revoked_at);
CREATE INDEX IF NOT EXISTS idx_usage_workspace_metric ON usage_records(workspace_id,metric,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_invites_email_status ON invitations(email,status,expires_at);
