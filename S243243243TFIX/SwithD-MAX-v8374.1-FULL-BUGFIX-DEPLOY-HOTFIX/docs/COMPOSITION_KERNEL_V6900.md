# Swith v6900 — Composition Kernel Architecture

## Architectural rule

Swith core expressiveness must not depend on pre-generating a command for a use case. A developer should be able to create a resource, abstraction, workflow or service that the Swith authors never named beforehand.

The platform is therefore split into four layers:

1. **Language Kernel** — small grammar and semantic primitives: declarations, functions, bindings, calls, values, control flow, errors, async/effects and generic extensible forms.
2. **Capability Kernel** — eight deep capability families: `web`, `ui`, `data`, `backend`, `network`, `system`, `security`, `runtime`.
3. **Standard library / compatibility catalog** — named contracts, helpers, integrations and recipes. Large is fine here because this layer is discoverability, not expressiveness.
4. **User abstractions** — arbitrary resources, modules and APIs composed by the developer.

## Capability composition

A named catalog entry is still valid:

```swith
auth.credential.login({ email: email, password: password })
```

But it is no longer the only execution model. An arbitrary resource can be composed without adding a generated command:

```swith
backend.resource("orders").create({
  data: { customerId: customerId, total: total }
})

backend.resource("orders").search({
  where: { customerId: customerId }
})
```

The runtime maps operations to general primitives such as `entity.create`, `entity.read`, `entity.search`, `entity.update`, `entity.delete`, lifecycle, validation, event and network primitives. A real resource service can be bound later; local development can use the runtime-local store.

## Capability families

| Family | Example facets |
| --- | --- |
| `web` | document, navigation, history, storage, worker, media, canvas, accessibility, clipboard, files, caching |
| `ui` | node, component, layout, style, state, events, forms, validation, animation, data views |
| `data` | schema, model, relation, query, transaction, migration, index, stream, storage, cache, search |
| `backend` | resources, routes, middleware, services, controllers, jobs, workflows, workers, schedules, events |
| `network` | request/response, HTTP, sockets, streams, RPC, webhooks, integrations, serialization |
| `system` | files, environment, config, packages, processes, projects, workspaces, Git, builds, devices |
| `security` | principals, credentials, sessions, permissions, policy, validation, crypto, secrets, audit, rate limits |
| `runtime` | effects, tasks, events, queues, lifecycle, deployments, logs, traces, metrics, debug, tests, monitoring |

A facet is metadata/projection inside a family. Adding a facet does not inflate the core language.

## Program Model v2

The canonical model now contains normalized `entities`, `relations` and indexes in addition to legacy compatibility arrays.

Representative entity kinds include:

- application, package, feature
- page, component, UI node
- function, service function, service, middleware, route
- state, symbol, event, effect
- database, model, field, relation, query, resource
- workflow, job, worker, queue, schedule
- test, environment, deployment, infrastructure
- security boundary, permission

Representative relation kinds include:

- `contains`
- `depends-on`
- `calls`
- `queries`
- `references`
- `requires`
- `emits`
- `handles`
- `triggers`
- `routes-to`

## One Graph Engine, many projections

`src/program/graph.js` exposes projections over the same model:

- `program`
- `dependency`
- `api`
- `database`
- `runtime`
- `workflow`
- `infra`
- `security`

The Developer OS endpoint is:

```text
GET /__swith/v2/program/graph?projection=database
```

No projection owns a separate world model. A change to one source revision is therefore visible to every projection.

## Compatibility policy

The generated capability catalog and the 2,000 project-creation descriptors remain because they are useful as standard contracts, integrations, examples and starter recipes. They are not removed solely to make the count smaller.

The architectural change is that **Swith no longer needs them in order to be expressive**. New code should prefer general primitives and composition where a user-defined abstraction is sufficient.

## Primary quality metric

The primary architecture question is now:

> Can a developer build something useful that the Swith authors never explicitly added as a named domain or command?

v6900 adds an automated regression that creates and queries a completely arbitrary `spaceships` backend resource without a generated `backend.spaceships.*` catalog entry.
