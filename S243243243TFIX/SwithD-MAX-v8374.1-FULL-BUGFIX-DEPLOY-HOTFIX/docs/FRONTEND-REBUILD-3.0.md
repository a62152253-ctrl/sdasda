# Swith — Frontend Rebuild 3.0

This release keeps the v5600 engines and replaces the exposure model of the frontend.

## Core rule

Swith remains a large developer platform. The frontend no longer presents the platform as a flat collection of tools. It foregrounds the tools required by the current task and keeps the rest reachable through Studio modes, the tool rail, Command Center, App Guide, Context Intelligence and deep links.

## Baseline audit

The v5600 backend/runtime/program layers were healthy before the frontend rebuild: the complete test suite passed 50/50. The main problem was product exposure, not missing architecture.

### Kept

- Swith Program Model / revision-safe synchronization
- Code editor and exact-target code intelligence
- Workflow runtime/editor and Visual surface
- NovaLite and Data surface
- Runtime, last-good Preview, Debugger, Profiler and Terminal
- Capability system and readiness/conformance
- Team/collaboration surface
- real deployment/test-deployment lifecycle
- Knowledge, App Guide, Helper and deterministic fixes

### Rebuilt / refactored in frontend

- Studio navigation hierarchy
- tool exposure and default layout
- right-side context presentation
- operations disclosure
- workspace SaaS chrome
- global visual hierarchy
- automatic attention routing

## New Studio hierarchy

Top-level Studio now exposes exactly:

- Build
- Data
- Run
- Debug
- Ship
- Collaborate

Build is the primary mode and shows the synchronized triad:

- Code
- Workflow
- Visual

The Tool Rail is compact and no longer acts as a second SaaS sidebar. Rare tools remain available through Command Center and contextual surfaces.

## Attention Router

`studio/js/adaptive-ui.js` is a frontend-only routing layer. It does not replace platform logic. It consumes real UI/runtime signals and changes what is foregrounded.

Current routing includes:

- compiler errors → Debug + Problems + Context Intelligence
- runtime/studio failures → Debug + Terminal + Runtime Context
- exact-target double click → Context Intelligence for the frozen target
- Preview doctor/log requests → Debug-related tools
- database/model/query/migration edit context → non-blocking Data suggestion
- deploy/domain/environment/release edit context → Ship suggestion
- test/debug context → Debug suggestion
- layout/component/style context → Visual suggestion
- branch/event/retry/flow context → Workflow suggestion

The edit-intent hints never silently change the current source surface. They reveal the relevant next tool and preserve user focus.

## Bottom tools

The Terminal is no longer open by default. Bottom tools have a zero-clutter state (`--bottom-h: 0px`) and appear when requested or when a real signal requires them.

- compile/type problems foreground Problems
- runtime execution failures foreground Terminal
- user shortcuts and Command Center can always explicitly open the required panel

## One Context Panel

The old floating Intelligence Dock has been moved into the same right dock as Preview / Runtime Inspector / Outline / Extension context. It is now a context of one panel, not another assistant layered over the IDE.

## Run / Debug / Ship

These top-level modes reuse the existing Ops engine. The UI classifies its cards and progressively discloses the relevant subset:

- Run → project health + temporary runtime deployment
- Debug → tests + debugger + profiler
- Ship → health gate + production deployment

No execution code was duplicated.

## Workspace shell

The SaaS shell has been visually rebuilt around Home + Projects + Search/Command Center. Deploy, Monitoring, Domains, Knowledge and other advanced routes remain real and reachable but are no longer permanent top-navigation noise.

Project pages keep the important primary tabs visible and hide operational detail from the default tab strip while preserving the original routes and controller logic.

## Regression contract

A new test suite `frontend-complexity-v5700.test.js` validates the exposure model in addition to the existing engine tests.

Post-rebuild result: 51/51 tests pass.
