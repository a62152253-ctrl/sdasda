> **Current version: Swith v3200.** Architecture now separates SaaS identity/control-plane, Studio workbench, language/compiler, runtime/NovaLite, target generation and deployment infrastructure. Browser and Node module registries expose loaded subsystem health.

## v3200 current-state note

Architecture now separates SaaS identity/control-plane, Studio workbench, language/compiler, runtime/NovaLite, target generation and deployment infrastructure. Browser and Node module registries expose loaded subsystem health.

# Compiler architecture

1. `SourceFile`
2. `Lexer` -> tokens with source spans
3. `Parser` -> AST
4. `SemanticAnalyzer` -> symbols / scopes / boundaries
5. `TypeChecker` -> type diagnostics
6. `IRBuilder` -> platform-neutral NOVA IR
7. `Optimizer`
8. Targets: web, server, database, mobile, desktop, infra

The target boundary is deliberate. Language syntax must not directly encode React, Express, SQLite, Android, etc. Adapters may use them internally.
