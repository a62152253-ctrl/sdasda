# Developer Platform v6600

v6600 does not add a second platform beside Studio. It hardens the same lifecycle:

`Repository → Branch → Code ↔ Workflow ↔ Visual → Commit → Semantic Diff → Change Request → Review → Pipeline → Preview/Deploy → Release`.

## Review model

Review decisions are event history, but merge readiness is calculated from the latest non-comment decision for each reviewer. This makes review history immutable while allowing a reviewer to replace `changes_requested` with a later `approved` decision.

## Merge evidence

A merge commit stores a new semantic diff generated against the target branch head. It does not reuse the source commit's semantic diff because that diff may describe a different parent and therefore a different application impact.

## Pipeline evidence

The compatibility job contract remains:

- Build
- Security
- Tests
- Package

v6600 additionally records validation evidence for:

- Program Model
- Workflow graph integrity
- Visual component identity integrity
- Data model identity integrity

This keeps existing integrations stable while exposing deeper Swith-specific validation in the Repository Hub.
