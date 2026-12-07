# Excalicanvas Studio 2.8 — Interactive Canvas Documents

Based on 2.7 Canvas Only. The five internal document modules remain hidden from Home/navigation; the user interacts with expanded read-only artifact cards on Canvas, with changes requested through AI. All existing canvas tool definitions and pipeline stages are preserved.

## Changes
- Expanded cards use light/dark theme tokens, clearer header/footer, focus indicators, refresh and retry controls. Rotation follows the center of the underlying canvas element.
- Database: accent-insensitive multiword search, 25 records per page, sticky table header, horizontal scrolling, copy displayed matching results as JSON (formatted cells, not a raw database backup).
- IDE: search original numbered code lines, 200 matching lines per page, copy full source of the linked file. Code remains inert text and is never executed.
- Notes: copy text, better headings/dividers, empty state and readable checklist rendering. Structured block data is still displayed as text where no dedicated preview exists.
- Keep: search titles, bodies, tags, URLs and checklist text; pinned items first, archived items excluded, copy snippets and safe HTTP(S) links.
- Projects: completed task count and progress bar, nested linked document previews (one level), empty attachment state.
- "Poproś AI o zmianę" selects the exact linked element and prepares a draft with object ID and file path. It requests updating rather than creating a duplicate and preserves any existing draft. No automatic AI request is sent.
- Artifact row reflow revisits collisions after displacement, accounts for stationary artifact rows, respects hidden/locked explanations and refuses an expansion that would cover a locked paired explanation.

## Verification
- 8 new regression checks passed (search, pagination, AI draft contract and layout); existing 8 inline tests also passed.
- Full available test command: 72 passing checks, 6 suite startup failures due to missing zod/dompurify.
- 319 TS/TSX files parsed with TypeScript without syntax diagnostics.
- `npm run build` blocked: Vite and other dependencies are not installed. No full semantic typecheck, browser, or live AI/API test. Source-contract tests do not validate actual browser interactions. Install dependencies and run `npm run typecheck`, `npm test`, `npm run build` before deployment.
- Reflow is limited to axis-aligned artifact rows, not arbitrary shapes, frames or every locked arrangement. Collapsing does not restore shifted rows. Documents remain read-only and navigation hiding is not an API permission boundary. Notes/Projects are not fully interactive editors.
