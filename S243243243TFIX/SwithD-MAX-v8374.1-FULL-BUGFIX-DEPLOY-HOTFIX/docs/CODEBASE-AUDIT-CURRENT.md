# Swith 8374.0.0 — current codebase audit

Generated: 2026-09-08T10:09:19.405Z

Files audited: **1194**. Actions: **KEEP 1047** · **REFACTOR 51** · **REBUILD 94** · **SPLIT 2**.

Signals: TODO/FIXME/HACK **0** · compressed source **49** · split candidates **2**.

This report is a static prioritization aid, not a claim that every KEEP file is bug-free. Runtime tests, strict check, Doctor and builds remain the release gates.

## Baseline comparison

No baseline supplied.

| Path | Action | Lines | TODO | Direction |
|---|---:|---:|---:|---|
| `.env.example` | **KEEP** | 45 | 0 | No static audit signal requires structural change. |
| `.htaccess` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `app.swith` | **KEEP** | 675 | 0 | No static audit signal requires structural change. |
| `CHECK-SWITH.bat` | **KEEP** | 20 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `config/environments/development.env` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `config/environments/production.env` | **KEEP** | 21 | 0 | No static audit signal requires structural change. |
| `config/environments/staging.env` | **KEEP** | 20 | 0 | No static audit signal requires structural change. |
| `DEPLOY-SEARCHPOINT.cmd` | **KEEP** | 4 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `DEPLOY-SEARCHPOINT.ps1` | **KEEP** | 3 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `DEPLOY-v8374.ps1` | **KEEP** | 152 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `DEPLOYMENT-QUICKSTART.txt` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/ARTIFACT_GRAPH.json` | **KEEP** | 427 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/BUILD_REPORT.json` | **KEEP** | 96 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/CACHE_MANIFEST.json` | **KEEP** | 21 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/checksums.sha256` | **KEEP** | 38 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/COMPRESSION_MANIFEST.json` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/database/database-plan.json` | **KEEP** | 26 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/database/schema.novalite.json` | **KEEP** | 1006 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/database/schema.sqlite.sql` | **KEEP** | 184 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/DIST_MANIFEST.json` | **KEEP** | 478 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/package.json` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/public/.htaccess` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/public/index.html` | **REFACTOR** | 37 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `dist-final-qa/public/index.html.gz` | **KEEP** | 60 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/README_DIST.md` | **KEEP** | 28 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/RELEASE.json` | **KEEP** | 82 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/runtime/launcher.mjs` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/runtime/verify.mjs` | **KEEP** | 21 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server-config/apache2-vhost.example.conf` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server-config/nginx.example.conf` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/adapter-contract.json` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/background-handlers.mjs` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/background-handlers.mjs.gz` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/background-handlers.mjs.map` | **KEEP** | 1 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/background-runtime.mjs` | **KEEP** | 29 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/background-runtime.mjs.gz` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/background-runtime.mjs.map` | **KEEP** | 1 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/embedded-runtime.mjs` | **REFACTOR** | 22 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `dist-final-qa/server/embedded-runtime.mjs.gz` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/embedded-runtime.mjs.map` | **REFACTOR** | 1 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `dist-final-qa/server/rpc-handlers.mjs` | **KEEP** | 75 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/rpc-handlers.mjs.gz` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/rpc-handlers.mjs.map` | **KEEP** | 1 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/server-manifest.json` | **KEEP** | 265 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/server.mjs` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/server.mjs.gz` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/server/server.mjs.map` | **REFACTOR** | 1 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `dist-final-qa/SOURCEMAP_MANIFEST.json` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `dist-final-qa/START-DIST.cmd` | **KEEP** | 6 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `dist-final-qa/start.sh` | **KEEP** | 6 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `dist/ARTIFACT_GRAPH.json` | **REBUILD** | 427 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/BUILD_REPORT.json` | **REBUILD** | 96 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/CACHE_MANIFEST.json` | **REBUILD** | 21 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/checksums.sha256` | **REBUILD** | 38 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/COMPRESSION_MANIFEST.json` | **REBUILD** | 48 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/database/database-plan.json` | **REBUILD** | 26 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/database/schema.novalite.json` | **REBUILD** | 1006 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/database/schema.sqlite.sql` | **REBUILD** | 184 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/DIST_MANIFEST.json` | **REBUILD** | 478 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/package.json` | **REBUILD** | 14 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/public/.htaccess` | **REBUILD** | 10 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/public/index.html` | **REBUILD** | 37 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/public/index.html.gz` | **REBUILD** | 60 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/README_DIST.md` | **REBUILD** | 28 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/RELEASE.json` | **REBUILD** | 82 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/runtime/launcher.mjs` | **REBUILD** | 16 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/runtime/verify.mjs` | **REBUILD** | 21 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server-config/apache2-vhost.example.conf` | **REBUILD** | 10 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server-config/nginx.example.conf` | **REBUILD** | 13 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/adapter-contract.json` | **REBUILD** | 14 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/background-handlers.mjs` | **REBUILD** | 19 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/background-handlers.mjs.gz` | **REBUILD** | 3 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/background-handlers.mjs.map` | **REBUILD** | 1 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/background-runtime.mjs` | **REBUILD** | 29 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/background-runtime.mjs.gz` | **REBUILD** | 13 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/background-runtime.mjs.map` | **REBUILD** | 1 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/embedded-runtime.mjs` | **REBUILD** | 22 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/embedded-runtime.mjs.gz` | **REBUILD** | 30 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/embedded-runtime.mjs.map` | **REBUILD** | 1 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/rpc-handlers.mjs` | **REBUILD** | 75 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/rpc-handlers.mjs.gz` | **REBUILD** | 3 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/rpc-handlers.mjs.map` | **REBUILD** | 1 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/server-manifest.json` | **REBUILD** | 265 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/server.mjs` | **REBUILD** | 43 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/server.mjs.gz` | **REBUILD** | 13 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/server/server.mjs.map` | **REBUILD** | 1 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/SOURCEMAP_MANIFEST.json` | **REBUILD** | 31 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/START-DIST.cmd` | **REBUILD** | 6 | 0 | Generated build output; regenerate, do not hand-edit. |
| `dist/start.sh` | **REBUILD** | 6 | 0 | Generated build output; regenerate, do not hand-edit. |
| `docs/ARCHITECTURE.md` | **KEEP** | 19 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/CLI-COMMANDS-V3000.md` | **KEEP** | 5920 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/COMPOSITION_KERNEL_V6900.md` | **KEEP** | 113 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/DAILY_APPLICATION_PACK_V7700_SOURCE.md` | **KEEP** | 1593 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/DEVELOPER_PLATFORM_V6500.md` | **KEEP** | 49 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/DEVELOPER_PLATFORM_V6600.md` | **KEEP** | 32 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/EXTENSION_SECURITY.md` | **KEEP** | 19 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/EXTENSIONS.md` | **KEEP** | 73 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/FRONTEND-REBUILD-3.0.md` | **KEEP** | 105 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/LANGUAGE_COMMANDS.md` | **KEEP** | 75 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/LANGUAGE_V6.md` | **KEEP** | 45 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/LANGUAGE-PLATFORM-API-V3000.md` | **KEEP** | 6228 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/LANGUAGE.md` | **KEEP** | 51 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/NOVALITE.md` | **KEEP** | 21 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/PLATFORM-V3000.md` | **KEEP** | 236 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/PRODUCTION-DEPLOYMENT-V3100.md` | **KEEP** | 20 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/PROJECT_CREATION_ENGINE_V6800.md` | **KEEP** | 24 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/ROADMAP.md` | **KEEP** | 32 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/SAAS-ARCHITECTURE-V3100.md` | **KEEP** | 34 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/SECURITY-V3100.md` | **KEEP** | 20 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/STUDIO_TERMINAL.md` | **KEEP** | 98 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/STUDIO_V5.md` | **KEEP** | 63 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/STUDIO_V6.md` | **KEEP** | 40 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/SWITH2-WORKFLOW-KNOWLEDGE-AUTOMATION-V4100.md` | **KEEP** | 31 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/V3200-UPGRADE.md` | **KEEP** | 19 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/V4_UPGRADE.md` | **KEEP** | 48 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/V5_UPGRADE.md` | **KEEP** | 71 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/V5400-ZERO-MOCK-CONFORMANCE.md` | **KEEP** | 27 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `docs/V6_UPGRADE.md` | **KEEP** | 44 | 0 | Documentation is not a refactor KPI; update only when behavior/contracts change. |
| `DOCTOR.cmd` | **KEEP** | 10 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `examples/daily-primitives.swith` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `examples/extensions-demo.swith` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `examples/fullstack.nova` | **KEEP** | 107 | 0 | No static audit signal requires structural change. |
| `examples/fullstack.swith` | **KEEP** | 107 | 0 | No static audit signal requires structural change. |
| `examples/mobile.nova` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `examples/novalite.nova` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/3d/extension.cjs` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/3d/extension.json` | **KEEP** | 47 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/3d/panels/animation.html` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/3d/panels/assets.html` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/3d/panels/materials.html` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/3d/panels/physics.html` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/3d/panels/scene.html` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/ai/extension.cjs` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/ai/extension.json` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/cloud/extension.cjs` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/cloud/extension.json` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/game/extension.cjs` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/game/extension.json` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/mobile-pro/extension.cjs` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/mobile-pro/extension.json` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/novalite-plus/extension.cjs` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/novalite-plus/extension.json` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/switch/extension.cjs` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `extensions/catalog/switch/extension.json` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `FULL_RELEASE_MANIFEST.json` | **KEEP** | 5784 | 0 | No static audit signal requires structural change. |
| `FULL_RELEASE_MANIFEST.md` | **KEEP** | 34 | 0 | No static audit signal requires structural change. |
| `FULL-QA.cmd` | **KEEP** | 43 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `infra/apache/searchpoint-wildcard.conf` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `infra/nginx/searchpoint-wildcard.conf` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `infra/systemd/swith.service` | **KEEP** | 37 | 0 | No static audit signal requires structural change. |
| `INSTALL-3D.bat` | **KEEP** | 5 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `INSTALL-3D.cmd` | **KEEP** | 9 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `INSTALL-SWITCH.bat` | **KEEP** | 5 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `INSTALL-SWITCH.cmd` | **KEEP** | 13 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `internal-release-history/qa/FULL_RELEASE_MANIFEST.json` | **KEEP** | 4279 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/FULL_RELEASE_MANIFEST.md` | **KEEP** | 34 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/MATURITY_SCORECARD.md` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/PRODUCTION_READY_QA.txt` | **KEEP** | 26 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/production-web-v8372.test.mjs` | **KEEP** | 47 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7000_FINAL_QA.txt` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7100_FINAL_QA.txt` | **KEEP** | 36 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7200_FINAL_QA.txt` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7300_FINAL_QA.txt` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7400_FINAL_QA.txt` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7500_FINAL_QA.txt` | **KEEP** | 20 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7800_FINAL_QA.txt` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V7900_FINAL_QA.txt` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8000_FINAL_QA.txt` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8200_FINAL_QA.txt` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8250_FINAL_QA.txt` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8260_FINAL_QA.txt` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8270_FINAL_QA.txt` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8280_FINAL_QA.txt` | **KEEP** | 36 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8310_FINAL_QA.txt` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8320_FINAL_QA.txt` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8330_FINAL_QA.txt` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `internal-release-history/qa/V8340_FINAL_QA.txt` | **KEEP** | 155 | 0 | No static audit signal requires structural change. |
| `internal-release-history/RELEASE_NOTES_V8361_SSH_PASSWORD_DEPLOY.md` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `internal-release-history/RELEASE_NOTES_V8362_FULL_HOSTING_DEPLOY.md` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `internal-release-history/RELEASE_NOTES_V8363_NODE16_HOMEPL_COMPAT.md` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `internal-release-history/RELEASE_NOTES_V8364_PHP_PRODUCTION_HOMEPL.md` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `internal-release-history/RELEASE_NOTES_V8365_FIXED_DOCROOT.md` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `internal-release-history/RELEASE_NOTES_V8366_DEPLOY_CLEAN.md` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `internal-release-history/RELEASE_NOTES_V8367_DEPLOY_HARDENED.md` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_PRODUCTION_HARDENING.md` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_REBUILD_3.0.md` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6000_TOTAL_STABILITY.md` | **KEEP** | 59 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6100_LIVE_EXECUTION_STABILITY.md` | **KEEP** | 85 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6400_TOTAL_PRO_PLATFORM.md` | **KEEP** | 58 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6500_DEVELOPER_PLATFORM_REBUILD.md` | **KEEP** | 143 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6600_DEVELOPER_PLATFORM_MAX_DEPTH.md` | **KEEP** | 29 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6700_WINDOWS_STABILITY_MAX.md` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6800_CREATION_ENGINE_FRONTEND_MAX.md` | **KEEP** | 35 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V6900_COMPOSITION_KERNEL.md` | **KEEP** | 28 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7000_COMPOSITION_KERNEL_HARDENING.md` | **KEEP** | 69 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7100_RUNTIME_SEMANTICS_HARDENING.md` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7200_VISUAL_SNAPSHOTS_MULTIFILE.md` | **KEEP** | 63 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7300_SCREENS_DIST_SEMANTIC_KERNEL.md` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7400_PROJECT_CREATOR_THEME_HARDENING.md` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7500_DAILY_LANGUAGE_STANDARD_LIBRARY.md` | **KEEP** | 62 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7600_GENERAL_PURPOSE_VISUAL_WORKFLOW.md` | **KEEP** | 38 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7700_CURATED_APPLICATION_DAILY_PACK.md` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7800_CORE_MATURITY_DIST_MAX.md` | **KEEP** | 65 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V7900_WORKSPACE_EXPLORER_DIST_UX.md` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8000_TOTAL_ANALYSIS_HARDENING.md` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8100_FRONTEND_AUTH_REBUILD.md` | **KEEP** | 28 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8200_CORE_COHERENCE.md` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8210_IDE_VISIBILITY.md` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8230_WINDOWS_LAUNCHER_FIX.md` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8240_EDITOR_READABILITY.md` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8250_FULL_BUG_HUNT.md` | **KEEP** | 21 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8260_EDITOR_STABILITY.md` | **KEEP** | 25 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8270_TOTAL_IDE_HARDENING.md` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8280_FINAL_WHOLE_PROJECT_HARDENING.md` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8295_BEGINNER_DX_POLISH.md` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8300_INTENT_INPUT_ANALYSIS_FIX.md` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8310_SELF_HEALING_ANALYSIS_DIST.md` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8320_SYNTAX_SELF_HEALING_INTENT_GRAPH.md` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8330_PROJECT_GROUNDED_GUIDE.md` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8340_INVISIBLE_CONVENIENCE_ENGINE.md` | **KEEP** | 110 | 0 | No static audit signal requires structural change. |
| `internal-release-history/release-notes/RELEASE_NOTES_V8350_CLEAN_WORKSPACE_DOCS.md` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `internal-release-history/v8373-deploy/DEPLOY-v8373.ps1` | **KEEP** | 173 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `internal-release-history/v8373-deploy/production-php-v8373.tar.gz` | **KEEP** | 2975 | 0 | No static audit signal requires structural change. |
| `internal-release-history/v8373-deploy/REMOTE-DEPLOY-v8373.sh` | **KEEP** | 393 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `internal-release-history/v8373-deploy/RUN-ME-v8373.cmd` | **KEEP** | 34 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `internal-release-history/v8373-deploy/SWITH-v8373-server-bundle.sha256` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `internal-release-history/v8373-deploy/SWITH-v8373-server-bundle.tar.gz` | **KEEP** | 3011 | 0 | No static audit signal requires structural change. |
| `LICENSE` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `MATURITY_SCORECARD.md` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `migrations/001_platform_control_plane.sql` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `migrations/002_saas_identity_workspaces.sql` | **KEEP** | 159 | 0 | No static audit signal requires structural change. |
| `migrations/003_v3200_operational_hardening.sql` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `migrations/004_swith2_account_security.sql` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `migrations/005_real_integrations.sql` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `migrations/006_auth_lockout_analysis_engine.sql` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `nova.cmd` | **KEEP** | 5 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `package.json` | **KEEP** | 32 | 0 | No static audit signal requires structural change. |
| `PAYLOAD.sha256` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `production-php-v8374.tar.gz` | **KEEP** | 3050 | 0 | No static audit signal requires structural change. |
| `production-web/__swith_release_8374.txt` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `production-web/__swith_root_probe.txt` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `production-web/_swith_bootstrap.php` | **KEEP** | 727 | 0 | No static audit signal requires structural change. |
| `production-web/account-recovery.html` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `production-web/account-recovery/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/account/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/activity/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/app.html` | **KEEP** | 57 | 0 | No static audit signal requires structural change. |
| `production-web/app.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `production-web/app/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/auth.html` | **KEEP** | 98 | 0 | No static audit signal requires structural change. |
| `production-web/change-requests/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/css/adaptive.css` | **REFACTOR** | 31 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/css/base.css` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `production-web/css/components.css` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `production-web/css/editor.css` | **REFACTOR** | 8 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/css/layout.css` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `production-web/css/platform-adaptive.css` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `production-web/css/polish.css` | **KEEP** | 104 | 0 | No static audit signal requires structural change. |
| `production-web/css/responsive.css` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `production-web/css/screens.css` | **REFACTOR** | 17 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/css/sidebar.css` | **REFACTOR** | 11 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/css/swith2.css` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `production-web/css/terminal.css` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/css/theme-light.css` | **KEEP** | 53 | 0 | No static audit signal requires structural change. |
| `production-web/css/tokens.css` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `production-web/css/v2-workbench.css` | **KEEP** | 857 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8100-product.css` | **KEEP** | 130 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8210-ide-visibility.css` | **KEEP** | 129 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8240-editor-readability.css` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8260-editor-stability.css` | **KEEP** | 74 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8270-total-ide-hardening.css` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8280-total-ide-hardening.css` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8290-intent-analysis-ux.css` | **REFACTOR** | 18 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/css/v8295-dx-polish.css` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `production-web/css/v8340-convenience.css` | **REFACTOR** | 31 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/dist/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/docs.html` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `production-web/docs/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/health.php` | **KEEP** | 32 | 0 | No static audit signal requires structural change. |
| `production-web/ide-v2.html` | **KEEP** | 108 | 0 | No static audit signal requires structural change. |
| `production-web/ide.html` | **KEEP** | 293 | 0 | No static audit signal requires structural change. |
| `production-web/ide/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/index.html` | **KEEP** | 50 | 0 | No static audit signal requires structural change. |
| `production-web/index.php` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `production-web/integrations/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/issues/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/js/adaptive-ui.js` | **KEEP** | 61 | 0 | No static audit signal requires structural change. |
| `production-web/js/api.js` | **KEEP** | 60 | 0 | No static audit signal requires structural change. |
| `production-web/js/convenience-engine.js` | **KEEP** | 115 | 0 | No static audit signal requires structural change. |
| `production-web/js/dom.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `production-web/js/editor-core.js` | **KEEP** | 183 | 0 | No static audit signal requires structural change. |
| `production-web/js/editor.js` | **KEEP** | 135 | 0 | No static audit signal requires structural change. |
| `production-web/js/intent-to-code.js` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `production-web/js/ir.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `production-web/js/language-client.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `production-web/js/language.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `production-web/js/main.js` | **KEEP** | 245 | 0 | No static audit signal requires structural change. |
| `production-web/js/marketplace.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `production-web/js/palette.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `production-web/js/panels.js` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `production-web/js/preferences.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `production-web/js/screens.js` | **REFACTOR** | 37 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/js/store.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `production-web/js/studio-registry.js` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `production-web/js/studio-surfaces.js` | **KEEP** | 61 | 0 | No static audit signal requires structural change. |
| `production-web/js/surfaces/capability-surface.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `production-web/js/surfaces/data-surface.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `production-web/js/surfaces/knowledge-surface.js` | **REFACTOR** | 38 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/js/surfaces/ops-surface.js` | **REFACTOR** | 30 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/js/surfaces/shared.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `production-web/js/surfaces/team-surface.js` | **REFACTOR** | 37 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/js/surfaces/template-surface.js` | **REFACTOR** | 25 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/js/surfaces/visual-surface.js` | **KEEP** | 123 | 0 | No static audit signal requires structural change. |
| `production-web/js/surfaces/workflow-surface.js` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `production-web/js/swith2-client.js` | **KEEP** | 78 | 0 | No static audit signal requires structural change. |
| `production-web/js/syntax.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `production-web/js/terminal.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `production-web/js/tree.js` | **KEEP** | 64 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/analysis-snapshot.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/bootstrap.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/command-center.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/component-contracts.js` | **KEEP** | 404 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/contract-registry.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/debugger-model.js` | **KEEP** | 55 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/dist-inspector-model.js` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/model-base.js` | **KEEP** | 36 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/problems-model.js` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/screens-model.js` | **KEEP** | 51 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/test-runner-model.js` | **KEEP** | 37 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/visual-model.js` | **KEEP** | 53 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/workbench-state.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `production-web/js/v2/workflow-model.js` | **REFACTOR** | 34 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/js/work-context.js` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `production-web/js/workspace-tools.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `production-web/login/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/monitoring/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/notifications/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/onboarding.html` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `production-web/onboarding/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/organizations/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/packages/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/php-bridge.js` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `production-web/pipelines/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/platform.css` | **KEEP** | 609 | 0 | No static audit signal requires structural change. |
| `production-web/platform.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `production-web/production-reset.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `production-web/profile/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/projects/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/register/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/repositories/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/robots.txt` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `production-web/route.php` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `production-web/saas/account-recovery.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `production-web/saas/api.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `production-web/saas/app-controller.js` | **KEEP** | 163 | 0 | No static audit signal requires structural change. |
| `production-web/saas/auth.js` | **KEEP** | 76 | 0 | No static audit signal requires structural change. |
| `production-web/saas/knowledge-library-ui.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `production-web/saas/onboarding.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `production-web/saas/platform-hub.js` | **KEEP** | 99 | 0 | No static audit signal requires structural change. |
| `production-web/saas/project-data.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `production-web/saas/project-engine-ui.js` | **KEEP** | 91 | 0 | No static audit signal requires structural change. |
| `production-web/saas/router.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `production-web/saas/state.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `production-web/saas/theme.js` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `production-web/saas/tutorial-content.js` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `production-web/saas/ui.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `production-web/search/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/settings/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/studio/account-recovery.html` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `production-web/studio/app.html` | **KEEP** | 57 | 0 | No static audit signal requires structural change. |
| `production-web/studio/app.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `production-web/studio/auth.html` | **KEEP** | 98 | 0 | No static audit signal requires structural change. |
| `production-web/studio/contracts/v7800-interaction-matrix.json` | **KEEP** | 29706 | 0 | No static audit signal requires structural change. |
| `production-web/studio/contracts/v7800-surface-contracts.json` | **KEEP** | 107406 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/adaptive.css` | **REFACTOR** | 31 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/css/base.css` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/components.css` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/editor.css` | **REFACTOR** | 8 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/css/layout.css` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/platform-adaptive.css` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/polish.css` | **KEEP** | 104 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/responsive.css` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/screens.css` | **REFACTOR** | 17 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/css/sidebar.css` | **REFACTOR** | 11 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/css/swith2.css` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/terminal.css` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/theme-light.css` | **KEEP** | 53 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/tokens.css` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v2-workbench.css` | **KEEP** | 857 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8100-product.css` | **KEEP** | 130 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8210-ide-visibility.css` | **KEEP** | 129 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8240-editor-readability.css` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8260-editor-stability.css` | **KEEP** | 74 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8270-total-ide-hardening.css` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8280-total-ide-hardening.css` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8290-intent-analysis-ux.css` | **REFACTOR** | 18 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/css/v8295-dx-polish.css` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `production-web/studio/css/v8340-convenience.css` | **REFACTOR** | 31 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/ide-v2.html` | **KEEP** | 108 | 0 | No static audit signal requires structural change. |
| `production-web/studio/ide.html` | **KEEP** | 293 | 0 | No static audit signal requires structural change. |
| `production-web/studio/index.html` | **KEEP** | 50 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/adaptive-ui.js` | **KEEP** | 61 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/api.js` | **KEEP** | 60 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/convenience-engine.js` | **KEEP** | 115 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/dom.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/editor-core.js` | **KEEP** | 183 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/editor.js` | **KEEP** | 135 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/intent-to-code.js` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/ir.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/language-client.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/language.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/main.js` | **KEEP** | 245 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/marketplace.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/palette.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/panels.js` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/preferences.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/screens.js` | **REFACTOR** | 37 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/js/store.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/studio-registry.js` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/studio-surfaces.js` | **KEEP** | 61 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/surfaces/capability-surface.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/surfaces/data-surface.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/surfaces/knowledge-surface.js` | **REFACTOR** | 38 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/js/surfaces/ops-surface.js` | **REFACTOR** | 30 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/js/surfaces/shared.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/surfaces/team-surface.js` | **REFACTOR** | 37 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/js/surfaces/template-surface.js` | **REFACTOR** | 25 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/js/surfaces/visual-surface.js` | **KEEP** | 123 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/surfaces/workflow-surface.js` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/swith2-client.js` | **KEEP** | 78 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/syntax.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/terminal.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/tree.js` | **KEEP** | 64 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/analysis-snapshot.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/bootstrap.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/command-center.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/component-contracts.js` | **KEEP** | 404 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/contract-registry.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/debugger-model.js` | **KEEP** | 55 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/dist-inspector-model.js` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/model-base.js` | **KEEP** | 36 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/problems-model.js` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/screens-model.js` | **KEEP** | 51 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/test-runner-model.js` | **KEEP** | 37 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/visual-model.js` | **KEEP** | 53 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/workbench-state.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/v2/workflow-model.js` | **REFACTOR** | 34 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `production-web/studio/js/work-context.js` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `production-web/studio/js/workspace-tools.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `production-web/studio/onboarding.html` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `production-web/studio/platform.css` | **KEEP** | 609 | 0 | No static audit signal requires structural change. |
| `production-web/studio/platform.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/account-recovery.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/api.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/app-controller.js` | **KEEP** | 163 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/auth.js` | **KEEP** | 76 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/knowledge-library-ui.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/onboarding.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/platform-hub.js` | **KEEP** | 99 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/project-data.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/project-engine-ui.js` | **KEEP** | 91 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/router.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/state.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/theme.js` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/tutorial-content.js` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `production-web/studio/saas/ui.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `production-web/studio/style.css` | **KEEP** | 32 | 0 | No static audit signal requires structural change. |
| `production-web/style.css` | **KEEP** | 32 | 0 | No static audit signal requires structural change. |
| `production-web/swith-api.php` | **KEEP** | 604 | 0 | No static audit signal requires structural change. |
| `production-web/team/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/tutorial/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `production-web/usage/index.php` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `PROJECT_MANIFEST.json` | **KEEP** | 283 | 0 | No static audit signal requires structural change. |
| `PUBLIC_DEPLOYMENT.md` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `README.md` | **KEEP** | 32 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_PRODUCTION_HARDENING.md` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_REBUILD_3.0.md` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6000_TOTAL_STABILITY.md` | **KEEP** | 59 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6100_LIVE_EXECUTION_STABILITY.md` | **KEEP** | 85 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6400_TOTAL_PRO_PLATFORM.md` | **KEEP** | 58 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6500_DEVELOPER_PLATFORM_REBUILD.md` | **KEEP** | 143 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6600_DEVELOPER_PLATFORM_MAX_DEPTH.md` | **KEEP** | 29 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6700_WINDOWS_STABILITY_MAX.md` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6800_CREATION_ENGINE_FRONTEND_MAX.md` | **KEEP** | 35 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V6900_COMPOSITION_KERNEL.md` | **KEEP** | 28 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7000_COMPOSITION_KERNEL_HARDENING.md` | **KEEP** | 69 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7100_RUNTIME_SEMANTICS_HARDENING.md` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7200_VISUAL_SNAPSHOTS_MULTIFILE.md` | **KEEP** | 63 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7300_SCREENS_DIST_SEMANTIC_KERNEL.md` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7400_PROJECT_CREATOR_THEME_HARDENING.md` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7500_DAILY_LANGUAGE_STANDARD_LIBRARY.md` | **KEEP** | 62 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7600_GENERAL_PURPOSE_VISUAL_WORKFLOW.md` | **KEEP** | 38 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7700_CURATED_APPLICATION_DAILY_PACK.md` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7800_CORE_MATURITY_DIST_MAX.md` | **KEEP** | 65 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V7900_WORKSPACE_EXPLORER_DIST_UX.md` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8000_TOTAL_ANALYSIS_HARDENING.md` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8100_FRONTEND_AUTH_REBUILD.md` | **KEEP** | 28 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8200_CORE_COHERENCE.md` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8210_IDE_VISIBILITY.md` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8230_WINDOWS_LAUNCHER_FIX.md` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8240_EDITOR_READABILITY.md` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8250_FULL_BUG_HUNT.md` | **KEEP** | 21 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8260_EDITOR_STABILITY.md` | **KEEP** | 25 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8270_TOTAL_IDE_HARDENING.md` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8280_FINAL_WHOLE_PROJECT_HARDENING.md` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8295_BEGINNER_DX_POLISH.md` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8300_INTENT_INPUT_ANALYSIS_FIX.md` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8310_SELF_HEALING_ANALYSIS_DIST.md` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8320_SYNTAX_SELF_HEALING_INTENT_GRAPH.md` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8330_PROJECT_GROUNDED_GUIDE.md` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8340_INVISIBLE_CONVENIENCE_ENGINE.md` | **KEEP** | 110 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8350_CLEAN_WORKSPACE_DOCS.md` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8370_RADICAL_PRODUCTION_REBUILD.md` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8371_FAST_FAILSAFE_DEPLOY.md` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8372_MAX_HARDENED_ONECLICK.md` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8373_AUTODOCROOT_RECOVERY.md` | **KEEP** | 25 | 0 | No static audit signal requires structural change. |
| `RELEASE_NOTES_V8374_FULL_BUGFIX_PARITY_HARDENED.md` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `REMOTE-DEPLOY-v8374.sh` | **KEEP** | 294 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `RUN-ME-v8374.cmd` | **KEEP** | 34 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `scripts/audit-codebase.mjs` | **KEEP** | 66 | 0 | No static audit signal requires structural change. |
| `scripts/generate-capabilities.mjs` | **REFACTOR** | 23 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `scripts/generate-release-manifest.mjs` | **KEEP** | 61 | 0 | No static audit signal requires structural change. |
| `scripts/run-tests-json.mjs` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/architecture/planner.js` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `src/ast/arena.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/ast/diff.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/ast/index.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/ast/kinds.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/ast/node.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/ast/pretty.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/ast/schema.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/ast/structural-hash.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/ast/validate-v2.js` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `src/ast/visit.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/capabilities/adapters.js` | **KEEP** | 146 | 0 | No static audit signal requires structural change. |
| `src/capabilities/engine.js` | **KEEP** | 227 | 0 | No static audit signal requires structural change. |
| `src/capabilities/errors.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `src/capabilities/facade.js` | **KEEP** | 56 | 0 | No static audit signal requires structural change. |
| `src/capabilities/generated/analytics.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/animation.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/api.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/app.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/auth.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/automation.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/backup.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/billing.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/cache.js` | **REBUILD** | 1670 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/chart.js` | **REBUILD** | 1670 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/component.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/config.js` | **REBUILD** | 1670 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/database.js` | **REBUILD** | 2398 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/debug.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/email.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/event.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/feature.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/file.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/form.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/git.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/http.js` | **REBUILD** | 1670 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/index.js` | **REBUILD** | 60 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/integration.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/job.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/layout.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/log.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/manifest.json` | **REBUILD** | 62 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/media.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/mobile.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/model.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/monitor.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/notification.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/package.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/page.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/project.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/query.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/queue.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/runtime.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/search.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/secret.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/security.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/server.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/session.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/storage.js` | **REBUILD** | 1670 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/table.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/team.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/test.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/transaction.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/ui.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/usage.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/user.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/validation.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/websocket.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/workflow.js` | **REBUILD** | 1774 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/generated/workspace.js` | **REBUILD** | 1878 | 0 | Generated compatibility catalog; source-of-truth belongs in capability specs/generator. |
| `src/capabilities/index.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/capabilities/kernel.js` | **KEEP** | 151 | 0 | No static audit signal requires structural change. |
| `src/capabilities/language-bridge.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/capabilities/memory-store.js` | **KEEP** | 20 | 0 | No static audit signal requires structural change. |
| `src/capabilities/registry.js` | **KEEP** | 116 | 0 | No static audit signal requires structural change. |
| `src/capabilities/runtime.js` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `src/capabilities/schema.js` | **KEEP** | 59 | 0 | No static audit signal requires structural change. |
| `src/capabilities/semantics.js` | **KEEP** | 86 | 0 | No static audit signal requires structural change. |
| `src/capabilities/specs/domains.json` | **KEEP** | 1866 | 0 | Declarative compatibility/catalog data; size is not treated as language-core complexity. |
| `src/cli/args.js` | **KEEP** | 47 | 0 | No static audit signal requires structural change. |
| `src/cli/commands/build.js` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `src/cli/commands/check.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/cli/commands/clean.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/cli/commands/dev.js` | **KEEP** | 402 | 0 | No static audit signal requires structural change. |
| `src/cli/commands/doctor.js` | **KEEP** | 39 | 0 | No static audit signal requires structural change. |
| `src/cli/commands/extensions.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/cli/commands/init.js` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `src/cli/dev-tools.js` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `src/cli/format.js` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `src/cli/help.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `src/cli/main.js` | **KEEP** | 45 | 0 | No static audit signal requires structural change. |
| `src/cli/platform-commands.js` | **KEEP** | 78 | 0 | No static audit signal requires structural change. |
| `src/cli/project.js` | **KEEP** | 73 | 0 | No static audit signal requires structural change. |
| `src/cli/run-preflight.js` | **KEEP** | 96 | 0 | No static audit signal requires structural change. |
| `src/cli/terminal-service.js` | **KEEP** | 244 | 0 | No static audit signal requires structural change. |
| `src/cli/workspace-fs.js` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `src/compat/sqlite-selftest.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/compat/sqlite-sync.js` | **KEEP** | 131 | 0 | No static audit signal requires structural change. |
| `src/compiler/compiler.js` | **KEEP** | 40 | 0 | No static audit signal requires structural change. |
| `src/compiler/index.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/compiler/load.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/compiler/pipeline.js` | **KEEP** | 37 | 0 | No static audit signal requires structural change. |
| `src/compiler/project-bundle.js` | **KEEP** | 26 | 0 | No static audit signal requires structural change. |
| `src/compiler/v2/maturity-pipeline.js` | **KEEP** | 141 | 0 | No static audit signal requires structural change. |
| `src/core/diagnostic.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `src/core/errors.js` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `src/core/events.js` | **KEEP** | 26 | 0 | No static audit signal requires structural change. |
| `src/core/ids.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/core/module-registry.js` | **KEEP** | 40 | 0 | No static audit signal requires structural change. |
| `src/core/result.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/core/source.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `src/core/span.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/core/version.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `src/debug/breakpoints.js` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `src/debug/expression-evaluator.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/debug/index.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/debug/session.js` | **KEEP** | 20 | 0 | No static audit signal requires structural change. |
| `src/debug/source-map.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `src/debug/stepping.js` | **KEEP** | 20 | 0 | No static audit signal requires structural change. |
| `src/debug/watch.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/diagnostics/catalog-v2.js` | **SPLIT** | 906 | 0 | Large source surface; split around stable responsibilities without changing public contracts. |
| `src/distribution/dist-builder.js` | **KEEP** | 333 | 0 | No static audit signal requires structural change. |
| `src/distribution/v2/artifact-graph.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/distribution/v2/cache.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/distribution/v2/crash-bundle.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/distribution/v2/integrity.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/distribution/v2/manifest.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/distribution/v2/policies.json` | **REFACTOR** | 4526 | 0 | Large core module; review cohesion, failure boundaries and test isolation. |
| `src/distribution/v2/policy-engine.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/distribution/v2/portable-launcher.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/errors/v2/boundary.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/errors/v2/error.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `src/errors/v2/index.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/errors/v2/registry.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/extensions/api.js` | **KEEP** | 39 | 0 | No static audit signal requires structural change. |
| `src/extensions/host.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/extensions/index.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/extensions/manager.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/extensions/manifest.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `src/extensions/paths.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `src/extensions/registry.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `src/ir/builder.js` | **KEEP** | 35 | 0 | No static audit signal requires structural change. |
| `src/ir/indexer.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/ir/ir-node.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/ir/opcodes.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/ir/query.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/ir/serializer.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/ir/validate.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/knowledge/automation.js` | **REFACTOR** | 30 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `src/knowledge/autopilot.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/knowledge/capability-provider.js` | **KEEP** | 122 | 0 | No static audit signal requires structural change. |
| `src/knowledge/code-intelligence.js` | **KEEP** | 73 | 0 | No static audit signal requires structural change. |
| `src/knowledge/context-engine.js` | **KEEP** | 71 | 0 | No static audit signal requires structural change. |
| `src/knowledge/graph.js` | **KEEP** | 58 | 0 | No static audit signal requires structural change. |
| `src/knowledge/guide-planner.js` | **KEEP** | 49 | 0 | No static audit signal requires structural change. |
| `src/knowledge/guide.js` | **KEEP** | 58 | 0 | No static audit signal requires structural change. |
| `src/knowledge/helper.js` | **KEEP** | 109 | 0 | No static audit signal requires structural change. |
| `src/knowledge/index.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `src/knowledge/search-index.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/knowledge/search.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `src/language/application-daily-pack.js` | **REFACTOR** | 18 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `src/language/catalog.js` | **KEEP** | 269 | 0 | No static audit signal requires structural change. |
| `src/language/daily-library.js` | **SPLIT** | 1509 | 0 | Large source surface; split around stable responsibilities without changing public contracts. |
| `src/language/enterprise-catalog.js` | **KEEP** | 92 | 0 | No static audit signal requires structural change. |
| `src/language/format.js` | **KEEP** | 40 | 0 | No static audit signal requires structural change. |
| `src/language/general-purpose-library.js` | **KEEP** | 85 | 0 | No static audit signal requires structural change. |
| `src/language/kernel.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `src/language/scaffold.js` | **KEEP** | 214 | 0 | No static audit signal requires structural change. |
| `src/language/service.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `src/language/starter-source.js` | **KEEP** | 645 | 0 | No static audit signal requires structural change. |
| `src/lexer/keywords.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/lexer/lexer.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/lexer/token-types.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `src/lexer/token.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/migrations2/index.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/migrations2/journal.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `src/migrations2/planner.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `src/migrations2/runner.js` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `src/migrations2/schema-diff.js` | **KEEP** | 25 | 0 | No static audit signal requires structural change. |
| `src/modules/analyzer.js` | **KEEP** | 85 | 0 | No static audit signal requires structural change. |
| `src/modules/graph.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/modules/index.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/modules/resolver.js` | **KEEP** | 152 | 0 | No static audit signal requires structural change. |
| `src/modules/specifier.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/novalite/database.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `src/novalite/driver.js` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `src/novalite/index.js` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `src/novalite/memory-driver.js` | **KEEP** | 34 | 0 | No static audit signal requires structural change. |
| `src/novalite/migrations.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `src/novalite/pool.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `src/novalite/query.js` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `src/novalite/repository.js` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `src/novalite/router.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/novalite/schema.js` | **KEEP** | 35 | 0 | No static audit signal requires structural change. |
| `src/novalite/sharding.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/novalite/sqlite-driver.js` | **KEEP** | 67 | 0 | No static audit signal requires structural change. |
| `src/novalite/sqlite-sql.js` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `src/novalite/sync.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/novalite/tenant.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/novalite/transaction.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `src/optimizer/dedupe-commands.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/optimizer/pass.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/optimizer/pipeline.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/optimizer/remove-empty.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/optimizer/v2/constant-fold.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/optimizer/v2/constant-propagation.js` | **KEEP** | 49 | 0 | No static audit signal requires structural change. |
| `src/optimizer/v2/dead-code.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/optimizer/v2/pipeline.js` | **KEEP** | 34 | 0 | No static audit signal requires structural change. |
| `src/optimizer/v2/simplify.js` | **KEEP** | 84 | 0 | No static audit signal requires structural change. |
| `src/packages/index.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/packages/integrity.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/packages/lockfile.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/packages/manager.js` | **KEEP** | 62 | 0 | No static audit signal requires structural change. |
| `src/packages/manifest.js` | **KEEP** | 40 | 0 | No static audit signal requires structural change. |
| `src/packages/resolver.js` | **KEEP** | 38 | 0 | No static audit signal requires structural change. |
| `src/packages/semver.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/parser/cursor.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/parser/expression.js` | **KEEP** | 96 | 0 | No static audit signal requires structural change. |
| `src/parser/grammar-v2.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/parser/incremental.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/parser/index.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/parser/parser.js` | **KEEP** | 161 | 0 | No static audit signal requires structural change. |
| `src/parser/recovery-v2.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/platform/account-service.js` | **REFACTOR** | 30 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `src/platform/collaboration-service.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `src/platform/control-db.js` | **REFACTOR** | 722 | 0 | Large core module; review cohesion, failure boundaries and test isolation. |
| `src/platform/http-api.js` | **KEEP** | 58 | 0 | No static audit signal requires structural change. |
| `src/platform/http-security.js` | **KEEP** | 35 | 0 | No static audit signal requires structural change. |
| `src/platform/integrations/http-client.js` | **KEEP** | 35 | 0 | No static audit signal requires structural change. |
| `src/platform/integrations/providers.js` | **KEEP** | 55 | 0 | No static audit signal requires structural change. |
| `src/platform/integrations/secret-vault.js` | **KEEP** | 38 | 0 | No static audit signal requires structural change. |
| `src/platform/integrations/service.js` | **KEEP** | 71 | 0 | No static audit signal requires structural change. |
| `src/platform/language-profile-registry.js` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `src/platform/operation-ledger.js` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `src/platform/project-domain-registry.js` | **KEEP** | 110 | 0 | No static audit signal requires structural change. |
| `src/platform/project-engine.js` | **KEEP** | 198 | 0 | No static audit signal requires structural change. |
| `src/platform/project-feature-catalog.js` | **KEEP** | 72 | 0 | No static audit signal requires structural change. |
| `src/platform/project-health.js` | **KEEP** | 101 | 0 | No static audit signal requires structural change. |
| `src/platform/project-template-registry.js` | **KEEP** | 116 | 0 | No static audit signal requires structural change. |
| `src/platform/render-build-store.js` | **KEEP** | 39 | 0 | No static audit signal requires structural change. |
| `src/platform/repository-service.js` | **KEEP** | 188 | 0 | No static audit signal requires structural change. |
| `src/platform/resource-spec.js` | **KEEP** | 20 | 0 | No static audit signal requires structural change. |
| `src/platform/saas-service.js` | **KEEP** | 74 | 0 | No static audit signal requires structural change. |
| `src/platform/screen-service.js` | **REFACTOR** | 31 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `src/platform/services.js` | **KEEP** | 77 | 0 | No static audit signal requires structural change. |
| `src/platform/swith2-api.js` | **KEEP** | 196 | 0 | No static audit signal requires structural change. |
| `src/profiling/benchmark.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/profiling/memory.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/profiling/metrics.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `src/profiling/sampler.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/profiling/timeline.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `src/program/database-sync.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/program/diagnostics.js` | **KEEP** | 21 | 0 | No static audit signal requires structural change. |
| `src/program/graph.js` | **KEEP** | 97 | 0 | No static audit signal requires structural change. |
| `src/program/index.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `src/program/model.js` | **KEEP** | 84 | 0 | No static audit signal requires structural change. |
| `src/program/smart-components.js` | **KEEP** | 40 | 0 | No static audit signal requires structural change. |
| `src/program/source-blocks.js` | **KEEP** | 55 | 0 | No static audit signal requires structural change. |
| `src/program/sync-engine.js` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `src/program/unified-model.js` | **KEEP** | 190 | 0 | No static audit signal requires structural change. |
| `src/program/visual.js` | **KEEP** | 79 | 0 | No static audit signal requires structural change. |
| `src/program/workflow-intelligence.js` | **KEEP** | 143 | 0 | No static audit signal requires structural change. |
| `src/program/workflow.js` | **KEEP** | 192 | 0 | No static audit signal requires structural change. |
| `src/runtime/bulkhead.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `src/runtime/cache.js` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `src/runtime/circuit-breaker.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `src/runtime/concurrency/cancellation.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/runtime/concurrency/channel.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/runtime/concurrency/index.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/runtime/concurrency/pool.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/runtime/concurrency/semaphore.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/runtime/concurrency/task-group.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/runtime/context.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/runtime/debugger.js` | **KEEP** | 26 | 0 | No static audit signal requires structural change. |
| `src/runtime/dev-runtime.js` | **KEEP** | 59 | 0 | No static audit signal requires structural change. |
| `src/runtime/event-bus.js` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `src/runtime/health.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/runtime/idempotency.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `src/runtime/index.js` | **KEEP** | 36 | 0 | No static audit signal requires structural change. |
| `src/runtime/interpreter.js` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `src/runtime/log.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/runtime/metrics.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `src/runtime/orchestrator.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `src/runtime/profiler.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `src/runtime/queue.js` | **KEEP** | 72 | 0 | No static audit signal requires structural change. |
| `src/runtime/rate-limiter.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `src/runtime/resource-service.js` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `src/runtime/retry.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/runtime/rpc.js` | **KEEP** | 23 | 0 | No static audit signal requires structural change. |
| `src/runtime/runtime.js` | **KEEP** | 60 | 0 | No static audit signal requires structural change. |
| `src/runtime/scheduler.js` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `src/runtime/state.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `src/runtime/test-runner.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/runtime/tracing.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/runtime/value.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/screenshots/v2/capture-plan.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/screenshots/v2/index.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/screenshots/v2/regression-store.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/screenshots/v2/renderer.js` | **KEEP** | 28 | 0 | No static audit signal requires structural change. |
| `src/screenshots/v2/viewports.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `src/screenshots/v2/visual-diff.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `src/security/v2/csrf.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/security/v2/encoding.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/security/v2/headers.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/security/v2/index.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/security/v2/password.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/security/v2/path.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/security/v2/ssrf.js` | **KEEP** | 11 | 0 | No static audit signal requires structural change. |
| `src/semantic/analyzer.js` | **KEEP** | 56 | 0 | No static audit signal requires structural change. |
| `src/semantic/boundary.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/semantic/builtins.js` | **KEEP** | 36 | 0 | No static audit signal requires structural change. |
| `src/semantic/capabilities.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/semantic/project-kernel.js` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `src/semantic/rules.js` | **KEEP** | 69 | 0 | No static audit signal requires structural change. |
| `src/semantic/scale-rules.js` | **KEEP** | 21 | 0 | No static audit signal requires structural change. |
| `src/semantic/scope.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/semantic/symbol.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/semantic/v2/architecture-rules.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/semantic/v2/cfg.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/semantic/v2/dataflow.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/semantic/v2/effects.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/semantic/v2/exhaustiveness.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/stdlib/async.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `src/stdlib/collections.js` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `src/stdlib/crypto.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/stdlib/daily.js` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `src/stdlib/general.js` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `src/stdlib/index.js` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `src/stdlib/money.js` | **KEEP** | 29 | 0 | No static audit signal requires structural change. |
| `src/stdlib/numbers.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/stdlib/objects.js` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `src/stdlib/platform.js` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `src/stdlib/strings.js` | **KEEP** | 24 | 0 | No static audit signal requires structural change. |
| `src/stdlib/time.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/stdlib/validate.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/targets/database/generator.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/targets/desktop/generator.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/targets/index.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/targets/infra/generator.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `src/targets/mobile/generator.js` | **KEEP** | 19 | 0 | No static audit signal requires structural change. |
| `src/targets/server/codegen.js` | **KEEP** | 47 | 0 | No static audit signal requires structural change. |
| `src/targets/server/generator.js` | **KEEP** | 132 | 0 | No static audit signal requires structural change. |
| `src/targets/server/rpc.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `src/targets/server/security.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/targets/target.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/targets/utils.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `src/targets/web/generator.js` | **KEEP** | 97 | 0 | No static audit signal requires structural change. |
| `src/targets/web/html-primitives.js` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `src/targets/web/manifest.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/targets/web/semantic-aliases.js` | **KEEP** | 47 | 0 | No static audit signal requires structural change. |
| `src/targets/web/ui-commands.js` | **KEEP** | 124 | 0 | No static audit signal requires structural change. |
| `src/testing/v2/fake-clock.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `src/testing/v2/index.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/testing/v2/matchers.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/testing/v2/runner.js` | **KEEP** | 113 | 0 | No static audit signal requires structural change. |
| `src/types/checker.js` | **KEEP** | 58 | 0 | No static audit signal requires structural change. |
| `src/types/ids.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/types/infer.js` | **KEEP** | 53 | 0 | No static audit signal requires structural change. |
| `src/types/null-safety.js` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `src/types/registry.js` | **KEEP** | 50 | 0 | No static audit signal requires structural change. |
| `src/types/type.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/types/v2/constraints.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/types/v2/flow.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/types/v2/index.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/types/v2/solver.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/types/v2/subtyping.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/types/v2/type-node.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/types/v2/type-parser.js` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `src/types/v2/unify.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/types/v3/checker.js` | **KEEP** | 142 | 0 | No static audit signal requires structural change. |
| `src/types/v3/environment.js` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `src/types/v3/index.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/types/v3/parser.js` | **KEEP** | 50 | 0 | No static audit signal requires structural change. |
| `src/types/v3/relations.js` | **KEEP** | 73 | 0 | No static audit signal requires structural change. |
| `src/types/v3/type.js` | **KEEP** | 144 | 0 | No static audit signal requires structural change. |
| `src/webapi/abort.js` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `src/webapi/blob.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `src/webapi/body.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `src/webapi/cookies.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `src/webapi/dom-exception.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/webapi/encoding.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `src/webapi/events.js` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `src/webapi/fetch.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/webapi/form-data.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `src/webapi/headers.js` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `src/webapi/index.js` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `src/webapi/request.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/webapi/response.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `src/webapi/storage.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `src/webapi/streams.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `src/webapi/timers.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `src/webapi/url.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `START-HERE-WINDOWS.txt` | **KEEP** | 31 | 0 | No static audit signal requires structural change. |
| `START-SWITH.bat` | **KEEP** | 5 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `START-SWITH.cmd` | **KEEP** | 150 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `studio/account-recovery.html` | **KEEP** | 1 | 0 | No static audit signal requires structural change. |
| `studio/app.html` | **KEEP** | 55 | 0 | No static audit signal requires structural change. |
| `studio/app.js` | **KEEP** | 4 | 0 | No static audit signal requires structural change. |
| `studio/auth.html` | **KEEP** | 96 | 0 | No static audit signal requires structural change. |
| `studio/contracts/v7800-interaction-matrix.json` | **REFACTOR** | 29706 | 0 | Large UI surface; review state ownership, accessibility and error handling. |
| `studio/contracts/v7800-surface-contracts.json` | **REFACTOR** | 107406 | 0 | Large UI surface; review state ownership, accessibility and error handling. |
| `studio/css/adaptive.css` | **REFACTOR** | 31 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/css/base.css` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `studio/css/components.css` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `studio/css/editor.css` | **REFACTOR** | 8 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/css/layout.css` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `studio/css/platform-adaptive.css` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `studio/css/polish.css` | **KEEP** | 104 | 0 | No static audit signal requires structural change. |
| `studio/css/responsive.css` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `studio/css/screens.css` | **REFACTOR** | 17 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/css/sidebar.css` | **REFACTOR** | 11 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/css/swith2.css` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `studio/css/terminal.css` | **KEEP** | 5 | 0 | No static audit signal requires structural change. |
| `studio/css/theme-light.css` | **KEEP** | 53 | 0 | No static audit signal requires structural change. |
| `studio/css/tokens.css` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `studio/css/v2-workbench.css` | **REFACTOR** | 857 | 0 | Large UI surface; review state ownership, accessibility and error handling. |
| `studio/css/v8100-product.css` | **KEEP** | 130 | 0 | No static audit signal requires structural change. |
| `studio/css/v8210-ide-visibility.css` | **KEEP** | 129 | 0 | No static audit signal requires structural change. |
| `studio/css/v8240-editor-readability.css` | **KEEP** | 18 | 0 | No static audit signal requires structural change. |
| `studio/css/v8260-editor-stability.css` | **KEEP** | 74 | 0 | No static audit signal requires structural change. |
| `studio/css/v8270-total-ide-hardening.css` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `studio/css/v8280-total-ide-hardening.css` | **KEEP** | 46 | 0 | No static audit signal requires structural change. |
| `studio/css/v8290-intent-analysis-ux.css` | **REFACTOR** | 18 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/css/v8295-dx-polish.css` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `studio/css/v8340-convenience.css` | **REFACTOR** | 31 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/ide-v2.html` | **KEEP** | 106 | 0 | No static audit signal requires structural change. |
| `studio/ide.html` | **KEEP** | 291 | 0 | No static audit signal requires structural change. |
| `studio/index.html` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `studio/js/adaptive-ui.js` | **KEEP** | 61 | 0 | No static audit signal requires structural change. |
| `studio/js/api.js` | **KEEP** | 60 | 0 | No static audit signal requires structural change. |
| `studio/js/convenience-engine.js` | **KEEP** | 115 | 0 | No static audit signal requires structural change. |
| `studio/js/dom.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `studio/js/editor-core.js` | **KEEP** | 183 | 0 | No static audit signal requires structural change. |
| `studio/js/editor.js` | **KEEP** | 135 | 0 | No static audit signal requires structural change. |
| `studio/js/intent-to-code.js` | **KEEP** | 48 | 0 | No static audit signal requires structural change. |
| `studio/js/ir.js` | **KEEP** | 9 | 0 | No static audit signal requires structural change. |
| `studio/js/language-client.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `studio/js/language.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `studio/js/main.js` | **KEEP** | 245 | 0 | No static audit signal requires structural change. |
| `studio/js/marketplace.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `studio/js/palette.js` | **KEEP** | 12 | 0 | No static audit signal requires structural change. |
| `studio/js/panels.js` | **KEEP** | 44 | 0 | No static audit signal requires structural change. |
| `studio/js/preferences.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `studio/js/screens.js` | **REFACTOR** | 37 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/js/store.js` | **KEEP** | 15 | 0 | No static audit signal requires structural change. |
| `studio/js/studio-registry.js` | **KEEP** | 17 | 0 | No static audit signal requires structural change. |
| `studio/js/studio-surfaces.js` | **KEEP** | 61 | 0 | No static audit signal requires structural change. |
| `studio/js/surfaces/capability-surface.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `studio/js/surfaces/data-surface.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `studio/js/surfaces/knowledge-surface.js` | **REFACTOR** | 38 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/js/surfaces/ops-surface.js` | **REFACTOR** | 30 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/js/surfaces/shared.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `studio/js/surfaces/team-surface.js` | **REFACTOR** | 37 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/js/surfaces/template-surface.js` | **REFACTOR** | 25 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/js/surfaces/visual-surface.js` | **KEEP** | 123 | 0 | No static audit signal requires structural change. |
| `studio/js/surfaces/workflow-surface.js` | **KEEP** | 89 | 0 | No static audit signal requires structural change. |
| `studio/js/swith2-client.js` | **KEEP** | 78 | 0 | No static audit signal requires structural change. |
| `studio/js/syntax.js` | **KEEP** | 16 | 0 | No static audit signal requires structural change. |
| `studio/js/terminal.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `studio/js/tree.js` | **KEEP** | 64 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/analysis-snapshot.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/bootstrap.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/command-center.js` | **KEEP** | 3 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/component-contracts.js` | **KEEP** | 404 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/contract-registry.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/debugger-model.js` | **KEEP** | 55 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/dist-inspector-model.js` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/model-base.js` | **KEEP** | 36 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/problems-model.js` | **KEEP** | 42 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/screens-model.js` | **KEEP** | 51 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/test-runner-model.js` | **KEEP** | 37 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/visual-model.js` | **KEEP** | 53 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/workbench-state.js` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `studio/js/v2/workflow-model.js` | **REFACTOR** | 34 | 0 | Source is excessively compressed; split/format it so review and debugging stay practical. |
| `studio/js/work-context.js` | **KEEP** | 41 | 0 | No static audit signal requires structural change. |
| `studio/js/workspace-tools.js` | **KEEP** | 43 | 0 | No static audit signal requires structural change. |
| `studio/onboarding.html` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `studio/platform.css` | **REFACTOR** | 609 | 0 | Large UI surface; review state ownership, accessibility and error handling. |
| `studio/platform.js` | **KEEP** | 7 | 0 | No static audit signal requires structural change. |
| `studio/saas/account-recovery.js` | **KEEP** | 6 | 0 | No static audit signal requires structural change. |
| `studio/saas/api.js` | **KEEP** | 33 | 0 | No static audit signal requires structural change. |
| `studio/saas/app-controller.js` | **KEEP** | 163 | 0 | No static audit signal requires structural change. |
| `studio/saas/auth.js` | **KEEP** | 76 | 0 | No static audit signal requires structural change. |
| `studio/saas/knowledge-library-ui.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `studio/saas/onboarding.js` | **KEEP** | 8 | 0 | No static audit signal requires structural change. |
| `studio/saas/platform-hub.js` | **KEEP** | 99 | 0 | No static audit signal requires structural change. |
| `studio/saas/project-data.js` | **KEEP** | 14 | 0 | No static audit signal requires structural change. |
| `studio/saas/project-engine-ui.js` | **KEEP** | 91 | 0 | No static audit signal requires structural change. |
| `studio/saas/router.js` | **KEEP** | 10 | 0 | No static audit signal requires structural change. |
| `studio/saas/state.js` | **KEEP** | 13 | 0 | No static audit signal requires structural change. |
| `studio/saas/theme.js` | **KEEP** | 27 | 0 | No static audit signal requires structural change. |
| `studio/saas/tutorial-content.js` | **KEEP** | 30 | 0 | No static audit signal requires structural change. |
| `studio/saas/ui.js` | **KEEP** | 22 | 0 | No static audit signal requires structural change. |
| `studio/style.css` | **KEEP** | 32 | 0 | No static audit signal requires structural change. |
| `switch.cmd` | **KEEP** | 5 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `SWITH-v8374-server-bundle.sha256` | **KEEP** | 2 | 0 | No static audit signal requires structural change. |
| `SWITH-v8374-server-bundle.tar.gz` | **KEEP** | 3054 | 0 | No static audit signal requires structural change. |
| `swith.cmd` | **KEEP** | 34 | 0 | Launcher retained unless functional checks expose path/version/exit-code issues. |
| `tests/application-daily-pack-v7700.test.js` | **KEEP** | 53 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/architecture-v1000.test.js` | **KEEP** | 18 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/assert.js` | **KEEP** | 11 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/backcompat.test.js` | **KEEP** | 4 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/beginner-dx-v8295.test.js` | **KEEP** | 18 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/capability-conformance-v5400.test.js` | **KEEP** | 31 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/capability-runtime-v5100.test.js` | **KEEP** | 69 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/capability-semantics-v5200.test.js` | **KEEP** | 79 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/code-intelligence-target-v5600.test.js` | **KEEP** | 41 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/compatibility-workspace-v7300.test.js` | **KEEP** | 34 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/composition-kernel-v6900.test.js` | **KEEP** | 51 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/context-autofix-v5200.test.js` | **KEEP** | 54 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/core-coherence-v8200.test.js` | **KEEP** | 27 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/core-hardening-v8000.test.js` | **KEEP** | 89 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/core-language-depth-v7800.test.js` | **KEEP** | 39 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/core-maturity-v7800.test.js` | **KEEP** | 99 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/core-quality-v7800.test.js` | **KEEP** | 64 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/daily-language-v7500.test.js` | **KEEP** | 69 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/data-query-v5900.test.js` | **KEEP** | 53 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/debugger-safety-v5900.test.js` | **KEEP** | 18 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/dev-runtime-v2000.test.js` | **KEEP** | 74 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/dev-server-v2000.test.js` | **KEEP** | 77 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/developer-platform-v6500.test.js` | **KEEP** | 57 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/developer-platform-v6600.test.js` | **KEEP** | 55 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/dist-preview-v7800.test.js` | **KEEP** | 33 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/dist-v7800/scenarios.json` | **KEEP** | 60006 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/e2e-release.test.js` | **KEEP** | 41 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/editor-readability.test.js` | **KEEP** | 21 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/editor-rendering-v8250.test.js` | **KEEP** | 21 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/editor-writing-v3000.test.js` | **KEEP** | 26 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/extensions.test.js` | **KEEP** | 21 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/final-hardening-v8280.test.js` | **KEEP** | 57 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/frontend-auth-v8100.test.js` | **KEEP** | 15 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/frontend-complexity-v5700.test.js` | **KEEP** | 37 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/frontend-creation-engine-v6800.test.js` | **KEEP** | 19 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/frontend-maturity-v7800.test.js` | **KEEP** | 28 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/general-purpose-language-v7600.test.js` | **KEEP** | 68 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/generated-backend-v1000.test.js` | **KEEP** | 17 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/generated-fullstack-v2000.test.js` | **KEEP** | 80 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/generator.test.js` | **KEEP** | 21 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/git-tools-v5900.test.js` | **KEEP** | 23 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/ide-visibility-v8210.test.js` | **KEEP** | 17 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/integrations-real-v5300.test.js` | **KEEP** | 34 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/intent-analysis-ux-v8290.test.js` | **KEEP** | 15 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/invisible-convenience-v8340.test.js` | **KEEP** | 25 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/kernel-hardening-v7000.test.js` | **KEEP** | 68 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/language-control-v7800.test.js` | **KEEP** | 45 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/language-v1000.test.js` | **KEEP** | 15 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/language.test.js` | **KEEP** | 16 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/legacy-deploy/deploy-public-verification-v6000.test.js` | **KEEP** | 44 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/legacy-deploy/e2e-release-v5600.test.js` | **KEEP** | 117 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/legacy-deploy/test-deploy-lifecycle-v5600.test.js` | **KEEP** | 12 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/legacy-preview/live-preview-v5300.test.js` | **KEEP** | 18 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/lexer.test.js` | **KEEP** | 2 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/migrations-depth-v7800.test.js` | **KEEP** | 11 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/module-resolver-v7800.test.js` | **KEEP** | 30 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/module-system-v7800.test.js` | **KEEP** | 30 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/new-file-editor-v8260.test.js` | **KEEP** | 31 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/new-file-runtime-v8260.test.js` | **KEEP** | 46 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/novalite-schema-v6.test.js` | **KEEP** | 35 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/novalite-v1000.test.js` | **KEEP** | 5 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/novalite.test.js` | **KEEP** | 2 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/orchestrator-v2000.test.js` | **KEEP** | 41 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/package-profiler-v7800.test.js` | **KEEP** | 18 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/parser-advanced.test.js` | **KEEP** | 29 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/parser-expression-v2000.test.js` | **KEEP** | 32 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/parser-v1000.test.js` | **KEEP** | 26 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/parser.test.js` | **KEEP** | 2 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/platform-targets-v2000.test.js` | **KEEP** | 17 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/platform-v3000.test.js` | **KEEP** | 30 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/production-php-v8374.integration.mjs` | **KEEP** | 54 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/production-security-v8220.test.js` | **KEEP** | 26 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/production-web-v8373.test.mjs` | **KEEP** | 59 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/production-web-v8374.test.mjs` | **KEEP** | 112 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/project-create-language-choice-v7300.test.js` | **KEEP** | 13 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/project-creation-engine-v6800.test.js` | **KEEP** | 38 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/project-creator-theme-v7400.test.js` | **KEEP** | 15 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/project-grounded-guide-v8330.test.js` | **KEEP** | 24 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/recovery.test.js` | **KEEP** | 13 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/repository-v6400.test.js` | **KEEP** | 94 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/run-one-isolated.mjs` | **KEEP** | 34 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/run.js` | **KEEP** | 80 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/runtime-depth-v7800.test.js` | **KEEP** | 44 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/runtime-executable-gate-v6100.test.js` | **KEEP** | 27 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/runtime-kernel-v7100.test.js` | **KEEP** | 120 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/runtime-v1000.test.js` | **KEEP** | 5 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/saas-v3100.test.js` | **KEEP** | 25 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/screen-blank-safety-v7300.test.js` | **KEEP** | 39 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/screens-render-store-v7300.test.js` | **KEEP** | 25 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/self-healing-analysis-v8310.test.js` | **KEEP** | 31 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/self-healing-text-to-code-v8320.test.js` | **KEEP** | 25 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/semantic-kernel-v7300.test.js` | **KEEP** | 24 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/semantic-v6.test.js` | **KEEP** | 42 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/server-codegen-v2000.test.js` | **KEEP** | 36 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/server-v1000.test.js` | **KEEP** | 16 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/source-tests-v2000.test.js` | **KEEP** | 23 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/sqlite-v2000.test.js` | **KEEP** | 36 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/studio-api-v6700.test.js` | **KEEP** | 28 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/swith2-collaboration.test.js` | **KEEP** | 60 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/swith2-knowledge-automation.test.js` | **KEEP** | 32 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/swith2-program-sync.test.js` | **KEEP** | 45 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/swith2-project-engine.test.js` | **KEEP** | 23 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/terminal-v6.test.js` | **KEEP** | 14 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/terminal.test.js` | **KEEP** | 16 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/tooling-runtime-v7800.test.js` | **KEEP** | 20 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/invalid-recovery.swith.txt` | **KEEP** | 12000 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-00.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-01.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-02.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-03.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-04.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-05.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-06.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-07.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-08.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-09.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-10.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-11.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-12.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-13.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-14.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-15.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-16.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-17.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-18.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-19.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-20.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-21.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-22.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-23.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-24.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-25.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-26.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-27.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-28.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-29.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-30.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-31.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-32.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-33.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-34.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-35.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-36.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-37.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-38.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-39.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-40.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-41.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-42.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-43.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-44.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-45.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-46.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-47.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-48.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/logic-49.swith` | **KEEP** | 11013 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/torture-v7800/manifest.json` | **KEEP** | 308 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/total-ide-hardening-v8270.test.js` | **KEEP** | 39 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/type-system-v7800.test.js` | **KEEP** | 26 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/visual-snapshots-multifile-v7200.test.js` | **KEEP** | 28 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/visual-workflow-v7600.test.js` | **KEEP** | 35 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/web-runtime-v2000.test.js` | **KEEP** | 38 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/web-security-v7800.test.js` | **KEEP** | 29 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/web-target.test.js` | **KEEP** | 21 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/web-v6.test.js` | **KEEP** | 39 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/windows-startup-v6700.test.js` | **KEEP** | 45 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/work-context-v5900.test.js` | **KEEP** | 18 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/workflow-editor-v5300.test.js` | **KEEP** | 37 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/workflow-runtime-v5300.test.js` | **KEEP** | 30 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/workspace-explorer-dist-v7900.test.js` | **KEEP** | 31 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `tests/workspace-language-launcher-v7300.test.js` | **KEEP** | 12 | 0 | Executable regression coverage. Strengthen only when a real gap is found. |
| `video_frames/f05.png` | **KEEP** | binary | 0 | No static audit signal requires structural change. |
| `video_frames/f20.png` | **KEEP** | binary | 0 | No static audit signal requires structural change. |
