> **Current version: Swith v3200.** Historical migration retained. v3200 can read the resulting project shape while current tooling should be validated with `swith doctor`, `swith check --strict` and the v3200 build.

## v3200 current-state note

Historical migration retained. v3200 can read the resulting project shape while current tooling should be validated with `swith doctor`, `swith check --strict` and the v3200 build.

# v4 upgrade summary

Swith v4 concentrates on making existing platform concepts materially more usable instead of inflating command counts.

## CLI

- source auto-detection,
- `doctor`,
- `init`,
- `clean`,
- `run/start` aliases,
- readable SWITH10xx startup errors,
- Windows portable wrappers,
- automatic port fallback,
- optional browser open.

## Studio

- real project file instead of hardcoded demo,
- real Save endpoint,
- integrated Swith Terminal,
- Command Center,
- extension catalog UI,
- install/remove/enable/disable without leaving Studio,
- live Problems/Output/Debug/DB/Network/Profiler panels,
- device-sized live preview,
- line numbers/cursor status,
- dirty state,
- editor/terminal autocomplete.

## Extensions

The v3 whole-platform Extension API remains compatible. v4 adds a complete Studio workflow around it. An installed extension can become visible immediately in autocomplete, IDE panels, debugger contributions, runtime capabilities and build targets.

## Compatibility

- existing `.swith` behavior preserved,
- `.nova` source still accepted,
- `nova` CLI alias preserved,
- `switch` added as a convenience CLI alias,
- extension core-namespace collisions remain blocked.
