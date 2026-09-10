import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'platform/control-db.js',area:'platform',role:'control-db',version:'7300.0.0'});
import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from '../compat/sqlite-sync.js';

const SCHEMA=`
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS projects(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 slug TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 root_path TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'active',
 framework TEXT NOT NULL DEFAULT 'swith',
 active_environment TEXT NOT NULL DEFAULT 'development',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS project_versions(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 version TEXT NOT NULL,
 source_hash TEXT,
 note TEXT NOT NULL DEFAULT '',
 snapshot_path TEXT,
 created_at TEXT NOT NULL,
 UNIQUE(project_id,version)
);
CREATE TABLE IF NOT EXISTS environments(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 mode TEXT NOT NULL DEFAULT 'LOCAL',
 base_url TEXT,
 php_version TEXT,
 node_version TEXT,
 config_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(project_id,name)
);
CREATE TABLE IF NOT EXISTS backups(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 kind TEXT NOT NULL DEFAULT 'full',
 path TEXT NOT NULL,
 bytes INTEGER NOT NULL DEFAULT 0,
 checksum TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_backups_project_time ON backups(project_id,created_at DESC);
CREATE TABLE IF NOT EXISTS audit_logs(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
 actor TEXT NOT NULL DEFAULT 'local',
 action TEXT NOT NULL,
 target_type TEXT,
 target_id TEXT,
 level TEXT NOT NULL DEFAULT 'info',
 details_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_time ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_project ON audit_logs(project_id,created_at DESC);
CREATE TABLE IF NOT EXISTS runtime_resources(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
 resource_type TEXT NOT NULL,
 resource_key TEXT NOT NULL,
 name TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'enabled',
 config_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(project_id,resource_type,resource_key)
);
CREATE INDEX IF NOT EXISTS idx_resources_type ON runtime_resources(resource_type,status);
CREATE TABLE IF NOT EXISTS resource_history(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 resource_id INTEGER REFERENCES runtime_resources(id) ON DELETE CASCADE,
 action TEXT NOT NULL,
 before_json TEXT,
 after_json TEXT,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS monitors(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 type TEXT NOT NULL,
 target TEXT NOT NULL,
 interval_seconds INTEGER NOT NULL DEFAULT 60,
 status TEXT NOT NULL DEFAULT 'enabled',
 last_state TEXT NOT NULL DEFAULT 'unknown',
 last_checked_at TEXT,
 config_json TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS automation_jobs(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 trigger_type TEXT NOT NULL,
 trigger_config_json TEXT NOT NULL DEFAULT '{}',
 action_type TEXT NOT NULL,
 action_config_json TEXT NOT NULL DEFAULT '{}',
 status TEXT NOT NULL DEFAULT 'enabled',
 last_run_at TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS api_tokens(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 token_hash TEXT NOT NULL,
 scopes_json TEXT NOT NULL DEFAULT '[]',
 expires_at TEXT,
 revoked_at TEXT,
 created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS users(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 display_name TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 password_salt TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active',
 avatar_url TEXT,
 locale TEXT NOT NULL DEFAULT 'en',
 timezone TEXT NOT NULL DEFAULT 'UTC',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 last_login_at TEXT,
 email_verified_at TEXT
);
CREATE TABLE IF NOT EXISTS organizations(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 slug TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 owner_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workspaces(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 organization_id INTEGER REFERENCES organizations(id) ON DELETE CASCADE,
 slug TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 plan_key TEXT NOT NULL DEFAULT 'starter',
 status TEXT NOT NULL DEFAULT 'active',
 settings_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workspace_members(
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL DEFAULT 'developer',
 permissions_json TEXT NOT NULL DEFAULT '[]',
 joined_at TEXT NOT NULL,
 PRIMARY KEY(workspace_id,user_id)
);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON workspace_members(user_id,workspace_id);
CREATE TABLE IF NOT EXISTS workspace_projects(
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL,
 PRIMARY KEY(workspace_id,project_id)
);
CREATE TABLE IF NOT EXISTS user_sessions(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
 token_hash TEXT NOT NULL UNIQUE,
 csrf_token TEXT NOT NULL,
 ip TEXT,
 user_agent TEXT,
 expires_at TEXT NOT NULL,
 last_seen_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS invitations(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 email TEXT NOT NULL COLLATE NOCASE,
 role TEXT NOT NULL DEFAULT 'developer',
 token_hash TEXT NOT NULL UNIQUE,
 invited_by INTEGER NOT NULL REFERENCES users(id),
 status TEXT NOT NULL DEFAULT 'pending',
 expires_at TEXT NOT NULL,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invites_workspace ON invitations(workspace_id,status,created_at DESC);
CREATE TABLE IF NOT EXISTS subscriptions(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL UNIQUE REFERENCES workspaces(id) ON DELETE CASCADE,
 plan_key TEXT NOT NULL DEFAULT 'starter',
 provider TEXT NOT NULL DEFAULT 'billing-ready',
 provider_customer_id TEXT,
 provider_subscription_id TEXT,
 status TEXT NOT NULL DEFAULT 'active',
 current_period_start TEXT,
 current_period_end TEXT,
 metadata_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS usage_records(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 metric TEXT NOT NULL,
 amount REAL NOT NULL DEFAULT 0,
 source TEXT NOT NULL DEFAULT 'platform',
 recorded_at TEXT NOT NULL,
 metadata_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_usage_workspace_metric ON usage_records(workspace_id,metric,recorded_at DESC);
CREATE TABLE IF NOT EXISTS notifications(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
 workspace_id INTEGER REFERENCES workspaces(id) ON DELETE CASCADE,
 type TEXT NOT NULL DEFAULT 'info',
 title TEXT NOT NULL,
 body TEXT NOT NULL DEFAULT '',
 action_url TEXT,
 read_at TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id,read_at,created_at DESC);
CREATE TABLE IF NOT EXISTS integrations(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 provider TEXT NOT NULL,
 name TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'connected',
 config_json TEXT NOT NULL DEFAULT '{}',
 secret_ref TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(workspace_id,provider,name)
);
CREATE TABLE IF NOT EXISTS workspace_api_keys(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 created_by INTEGER NOT NULL REFERENCES users(id),
 name TEXT NOT NULL,
 prefix TEXT NOT NULL,
 token_hash TEXT NOT NULL UNIQUE,
 scopes_json TEXT NOT NULL DEFAULT '[]',
 last_used_at TEXT,
 expires_at TEXT,
 revoked_at TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_workspace_api_keys ON workspace_api_keys(workspace_id,revoked_at,created_at DESC);
CREATE TABLE IF NOT EXISTS onboarding_steps(
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 step_key TEXT NOT NULL,
 completed_at TEXT,
 metadata_json TEXT NOT NULL DEFAULT '{}',
 PRIMARY KEY(workspace_id,step_key)
);
CREATE TABLE IF NOT EXISTS tutorial_progress(
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 lesson_key TEXT NOT NULL,
 completed_at TEXT,
 progress INTEGER NOT NULL DEFAULT 0,
 updated_at TEXT NOT NULL,
 PRIMARY KEY(user_id,lesson_key)
);
CREATE TABLE IF NOT EXISTS saved_views(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 resource_type TEXT NOT NULL,
 name TEXT NOT NULL,
 query_json TEXT NOT NULL DEFAULT '{}',
 is_default INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS service_status(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 service_key TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'operational',
 latency_ms INTEGER,
 message TEXT NOT NULL DEFAULT '',
 checked_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS moderation_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
 user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 category TEXT NOT NULL,
 severity TEXT NOT NULL DEFAULT 'low',
 status TEXT NOT NULL DEFAULT 'open',
 details_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL,
 resolved_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_moderation_status ON moderation_events(status,severity,created_at DESC);
CREATE TABLE IF NOT EXISTS webhooks(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 url TEXT NOT NULL,
 events_json TEXT NOT NULL DEFAULT '[]',
 secret_hash TEXT,
 status TEXT NOT NULL DEFAULT 'enabled',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS account_tokens(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL,
 token_hash TEXT NOT NULL UNIQUE,
 payload_json TEXT NOT NULL DEFAULT '{}',
 expires_at TEXT NOT NULL,
 consumed_at TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_account_tokens_user_kind ON account_tokens(user_id,kind,expires_at DESC);
CREATE TABLE IF NOT EXISTS remembered_devices(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 device_key TEXT NOT NULL,
 name TEXT NOT NULL,
 user_agent TEXT,
 ip TEXT,
 trusted_until TEXT,
 last_seen_at TEXT NOT NULL,
 created_at TEXT NOT NULL,
 revoked_at TEXT,
 UNIQUE(user_id,device_key)
);
CREATE TABLE IF NOT EXISTS security_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
 event_type TEXT NOT NULL,
 severity TEXT NOT NULL DEFAULT 'info',
 ip TEXT,
 user_agent TEXT,
 details_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_security_events_user ON security_events(user_id,created_at DESC);
CREATE TABLE IF NOT EXISTS login_attempts(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 email TEXT NOT NULL COLLATE NOCASE,
 ip TEXT NOT NULL DEFAULT '',
 succeeded INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_identity_time ON login_attempts(email,ip,created_at DESC);
CREATE TABLE IF NOT EXISTS user_preferences(
 user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 experience_mode TEXT NOT NULL DEFAULT 'unset',
 first_studio_seen INTEGER NOT NULL DEFAULT 0,
 theme TEXT NOT NULL DEFAULT 'system',
 editor_json TEXT NOT NULL DEFAULT '{}',
 notifications_json TEXT NOT NULL DEFAULT '{}',
 privacy_json TEXT NOT NULL DEFAULT '{}',
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS project_members(
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 role TEXT NOT NULL DEFAULT 'user',
 joined_at TEXT NOT NULL,
 last_active_at TEXT,
 PRIMARY KEY(project_id,user_id)
);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_id,project_id);
CREATE TABLE IF NOT EXISTS project_invitations(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 email TEXT NOT NULL COLLATE NOCASE,
 token_hash TEXT NOT NULL UNIQUE,
 invited_by INTEGER NOT NULL REFERENCES users(id),
 role TEXT NOT NULL DEFAULT 'developer',
 status TEXT NOT NULL DEFAULT 'pending',
 expires_at TEXT NOT NULL,
 accepted_by INTEGER REFERENCES users(id),
 accepted_at TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_project_invites_project ON project_invitations(project_id,status,created_at DESC);
CREATE TABLE IF NOT EXISTS project_messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 body TEXT NOT NULL,
 reference_type TEXT,
 reference_value TEXT,
 edited_at TEXT,
 deleted_at TEXT,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_project_messages_project ON project_messages(project_id,created_at DESC);
CREATE TABLE IF NOT EXISTS project_presence(
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 surface TEXT NOT NULL DEFAULT 'studio',
 cursor_json TEXT NOT NULL DEFAULT '{}',
 active_file TEXT,
 last_seen_at TEXT NOT NULL,
 PRIMARY KEY(project_id,user_id)
);
CREATE TABLE IF NOT EXISTS project_activity(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 action TEXT NOT NULL,
 entity_type TEXT,
 entity_id TEXT,
 summary TEXT NOT NULL DEFAULT '',
 details_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_project_activity_time ON project_activity(project_id,created_at DESC);
CREATE TABLE IF NOT EXISTS project_user_state(
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 favorite INTEGER NOT NULL DEFAULT 0,
 pinned INTEGER NOT NULL DEFAULT 0,
 archived INTEGER NOT NULL DEFAULT 0,
 trashed_at TEXT,
 last_opened_at TEXT,
 view_json TEXT NOT NULL DEFAULT '{}',
 PRIMARY KEY(project_id,user_id)
);
CREATE TABLE IF NOT EXISTS project_tags(
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 tag TEXT NOT NULL,
 color TEXT,
 created_at TEXT NOT NULL,
 PRIMARY KEY(project_id,tag)
);
CREATE TABLE IF NOT EXISTS project_folders(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 parent_id INTEGER REFERENCES project_folders(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL,
 UNIQUE(workspace_id,parent_id,name)
);
CREATE TABLE IF NOT EXISTS project_folder_items(
 folder_id INTEGER NOT NULL REFERENCES project_folders(id) ON DELETE CASCADE,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 PRIMARY KEY(folder_id,project_id)
);
CREATE TABLE IF NOT EXISTS project_blueprints(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 intent TEXT NOT NULL,
 architecture_json TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'draft',
 project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS project_blueprint_revisions(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 blueprint_id INTEGER NOT NULL REFERENCES project_blueprints(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL,
 architecture_json TEXT NOT NULL,
 validation_json TEXT NOT NULL DEFAULT '{}',
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL,
 UNIQUE(blueprint_id,revision)
);
CREATE TABLE IF NOT EXISTS project_creation_runs(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 blueprint_id INTEGER NOT NULL REFERENCES project_blueprints(id) ON DELETE CASCADE,
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
 status TEXT NOT NULL DEFAULT 'queued',
 current_step TEXT NOT NULL DEFAULT 'queued',
 progress INTEGER NOT NULL DEFAULT 0,
 steps_json TEXT NOT NULL DEFAULT '[]',
 result_json TEXT,
 error_code TEXT,
 error_message TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 finished_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_project_creation_runs_workspace ON project_creation_runs(workspace_id,created_at DESC);
CREATE TABLE IF NOT EXISTS project_template_preferences(
 workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 template_id TEXT NOT NULL,
 favorite INTEGER NOT NULL DEFAULT 0,
 use_count INTEGER NOT NULL DEFAULT 0,
 last_used_at TEXT,
 updated_at TEXT NOT NULL,
 PRIMARY KEY(workspace_id,user_id,template_id)
);
CREATE TABLE IF NOT EXISTS project_secrets(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 environment TEXT NOT NULL,
 name TEXT NOT NULL,
 value_encrypted TEXT NOT NULL,
 fingerprint TEXT NOT NULL,
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(project_id,environment,name)
);
CREATE TABLE IF NOT EXISTS operation_ledger(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 operation_id TEXT NOT NULL UNIQUE,
 request_id TEXT,
 workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
 project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
 user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 kind TEXT NOT NULL,
 target_type TEXT,
 target_id TEXT,
 status TEXT NOT NULL DEFAULT 'queued',
 phase TEXT NOT NULL DEFAULT 'queued',
 progress INTEGER NOT NULL DEFAULT 0,
 message TEXT NOT NULL DEFAULT '',
 input_json TEXT NOT NULL DEFAULT '{}',
 result_json TEXT,
 error_code TEXT,
 error_message TEXT,
 started_at TEXT,
 finished_at TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_operation_ledger_project_time ON operation_ledger(project_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_operation_ledger_request ON operation_ledger(request_id);
CREATE TABLE IF NOT EXISTS swith_repositories(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
 workspace_id INTEGER REFERENCES workspaces(id) ON DELETE SET NULL,
 repo_uid TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 visibility TEXT NOT NULL DEFAULT 'private',
 default_branch TEXT NOT NULL DEFAULT 'main',
 current_branch TEXT NOT NULL DEFAULT 'main',
 owner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 archived_at TEXT,
 settings_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS swith_repo_branches(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 repository_id INTEGER NOT NULL REFERENCES swith_repositories(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 head_commit_hash TEXT,
 protected INTEGER NOT NULL DEFAULT 0,
 rules_json TEXT NOT NULL DEFAULT '{}',
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 UNIQUE(repository_id,name)
);
CREATE TABLE IF NOT EXISTS swith_repo_commits(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 repository_id INTEGER NOT NULL REFERENCES swith_repositories(id) ON DELETE CASCADE,
 branch_name TEXT NOT NULL,
 commit_hash TEXT NOT NULL UNIQUE,
 parent_hash TEXT,
 author_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 message TEXT NOT NULL,
 source_hash TEXT NOT NULL,
 source_text TEXT NOT NULL,
 program_json TEXT NOT NULL,
 semantic_diff_json TEXT NOT NULL DEFAULT '{}',
 metadata_json TEXT NOT NULL DEFAULT '{}',
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_swith_commits_repo_time ON swith_repo_commits(repository_id,created_at DESC);
CREATE TABLE IF NOT EXISTS swith_change_requests(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 repository_id INTEGER NOT NULL REFERENCES swith_repositories(id) ON DELETE CASCADE,
 number INTEGER NOT NULL,
 title TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '',
 source_branch TEXT NOT NULL,
 target_branch TEXT NOT NULL,
 base_commit_hash TEXT,
 head_commit_hash TEXT,
 author_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 status TEXT NOT NULL DEFAULT 'open',
 required_approvals INTEGER NOT NULL DEFAULT 0,
 merged_commit_hash TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 merged_at TEXT,
 closed_at TEXT,
 UNIQUE(repository_id,number)
);
CREATE TABLE IF NOT EXISTS swith_change_reviews(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 change_request_id INTEGER NOT NULL REFERENCES swith_change_requests(id) ON DELETE CASCADE,
 user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 state TEXT NOT NULL,
 body TEXT NOT NULL DEFAULT '',
 anchor_type TEXT,
 anchor_value TEXT,
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS swith_issues(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 repository_id INTEGER NOT NULL REFERENCES swith_repositories(id) ON DELETE CASCADE,
 number INTEGER NOT NULL,
 type TEXT NOT NULL DEFAULT 'task',
 title TEXT NOT NULL,
 body TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'open',
 priority TEXT NOT NULL DEFAULT 'normal',
 author_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 assignee_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 labels_json TEXT NOT NULL DEFAULT '[]',
 links_json TEXT NOT NULL DEFAULT '[]',
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 closed_at TEXT,
 UNIQUE(repository_id,number)
);
CREATE TABLE IF NOT EXISTS swith_pipeline_runs(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 repository_id INTEGER NOT NULL REFERENCES swith_repositories(id) ON DELETE CASCADE,
 branch_name TEXT NOT NULL,
 commit_hash TEXT,
 trigger_type TEXT NOT NULL DEFAULT 'manual',
 status TEXT NOT NULL DEFAULT 'queued',
 jobs_json TEXT NOT NULL DEFAULT '[]',
 result_json TEXT NOT NULL DEFAULT '{}',
 started_at TEXT,
 finished_at TEXT,
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_swith_pipeline_repo_time ON swith_pipeline_runs(repository_id,created_at DESC);
CREATE TABLE IF NOT EXISTS swith_releases(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 repository_id INTEGER NOT NULL REFERENCES swith_repositories(id) ON DELETE CASCADE,
 version TEXT NOT NULL,
 tag TEXT NOT NULL,
 commit_hash TEXT NOT NULL,
 title TEXT NOT NULL,
 changelog TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'draft',
 checksum TEXT,
 artifact_path TEXT,
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL,
 published_at TEXT,
 UNIQUE(repository_id,version)
);
CREATE TABLE IF NOT EXISTS swith_packages(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 repository_id INTEGER REFERENCES swith_repositories(id) ON DELETE CASCADE,
 name TEXT NOT NULL,
 version TEXT NOT NULL,
 package_type TEXT NOT NULL DEFAULT 'swith',
 status TEXT NOT NULL DEFAULT 'published',
 manifest_json TEXT NOT NULL DEFAULT '{}',
 checksum TEXT,
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
 created_at TEXT NOT NULL,
 UNIQUE(repository_id,name,version)
);
CREATE TABLE IF NOT EXISTS collaboration_revisions(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
 user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
 revision INTEGER NOT NULL,
 source_hash TEXT NOT NULL,
 origin TEXT NOT NULL,
 summary TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL,
 UNIQUE(project_id,revision)
);
`;

