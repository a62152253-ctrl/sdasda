# Project Creation Engine v6800

The Project Creation Engine is a control-plane service, not a template picker.

## Runtime path

`idea/template/domain/blank → compose → resolve features → validate → blueprint revision → source compile → transaction → project → Program Model → build → repository → initial commit → pipeline`

## Backend ownership

The frontend never decides whether a dependency is required. `POST /__swith/v2/project-engine/resolve-features` is the authoritative contract for feature dependencies, conflicts and Program Model impact. `POST /__swith/v2/project-engine/:id/create-lifecycle` is the authoritative publication transaction.

## Registries

- `project-domain-registry.js`: 2,000 architecture descriptors.
- `project-template-registry.js`: 50 complete app templates.
- `project-feature-catalog.js`: feature dependency graph and blueprint impacts.

The registries are indexed/searchable data sources. The UI loads only search windows rather than rendering thousands of entries at startup.

## Beginner Studio

Beginner mode adds a Template Library surface, but it does not create a different project type. A selected template is passed to the same Project Creation Engine and the resulting project can immediately be opened in Code, Workflow or Visual.
