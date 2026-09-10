# Swith 2.0 v5400 — Zero Mock / Conformance

This release hardens the executable capability layer and removes fake generic execution paths.

## Capability Conformance Gate

Every capability preflight now reports an environment-specific implementation class: `native`, `native-network`, `service-backed`, `persistent-control-plane`, `runtime-local`, `custom-bound`, `unbound`, or `unsupported`. `unbound` and `unsupported` operations are blockers, not successful executions.

Studio Capability Explorer exposes runtime support and production-readiness, and App Guide / Helper receive the same support information from the current project runtime.

## Zero fake platform execution

Generic `platform.resource(..., run/apply/retry/sync/test)` no longer records `lastResult: success`. Those actions require a real provider/resource adapter.

## Existing v5300 hardening retained

- real GitHub / Webhook / Sentry / Slack / Cloudflare / SMTP / OpenTelemetry / Custom API integration adapters,
- encrypted integration secrets and live verification,
- GitHub inbound webhook HMAC verification,
- last-good Live Preview with soft/hard update paths and runtime telemetry,
- persistent advanced Workflow operations and runtime semantics,
- Code ↔ Workflow ↔ Visual canonical Program Model synchronization.

## Regression gate

The release includes `capability-conformance-v5400.test.js` in addition to the existing integration, preview, Workflow, runtime, SaaS and compiler regression suites.
