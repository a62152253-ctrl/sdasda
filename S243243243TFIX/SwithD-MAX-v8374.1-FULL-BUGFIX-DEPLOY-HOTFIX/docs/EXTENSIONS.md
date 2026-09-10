> **Current version: Swith v3200.** First-party extension manifests are now v2.0.0 with explicit minimum Swith engine, publisher/license, permission model, hot-reload and health lifecycle contracts.

## v3200 current-state note

First-party extension manifests are now v2.0.0 with explicit minimum Swith engine, publisher/license, permission model, hot-reload and health lifecycle contracts.

# Swith Extensions API v1

Extensions are full Swith environment plugins. They are installed into the project and loaded at compiler/dev-server startup without rebuilding Swith Core.

```bash
swith install switch
swith install ai
swith install game
swith install mobile-pro
swith install 3d
swith install cloud
```

Project state:

```text
.swith/
  extensions/
    installed.json
    packages/
      3d/
        extension.json
        extension.cjs
```

An extension can register through the stable API:

- `language.command/block/type/docs`
- `ui.component/webRenderer/webBlockRenderer`
- `editor.panel/completion`
- `compiler.pass/optimizerPass`
- `runtime.capability`
- `novalite.driver`
- `mobile.api` / `desktop.api`
- `debugger.panel`
- `terminal.command`
- `build.target`

The core parser remains backwards compatible. Extensions add semantic vocabulary and compiler passes; they do not delete or redefine existing core commands. Registry name collisions are rejected.

## Extension manifest

```json
{
  "name": "3d",
  "version": "1.0.0",
  "apiVersion": 1,
  "main": "extension.cjs",
  "permissions": ["language", "editor", "compiler", "runtime", "ui", "build"]
}
```

## Minimal extension

```js
exports.activate = (api) => {
  api.language.block('scene', {category: '3d'})
  api.language.type('vector3')
  api.editor.panel({id:'scene', title:'3D Scene', view:'scene'})
  api.runtime.capability('3d.scenegraph')
}
```

## Compatibility rule

An extension may add names, types, components, panels, passes and targets. It cannot silently replace an existing registered extension name. Core syntax remains available whether the extension is enabled, disabled or removed.
