> **Current version: Swith v3200.** The current product is v3200: landing → auth → onboarding → workspace → project cockpit → full-screen IDE → deploy/monitor. The permanent SaaS sidebar is removed.

## v3200 current-state note

The current product is v3200: landing → auth → onboarding → workspace → project cockpit → full-screen IDE → deploy/monitor. The permanent SaaS sidebar is removed.

# Swith Universal Platform v3000

Swith v3000 changes the product boundary. The old Studio IDE remains the editing engine, but it now runs inside a broader developer platform with a persistent control plane.

## Product surfaces

1. Product Home / Landing dashboard.
2. Projects registry with create/update/archive/delete semantics.
3. Project source snapshots and version history.
4. Embedded existing Studio IDE.
5. Deployment dashboard and release ledger.
6. Wildcard domain manager for `*.searchpoint.pl`.
7. LOCAL / DOMAIN environment profiles.
8. Development / staging / production configuration.
9. Platform SQLite control plane.
10. Runtime NovaLite database explorer in Studio.
11. API Lab.
12. Backup center.
13. Audit timeline.
14. Observability surface.
15. Automation surface.
16. Security center.
17. Developer toolkit / capability catalog.
18. Command center and global platform navigation.

## Major platform capabilities added

The v3000 work adds real subsystems rather than visual-only components:

1. Relational `projects` model.
2. Relational `project_versions` model.
3. Relational `environments` model.
4. Relational `domains` model.
5. Relational `deployments` model.
6. Relational `backups` model.
7. Indexed `audit_logs` model.
8. Typed `runtime_resources` registry.
9. Per-resource history table.
10. Monitoring model.
11. Automation jobs model.
12. API token model.
13. Webhook model.
14. SQLite WAL mode.
15. Foreign-key enforcement.
16. Project/environment/domain relations.
17. Deployment and backup indexes.
18. Project create workflow.
19. Project update workflow.
20. Project delete safety guard.
21. Project snapshot workflow.
22. Source SHA-256 version hashes.
23. Project metadata export.
24. Environment LOCAL/DOMAIN switch model.
25. Development/staging/production seed profiles.
26. Wildcard subdomain attachment.
27. Wildcard subdomain detachment.
28. Apache vhost generator.
29. Nginx server-block generator.
30. Shared-hosting `.htaccess` generator.
31. Docker Compose runtime generator.
32. Production URL propagation into environment state.
33. Deployment revision hashing.
34. Persistent deployment ledger.
35. Rollback planning from deployment history.
36. Checksummed backups.
37. Pre-restore backup protection.
38. Server doctor checks.
39. Node version validation.
40. PHP availability validation.
41. Git availability validation.
42. Writable workspace validation.
43. Wildcard-domain readiness validation.
44. Persistent audit events for control-plane changes.
45. Cache status/clear CLI.
46. Audit-log tail/list/clear CLI.
47. Resource validation API.
48. Resource lifecycle states.
49. Resource enable/disable.
50. Resource start/stop/pause/resume.
51. Resource archive/restore.
52. Resource lock/unlock.
53. Resource configure/set/unset.
54. Resource tags and metadata.
55. Resource clone.
56. Resource search/filter/sort.
57. Resource import/export.
58. Resource stats and metrics.
59. Resource health/doctor/check.
60. Resource plan/apply/run/retry/sync/test.
61. Resource snapshots/diffs.
62. Resource logs/events.
63. Resource dependency/dependent graph.
64. REST endpoints for project management.
65. REST endpoints for domains.
66. REST endpoints for deployments.
67. REST endpoints for backups.
68. REST endpoint for Server Doctor.
69. REST endpoint for audit timeline.
70. Platform dashboard endpoint.
71. Existing Studio file-history preservation.
72. Existing compiler diagnostics preservation.
73. Existing formatter preservation.
74. Existing global source search preservation.
75. Existing live preview/hot compile preservation.
76. Existing runtime inspector preservation.
77. Existing network/profiler panels preservation.
78. Existing Git-oriented Studio surfaces preserved.
79. Existing extension host preserved.
80. Existing web/server/database/mobile/desktop/infra targets preserved.

## Executable language/runtime expansion

The new platform SDK exposes **5,832 executable APIs** to Swith runtime code. They are generated from 108 typed platform resources and 54 distinct lifecycle/query/operation semantics, but the calls are not documentation-only entries: they execute against `.swith/platform.sqlite` through `PlatformService`.

Examples:

```swith
platform.service.create("api", "API service")
platform.service.start("api")
platform.service.health("api")
platform.monitor.create("uptime", "Main uptime monitor")
platform.firewall.validate("public-edge")
platform.release.snapshot("production")
platform.workflow.run("deploy-production")
platform.endpoint.stats("billing-api")
```

Resource families include development, deployment, database, observability, security, automation, collaboration, API and hosting resources.

The operation surface includes create/list/show/get/update/configure/delete, lifecycle state changes, history, validation, import/export, statistics, search/filter/sort, cloning, archive/restore, locking, planning/apply, snapshots/diffs, logs/events/metrics, tests/runs/retries/sync, tags/metadata, dependency graphs and doctor checks.

## Terminal / CLI

The platform terminal now exposes about **5,890 canonical platform commands**: dedicated high-level commands plus the resource command matrix. The resource commands are backed by persistent data and operational semantics rather than printing placeholder output.

Important dedicated commands:

```text
app status
app start
app stop
app restart
project create <name>
project list
project show <slug>
project version <slug>
project history <slug>
project export <slug>
env list
env use production
env set production --mode DOMAIN --url https://app1.searchpoint.pl
domain attach app1 searchpoint.pl
domain remove app1
domain list
domain config
ssl status
ssl plan
server doctor
server config
server requirements
deploy run production
deploy list
deploy rollback
backup create
backup list
backup restore <id>
db migrate
db backup
db restore <id>
db status
db schema
cache clear
cache status
logs watch
logs clear
platform dashboard
platform doctor
platform commands
```

Resource examples:

```text
service create api
service start api
service health api
container create web
container snapshot web
monitor create uptime
monitor metrics uptime
firewall create public-edge
firewall validate public-edge
workflow create release
workflow run release
endpoint create billing
endpoint stats billing
migration create v14
migration apply v14
certificate create wildcard
certificate doctor wildcard
```

## Domains and hosting

The root domain is `searchpoint.pl`; project routing supports `*.searchpoint.pl`. Running:

```text
domain attach app1 searchpoint.pl
```

stores `app1.searchpoint.pl`, changes the production environment URL to `https://app1.searchpoint.pl`, and generates hosting configuration for Apache, Nginx, shared hosting and Docker. DNS and certificate issuance remain infrastructure/provider operations; `server doctor`, `domain check` and `ssl status` make readiness visible without pretending the local process can mutate third-party DNS automatically.

## Environment files

The repository includes `.env.example` and three profiles under `config/environments/`:

- `development.env`
- `staging.env`
- `production.env`

They document LOCAL/DOMAIN mode, app URL, logging/debug mode and runtime database location.

## Compatibility

The old Studio is preserved as `studio/ide.html`; `studio/index.html` is now the platform shell. The platform embeds the Studio rather than replacing its editor/runtime implementation. This keeps the existing compiler, parser, runtime, extensions, live preview, database inspector, terminal and diagnostics working while the product gains the surrounding SaaS/developer-platform layers.

## QA

`npm test` runs the legacy regression suite plus `platform-v3000.test.js`. Current result: **34/34 PASS**, including the editor-writing v3000 regression suite.
