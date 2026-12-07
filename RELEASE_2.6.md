# Excalicanvas Studio 2.6 — Connected Workspace

- Double click linked artifact opens real document in edit mode instead of editing canvas text.
- IDE card now has line numbers, preview size and missing file status. Keep and Notes show structured checklist entries and Keep link URLs. Project card shows milestone completion and attachment count.
- Structured Keep creation accepts checklist, note, link and snippet cards, tags, colors and pins; legacy string items remain supported. Invalid empty entries are discarded; non-HTTP(S) URLs not stored by this input parser. The same normalizer is used by Home AI and Canvas AI creation.
- Project export and Home project creation lay out paired cards for linked non-canvas documents with measured row heights. Existing underlying document links are preserved; canvas references remain in project metadata, not exported as artifact cards.
- After returning from a module, generated summaries refresh and authored explanations are preserved with a stale marker on changed document versions. Older explanations without metadata are conservatively treated as authored. Copying a pair remaps the explanation target to its new card; copying only the explanation removes the orphan target.
- AI creation no longer adds unrelated sample records or instructional note blocks. IDE card upsert matches active file when a path is not explicitly provided.

## Verification
8 new regression checks, 56 passing overall. Six test files cannot load missing zod/dompurify packages; full build/typecheck and visual/live AI verification not performed. Artifact and canvas saves remain separate; this is not transactional workspace undo. Existing 41-tool registry untouched. No private database or built dist included.
