> **Current version: Swith v3200.** v3200 production security includes mandatory auth profiles, CSRF on mutations, HttpOnly sessions, workspace ownership checks, request IDs, rate-limit configuration and hardened service/proxy templates.

## v3200 current-state note

v3200 production security includes mandatory auth profiles, CSRF on mutations, HttpOnly sessions, workspace ownership checks, request IDs, rate-limit configuration and hardened service/proxy templates.

# Security model — v3100

- Passwords: salted `scrypt`; no plaintext persistence.
- Sessions: random opaque token in HttpOnly cookie; only token hash stored in DB; revocation and expiry supported.
- CSRF: state-changing SaaS and control-plane requests require the session CSRF token once auth is enabled.
- Tenancy: project operations are scoped against active workspace membership to prevent cross-workspace IDOR.
- HTTP: CSP, `nosniff`, frame restrictions, referrer policy, permissions policy and COOP are set by the built-in server.
- API keys: one-time raw secret; hash + prefix persisted; scopes/revocation/expiry fields available.
- Audit: security-sensitive control-plane operations write audit records.
- Domain verification: DNS A/AAAA resolution and certificate handshake are real network checks.
- Production: `SWITH_REQUIRE_AUTH=1`; reverse proxy is expected to terminate TLS and preserve Host/forwarded headers.

The embedded server is a development/product runtime, not a replacement for network-layer WAF/DDoS protection, secret management, certificate issuance or provider IAM.
