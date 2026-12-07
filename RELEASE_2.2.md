# Excalicanvas Studio 2.2 — Tools & Interaction Update

Based on the 2.1 source archive. Existing 16-stage AI pipeline and 2.1 fixes retained.

## Canvas and editing
- Correct pointer ownership: cancellation/lost pointer capture no longer commits drawings; switching tools mid-gesture does not deliver the old pointer-up event to a new tool. Multitouch suppresses drawing until all pointers are released. Space-to-pan respects focused controls. Pinch gestures include midpoint movement.
- Idempotent tool activation; shape, frame and linear tools use final pointer coordinates. Connectors preserve snap to bound endpoints when Shift is held.
- Partial eraser clips strokes at the intersection with its circle, including sparse segments, endpoint trims, single-point strokes and rotated paths. The edit is staged until pointer-up, applies as one history operation and rejects changed scenes. Cancelling leaves the scene untouched. Non-stroke shapes, locked and hidden items are preserved. During the gesture the trail is visible; clipped geometry is committed on release.
- Undo/redo compares all serializable element fields, not just versions and a subset of properties. Delta storage is retained. Clipboard snapshots deep-copy element data. Cropping respects locked images.
- Fix copy/paste style shortcuts, route ordinary Ctrl/Cmd+V via browser clipboard event, preserve text editing in focused fields, catch SVG paste errors, prevent keyboard editing in view/zen mode and route Backspace to the active line/curve tool.

## Tool UX
- Search by name, tool ID, shortcut, group or hint with accent-insensitive Polish text and multiple search terms. Recently used tools (session only), result count, Enter selection, separate accessible expand controls, active tool hint and responsive palette layout.

## AI
- Dynamic selection reserves read tools and distributes tool budget across matching intent clusters; handles Polish stems and selection-specific editing tools. No new model/provider integration is claimed.
- JSON repair respects quoted strings, accepts common trailing commas and curly delimiter quotes, avoids nested array/object confusion and rejects unfinished leading reasoning as an executable response.

## Workspace
- Keep and IDE search support accent-insensitive multiword queries. IDE prevents overwriting an existing file when creating a file, rejects invalid relative paths, and generates valid component identifiers from unusual file names.

## Verification
- All 313 TypeScript/TSX source files passed syntax parsing with the installed TypeScript parser.
- All seven PHP files passed `php -l`.
- 14 new regression tests, all passed. Full `npm test`: 23 passed; six suites failed to load due to missing `dompurify` and `zod`.
- Full typecheck could not complete because package dependencies, including React and its type declarations, are not installed. No claim of a passing production build, live AI provider tests or browser-based E2E/visual tests. Existing backend runtime tests still need PDO SQLite.
- Changes are targeted improvements to shared interaction infrastructure and specific tools; not a full rewrite of each individual tool or every workspace module. No guarantee that all bugs are fixed.

## Installation
Back up your existing deployment and database. Do not overwrite your storage folder. Use a Node version supported by the locked Vite release, install the locked dependencies, then run:

```sh
npm ci
npm run typecheck
npm test
npm run build
```

PHP API requires PDO SQLite. Use the existing deployment instructions in RELEASE_2.1.md.
