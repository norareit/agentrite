---
kind: feature
status: approved
timestamp: 2026-12-03T11:45:08Z
---

# 0128 Post-quantum TLS in the sandbox

## Log

- 2026-12-03T11:45:08Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `6772baf`, on the
  human's request to move the sandbox image to a Debian release whose curl and git use a post-quantum key exchange.
  Made it a feature rather than a task, since trixie lacks the JDK package of the example in `SANDBOX.md` and the
  move affects projects' own `sandbox/Dockerfile`. Checked in the built image that Node negotiates `X25519MLKEM768`
  and curl `X25519`, and in `node:26-trixie` that its OpenSSL is 3.5.9, that curl negotiates `X25519MLKEM768`, and
  which JDK packages it ships. Wrote `spec.md`. The status is `draft`
- 2026-12-03T12:04:10Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `9ff45aa`, revised
  requirement 4 on the human's decision that the example of `SANDBOX.md` installs JDK 25, the newer of the two JDKs
  trixie ships. The status stays `draft`
- 2026-12-03T12:01:25Z [human] approved the spec. The status is `approved`

## Amendments
