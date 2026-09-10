> **Current version: Swith v3200.** Historical migration retained. v3200 adds stronger compiler/runtime contracts and commercial SaaS workspace boundaries on top of this version.

## v3200 current-state note

Historical migration retained. v3200 adds stronger compiler/runtime contracts and commercial SaaS workspace boundaries on top of this version.

# Swith v5 upgrade

v5 is a repair + architecture release. The main goal was to make the visible Studio and the underlying compiler/toolchain one connected system.

## Fixed from v4

- Blank editor on startup: Studio now loads `app.swith` from `/__swith/project` and exposes a restore-starter action if the buffer is empty.
- Blank preview: the default project compiles to a substantial Web target with 4 routes and real UI primitives.
- Fake/disconnected terminal: terminal commands receive the current editor buffer and can return an edited buffer.
- File tree that did not behave like an editor: project text files can now be opened and saved through safe project-root endpoints.
- Weak parser recovery: unexpected closing braces now report `SWITH012` and parser recovery always makes forward progress.
- Missing structured literals: arrays and object literals are accepted by the expression parser.
- Thin command vocabulary: 279 searchable language entries in 21 categories plus extension contributions.

## New IDE flow

```text
Project file on disk
      <->
Swith Studio editor
      -> Compile endpoint
      -> Compiler / Swith IR
      -> Web target
      -> live iframe
```

The same current editor buffer is also passed into:

```text
swith check
swith stats
swith routes
swith models
swith build
swith generate ...
swith format
```

so the terminal and editor are no longer separate worlds.

## Generator examples

```text
swith new page Billing
swith new component UserCard
swith new model Invoice
swith new server getInvoice
swith new worker Mailer
swith generate login
swith generate register
swith generate dashboard
swith generate crud Invoice
swith generate mobile
swith generate saas
```

Generated source remains unsaved until Ctrl+S inside Studio.

## Compatibility

- `.swith` remains the primary source extension.
- Existing `.nova` sources are still accepted.
- `nova.cmd` and `switch.cmd` remain aliases to the Swith CLI.
- extensions add contributions; collisions with protected core registrations are rejected.
