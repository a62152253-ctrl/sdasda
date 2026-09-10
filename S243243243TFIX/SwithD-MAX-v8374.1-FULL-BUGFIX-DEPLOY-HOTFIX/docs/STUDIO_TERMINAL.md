> **Current version: Swith v3200.** Studio terminal v3200 is part of the full-screen workbench and shares the real CLI/control-plane command model; terminal output and error states received a UX/accessibility pass.

## v3200 current-state note

Studio terminal v3200 is part of the full-screen workbench and shares the real CLI/control-plane command model; terminal output and error states received a UX/accessibility pass.

# Integrated Swith Terminal — v6

The bottom Terminal is connected to the current project and editor buffer. It is not a static transcript.

## Project / analysis

```text
swith help
swith doctor
swith check
swith build
swith clean
swith format
swith stats
swith routes
swith models
swith symbols
swith graph
swith targets
swith optimize
swith security
swith test
swith files
swith version
```

## Language discovery

```text
swith commands
swith commands auth
swith commands database
swith categories
swith explain <command>
swith find <query>
```

## Code generation

```text
swith new page Billing
swith new component UserCard
swith new model Invoice
swith new server getInvoice
swith new worker Mailer
swith new queue Emails
swith new socket ChatSocket
swith new schedule NightlyBackup
swith new api UsersApi
swith new role Moderator
swith new service BillingService

swith generate saas
swith generate crud Invoice
swith generate chat
swith generate search
swith generate marketplace
swith generate upload
swith generate offline
swith generate security
swith generate team
swith generate support
swith generate booking
swith generate invoice
```

Generators return source to the Studio editor. Review it, then use Ctrl+S to persist.

## Extensions

```text
swith catalog
swith install switch
swith install 3d
swith install ai
swith extensions
swith extension 3d
swith disable 3d
swith enable 3d
swith uninstall 3d
```

Extensions hot-load on subsequent compiles without rebuilding Core.

## Terminal UX

- Enter: execute
- Up/Down: history
- Tab: command completion
- Ctrl+L: clear
- Ctrl+`: focus terminal
