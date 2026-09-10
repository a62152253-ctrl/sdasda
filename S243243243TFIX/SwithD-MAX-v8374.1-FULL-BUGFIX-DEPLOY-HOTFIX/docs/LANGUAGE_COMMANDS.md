> **Current version: Swith v3200.** The command catalog is indexed and validated at startup; search uses fuzzy/context scoring rather than loading the full catalog on every compile.

## v3200 current-state note

The command catalog is indexed and validated at startup; search uses fuzzy/context scoring rather than loading the full catalog on every compile.

# Swith language catalog v6

The built-in Studio catalog contains **1,742 entries, 1,707 unique labels and 120 categories**. It powers autocomplete, the Language panel, Command Center and `swith commands`.

Search from Studio or CLI:

```text
swith commands auth
swith commands database
swith commands mobile
swith commands websocket
swith commands migration
swith explain router.navigate
swith find circuit breaker
swith categories
```

Representative domains include:

```text
project / modules / types
UI layout / display / forms / accessibility
state / components / styling / responsive / animation
router / navigation / browser
NovaLite / schema / model / migration / index / transactions
server / HTTP / middleware / validation
auth / roles / permissions / security / audit / secrets
workers / queues / schedules / concurrency
realtime / sockets / SSE / events / offline / sync
files / uploads / streams / media / documents / archives
search / analytics / feature flags / i18n
crypto / cache / retry / circuit breakers / locks
mobile / desktop / web
profiling / debugger / testing / tooling
packages / extensions / containers / cloud / deployment / source control
```

Example:

```swith
state count = 0
computed total = price * amount

page "/dashboard" Dashboard {
  view {
    grid cols 3 gap 16 {
      metric "Users" "5,000"
      dataGrid "Recent users"
      notificationCenter "Build completed"
    }
  }
}

database MainDB {
  model User {
    id uuid primary auto
    email email unique index
    password hash
  }
}

server function getUser(id: uuid) {
  require auth
  return MainDB.User.findById(id)
}
```

A catalog entry is not automatically a claim of a dedicated production provider implementation. Swith distinguishes catalog/parser/IR support from specialized targets and real production adapters.
