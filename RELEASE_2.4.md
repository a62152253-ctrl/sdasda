# Excalicanvas Studio 2.4.0 — Workspace & Reliability Upgrade

Based on the 2.3 Compact Toolbar source. All 41 tools remain registered in the toolbar catalog and all source files from 2.3 are retained. The 16-stage AI pipeline is retained. No private database, API keys, installed dependencies or compiled build are included.

## Workspace and tools
- Compact toolbar: five configurable pins, with a new ordering editor and persisted recently used tools (up to six). Existing + library, search, presets and reset remain.
- Command palette: scope tabs for all actions, all 41 tools or canvas text; Polish diacritic-insensitive multiword search, tool hints, IDs and shortcuts; exact matches are ranked first; keyboard-selected result scrolls into view. Dialog keyboard events are isolated from canvas shortcuts.
- Minimap: corrected screen/world coordinate conversion at non-unit zoom, true element bounding boxes, pointer drag navigation, keyboard arrows, focus indication and corrected recentering.
- Fit-to-content excludes hidden/deleted elements and supports degenerate dimensions.

## Persistence and reliability
- Acknowledged cloud saves only mark the same edit revision saved. Edits arriving during a request remain dirty and retain their recovery draft. Concurrent explicit saves are suppressed. Local boards can autosave without network.
- Local storage quota and corrupt data are reported instead of pretending writes worked or overwriting malformed stored boards; Home pin/delete/rename errors surface in UI.
- Autosave serializes WAL, flush and clear operations; newer edits survive a prior draft being acknowledged. Pending full-snapshot WAL writes are coalesced. Failed saves remain dirty; memory-only fallback is not presented as durable storage in browser.
- WAL recovery now retains binary attachments and app state, compacts superseded full snapshots, and compares localStorage, IndexedDB and in-memory records for recency. A localStorage quota failure no longer blocks attempting IndexedDB WAL. IndexedDB aborts are handled.

## AI clients
- Gemini, Groq, OpenAI-compatible and Anthropic generation requests retain the timeout and cancellation listener through reading the response body. Plain-text HTTP error bodies are preserved where applicable.
- Ollama model discovery and completion body reads are included in the existing request timeout; retry path uses the response metadata and decoded body.
- These are transport/reliability fixes; no promise of provider availability, model quality or all 16 stages working on live APIs.

## Verification
- 13/13 new regression tests pass. Tests simulate local storage errors, WAL recovery, concurrent saves, minimap zoom, search and toolbar preferences, and mocked AI body timeouts/cancellation.
- Full `npm test` produced 40 passing tests; six test files could not load due to missing `zod` and `dompurify`. `npm ci --offline` failed because the package cache is incomplete. No full npm build, browser visual test, live provider test, or real IndexedDB browser integration test performed.
- All 316 TS/TSX files pass TypeScript transpilation syntax checks. Seven PHP files pass syntax lint. The selected pure TypeScript modules were checked separately with globally installed Node types (see verification in final handoff).
- This is not a full individual rewrite or end-to-end verification of all 41 tools. Existing feature implementations are preserved.

## Run locally

```sh
npm ci
npm run typecheck
npm test
npm run build
```

Back up existing databases and browser documents before replacing an installed version. Keep your existing private storage and credentials. If a browser already has corrupt board storage, export or back up its raw data before repairing it.
