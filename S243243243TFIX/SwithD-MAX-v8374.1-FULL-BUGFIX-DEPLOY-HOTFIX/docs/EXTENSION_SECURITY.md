> **Current version: Swith v3200.** v3200 strengthens extension lifecycle, manifest engine requirements, checksum/install behavior and explicit permissions; host validation remains the trust boundary.

## v3200 current-state note

v3200 strengthens extension lifecycle, manifest engine requirements, checksum/install behavior and explicit permissions; host validation remains the trust boundary.

# Extension security model

Swith extensions are executable developer tooling. Installing one grants the permissions declared in `extension.json`. v3 ships a local bundled catalog only; remote registry downloading/signatures are not pretended to exist yet.

Recommended next hardening layers:

1. signed registry packages,
2. content hashes / lockfile,
3. permission approval UI,
4. sandboxed editor webviews,
5. extension process isolation,
6. package provenance and revocation.
