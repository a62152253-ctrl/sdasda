# Swith v3200 — full codebase rebuild audit

Generated: 2026-09-05T17:49:01.987Z

Current files audited: **538**. Old snapshot files: **0**. Materially changed old files: **0**. Unchanged old files: **0**. Missing old files: **0**.

Actions: **KEEP 5** · **REFACTOR 443** · **REBUILD 31** · **MERGE 0** · **SPLIT 59**

## Old-file content-hash gate

No baseline supplied.

| Path | Action | Lines | Changed vs baseline | Direction |
|---|---:|---:|---:|---|
| `.env.example` | **REFACTOR** | 45 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `.swith/dev.sqlite` | **REFACTOR** | 1 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `.swith/dev.sqlite-shm` | **REFACTOR** | 3 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `.swith/dev.sqlite-wal` | **REFACTOR** | 2948 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `.swith/platform.sqlite` | **REFACTOR** | 1 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `.swith/platform.sqlite-shm` | **REFACTOR** | 5 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `.swith/platform.sqlite-wal` | **REFACTOR** | 17019 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `.swith/program-sync.json` | **REFACTOR** | 13 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `app.swith` | **REFACTOR** | 675 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `CHECK-SWITH.bat` | **REFACTOR** | 20 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `config/environments/development.env` | **REFACTOR** | 18 | n/a | Environment-driven production configuration with secure defaults. |
| `config/environments/production.env` | **REFACTOR** | 21 | n/a | Environment-driven production configuration with secure defaults. |
| `config/environments/staging.env` | **REFACTOR** | 20 | n/a | Environment-driven production configuration with secure defaults. |
| `dist/build.manifest.json` | **REBUILD** | 237 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/database/database-plan.json` | **REBUILD** | 31 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/database/schema.novalite.json` | **REBUILD** | 1011 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/database/schema.sqlite.sql` | **REBUILD** | 185 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/desktop/desktop.manifest.json` | **REBUILD** | 12 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/desktop/main.mjs` | **REBUILD** | 8 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/desktop/package.json` | **REBUILD** | 17 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/desktop/preload.mjs` | **REBUILD** | 2 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/desktop/README.md` | **REBUILD** | 5 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/desktop/web/index.html` | **REBUILD** | 38 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/infra/capacity-plan.json` | **REBUILD** | 47 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/infra/compose.yml` | **REBUILD** | 17 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/infra/Dockerfile` | **REBUILD** | 12 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/infra/infra.manifest.json` | **REBUILD** | 59 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/infra/README.md` | **REBUILD** | 6 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/mobile/capacitor.config.json` | **REBUILD** | 13 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/mobile/mobile.manifest.json` | **REBUILD** | 18 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/mobile/package.json` | **REBUILD** | 23 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/mobile/README.md` | **REBUILD** | 12 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/mobile/src/swith-mobile-bridge.js` | **REBUILD** | 7 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/mobile/www/index.html` | **REBUILD** | 38 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/nova.ir.json` | **REBUILD** | 8730 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/server/adapter-contract.json` | **REBUILD** | 19 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/server/background-handlers.mjs` | **REBUILD** | 19 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/server/background-runtime.mjs` | **REBUILD** | 29 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/server/embedded-runtime.mjs` | **REBUILD** | 22 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/server/rpc-handlers.mjs` | **REBUILD** | 75 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/server/server-manifest.json` | **REBUILD** | 270 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/server/server.mjs` | **REBUILD** | 43 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/swith.ir.json` | **REBUILD** | 8730 | n/a | Generated output: always regenerate from the upgraded generators. |
| `dist/web/index.html` | **REBUILD** | 38 | n/a | Generated output: always regenerate from the upgraded generators. |
| `docs/ARCHITECTURE.md` | **REFACTOR** | 19 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/CLI-COMMANDS-V3000.md` | **REFACTOR** | 5920 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/codebase-audit-v3100.json` | **REFACTOR** | 4176 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/CODEBASE-AUDIT-V3100.md` | **REFACTOR** | 16 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/COMPOSITION_KERNEL_V6900.md` | **REFACTOR** | 113 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/DEVELOPER_PLATFORM_V6500.md` | **REFACTOR** | 49 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/DEVELOPER_PLATFORM_V6600.md` | **REFACTOR** | 32 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/EXTENSION_SECURITY.md` | **REFACTOR** | 19 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/EXTENSIONS.md` | **REFACTOR** | 73 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/FRONTEND-REBUILD-3.0.md` | **REFACTOR** | 105 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/LANGUAGE_COMMANDS.md` | **REFACTOR** | 75 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/LANGUAGE_V6.md` | **REFACTOR** | 45 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/LANGUAGE-PLATFORM-API-V3000.md` | **REFACTOR** | 6228 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/LANGUAGE.md` | **REFACTOR** | 51 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/NOVALITE.md` | **REFACTOR** | 21 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/PLATFORM-V3000.md` | **REFACTOR** | 236 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/PRODUCTION-DEPLOYMENT-V3100.md` | **REFACTOR** | 20 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/PROJECT_CREATION_ENGINE_V6800.md` | **REFACTOR** | 24 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/ROADMAP.md` | **REFACTOR** | 32 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/SAAS-ARCHITECTURE-V3100.md` | **REFACTOR** | 34 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/SECURITY-V3100.md` | **REFACTOR** | 20 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/STUDIO_TERMINAL.md` | **REFACTOR** | 98 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/STUDIO_V5.md` | **REFACTOR** | 63 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/STUDIO_V6.md` | **REFACTOR** | 40 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/SWITH2-WORKFLOW-KNOWLEDGE-AUTOMATION-V4100.md` | **REFACTOR** | 31 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/V3200-UPGRADE.md` | **REFACTOR** | 19 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/V4_UPGRADE.md` | **REFACTOR** | 48 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/V5_UPGRADE.md` | **REFACTOR** | 71 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/V5400-ZERO-MOCK-CONFORMANCE.md` | **REFACTOR** | 27 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `docs/V6_UPGRADE.md` | **REFACTOR** | 44 | n/a | Keep documentation aligned with v3200 architecture and operations. |
| `DOCTOR.cmd` | **REFACTOR** | 10 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `examples/extensions-demo.swith` | **REFACTOR** | 23 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `examples/fullstack.nova` | **REFACTOR** | 107 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `examples/fullstack.swith` | **REFACTOR** | 107 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `examples/mobile.nova` | **REFACTOR** | 9 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `examples/novalite.nova` | **REFACTOR** | 12 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `extensions/catalog/3d/extension.cjs` | **REFACTOR** | 18 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/3d/extension.json` | **REFACTOR** | 47 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/3d/panels/animation.html` | **REFACTOR** | 2 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/3d/panels/assets.html` | **REFACTOR** | 2 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/3d/panels/materials.html` | **REFACTOR** | 2 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/3d/panels/physics.html` | **REFACTOR** | 2 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/3d/panels/scene.html` | **REFACTOR** | 2 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/ai/extension.cjs` | **REFACTOR** | 13 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/ai/extension.json` | **REFACTOR** | 41 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/cloud/extension.cjs` | **REFACTOR** | 11 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/cloud/extension.json` | **REFACTOR** | 41 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/game/extension.cjs` | **REFACTOR** | 11 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/game/extension.json` | **REFACTOR** | 41 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/mobile-pro/extension.cjs` | **REFACTOR** | 10 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/mobile-pro/extension.json` | **REFACTOR** | 41 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/novalite-plus/extension.cjs` | **REFACTOR** | 11 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/novalite-plus/extension.json` | **REFACTOR** | 42 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/switch/extension.cjs` | **REFACTOR** | 15 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `extensions/catalog/switch/extension.json` | **REFACTOR** | 42 | n/a | First-party extension: explicit engine, permissions, lifecycle and diagnostics. |
| `FULL_RELEASE_MANIFEST.json` | **REFACTOR** | 2669 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `FULL_RELEASE_MANIFEST.md` | **REFACTOR** | 43 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `FULL-QA.cmd` | **REFACTOR** | 43 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `infra/apache/searchpoint-wildcard.conf` | **REFACTOR** | 18 | n/a | Environment-driven production configuration with secure defaults. |
| `infra/nginx/searchpoint-wildcard.conf` | **REFACTOR** | 31 | n/a | Environment-driven production configuration with secure defaults. |
| `infra/systemd/swith.service` | **REFACTOR** | 37 | n/a | Environment-driven production configuration with secure defaults. |
| `INSTALL-3D.bat` | **REFACTOR** | 5 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `INSTALL-3D.cmd` | **REFACTOR** | 9 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `INSTALL-SWITCH.bat` | **REFACTOR** | 5 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `INSTALL-SWITCH.cmd` | **REFACTOR** | 13 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `migrations/001_platform_control_plane.sql` | **KEEP** | 7 | n/a | Preserve migration semantics; strengthen comments/checks and add forward migrations. |
| `migrations/002_saas_identity_workspaces.sql` | **KEEP** | 159 | n/a | Preserve migration semantics; strengthen comments/checks and add forward migrations. |
| `migrations/003_v3200_operational_hardening.sql` | **KEEP** | 8 | n/a | Preserve migration semantics; strengthen comments/checks and add forward migrations. |
| `migrations/004_swith2_account_security.sql` | **KEEP** | 6 | n/a | Preserve migration semantics; strengthen comments/checks and add forward migrations. |
| `migrations/005_real_integrations.sql` | **KEEP** | 44 | n/a | Preserve migration semantics; strengthen comments/checks and add forward migrations. |
| `nova.cmd` | **REFACTOR** | 5 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `package.json` | **REFACTOR** | 31 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `PROJECT_MANIFEST.json` | **REFACTOR** | 271 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `README.md` | **REFACTOR** | 538 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_REBUILD_3.0.md` | **REFACTOR** | 89 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6000_TOTAL_STABILITY.md` | **REFACTOR** | 59 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6100_LIVE_EXECUTION_STABILITY.md` | **REFACTOR** | 85 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6400_TOTAL_PRO_PLATFORM.md` | **REFACTOR** | 58 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6500_DEVELOPER_PLATFORM_REBUILD.md` | **REFACTOR** | 143 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6600_DEVELOPER_PLATFORM_MAX_DEPTH.md` | **REFACTOR** | 29 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6700_WINDOWS_STABILITY_MAX.md` | **REFACTOR** | 48 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6800_CREATION_ENGINE_FRONTEND_MAX.md` | **REFACTOR** | 35 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `RELEASE_NOTES_V6900_COMPOSITION_KERNEL.md` | **REFACTOR** | 28 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `scripts/audit-codebase.mjs` | **REFACTOR** | 20 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `scripts/generate-capabilities.mjs` | **REFACTOR** | 23 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `scripts/generate-release-manifest.mjs` | **REFACTOR** | 84 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `scripts/run-tests-json.mjs` | **REFACTOR** | 7 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `src/architecture/planner.js` | **REFACTOR** | 31 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ast/kinds.js` | **REFACTOR** | 8 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ast/node.js` | **REFACTOR** | 10 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ast/pretty.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ast/schema.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ast/visit.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/adapters.js` | **REFACTOR** | 166 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/engine.js` | **REFACTOR** | 210 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/errors.js` | **REFACTOR** | 12 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/facade.js` | **REFACTOR** | 54 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/analytics.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/animation.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/api.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/app.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/auth.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/automation.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/backup.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/billing.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/cache.js` | **SPLIT** | 1670 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/chart.js` | **SPLIT** | 1670 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/component.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/config.js` | **SPLIT** | 1670 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/database.js` | **SPLIT** | 2398 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/debug.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/deploy.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/domain.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/email.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/event.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/feature.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/file.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/form.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/git.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/http.js` | **SPLIT** | 1670 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/index.js` | **REFACTOR** | 62 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/integration.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/job.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/layout.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/log.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/manifest.json` | **REFACTOR** | 64 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/media.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/mobile.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/model.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/monitor.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/notification.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/package.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/page.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/project.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/query.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/queue.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/runtime.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/search.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/secret.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/security.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/server.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/session.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/storage.js` | **SPLIT** | 1670 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/table.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/team.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/test.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/transaction.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/ui.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/usage.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/user.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/validation.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/websocket.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/workflow.js` | **SPLIT** | 1774 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/generated/workspace.js` | **SPLIT** | 1878 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/index.js` | **REFACTOR** | 8 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/kernel.js` | **REFACTOR** | 115 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/language-bridge.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/memory-store.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/registry.js` | **REFACTOR** | 92 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/runtime.js` | **REFACTOR** | 9 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/schema.js` | **REFACTOR** | 8 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/semantics.js` | **REFACTOR** | 99 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/capabilities/specs/domains.json` | **SPLIT** | 1936 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/args.js` | **REFACTOR** | 47 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/commands/build.js` | **REFACTOR** | 18 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/commands/check.js` | **REFACTOR** | 16 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/commands/clean.js` | **REFACTOR** | 8 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/commands/dev.js` | **REFACTOR** | 262 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/commands/doctor.js` | **REFACTOR** | 39 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/commands/extensions.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/commands/init.js` | **REFACTOR** | 9 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/dev-tools.js` | **REFACTOR** | 30 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/format.js` | **REFACTOR** | 23 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/help.js` | **REFACTOR** | 14 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/main.js` | **REFACTOR** | 44 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/platform-commands.js` | **REFACTOR** | 96 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/project.js` | **REFACTOR** | 48 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/run-preflight.js` | **REFACTOR** | 96 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/cli/terminal-service.js` | **REFACTOR** | 243 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/compiler/compiler.js` | **REFACTOR** | 40 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/compiler/index.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/compiler/load.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/compiler/pipeline.js` | **REFACTOR** | 37 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/diagnostic.js` | **REFACTOR** | 13 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/errors.js` | **REFACTOR** | 19 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/events.js` | **REFACTOR** | 14 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/ids.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/module-registry.js` | **REFACTOR** | 40 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/result.js` | **REFACTOR** | 10 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/source.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/span.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/core/version.js` | **REFACTOR** | 12 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/extensions/api.js` | **REFACTOR** | 39 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/extensions/host.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/extensions/index.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/extensions/manager.js` | **REFACTOR** | 16 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/extensions/manifest.js` | **REFACTOR** | 13 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/extensions/paths.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/extensions/registry.js` | **REFACTOR** | 22 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ir/builder.js` | **REFACTOR** | 28 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ir/indexer.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ir/ir-node.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ir/opcodes.js` | **REFACTOR** | 8 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ir/query.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ir/serializer.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/ir/validate.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/automation.js` | **REFACTOR** | 30 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/autopilot.js` | **REFACTOR** | 8 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/capability-provider.js` | **REFACTOR** | 124 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/code-intelligence.js` | **REFACTOR** | 73 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/context-engine.js` | **REFACTOR** | 63 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/graph.js` | **REFACTOR** | 60 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/guide-planner.js` | **REFACTOR** | 51 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/guide.js` | **REFACTOR** | 33 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/helper.js` | **REFACTOR** | 17 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/index.js` | **REFACTOR** | 12 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/search-index.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/knowledge/search.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/language/catalog.js` | **REFACTOR** | 253 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/language/enterprise-catalog.js` | **REFACTOR** | 92 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/language/format.js` | **REFACTOR** | 40 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/language/kernel.js` | **REFACTOR** | 45 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/language/scaffold.js` | **REFACTOR** | 214 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/language/service.js` | **REFACTOR** | 29 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/language/starter-source.js` | **SPLIT** | 645 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/lexer/keywords.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/lexer/lexer.js` | **REFACTOR** | 16 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/lexer/token-types.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/lexer/token.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/database.js` | **REFACTOR** | 22 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/driver.js` | **REFACTOR** | 23 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/index.js` | **REFACTOR** | 18 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/memory-driver.js` | **REFACTOR** | 34 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/migrations.js` | **REFACTOR** | 13 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/pool.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/query.js` | **REFACTOR** | 24 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/repository.js` | **REFACTOR** | 24 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/router.js` | **REFACTOR** | 10 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/schema.js` | **REFACTOR** | 35 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/sharding.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/sqlite-driver.js` | **REFACTOR** | 67 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/sqlite-sql.js` | **REFACTOR** | 24 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/sync.js` | **REFACTOR** | 3 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/tenant.js` | **REFACTOR** | 10 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/novalite/transaction.js` | **REFACTOR** | 9 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/optimizer/dedupe-commands.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/optimizer/pass.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/optimizer/pipeline.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/optimizer/remove-empty.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/parser/cursor.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/parser/expression.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/parser/index.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/parser/parser.js` | **REFACTOR** | 50 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/account-service.js` | **REFACTOR** | 28 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/collaboration-service.js` | **REFACTOR** | 43 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/control-db.js` | **SPLIT** | 758 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/hosting/adapters.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/hosting/base.js` | **REFACTOR** | 10 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/http-api.js` | **REFACTOR** | 58 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/http-security.js` | **REFACTOR** | 18 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/integrations/http-client.js` | **REFACTOR** | 35 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/integrations/providers.js` | **REFACTOR** | 54 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/integrations/secret-vault.js` | **REFACTOR** | 38 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/integrations/service.js` | **REFACTOR** | 70 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/operation-ledger.js` | **REFACTOR** | 19 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/preview-service.js` | **REFACTOR** | 54 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/project-domain-registry.js` | **REFACTOR** | 110 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/project-engine.js` | **REFACTOR** | 211 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/project-feature-catalog.js` | **REFACTOR** | 73 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/project-health.js` | **REFACTOR** | 56 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/project-template-registry.js` | **REFACTOR** | 116 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/repository-service.js` | **REFACTOR** | 189 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/resource-spec.js` | **REFACTOR** | 22 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/saas-service.js` | **REFACTOR** | 82 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/services.js` | **REFACTOR** | 93 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/swith2-api.js` | **REFACTOR** | 193 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/platform/test-deploy-service.js` | **REFACTOR** | 132 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/database-sync.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/diagnostics.js` | **REFACTOR** | 21 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/graph.js` | **REFACTOR** | 26 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/index.js` | **REFACTOR** | 10 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/model.js` | **REFACTOR** | 84 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/smart-components.js` | **REFACTOR** | 40 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/source-blocks.js` | **REFACTOR** | 55 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/sync-engine.js` | **REFACTOR** | 40 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/unified-model.js` | **REFACTOR** | 149 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/visual.js` | **REFACTOR** | 24 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/workflow-intelligence.js` | **REFACTOR** | 143 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/program/workflow.js` | **REFACTOR** | 169 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/bulkhead.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/cache.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/circuit-breaker.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/context.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/debugger.js` | **REFACTOR** | 26 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/dev-runtime.js` | **REFACTOR** | 56 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/event-bus.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/health.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/idempotency.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/index.js` | **REFACTOR** | 27 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/interpreter.js` | **REFACTOR** | 21 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/log.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/metrics.js` | **REFACTOR** | 14 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/orchestrator.js` | **REFACTOR** | 43 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/profiler.js` | **REFACTOR** | 9 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/queue.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/rate-limiter.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/resource-service.js` | **REFACTOR** | 42 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/retry.js` | **REFACTOR** | 10 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/rpc.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/runtime.js` | **REFACTOR** | 51 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/scheduler.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/state.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/test-runner.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/tracing.js` | **REFACTOR** | 11 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/runtime/value.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/analyzer.js` | **REFACTOR** | 34 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/boundary.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/builtins.js` | **REFACTOR** | 36 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/capabilities.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/rules.js` | **REFACTOR** | 69 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/scale-rules.js` | **REFACTOR** | 21 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/scope.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/semantic/symbol.js` | **REFACTOR** | 4 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/async.js` | **REFACTOR** | 9 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/collections.js` | **REFACTOR** | 24 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/crypto.js` | **REFACTOR** | 7 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/index.js` | **REFACTOR** | 16 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/money.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/numbers.js` | **REFACTOR** | 16 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/objects.js` | **REFACTOR** | 17 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/platform.js` | **REFACTOR** | 19 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/strings.js` | **REFACTOR** | 24 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/time.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/stdlib/validate.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/database/generator.js` | **REFACTOR** | 16 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/desktop/generator.js` | **REFACTOR** | 16 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/index.js` | **REFACTOR** | 3 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/infra/generator.js` | **REFACTOR** | 15 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/mobile/generator.js` | **REFACTOR** | 19 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/server/codegen.js` | **REFACTOR** | 47 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/server/generator.js` | **REFACTOR** | 132 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/server/rpc.js` | **REFACTOR** | 12 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/server/security.js` | **REFACTOR** | 3 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/target.js` | **REFACTOR** | 3 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/utils.js` | **REFACTOR** | 8 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/web/generator.js` | **REFACTOR** | 92 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/web/manifest.js` | **REFACTOR** | 3 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/targets/web/ui-commands.js` | **REFACTOR** | 118 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/types/checker.js` | **REFACTOR** | 46 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/types/ids.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/types/infer.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/types/null-safety.js` | **REFACTOR** | 9 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/types/registry.js` | **REFACTOR** | 5 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `src/types/type.js` | **REFACTOR** | 6 | n/a | Existing implementation: strengthen contracts, validation, diagnostics, performance and production behavior. |
| `START-HERE-WINDOWS.txt` | **REFACTOR** | 23 | n/a | Review and materially improve the existing artifact without artificial line inflation. |
| `START-SWITH.bat` | **REFACTOR** | 5 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `START-SWITH.cmd` | **REFACTOR** | 136 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `studio/app.html` | **REFACTOR** | 58 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/app.js` | **REFACTOR** | 4 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/auth.html` | **REFACTOR** | 2 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/adaptive.css` | **REFACTOR** | 31 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/base.css` | **REFACTOR** | 9 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/components.css` | **REFACTOR** | 6 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/editor.css` | **REFACTOR** | 8 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/layout.css` | **REFACTOR** | 6 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/platform-adaptive.css` | **REFACTOR** | 13 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/polish.css` | **REFACTOR** | 100 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/preview.css` | **REFACTOR** | 7 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/responsive.css` | **REFACTOR** | 7 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/sidebar.css` | **REFACTOR** | 7 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/swith2.css` | **REFACTOR** | 78 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/terminal.css` | **REFACTOR** | 5 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/css/tokens.css` | **REFACTOR** | 12 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/ide.html` | **REFACTOR** | 235 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/index.html` | **REFACTOR** | 30 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/adaptive-ui.js` | **REFACTOR** | 61 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/api.js` | **REFACTOR** | 60 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/dom.js` | **REFACTOR** | 16 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/editor-core.js` | **REFACTOR** | 183 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/editor.js` | **REFACTOR** | 112 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/ir.js` | **REFACTOR** | 9 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/language-client.js` | **REFACTOR** | 22 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/language.js` | **REFACTOR** | 32 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/main.js` | **REFACTOR** | 149 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/marketplace.js` | **REFACTOR** | 7 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/palette.js` | **REFACTOR** | 12 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/panels.js` | **REFACTOR** | 34 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/preferences.js` | **REFACTOR** | 15 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/preview.js` | **REFACTOR** | 40 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/store.js` | **REFACTOR** | 15 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/studio-registry.js` | **REFACTOR** | 17 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/studio-surfaces.js` | **REFACTOR** | 43 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/capability-surface.js` | **REFACTOR** | 43 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/data-surface.js` | **REFACTOR** | 43 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/knowledge-surface.js` | **REFACTOR** | 37 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/ops-surface.js` | **REFACTOR** | 31 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/shared.js` | **REFACTOR** | 16 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/team-surface.js` | **REFACTOR** | 37 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/template-surface.js` | **REFACTOR** | 25 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/visual-surface.js` | **REFACTOR** | 143 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/surfaces/workflow-surface.js` | **REFACTOR** | 84 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/swith2-client.js` | **REFACTOR** | 79 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/syntax.js` | **REFACTOR** | 16 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/terminal.js` | **REFACTOR** | 14 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/tree.js` | **REFACTOR** | 9 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/work-context.js` | **REFACTOR** | 41 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/js/workspace-tools.js` | **REFACTOR** | 43 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/onboarding.html` | **REFACTOR** | 2 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/platform.css` | **SPLIT** | 516 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/platform.js` | **REFACTOR** | 7 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/api.js` | **REFACTOR** | 33 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/app-controller.js` | **REFACTOR** | 176 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/auth.js` | **REFACTOR** | 15 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/knowledge-library-ui.js` | **REFACTOR** | 22 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/onboarding.js` | **REFACTOR** | 8 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/platform-hub.js` | **REFACTOR** | 100 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/project-data.js` | **REFACTOR** | 9 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/project-engine-ui.js` | **REFACTOR** | 80 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/router.js` | **REFACTOR** | 10 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/state.js` | **REFACTOR** | 13 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/theme.js` | **REFACTOR** | 21 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/tutorial-content.js` | **REFACTOR** | 13 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/saas/ui.js` | **REFACTOR** | 22 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `studio/style.css` | **REFACTOR** | 16 | n/a | Commercial SaaS/IDE surface: improve workflow, states, accessibility and integration. |
| `switch.cmd` | **REFACTOR** | 5 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `swith.cmd` | **REFACTOR** | 33 | n/a | Launcher: robust paths, version checks, exit codes and operator feedback. |
| `tests/architecture-v1000.test.js` | **REFACTOR** | 18 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/assert.js` | **REFACTOR** | 11 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/backcompat.test.js` | **REFACTOR** | 4 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/capability-conformance-v5400.test.js` | **REFACTOR** | 31 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/capability-runtime-v5100.test.js` | **REFACTOR** | 69 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/capability-semantics-v5200.test.js` | **REFACTOR** | 83 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/code-intelligence-target-v5600.test.js` | **REFACTOR** | 41 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/composition-kernel-v6900.test.js` | **REFACTOR** | 51 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/context-autofix-v5200.test.js` | **REFACTOR** | 54 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/data-query-v5900.test.js` | **REFACTOR** | 53 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/debugger-safety-v5900.test.js` | **REFACTOR** | 18 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/deploy-public-verification-v6000.test.js` | **REFACTOR** | 44 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/dev-runtime-v2000.test.js` | **REFACTOR** | 74 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/dev-server-v2000.test.js` | **REFACTOR** | 76 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/developer-platform-v6500.test.js` | **REFACTOR** | 58 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/developer-platform-v6600.test.js` | **REFACTOR** | 55 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/e2e-release.test.js` | **REFACTOR** | 117 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/editor-writing-v3000.test.js` | **REFACTOR** | 26 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/extensions.test.js` | **REFACTOR** | 21 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/frontend-complexity-v5700.test.js` | **REFACTOR** | 37 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/frontend-creation-engine-v6800.test.js` | **REFACTOR** | 19 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/generated-backend-v1000.test.js` | **REFACTOR** | 17 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/generated-fullstack-v2000.test.js` | **REFACTOR** | 80 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/generator.test.js` | **REFACTOR** | 21 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/git-tools-v5900.test.js` | **REFACTOR** | 23 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/integrations-real-v5300.test.js` | **REFACTOR** | 34 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/language-v1000.test.js` | **REFACTOR** | 5 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/language.test.js` | **REFACTOR** | 16 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/lexer.test.js` | **REFACTOR** | 2 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/live-preview-v5300.test.js` | **REFACTOR** | 18 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/novalite-schema-v6.test.js` | **REFACTOR** | 35 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/novalite-v1000.test.js` | **REFACTOR** | 5 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/novalite.test.js` | **REFACTOR** | 2 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/orchestrator-v2000.test.js` | **REFACTOR** | 41 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/parser-advanced.test.js` | **REFACTOR** | 29 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/parser-expression-v2000.test.js` | **REFACTOR** | 32 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/parser-v1000.test.js` | **REFACTOR** | 26 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/parser.test.js` | **REFACTOR** | 2 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/platform-targets-v2000.test.js` | **REFACTOR** | 17 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/platform-v3000.test.js` | **REFACTOR** | 31 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/preview-blank-safety-v6000.test.js` | **REFACTOR** | 39 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/project-creation-engine-v6800.test.js` | **REFACTOR** | 38 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/recovery.test.js` | **REFACTOR** | 13 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/repository-v6400.test.js` | **REFACTOR** | 94 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/run.js` | **REFACTOR** | 21 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/runtime-executable-gate-v6100.test.js` | **REFACTOR** | 27 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/runtime-v1000.test.js` | **REFACTOR** | 5 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/saas-v3100.test.js` | **REFACTOR** | 25 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/semantic-v6.test.js` | **REFACTOR** | 42 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/server-codegen-v2000.test.js` | **REFACTOR** | 36 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/server-v1000.test.js` | **REFACTOR** | 16 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/source-tests-v2000.test.js` | **REFACTOR** | 23 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/sqlite-v2000.test.js` | **REFACTOR** | 36 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/studio-api-v6700.test.js` | **REFACTOR** | 28 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/swith2-collaboration.test.js` | **REFACTOR** | 60 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/swith2-knowledge-automation.test.js` | **REFACTOR** | 32 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/swith2-program-sync.test.js` | **REFACTOR** | 45 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/swith2-project-engine.test.js` | **REFACTOR** | 23 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/terminal-v6.test.js` | **REFACTOR** | 14 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/terminal.test.js` | **REFACTOR** | 16 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/test-deploy-lifecycle-v5600.test.js` | **REFACTOR** | 12 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/web-runtime-v2000.test.js` | **REFACTOR** | 38 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/web-target.test.js` | **REFACTOR** | 21 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/web-v6.test.js` | **REFACTOR** | 39 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/windows-startup-v6700.test.js` | **REFACTOR** | 45 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/work-context-v5900.test.js` | **REFACTOR** | 18 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/workflow-editor-v5300.test.js` | **REFACTOR** | 37 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
| `tests/workflow-runtime-v5300.test.js` | **REFACTOR** | 30 | n/a | Preserve scenario coverage while adding metadata, timing and stronger assertions. |