const now=()=>new Date().toISOString();
export class ControlDatabase{
 constructor(projectRoot){
  this.projectRoot=path.resolve(projectRoot);this.dir=path.join(this.projectRoot,'.swith');fs.mkdirSync(this.dir,{recursive:true});this.file=path.join(this.dir,'platform.sqlite');this.db=new DatabaseSync(this.file);this.db.exec(SCHEMA);this.applyCompatibilityMigrations();this.ensureWorkspaceProject();
 }
 close(){try{this.db.close()}catch{}}
 applyCompatibilityMigrations(){
  const columns=this.db.prepare('PRAGMA table_info(users)').all().map(x=>x.name);
  if(!columns.includes('email_verified_at'))this.db.exec('ALTER TABLE users ADD COLUMN email_verified_at TEXT');
  const inviteColumns=this.db.prepare('PRAGMA table_info(project_invitations)').all().map(x=>x.name);
  if(!inviteColumns.includes('role'))this.db.exec("ALTER TABLE project_invitations ADD COLUMN role TEXT NOT NULL DEFAULT 'developer'");
 }
 ensureWorkspaceProject(){
  const slug=path.basename(this.projectRoot).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'workspace',t=now();
  this.db.prepare('INSERT OR IGNORE INTO projects(slug,name,root_path,description,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(slug,path.basename(this.projectRoot),this.projectRoot,'Current Swith workspace','active',t,t);
  const p=this.db.prepare('SELECT * FROM projects WHERE slug=?').get(slug);for(const env of ['development','staging','production'])this.db.prepare('INSERT OR IGNORE INTO environments(project_id,name,mode,base_url,node_version,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').run(p.id,env,env==='development'?'LOCAL':'DOMAIN',env==='development'?'http://127.0.0.1:4173':null,process.version,t,t);
  return p;
 }
 project(ref=null){return ref?this.db.prepare('SELECT * FROM projects WHERE slug=? OR CAST(id AS TEXT)=?').get(String(ref),String(ref)):this.db.prepare("SELECT * FROM projects WHERE status='active' ORDER BY updated_at DESC LIMIT 1").get()||this.ensureWorkspaceProject()}
 listProjects(){return this.db.prepare('SELECT p.*, (SELECT COUNT(*) FROM project_versions v WHERE v.project_id=p.id) versions FROM projects p ORDER BY updated_at DESC').all()}
 audit(projectId,action,targetType=null,targetId=null,details={},level='info'){this.db.prepare('INSERT INTO audit_logs(project_id,action,target_type,target_id,level,details_json,created_at) VALUES(?,?,?,?,?,?,?)').run(projectId||null,action,targetType,targetId==null?null:String(targetId),level,JSON.stringify(details||{}),now())}
 dashboard(){const one=q=>this.db.prepare(q).get().n;return {projects:one('SELECT COUNT(*) n FROM projects'),backups:one('SELECT COUNT(*) n FROM backups'),resources:one('SELECT COUNT(*) n FROM runtime_resources'),monitors:one('SELECT COUNT(*) n FROM monitors'),jobs:one('SELECT COUNT(*) n FROM automation_jobs'),recentAudit:this.db.prepare('SELECT a.*,p.slug project_slug FROM audit_logs a LEFT JOIN projects p ON p.id=a.project_id ORDER BY a.created_at DESC LIMIT 12').all()}}
}
export {SCHEMA as CONTROL_SCHEMA};
