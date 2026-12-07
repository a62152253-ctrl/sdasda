# Excalicanvas Studio 2.9 — Canvas Pro

Base: Excalicanvas Studio 2.8 Interactive Canvas. This release modifies the Canvas runtime and workspace AI contracts, not only styling. Canvas remains the sole user-facing editor. No standalone IDE, Notes, Keep, Database or Projects views are reintroduced. All 41 toolbar definitions are unchanged, with the five-pinned-tools layout and 16-stage pipeline retained.

## Canvas layout and interactions
- Expansion is planned atomically using rotated bounding boxes. Ordinary drawings, locked elements, groups and frame boundaries constrain expansion rather than being moved unexpectedly. Movable document/explanation rows reflow together. A rejected operation leaves the scene untouched and reports why.
- Collapse attempts to restore reflowed rows only if they have not been independently moved, resized, rotated or locked, and the original position remains free. Cloning clears stale reflow ledgers. Related explanations follow unlocked artifact anchors on movement. Bound connectors and text are resynchronized after a layout change.
- A document navigator lists only linked documents on the current board, searches by name/type/path, focuses the camera and expands/collapses eligible cards.
- Document interactions no longer intentionally fall through to Canvas shortcuts or paste handlers. Card controls become inert when another drawing tool is active. View mode and locked documents use an in-Canvas read-only peek rather than modifying geometry. Wheel delta units are normalized; Ctrl/Meta-wheel zooms over cards.
- Document and explanation overlays cull offscreen elements with overscan, keep text selectable and scrollable, and support both themes. A scoped, bounded request cache deduplicates reads and supports version invalidation and explicit refresh. Refresh preserves the last content while loading.

## Artifact presentation
- Database: searchable, sortable display, pagination, CSV export of displayed filtered values (formula-injection escaping), JSON copy. Updated-time values reflect the latest record timestamp. CSV/JSON are display exports, not a database backup.
- IDE: file-specific searchable line-numbered preview, pagination, full file download/copy. No automatic execution or assertion that generated code works.
- Notes: structured tables, headings, lists, task progress, toggles, quotations, callouts, Kanban, SWOT, pros/cons, ADR, KPI, timeline and supported embeds. Markdown export, including safe code fences. Unsupported blocks use a readable fallback. Mermaid is shown as source, not a rendered diagram.
- Keep and Projects retain existing inline content and attachments. New project cards use ordinary artifact geometry instead of a frame that could absorb other drawings. Explanation cards have scrollable body, copy and stale-version indication. Refresh updates all linked copies without discarding edited geometry; authored explanations survive changes until replaced.

## AI contracts and storage
- Selected/inspected Canvas artifacts now expose object ID, kind, file path and version to the AI context, so edits can target the actual saved object.
- Notes creation accepts structured block data/config and avoids injecting sample content. IDE creation starts with only the requested file. Project creation avoids fake milestones.
- Database creation accepts explicit typed schema and records; values are validated, mapped by column name/ID, and missing non-system cells remain empty. Unknown fields and mismatched types reject the operation rather than inventing data. Legacy simplified creation remains supported. Update operations validate record indices and targets. Explicit select options retain their display labels.
- All five internal modules remain AI-managed. User document reading, searching, copying and export are on Canvas. Hiding routes is not server-side authorization.

## Verification
- 24/24 new runtime regression tests: `tests/studio_29_canvas_pro.test.mjs`.
- `npm test`: 96 passing tests, 6 suite startup failures due to unavailable `zod`/`dompurify`. These suites did not execute; the full run is NOT green.
- Strict TypeScript check passed for pure artifact builders, request/cache/search/CSV/notes/layout utilities, movement, wheel and database engine (and their local imported dependencies).
- 324/324 TS/TSX source files parsed without syntax errors. Nine PHP files (including tests) lint clean. 41 toolbar definitions verified unchanged from 2.8.
- Full typecheck and Vite build blocked by missing npm packages; offline cache lacks packages, and registry DNS is unavailable in this environment. No live browser, real AI provider, PHP integration or visual performance test was performed. No claim that every bug is fixed or that the app is production-ready.

## Install / validate locally
Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, then test real AI and Canvas interactions in the browser. The previous database is not included; back up and retain your own data. This archive is source code, not a precompiled deployment. Complex rotations and frames may conservatively refuse expansion. Canvas export may differ from live interactive document overlays. Document changes remain separate from Canvas undo history.
