# Excalicanvas Studio 2.1 — UX & reliability update

## Scope
This release starts from the previous AI bugfix archive. Its original corrections remain in place. The update covers the AI panel, online and offline canvas pipeline, Home, auth, progress inspector and shared visual styling for all five workspace modules. It is not a complete rewrite of all modules.

## AI reliability
- Guard against parallel submissions in Home and Canvas AI; block history clearing during a run or unresolved preview.
- Cancellation controller for offline pipeline; cancellation control for direct AI requests as well as staged requests; checks before local canvas commits and before new documents are created from Home. Already completed remote tool operations cannot be undone by cancellation.
- Local/online preview by default for actual element changes. Do not open an empty element-diff preview; check revision, use watermark, count only accepted additions on approval.
- Disable automatic Ollama rescue by default in Canvas AI; opt in via Options. Home/module behavior is unchanged.
- Fix auto-start timer cleanup, repeated prompt submission guard, image read failure handling, input race and microphone start errors.
- Avoid falsely showing a ready Puter SDK after another provider responds; clear OpenRouter startup overlay after callback completion/error.
- Prevent cancelled module calls from returning successful generated results.

## UX
- Canvas AI: wider panel, larger readable conversation, separate options, accessible labels, explicit progress and error status, responsive layout, clearer composer.
- Five readable pipeline phases (analysis, plan, generation, verification, result) while retaining the sixteen technical stages and full inspector. Skipped stages are counted separately.
- Home: redesigned hero and composer, unified accent, improved header and sidebar; no fabricated percentage when progress is unavailable.
- Shared styling across Notes, Database, IDE, Keep and Projects; responsive viewport sizing, visible keyboard focus, reduced-motion handling, updated auth background.
- Inspector: wrapping tabs, dialog semantics, truthful clipboard status.

## Validation performed
- 312 TypeScript/TSX source files: syntax parser reports 0 errors. This is NOT a full typecheck.
- PHP syntax: all six API files and router.php passed `php -l`.
- 9 tests passed (5 original resilience/atomic-commit tests and 4 new progress-presentation tests).
- Full Node test run: 9 passed, 6 suite-load failures because `dompurify` / `zod` were unavailable. Offline `npm ci` failed due to missing registry cache. Full build/typecheck and browser visual testing were not performed. PHP runtime tests require the missing PDO SQLite driver. No provider API requests were made.

## Installation
Backup your existing deployment and database. Do not replace your existing `storage/` files. No old `dist/`, dependencies or private auth database are bundled.

```sh
npm ci
npm run typecheck
npm test
npm run build
```

PHP requires PDO SQLite. In local development use `php -S 127.0.0.1:8095 router.php` and `npm run dev` in separate terminals.

## Suggested acceptance checks
1. Run the full tests and build with the installed dependencies and appropriate Node version for Vite.
2. Test each configured model/provider using a small diagram; confirm generated preview and commit, then Undo.
3. Test cancellation before model response, during pipeline execution, and direct mode; verify there are no late canvas commits.
4. Change the canvas during a pending preview; acceptance must reject the stale result. Verify partial selection.
5. Test direct chat, offline generation, and empty canvas/refactor prompts.
6. Check auth, Home, all modules and Canvas AI in a browser at mobile and desktop viewport widths.

This release does not guarantee every bug is fixed or every AI provider works; actual integration/visual tests remain required.
