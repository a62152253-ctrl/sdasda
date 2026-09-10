> **Current version: Swith v3200.** This is historical v6 material. v3200 preserves compatibility but the active language service/version is 3200.0.

## v3200 current-state note

This is historical v6 material. v3200 preserves compatibility but the active language service/version is 3200.0.

# Swith language v6

## Catalog size

- 1,742 entries
- 1,707 unique labels
- 120 categories

The catalog powers autocomplete, Command Center, in-IDE language search and terminal documentation.

## Important distinction

Swith tracks several levels of support:

1. **catalog** — command/type/API is documented and searchable
2. **parser/IR** — source is represented in AST/SwithIR
3. **semantic** — compiler understands constraints or errors
4. **specialized target** — a target has dedicated implementation/rendering
5. **production adapter** — real provider/platform integration exists

A language entry at level 1-2 is not advertised as level 5.

## v6 semantic diagnostics

- SWITH220 duplicate route
- SWITH221 duplicate page symbol
- SWITH222 malformed route style
- SWITH223 unknown navigation target
- SWITH230 missing state for UI binding
- SWITH231 required input without binding
- SWITH240 duplicate data-model field
- SWITH241 password-like field without hash semantics
- SWITH260 mutating server function without explicit guard
- SWITH270 possible hardcoded secret

## Major API domains

UI, forms, accessibility, state, router, data, NovaLite, schema, migrations, server, HTTP, auth, permissions, roles, security, audit, queues, schedules, realtime, WebSocket, SSE, offline/sync, files, uploads, media, CSV/XML/JSON, markdown/PDF, search, analytics, feature flags, i18n, crypto, cache, retry/circuit breakers, processes/system, networking/TLS/DNS, profiling/debugging, tests, packages, extensions, containers, cloud/deployment and source control.
