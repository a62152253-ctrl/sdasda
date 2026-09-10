# Swith Developer Platform v6500 — implementation map

## Boundary rule

Swith Platform manages developer work across repositories. Repository Hub manages one repository lifecycle. Studio builds the application. They are separate surfaces backed by the same project/repository/program state.

## Core loop

```text
Project → Repository → Branch → Code / Workflow / Visual → Commit
→ Semantic Diff → Change Request → Review → Pipeline
→ Preview / Deploy → Release → Monitor / Rollback
```

## Route ownership

| Surface | Responsibility |
| --- | --- |
| `/app` | Developer Home and next work |
| `/repositories` | repository index |
| `/repository/:slug` | repository lifecycle hub |
| `/projects` | workspace project management |
| `/issues` | workspace issue queue |
| `/change-requests` | workspace review queue |
| `/pipelines` | workspace pipeline history |
| `/deployments` | cross-project operations/deployments |
| `/packages` | native Swith package records |
| `/organizations` | people/team/ownership context |
| `/search` | semantic project/lifecycle search |
| `/profile` | developer identity |
| `/ide` | Studio builder |

## Repository Hub tabs

`Overview · Code · Issues · Change Requests · Pipelines · Projects · Deployments · Security · Insights · Releases · Packages · Docs · Activity · Settings`

## Truthfulness contract

No platform card creates its own mock lifecycle. It reads the existing SQLite control plane and ProgramSyncEngine. Mutations continue to use the existing repository/deploy APIs, CSRF/access controls and Operation Ledger where those operations already require it.

## Preserved engine contracts

- Last-good Preview is not replaced by a failed current compile.
- Temporary wildcard deployment becomes LIVE only after route/runtime identity verification.
- Branch checkout restores Swith project snapshot state.
- protected-branch / CR / approval / pipeline gates remain service-level rules.
- semantic commits version Code + Program Model representations.
- Exact Target / revision-safe synchronization stay part of Studio intelligence.
