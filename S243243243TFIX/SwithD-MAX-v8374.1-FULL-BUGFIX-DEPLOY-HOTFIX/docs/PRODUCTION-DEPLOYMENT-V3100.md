> **Current version: Swith v3200.** v3200 production profiles require auth, support configurable wildcard root domains, and ship hardened Nginx/Apache/systemd templates with explicit proxy/trust boundaries.

## v3200 current-state note

v3200 production profiles require auth, support configurable wildcard root domains, and ship hardened Nginx/Apache/systemd templates with explicit proxy/trust boundaries.

# Production deployment — v3100

1. Copy `config/environments/production.env` to a protected server location and adjust paths/domain.
2. Run `npm test`, `node src/cli/main.js doctor`, `node src/cli/main.js check`, then `node src/cli/main.js build --out dist`.
3. Point the wildcard DNS record `*.searchpoint.pl` (and apex if desired) to the server/load balancer. DNS creation is external to Swith unless provider credentials/integration are supplied.
4. Install the Nginx or Apache reverse-proxy template from `infra/`. TLS should be provisioned by your ACME/certificate manager; `domain check` performs real DNS resolution and a real TLS handshake instead of assuming success.
5. Install `infra/systemd/swith.service` or run the equivalent container/process manager. Keep control/runtime SQLite and backups on persistent writable storage.
6. Keep `SWITH_REQUIRE_AUTH=1` in staging/production. Do not expose a production control plane with bootstrap/local anonymous mode.
7. Use `swith server doctor`, `swith domain check`, deployment history, service status and audit log during release verification.

## Wildcard project mapping

`domain attach shop searchpoint.pl` maps a project to `https://shop.searchpoint.pl` and records the production base URL. Generated Apache/Nginx/.htaccess files use `SWITH_ROOT_DOMAIN`; changing the root domain does not require editing application source.
