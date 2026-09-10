import {registerModule} from '../core/module-registry.js';
registerModule(import.meta.url,{id:'language/starter-source.js',area:'language',role:'starter-source',version:'3200.0.0'});
export const STARTER_SOURCE=`app SwithCloud {
  meta {
    title "SwithCloud"
    description "Full-stack SaaS written in Swith: Web + Server + NovaLite + workers + mobile + desktop + infra"
    version "2000.0.0"
  }

  capacity users 5000000
  multiTenant strict
  consistency bounded
  idempotency required
  outbox transactional
  saga orchestrated
  multiRegion 2
  readReplicas 3
  connectionPool min 20 max 400
  shard strategy tenantId
  backpressure adaptive
  gracefulShutdown 10s
  readiness strict
  liveness strict
  observability full

  theme {
    accent #7657ff
    background #0b0f17
    surface #121824
    radius 16
  }

  state {
    name = ""
    email = ""
    password = ""
    projectName = ""
    workspaceName = ""
    search = ""
    authenticated = false
    dashboard = null
    workspace = null
  }

  database MainDB {
    engine novalite
    mode scalable

    model User {
      id uuid primary auto
      email email unique index
      password hash
      name string index
      role string default "member"
      active bool default true
      createdAt datetime default now
      lastLogin datetime
      index(role, createdAt)
    }

    model Workspace {
      id uuid primary auto
      ownerId uuid index
      name string index
      slug string unique index
      plan string default "free"
      seats int default 5
      createdAt datetime default now
      updatedAt datetime default now
      index(ownerId, createdAt)
    }

    model WorkspaceMember {
      id uuid primary auto
      workspaceId uuid index
      userId uuid index
      role string default "member"
      createdAt datetime default now
      index(workspaceId, userId)
    }

    model Project {
      id uuid primary auto
      ownerId uuid index
      workspaceId uuid index
      name string index
      status string default "active"
      target string default "web"
      createdAt datetime default now
      updatedAt datetime default now
      index(ownerId, status, updatedAt)
      index(workspaceId, status)
    }

    model Notification {
      id uuid primary auto
      userId uuid index
      title string
      body string
      unread bool default true
      createdAt datetime default now
      index(userId, unread, createdAt)
    }

    model AuditEvent {
      id uuid primary auto
      actorId uuid index
      action string index
      resource string
      resourceId uuid
      risk int default 0
      createdAt datetime default now
      index(actorId, createdAt)
      index(action, createdAt)
    }

    model ApiKey {
      id uuid primary auto
      ownerId uuid index
      name string
      tokenHash hash
      prefix string index
      active bool default true
      lastUsedAt datetime
      createdAt datetime default now
      index(ownerId, active)
    }

    model Subscription {
      id uuid primary auto
      workspaceId uuid unique index
      plan string default "free"
      status string default "active"
      seats int default 5
      renewAt datetime
      createdAt datetime default now
      updatedAt datetime default now
    }

    model JobRecord {
      id uuid primary auto
      type string index
      status string index
      attempts int default 0
      payload json
      createdAt datetime default now
      updatedAt datetime default now
      index(status, createdAt)
    }
  }

  auth UserAuth {
    provider database
    login email + password
    register email + password
    sessions 30d
    refresh true
    rotate true
    mfa optional
    passkey optional
  }

  role Admin {
    allow *
  }

  role Member {
    allow projects.read
    allow projects.create
    allow projects.edit
    allow notifications.read
    allow workspace.read
    allow workspace.edit
  }

  server function getDashboard() {
    require auth
    projects = await MainDB.Project
      .where(ownerId == auth.user.id)
      .sort(updatedAt desc)
      .take(50)

    notifications = await MainDB.Notification
      .where(userId == auth.user.id)
      .sort(createdAt desc)
      .take(10)

    projectCount = await MainDB.Project
      .where(ownerId == auth.user.id)
      .count()

    notificationCount = await MainDB.Notification
      .where(userId == auth.user.id)
      .where(unread == true)
      .count()

    return {
      projects: projects
      notifications: notifications
      projectCount: projectCount
      notificationCount: notificationCount
      user: auth.user
    }
  }

  server function createProject(name: string) {
    require auth
    idempotent required
    validate name

    workspace = await MainDB.Workspace.findOne({
      ownerId: auth.user.id
    })

    project = await MainDB.Project.add({
      ownerId: auth.user.id
      workspaceId: workspace.id
      name: name
      status: "active"
      target: "web"
      createdAt: now
      updatedAt: now
    })

    MainDB.AuditEvent.add({
      actorId: auth.user.id
      action: "project.created"
      resource: "Project"
      resourceId: project.id
      risk: 0
      createdAt: now
    })

    return project
  }

  server function archiveProject(projectId: uuid) {
    require auth
    idempotent required

    project = await MainDB.Project.findById(projectId)
    if project {
      return MainDB.Project.update(project.id, {
        status: "archived"
        updatedAt: now
      })
    }
    return null
  }

  server function getNotifications() {
    require auth
    return MainDB.Notification
      .where(userId == auth.user.id)
      .sort(createdAt desc)
      .take(50)
  }

  server function markNotificationRead(notificationId: uuid) {
    require auth
    idempotent required
    notification = await MainDB.Notification.findById(notificationId)
    if notification {
      return MainDB.Notification.update(notification.id, {
        unread: false
      })
    }
    return null
  }

  server function getWorkspace() {
    require auth
    return MainDB.Workspace.findOne({
      ownerId: auth.user.id
    })
  }

  server function updateWorkspace(name: string) {
    require auth
    idempotent required
    validate name

    workspace = await MainDB.Workspace.findOne({
      ownerId: auth.user.id
    })

    if workspace {
      updated = await MainDB.Workspace.update(workspace.id, {
        name: name
        updatedAt: now
      })
      MainDB.AuditEvent.add({
        actorId: auth.user.id
        action: "workspace.updated"
        resource: "Workspace"
        resourceId: workspace.id
        risk: 0
        createdAt: now
      })
      return updated
    }

    return MainDB.Workspace.add({
      ownerId: auth.user.id
      name: name
      slug: "workspace"
      plan: "free"
      seats: 5
      createdAt: now
      updatedAt: now
    })
  }

  server function getAuditTrail() {
    require role Admin
    return MainDB.AuditEvent
      .sort(createdAt desc)
      .take(100)
  }

  cache DashboardCache(userId) for 30s {
    return MainDB.Project
      .where(ownerId == userId)
      .sort(updatedAt desc)
      .take(50)
  }

  queue BackgroundJobs {
    retries 5
    deadLetter BackgroundJobsDLQ
    backoff exponential
  }

  worker EmailWorker {
    concurrency 20
    backpressure adaptive
    job sendWelcomeEmail(userId) {
      log.info("welcome-email", userId)
    }
  }

  worker AuditWorker {
    concurrency 10
    job compactAudit() {
      log.info("audit-compaction")
    }
  }

  schedule every 15m {
    log.info("runtime-heartbeat")
  }

  schedule daily at "03:00" {
    MainDB.backup()
  }

  socket WorkspaceRealtime {
    auth required
    on connect {
      log.info("socket.connected")
    }
    on "project:update" {
      log.info("project.update")
    }
  }

  page "/login" Login {
    view {
      split auth-layout {
        hero {
          badge "SWITH UNIVERSAL v3000" accent
          heading "One language. One project. Real runtime." level 1
          text "Frontend, backend, NovaLite, auth, RPC, workers, mobile, desktop and infra are built from the same Swith source."
          alert "This login talks to the real Swith runtime." success
          keyValue "Database" "NovaLite / SQLite dev"
          keyValue "Server" "Swith RPC"
          keyValue "Scale target" "5,000,000 users"
        }

        card auth-card {
          caption "AUTHENTICATION"
          heading "Sign in" level 2
          input "Email" bind email placeholder "you@company.com"
          passwordInput "Password" bind password placeholder "Your password"
          button "Sign in" primary -> auth.login Dashboard
          button "Create account" ghost -> switch Register
          caption "Real password hashing · bearer session · rate-safe runtime"
        }
      }
    }
  }

  page "/register" Register {
    view {
      split auth-layout {
        hero {
          badge "CREATE WORKSPACE" accent
          heading "Your first user creates a real NovaLite workspace." level 1
          text "Registration persists User + Workspace + welcome Notification + AuditEvent."
        }
        card auth-card {
          heading "Create account" level 2
          input "Full name" bind name placeholder "Your name"
          input "Email" bind email placeholder "you@company.com"
          passwordInput "Password" bind password placeholder "Strong password"
          button "Create account" primary -> auth.register Dashboard
          button "Back to login" ghost -> switch Login
        }
      }
    }
  }

  page "/dashboard" Dashboard {
    view {
      layout app-shell {
        sidebar {
          brand "SWITHCLOUD"
          caption "WORKSPACE"
          link "Overview" active -> switch Dashboard
          link "Projects" -> switch Projects
          link "Notifications" -> switch Notifications
          link "Settings" -> switch Settings
          spacer 18
          caption "SYSTEM"
          link "Runtime" -> switch Runtime
          link "Admin audit" -> switch Admin
          link "Sign out" danger -> auth.logout Login
        }

        main {
          rpcLoad "getDashboard" into dashboard
          breadcrumb "Workspace/Overview"
          topbar {
            column gap 3 {
              caption "LIVE NOVALITE DATA"
              heading "SaaS overview" level 1
              text "Signed in as {{user.email}}"
            }
            row gap 8 {
              input "Project name" bind projectName placeholder "New project name"
              button "Create project" primary -> rpc createProject projectName
            }
          }

          grid cols 4 gap 14 {
            metric "Projects" "{{dashboard.projectCount}}" trend "live RPC"
            metric "Unread notifications" "{{dashboard.notificationCount}}" trend "live RPC"
            metric "Capacity target" "5M" trend "massive tier"
            metric "Database" "SQLite" trend "dev adapter"
          }

          grid cols 2 gap 14 {
            card {
              caption "RUNTIME"
              heading "Real execution path" level 3
              keyValue "Auth" "Bearer session"
              keyValue "RPC" "Swith server functions"
              keyValue "DB" "NovaLite repositories"
              keyValue "Storage" "SQLite WAL"
              alert "Open Studio Network/DB/Profiler to inspect live data." success
            }
            card {
              caption "PRODUCTION PLAN"
              heading "5M user architecture" level 3
              progress "API scale envelope" 82
              progress "Worker scale envelope" 74
              keyValue "Read replicas" "3"
              keyValue "Regions" "2"
              keyValue "Production DB" "provider adapter"
            }
          }

          rpcTable "getDashboard" "Recent projects" field projects columns "name,status,target,updatedAt"
        }
      }
    }
  }

  page "/projects" Projects {
    view {
      layout app-shell {
        sidebar {
          brand "SWITHCLOUD"
          link "Overview" -> switch Dashboard
          link "Projects" active -> switch Projects
          link "Notifications" -> switch Notifications
          link "Settings" -> switch Settings
          link "Sign out" danger -> auth.logout Login
        }
        main {
          rpcLoad "getDashboard" into dashboard
          topbar {
            column gap 2 {
              caption "PROJECTS"
              heading "Projects from NovaLite" level 1
            }
            row gap 8 {
              input "Name" bind projectName placeholder "Project name"
              button "Create" primary -> rpc createProject projectName
            }
          }
          rpcTable "getDashboard" "All projects" field projects columns "id,name,status,target,createdAt,updatedAt"
        }
      }
    }
  }

  page "/notifications" Notifications {
    view {
      layout app-shell {
        sidebar {
          brand "SWITHCLOUD"
          link "Overview" -> switch Dashboard
          link "Projects" -> switch Projects
          link "Notifications" active -> switch Notifications
          link "Settings" -> switch Settings
          link "Sign out" danger -> auth.logout Login
        }
        main {
          topbar {
            column gap 2 {
              caption "INBOX"
              heading "Notifications" level 1
            }
          }
          rpcTable "getNotifications" "Notification inbox" columns "title,body,unread,createdAt"
        }
      }
    }
  }

  page "/settings" Settings {
    view {
      layout app-shell {
        sidebar {
          brand "SWITHCLOUD"
          link "Overview" -> switch Dashboard
          link "Projects" -> switch Projects
          link "Notifications" -> switch Notifications
          link "Settings" active -> switch Settings
          link "Sign out" danger -> auth.logout Login
        }
        main {
          rpcLoad "getWorkspace" into workspace
          topbar {
            column gap 2 {
              caption "WORKSPACE"
              heading "Settings" level 1
              text "Current workspace: {{workspace.name}}"
            }
          }
          card {
            input "Workspace name" bind workspaceName placeholder "New workspace name"
            button "Save workspace" primary -> rpc updateWorkspace workspaceName
            alert "Save executes server function → NovaLite UPDATE → AuditEvent." success
          }
        }
      }
    }
  }

  page "/runtime" Runtime {
    view {
      layout app-shell {
        sidebar {
          brand "SWITHCLOUD"
          link "Overview" -> switch Dashboard
          link "Runtime" active -> switch Runtime
          link "Sign out" danger -> auth.logout Login
        }
        main {
          heading "Runtime architecture" level 1
          grid cols 3 gap 14 {
            card {
              heading "Web" level 3
              text "Reactive Swith Web target with real auth/RPC client."
            }
            card {
              heading "Server" level 3
              text "Generated Node runtime with embedded NovaLite and optional provider adapter."
            }
            card {
              heading "Database" level 3
              text "SQLite dev/embedded. Distributed SQL/Postgres-compatible adapter for production scale."
            }
          }
          callout "Capacity is not a promise" "5M users requires provider-specific infra and load tests. Swith generates the architecture contract, not magic hardware."
        }
      }
    }
  }

  test "basic arithmetic executes" {
    let value = 2 + 2
    expect value == 4
  }

  test "boolean expectation executes" {
    expect true
  }

  web {
    pwa true
    ssr true
  }

  mobile {
    android true
    ios true
    offline sync
    notifications true
    biometric optional
  }

  desktop {
    windows true
    linux true
    mac true
  }

  infra {
    container true
    health true
    metrics true
  }
}
`;
