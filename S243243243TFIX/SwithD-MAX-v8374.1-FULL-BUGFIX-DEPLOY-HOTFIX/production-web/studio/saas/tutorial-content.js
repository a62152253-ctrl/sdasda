import {registerStudioModule} from '../js/studio-registry.js';
registerStudioModule('saas/tutorial-content.js',{area:'saas',capabilities:['diagnostics','v3200-contract']});
export const LESSONS={
'language-basics':{title:'Language basics',subtitle:'Apps, blocks, values and the Swith execution model.',sections:[['The smallest useful Swith app','Swith is block-oriented. An app contains pages, data, functions and platform declarations.'],['Build a first page','Create a route, render content and connect an action without boilerplate.']],code:`app Storefront {\n  page / {\n    h1 "Build something real"\n    text "Swith connects code to the platform."\n    button "Open dashboard" -> /dashboard\n  }\n}`},
'pages-and-ui':{title:'Pages and UI',subtitle:'Routes, layouts, forms, state and interface commands.',sections:[['Route-driven UI','Pages use explicit routes and compile into the web target.'],['Reusable structure','Compose interface blocks and keep runtime actions close to the UI that triggers them.']],code:`page /projects {\n  state query = ""\n  input query placeholder "Search projects"\n  list projects filter query {\n    card project.name\n  }\n}`},
'data-models':{title:'Data models',subtitle:'Schemas, validation, repositories and NovaLite.',sections:[['Model your data','Define persistent entities with indexes and constraints.'],['Query safely','Use database commands through the runtime instead of string-building SQL.']],code:`database main {\n  model Project {\n    id id primary\n    slug text unique index\n    name text required\n    createdAt datetime default now\n  }\n}`},
'functions-and-types':{title:'Functions and types',subtitle:'Typed functions, inference, null safety and modules.',sections:[['Typed boundaries','Types are most useful at API, storage and module boundaries.'],['Diagnostics','The compiler reports spans and actionable diagnostics directly in Studio.']],code:`type BuildMode = "development" | "production"\n\nfn package(project: Project, mode: BuildMode) -> Result {\n  return dist.build(project, { mode })\n}`},
'runtime-api':{title:'Runtime API',subtitle:'Use real platform resources from Swith code.',sections:[['Runtime resources','Platform APIs are executable resources with lifecycle, status and history.'],['Observe execution','Runtime tracing and metrics are visible in Studio and monitoring views.']],code:`let monitor = platform.monitor.create("storefront", {\n  target: "http://localhost:8787",\n  interval: 60\n})\nplatform.monitor.health("storefront")`},
'terminal-workflows':{title:'Terminal workflows',subtitle:'Operate projects without leaving the IDE.',sections:[['One CLI, many subsystems','Project, database, Screens, DIST and language tooling share the same command model.'],['Discover commands','Use help, search and contextual completion instead of memorizing the catalog.']],code:`project open storefront\ndb migrate\nserver doctor\ncache clear\nlogs watch`},
'screens-and-dist':{title:'Screens and DIST',subtitle:'Inspect UI revisions and package a portable production artifact.',sections:[['Screens','Choose a screen, state, theme and viewport without running a permanent embedded browser runtime.'],['DIST','Build a provider-neutral dist/ with a manifest, checksums and server configuration examples.']],code:`screens open Dashboard --state empty --viewport desktop
dist build --mode production
dist inspect`},
'monitoring':{title:'Monitoring and operations',subtitle:'Health, logs, metrics, history and incident signals.',sections:[['Operational feedback','Monitor compiler, Semantic Kernel, runtime, database, Screens and DIST together.'],['Audit everything important','Privileged changes and build and project operations feed the workspace activity log.']],code:`monitor create storefront-uptime\nmonitor health storefront-uptime\nlogs filter --level error\naudit search build`}
};


export const PRODUCTION_DOCS = [
  {id:'start',group:'Getting Started',title:'Your first Swith app',summary:'Create, run, inspect and change a real project.',example:'app Demo { page "/" Home { view { heading "Hello Swith" } } }'},
  {id:'pages',group:'Language',title:'Pages & navigation',summary:'Routes, screen symbols, links and exact Screen Explorer navigation.',example:'page "/login" Login { view { heading "Sign in" } }'},
  {id:'ui',group:'UI',title:'UI & styling',summary:'Build views with local element styles and reusable visual patterns.',example:'button "Continue" primary -> switch Dashboard'},
  {id:'state',group:'Data',title:'State & models',summary:'Keep UI state and application data explicit in the Program Model.',example:'state email = ""'},
  {id:'workflow',group:'Workflow',title:'Actions & workflows',summary:'Connect user actions to navigation, data and services.'},
  {id:'auth',group:'Production',title:'Authentication',summary:'Registration, login, sessions, safe redirects, recovery and protected application flows.'},
  {id:'debug',group:'Debug',title:'Analyze, Explain & Fix',summary:'Use project-grounded diagnostics, exact targets and compiler-proven fixes.'},
  {id:'extensions',group:'Platform',title:'Extensions',summary:'Swith can resolve known bundled extensions automatically when code requires them.'},
  {id:'dist',group:'Ship',title:'Build & DIST',summary:'Create and verify a provider-neutral production artifact before deployment.'},
  {id:'deploy',group:'Ship',title:'Deploying',summary:'Swith builds artifacts; hosting is intentionally provider-neutral. Static public docs can be uploaded independently.'},
  {id:'troubleshooting',group:'Help',title:'Troubleshooting',summary:'Start from the diagnostic in your project; Guide and Explain stay grounded in the affected code.'}
];
