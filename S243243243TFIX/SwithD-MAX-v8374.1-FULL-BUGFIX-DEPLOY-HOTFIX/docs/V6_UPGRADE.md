> **Current version: Swith v3200.** Historical migration retained. v3200 is the current target; migrate environment profiles and verify auth/domain settings before production deployment.

## v3200 current-state note

Historical migration retained. v3200 is the current target; migrate environment profiles and verify auth/domain settings before production deployment.

# Swith v6 upgrade

v6 is primarily a **workbench + language intelligence** release.

## Studio

- frontend split into focused modules (`editor`, `preview`, `terminal`, `palette`, `tree`, `panels`, `marketplace`, `language`, `preferences`)
- resizable/persistent workbench layout
- content-aware project search
- local history browser/restore
- find/replace and diagnostics navigation
- functional preview history + route selection
- more previously decorative controls are wired to actions
- settings persist in browser storage

## Compiler / diagnostics

New semantic rule layer adds Swith-specific product diagnostics for routing, bindings, NovaLite schemas, server guards and secrets.

## Web Target

The Web target now has specialized renderers for a substantially wider group of Swith UI primitives. `/components` in the starter is a live UI Lab.

## Language

The language catalog grew from the v5 baseline to 1,742 entries / 120 categories. Growth is domain-oriented rather than generated filler. Catalog support and full target-runtime support are intentionally reported separately.

## Generators

Scaffolding now covers more architectural units and feature subsystems, including sockets, schedules, API blocks, roles, services, chat, search, upload, offline, security, teams, support, bookings and invoices.

## Compatibility

- `.swith` remains the primary extension.
- `.nova` stays accepted for compatibility.
- `nova` and `switch` remain aliases for the Swith CLI.
- old core commands are not redefined by extensions.
