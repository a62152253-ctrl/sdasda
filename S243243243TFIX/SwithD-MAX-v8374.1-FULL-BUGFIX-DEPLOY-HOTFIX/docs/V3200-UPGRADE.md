# Swith Universal Platform v3200 upgrade

v3200 is a whole-codebase hardening release rather than a dashboard refresh. It upgrades the existing compiler/runtime/CLI/Studio/NovaLite/targets/extensions while keeping the product flow coherent as a SaaS.

## Product flow

`Homepage → Login/Register → Onboarding → Workspace → Projects → Tutorial → Project cockpit → Studio IDE → Runtime/Data → Deploy → Domains → Monitoring`

The SaaS shell uses top-level navigation. The only left rail that remains is the IDE tool rail for Explorer/Search/Source Control/etc.; it is not platform navigation.

## Upgrade checks

1. Copy `.env.example` and review the environment-specific profile.
2. Use `SWITH_REQUIRE_AUTH=1` outside local development.
3. Configure `SWITH_ROOT_DOMAIN` / `SWITH_WILDCARD_DOMAIN` and proxy trust explicitly.
4. Run `swith doctor`, `swith check --strict`, `npm test`, then `swith build`.
5. Regenerate deployment output instead of copying an old `dist/` directory.
6. Review `CODEBASE-AUDIT-V3200.md` for the content-hash rebuild gate.
