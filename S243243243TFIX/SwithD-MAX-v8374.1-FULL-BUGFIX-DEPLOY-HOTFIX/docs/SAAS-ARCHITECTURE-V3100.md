> **Current version: Swith v3200.** v3200 adds observable SaaS state, safer browser API requests, workspace permission selectors, partial-failure project loading and stronger session/CSRF/IDOR boundaries.

## v3200 current-state note

v3200 adds observable SaaS state, safer browser API requests, workspace permission selectors, partial-failure project loading and stronger session/CSRF/IDOR boundaries.

# Swith Universal v3100 — SaaS Architecture

## Product flow

`Homepage -> Register/Login -> Onboarding -> Workspace -> Projects -> Tutorial -> Project Cockpit -> IDE -> Runtime/Database -> Deploy -> Monitoring`

The platform has two deliberately different shells. The SaaS shell owns identity, organization/workspace context, projects, team, usage, integrations, notifications and account administration. Studio is a focused full-screen development workbench; it does not inherit the SaaS navigation sidebar.

## Trust boundaries

- **Identity:** passwords are salted and hashed with Node `scrypt`; session tokens are stored only as SHA-256 hashes.
- **Browser session:** HttpOnly, SameSite=Lax cookie plus per-session CSRF token for state-changing SaaS/control-plane requests.
- **Tenancy:** workspace memberships define project visibility; project-scoped control-plane operations verify that the project belongs to the active workspace.
- **Control plane:** projects, domains, deployments, versions, backups, audit records, API keys, integrations and usage data live in SQLite with foreign keys and indexes.
- **Project runtime:** the currently activated project owns its compiler/runtime/DB lifecycle. Switching a project reloads the source, compiler and runtime rather than merely changing UI state.

## Roles

Owner, admin, developer and viewer roles are represented in membership state. UI actions are permission-aware and server-side service methods remain the authority. Invitations are tokenized and expire; API keys are returned once and persisted only as hashes.

## Environments

Development uses LOCAL mode. Staging and production use DOMAIN mode and set `SWITH_REQUIRE_AUTH=1`. `SWITH_ROOT_DOMAIN` defaults to `searchpoint.pl`; domain generation derives wildcard configuration from that value instead of hard-coding the root in route logic.

## Data lifecycle

Project versions snapshot source, backups can snapshot the project tree, deployments record revision/environment/provider/result metadata, and audit/resource-history tables provide operational history. Migration `002_saas_identity_workspaces.sql` documents the portable SaaS schema in addition to the automatic embedded migration path.
