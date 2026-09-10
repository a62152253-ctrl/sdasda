> **Current version: Swith v3200.** NovaLite v3200 includes stronger query/repository validation, transaction/savepoint support, tenant isolation, pool/router health, SQLite integrity/backup handling and sync retry/conflict behavior.

## v3200 current-state note

NovaLite v3200 includes stronger query/repository validation, transaction/savepoint support, tenant isolation, pool/router health, SQLite integrity/backup handling and sync retry/conflict behavior.

# NovaLite v0 foundation

NovaLite is an API/query/schema layer, not a new storage engine yet.

Current pieces:
- schema extraction from NOVA IR
- driver interface
- in-memory driver
- query object
- atomic transaction helper
- sync engine prototype
- SQLite DDL generator

Future drivers can implement SQLite/Postgres/browser/native without changing NOVA application source.
