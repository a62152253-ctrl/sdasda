> **Current version: Swith v3200.** v3200 treats the language as a first-class product: richer source spans, parser safety limits, IR validation, type inference for assignment-style declarations, compiler timing and deterministic build metadata.

## v3200 current-state note

v3200 treats the language as a first-class product: richer source spans, parser safety limits, IR validation, type inference for assignment-style declarations, compiler timing and deterministic build metadata.

# Swith language v6

Swith is designed as a universal application language rather than a renamed HTML/JS DSL. UI, server, NovaLite, workers and platform targets share one compiler pipeline:

```text
Source -> Lexer -> AST -> Semantic/Types -> SwithIR -> targets
```

The v6 language service exposes **1,742 catalog entries across 120 categories** to Studio autocomplete/search and CLI discovery. Generic constructs can live in SwithIR before a dedicated optimized target implementation exists; support depth is intentionally tracked separately.

Important native concepts include:

```text
app / module / feature
page / view / component / style
state / computed / watch
switch / route / guard
database / model / migration / transaction
server function / api / middleware
auth / role / permission / policy
worker / queue / schedule
socket / sse / event / webhook
file / upload / storage / document
search / analytics / i18n / feature flags
mobile / desktop / web
test / mock / benchmark
log / trace / profile / debugger
deploy / container / cloud / cache / backupPolicy
```

Expressions include member/call chains plus object and array literals:

```swith
return MainDB.Project.add({
  ownerId: auth.user.id,
  name: name
})

let targets = ["web", "mobile", "desktop"]
```

Semantic analysis now also catches product mistakes such as duplicate routes, invalid navigation targets, missing state bindings, duplicate model fields, unsafe password declarations, unguarded mutating server functions and probable hardcoded secrets.

See `LANGUAGE_V6.md` and `LANGUAGE_COMMANDS.md`.
