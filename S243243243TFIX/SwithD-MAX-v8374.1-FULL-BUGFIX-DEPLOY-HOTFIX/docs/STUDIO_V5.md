> **Current version: Swith v3200.** Historical Studio v5 reference. The v3200 workbench preserves editor capabilities while adding SaaS project context, source control/API/environment tooling and an IDE-only tool rail.

## v3200 current-state note

Historical Studio v5 reference. The v3200 workbench preserves editor capabilities while adding SaaS project context, source control/API/environment tooling and an IDE-only tool rail.

# Swith Studio v5

## Workspace

The v5 shell contains:

- Activity bar
- Project Explorer
- Search
- Extensions
- Language reference
- NovaLite view
- Debug view
- Settings
- editor tabs + breadcrumb
- highlighted editor + line gutter + minimap
- live Preview
- Outline / Inspector / Extensions dock
- integrated Terminal
- Problems / Output / Debug / DB / Network / Profiler tools
- status bar
- Command Center

## Real file behavior

Studio loads the actual project source. Selecting supported project files asks the dev server for the file content. `Ctrl+S` persists the selected file. Saving the main source also creates a rolling history snapshot before destructive changes.

## Live compile

`Ctrl+Enter` compiles the editor buffer through the same Swith compiler used by the CLI. Returned diagnostics, SwithIR, extension state and generated Web HTML update the Studio panels.

## Integrated terminal

The terminal is project-aware and current-buffer-aware. Generator and formatter commands can return new source to the editor.

Useful commands:

```text
swith help
swith doctor
swith check
swith stats
swith routes
swith models
swith symbols
swith commands <query>
swith generate crud Invoice
swith new page Billing
swith install 3d
swith extensions
swith build
```

## Extension hot reload

Installing/removing/enabling/disabling an extension causes the next compile to create a fresh ExtensionHost. Editor contribution data, language contributions and custom panels are then refreshed without rebuilding Swith Core.
