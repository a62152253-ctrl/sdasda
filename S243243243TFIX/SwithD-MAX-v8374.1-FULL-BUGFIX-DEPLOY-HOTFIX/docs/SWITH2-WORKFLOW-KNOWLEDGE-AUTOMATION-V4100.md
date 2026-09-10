# Swith 2.0 — Workflow + Knowledge Automation v4100

This checkpoint deepens the automatic project-intelligence layer while keeping the canonical Swith Program as the source of truth.

## Workflow intelligence

- semantic node specifications (inputs, outputs, required config)
- dead-end, ambiguous-branch, unknown-event, cycle and missing-target diagnostics
- Magic Connect plans based on project pages/auth/session/models
- recommended vs more-secure authentication handoff
- destructive-action safety and validate/authorize bridge suggestions
- auto layout
- deterministic dry-run control-flow simulation
- round-trip preservation of condition, retry and error target metadata

## Knowledge Graph

Public language entries now expose operation semantics, side-effect/idempotency hints, intents, richer Workflow/Visual mappings and common-problem relationships. Knowledge Search also ranks curated problem recipes, not only command labels.

## App Guide

Guide steps now have dependency states, evidence, surfaces, automatic-safe actions and revalidation after every applied action. Deterministic recipes can create core models/pages/auth/session workflows and safe route protection where prerequisites allow it.

## Swith Helper / Project Autopilot

The helper builds a prioritized action queue from real diagnostics and incomplete Guide goals. Actions are marked as safe automatic or review-required. The UI can apply individual safe actions or a bounded batch, with each action going through ProgramSyncEngine and compiler validation.

## Reactive intelligence

Existing Workflow and Knowledge surfaces are notified after Code/Workflow/Visual/Database program changes and recompute their state, so recommendations do not remain stale after an edit.
