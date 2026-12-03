---
kind: feature
status: implemented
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
- 2026-12-03T11:51:14Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `9ff45aa`, revised
  requirement 4 on the human's decision that the example of `SANDBOX.md` installs JDK 25, the newer of the two JDKs
  trixie ships. The status stays `draft`
- 2026-12-03T12:01:25Z [human] approved the spec. The status is `approved`
- 2026-12-03T12:23:41Z [Claude Code, anthropic/claude-opus-5-5] as the planner, at `49c7635`, stopped before
  writing the plan, because requirement 2 does not fit the tree. Its context and requirement 2 have git use the
  system's OpenSSL, but Debian's git reaches HTTPS through `git-remote-https`, which links `libcurl-gnutls` and so
  GnuTLS, as `ldd` shows in the bookworm image, and Debian's git depends on `libcurl3-gnutls`. Moving to trixie
  therefore changes git's key exchange only if trixie's GnuTLS negotiates `X25519MLKEM768` by default, which the
  specifier's checks did not cover and which could not be checked here, with no Docker and no route to Debian's
  archive. The spec goes back to the specifier: to check in `node:26-trixie` what git over HTTPS negotiates with a
  server that offers the hybrid exchange, and to revise requirement 2, its context and "What it defends against" to
  what holds. Also for the specifier: requirement 1 builds the image with `PLAYWRIGHT_VERSION`, and
  `npx playwright install-deps chromium` resolves packages by the image's Debian release, so a project on a
  Playwright release that predates Debian 13 support may fail to build. The spec does not say whether that is a
  limitation like the one for a project's own `sandbox/Dockerfile`. No `plan.md` is written. The status stays
  `approved`
- 2026-12-03T13:05:43Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, at `872011a`, revised the spec on
  the planner's two points and the human's decisions on them. Checked in `node:26-trixie` that git's
  `git-remote-https` links `libcurl-gnutls`, and that trixie's GnuTLS 3.8.9 negotiates the classical `X25519` with a
  server that offers `X25519MLKEM768`. Narrowed requirement 2, the context and "What it defends against" to curl,
  and recorded git's HTTPS as a decision and a non-goal. Recorded as a decision that a project on a Playwright release
  older than its Debian 13 support may fail to build the image. Corrected the timestamp of the specifier's entry of
  the revision of requirement 4, which was written by hand later than the approval it preceded. The status stays
  `approved`
- 2026-12-03T13:09:54Z [Claude Code, anthropic/claude-opus-5-5] as the planner, at `1911196`, wrote `plan.md`
  against the revised spec. The builds, the start and the checks of the built image are made on the host, where
  Docker is. The status stays `approved`
- 2026-12-03T13:10:19Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, began the work. The status is
  `in-progress`
- 2026-12-03T13:11:31Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, moved the base stage of
  `container/Dockerfile` to `node:26-trixie` and the example of `SANDBOX.md` to JDK 25. `git grep` shows no other
  mention of bookworm or openjdk-17 outside `changes/` and `CHANGELOG.md`. `npm test` in the sandbox reported 2079
  passed, 0 failed, 34 skipped. Not checked: the builds, the start-up checks and the curl key exchange, which need
  Docker on the host and are the unticked items of "Verification" in `plan.md`. The status stays `in-progress`
- 2026-12-03T13:13:39Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, made a full review of unit 0128 at
  `aee2cb4456b55555d15b5419a616c7272d57763e`, against merge base `49c7635` with `origin/master`. Returned
  non-blocking P1 in `.reviews/0128-post-quantum-tls-in-the-sandbox/review-round-1.md`. Independently ran
  `npm test`: 2079 passed, 0 failed, 34 skipped; `npm run check-changes` and `git diff --check` passed.
  Could not verify the Docker builds, startup checks, Docker-dependent tests or curl key exchange here because
  Docker is unavailable. The status stays `in-progress`
- 2026-12-03T13:14:30Z [Claude Code, anthropic/claude-sonnet-5-5] as the implementer, accepted finding P1 of
  `review-round-1.md` by the definition of the orchestrator, not as a decision of the human: ticked the commit point of
  the image and documents in `plan.md`, which `aee2cb4` holds. The host verification and the record commit of its
  results stay unticked. The status stays `in-progress`
- 2026-12-03T13:16:00Z [OpenCode, openai/gpt-6.1-sol] as the reviewer, made a delta review of unit 0128 at
  `947f39957fc408d77c0f2a9c1b26c5703fdcc5af`, compared with `aee2cb4456b55555d15b5419a616c7272d57763e`.
  Verified P1's correction and returned no new findings in
  `.reviews/0128-post-quantum-tls-in-the-sandbox/review-round-2.md`. Independently ran `npm test`: 2079 passed,
  0 failed, 34 skipped; `npm run check-changes` and the delta whitespace check passed. Docker-dependent tests and
  the six host verification items remain unverified here. The status stays `in-progress`
- 2026-12-03T16:21:43Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, ran the checks of
  "Verification" in `plan.md` at `693b3e5` and ticked them with the commit point of their record. On the Linux host, of
  `linux/amd64`: `docker buildx build` of the `base` stage succeeded, and of the `base-with-browsers` stage with
  `PLAYWRIGHT_VERSION=1.59.1` from a project holding only `@playwright/test@1.59.1`, with `install-deps` installing
  its packages from trixie. `./sandbox-dev.sh --in-place npm test` built the image on Debian 13, its start-up checks
  passed and the suite reported 2079 passed, 0 failed, 34 skipped. `npm test` on the host reported 2113 passed,
  0 failed, 0 skipped. In the built image, `openssl version` printed OpenSSL 3.5.9 and curl printed
  `kex=X25519MLKEM768`, directly and through the egress proxy with `pq.cloudflareresearch.com` added to the
  `ALLOWLIST` for the check alone and removed again uncommitted. Of `linux/arm64`, the human's agent on an Apple
  silicon Mac built both stages natively, the second with the same Playwright project, and both succeeded, with
  `install-deps` reporting no error. The two architectures were built apart, each natively, rather than in one
  `--platform linux/amd64,linux/arm64` build as the plan writes, since the Linux host has no arm64 emulator. The
  status stays `in-progress`
- 2026-12-03T16:23:23Z [human] set the unit to implemented, on the review at `947f399` and the checks on the host
  recorded after it. The status is `implemented`

## Amendments
