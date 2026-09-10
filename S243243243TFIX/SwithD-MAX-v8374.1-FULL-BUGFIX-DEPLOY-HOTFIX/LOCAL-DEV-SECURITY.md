# SearchPoint local dev security

- `install-searchpoint-autostart.cmd` installs a Windows logon task.
- `start-searchpoint-local.cmd` starts PHP on `127.0.0.1:44444` (or the next free port).
- `local-router.php` is the single local HTTP gate and blocks attempts to access `.env`, `.git`, common admin probes, traversal and obvious injection/shell probes.
- Repeated auth requests are rate-limited.
- Non-local suspicious sources are permanently banned by IP + user-agent fingerprint. Localhost is logged and blocked for the request instead of permanently banning `127.0.0.1`, which would lock the developer out of their own machine.

This server intentionally binds to loopback. Do not change it to `0.0.0.0` unless you add a real production firewall/reverse-proxy layer.
