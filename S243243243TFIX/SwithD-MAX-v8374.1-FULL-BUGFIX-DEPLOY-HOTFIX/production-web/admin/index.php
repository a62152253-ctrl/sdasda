<?php
declare(strict_types=1);
require dirname(__DIR__) . '/_swith_bootstrap.php';
swith_session_start();
$user = swith_user();
if (!$user) { header('Location: /adminlogin.html?next=%2Fadmin', true, 302); exit; }
$workspace = swith_workspace((int)$user['id']);
$roleQuery = swith_db()->prepare('SELECT role FROM team_members WHERE workspace_id=? AND user_id=?');
$roleQuery->execute([(int)$workspace['id'], (int)$user['id']]);
$role = (string)$roleQuery->fetchColumn();
if (!in_array($role, ['owner', 'admin'], true)) { http_response_code(403); ?><!doctype html><html lang="en"><head><meta charset="utf-8"><title>Admin access required</title><link rel="stylesheet" href="/admin/admin.css"></head><body class="admin-denied"><main><p class="eyebrow">SWITH ADMIN</p><h1>Admin access required</h1><p>Your account does not have permission to view this workspace.</p><a class="button primary" href="/app">Return to workspace</a></main></body></html><?php exit; }
$csrf = swith_csrf();
?><!doctype html>
<html lang="en" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="csrf-token" content="<?= htmlspecialchars($csrf, ENT_QUOTES, 'UTF-8') ?>">
  <meta name="user-name" content="<?= htmlspecialchars((string)$user['name'], ENT_QUOTES, 'UTF-8') ?>">
  <title>Swith Admin</title>
  <link rel="stylesheet" href="/platform.css">
  <link rel="stylesheet" href="/css/v8100-product.css">
  <link rel="stylesheet" href="/admin/admin.css">
</head>
<body class="admin-app">
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <a class="admin-brand" href="/app"><span class="admin-brand-mark">S</span><span><b>SWITH</b><small>ADMIN CONSOLE</small></span></a>
      <nav class="admin-nav" aria-label="Admin navigation">
        <button class="active" data-section="overview">Overview</button>
        <button data-section="users">Users</button>
        <button data-section="workspaces">Workspace</button>
        <button data-section="projects">Projects</button>
        <button data-section="deployments">Deployments</button>
        <button data-section="environments">Environments</button>
        <button data-section="jobs">Jobs</button>
        <button data-section="subscriptions">Subscriptions</button>
        <button data-section="api-keys">API keys</button>
        <button data-section="notifications">Notifications</button>
        <button data-section="audit">Audit log</button>
        <button data-section="system">System</button>
      </nav>
      <div class="admin-sidebar-foot"><span class="status-dot"></span><span><?= htmlspecialchars((string)$user['email'], ENT_QUOTES, 'UTF-8') ?></span><a href="/app">Exit admin</a></div>
    </aside>
    <main class="admin-main">
      <header class="admin-topbar"><div><p class="eyebrow">WORKSPACE CONTROL</p><h1 id="pageTitle">Overview</h1></div><div class="admin-top-actions"><button class="button secondary" id="refreshButton" type="button">Refresh</button><button class="button ghost" id="themeButton" type="button" aria-label="Toggle theme">Theme</button></div></header>
      <div id="notice" class="admin-notice" role="status" aria-live="polite" hidden></div>
      <section id="adminContent" class="admin-content" aria-live="polite"></section>
    </main>
  </div>
  <script type="module" src="/admin/admin.js"></script>
</body>
</html>
