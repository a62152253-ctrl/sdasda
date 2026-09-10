> **Current version: Swith v3200.** Historical Studio v6 reference. Current Studio is v3200 with smart writing flow, module diagnostics, resilient API calls, full-screen project activation and adaptive workbench layout.

## v3200 current-state note

Historical Studio v6 reference. Current Studio is v3200 with smart writing flow, module diagnostics, resilient API calls, full-screen project activation and adaptive workbench layout.

# Swith Studio v6

Studio is a browser workbench backed by the Swith dev server. It edits actual project files and sends the current in-memory source to the same compiler used by the CLI.

## Main surfaces

- Explorer + Open Editors
- Project Search (content + line snippets)
- Symbols
- NovaLite
- Extensions
- Language Reference
- Debug
- Local History
- Settings
- Code Editor
- Live Preview / Inspector / Outline / Extension Panels
- Terminal / Problems / Output / Debug Console / Database / Network / Profiler

## Editor behavior

The editor provides syntax highlighting, autocomplete, bracket pairs, current-line feedback, line numbers, minimap, find/replace, line duplication/movement, formatter integration and diagnostics navigation. It remains a custom prototype editor rather than Monaco/CodeMirror, so full LSP-grade editing is still future work.

## Preview

Compile produces a Web target inserted into a sandboxed iframe. Studio receives route events and can send route/history commands back to the preview. Device presets change the preview frame, not the source target.

## Persistence

- source files: project filesystem
- save snapshots: `.swith/history`
- workbench sizes/editor preferences: browser localStorage
- extensions: `.swith/extensions`
