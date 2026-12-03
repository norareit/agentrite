# 0128 Post-quantum TLS in the sandbox

## Approach

**The image.** The base stage of `container/Dockerfile` changes from `FROM node:26-bookworm AS base` to
`FROM node:26-trixie AS base`. Nothing else of the Dockerfile changes: the playwright stage still copies Chromium from
`mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-jammy`, as the spec's decision on screenshots has it, and
`base-with-browsers` still runs `npx playwright install-deps chromium`, which resolves trixie's packages. The comment
above the base stage says `node:26` is Debian (bookworm); it is rewritten to name Debian 13, trixie, and to say why:
its system OpenSSL 3.5 is what lets curl negotiate `X25519MLKEM768`. It keeps the two facts it holds now, that Alpine
cannot run Playwright's glibc-linked Chromium and that the tag has both architectures. The comment's lines stay at the
width of the file's other comments, under 90 characters.

The packages of the base stage, `ca-certificates`, `curl`, `dnsutils`, `git`, `iproute2`, `iptables` and `jq`, are
kept. Trixie still has `dnsutils`, as a transitional package of `bind9-dnsutils`. Should apt in the trixie build
report it missing, it is replaced by `bind9-dnsutils`, which provides the same `dig` that `entrypoint.sh` runs, and
the replacement is logged in one line of `record.md`, since it changes nothing the spec asks.

**The tests.** The suites need no change. The tests that run on Docker, in `tests/bell.test.mjs`,
`tests/sandbox-signal.test.mjs` and through `tests/wrapper-fixture.mjs`, read the base image from the line
`FROM <image> AS base` of the Dockerfile, so they run on `node:26-trixie` once the line changes. Requirement 2 is
proved by the checks of the built image under "Verification", which need Docker. A test of the suite that builds the
image is item 1 of "Beyond the request" and is not added.

**The documents.** In "Adding software to the sandbox" of `SANDBOX.md`, the example installs
`openjdk-25-jdk-headless` and sets `ENV JAVA_HOME=/usr/lib/jvm/java-25-openjdk-${TARGETARCH}`, and the paragraph
after it says the image is Debian trixie. No other document of the repository, outside `changes/` and
`CHANGELOG.md`, names the image's Debian release, as `git grep -i -E 'bookworm|trixie'` shows. `CHANGELOG.md` and
the units under `changes/` record what was true when they were written and are not changed. The release notes that
the spec's decisions call for are written at the release, as `AGENTS.md` says, and not in this unit.

**Where it is checked.** The sandbox's image holds no Docker, so the build, the start and the checks of the built
image are made on the host, where Docker is. `./sandbox-dev.sh` builds the working copy's image, on the host's own
architecture and without `PLAYWRIGHT_VERSION`, since the repository has no Playwright. The build with
`PLAYWRIGHT_VERSION` and the build for both architectures are made with `docker buildx build` of the Dockerfile's
stages, `base` and `base-with-browsers`, which are what the base image and the Playwright step decide. The later
stages add the harnesses and the accounts and do not depend on the Debian release beyond what `./sandbox-dev.sh`
builds.

## Files

- `container/Dockerfile`: the base stage's `FROM`, and the comment above it
- `SANDBOX.md`: the example of "Adding software to the sandbox" and the paragraph after it that names the Debian
  release
- `changes/0128-post-quantum-tls-in-the-sandbox/record.md`: the log entries of the work and of the checks

## Tasks

- [x] In `container/Dockerfile`, change the base stage to `FROM node:26-trixie AS base`, and rewrite the comment
  above it to name Debian 13, trixie, as the base, with its OpenSSL 3.5 as the reason curl negotiates
  `X25519MLKEM768`, keeping what it says of Alpine and of the two architectures (R1, R2, R4)
- [x] In `SANDBOX.md`, under "Adding software to the sandbox", change the example's package to
  `openjdk-25-jdk-headless` and its `ENV` line to `ENV JAVA_HOME=/usr/lib/jvm/java-25-openjdk-${TARGETARCH}`, and
  change "which is Debian bookworm" in the paragraph after it to "which is Debian trixie", rewrapping the paragraph
  at 120 characters if it needs it (R4)
- [x] Run `git grep -n -i -E 'bookworm|trixie' -- ':!changes' ':!CHANGELOG.md' ':!node_modules'` and confirm that
  every line it gives names trixie, and `git grep -n -E 'openjdk-17|java-17'` gives nothing outside `changes/`,
  `CHANGELOG.md` and `node_modules` (R4)
- [x] Run `npm test` and `npm run check-changes` in the sandbox, and check that every line changed is within 120
  characters (R3)
- [x] Commit point: the image and the documents

## Verification

These are made on the host, where Docker is, and their results are logged in `record.md`.

- [x] `docker buildx build --platform linux/amd64,linux/arm64 --target base -f container/Dockerfile .` at the
  repository root succeeds, with a builder that can build both platforms, such as one of the `docker-container`
  driver (R1)
- [x] In a new empty directory, `npm init -y` and `npm install --save-exact --no-audit --no-fund
  @playwright/test@1.59.1` write a `package.json` and `package-lock.json`, and
  `docker buildx build --platform linux/amd64,linux/arm64 --target base-with-browsers
  --build-arg PLAYWRIGHT_VERSION=1.59.1 -f <repository>/container/Dockerfile <that directory>` succeeds, with
  `npx playwright install-deps chromium` installing its packages from trixie. Should it fail for a reason other than
  the Playwright version, stop and log it in `record.md`, since requirement 1 would not hold (R1)
- [x] `./sandbox-dev.sh --in-place npm test` builds the image, the start-up checks of the entrypoint pass, and the
  suite passes in the sandbox (R1, R3)
- [x] `npm test` on the host passes, with the tests that need Docker run on `node:26-trixie` rather than skipped
  (R3)
- [x] `docker run --rm --entrypoint openssl ritenoar-agentrite-sandbox-dev version` prints OpenSSL 3.5 or later, and
  `docker run --rm --entrypoint curl ritenoar-agentrite-sandbox-dev -sS
  https://pq.cloudflareresearch.com/cdn-cgi/trace` prints the line `kex=X25519MLKEM768` (R2)
- [x] With `pq.cloudflareresearch.com` added for the check alone to the `ALLOWLIST` of `sandbox/compose.project.yml`,
  and the line removed again without being committed, `./sandbox-dev.sh --in-place curl -sS
  https://pq.cloudflareresearch.com/cdn-cgi/trace` prints `kex=X25519MLKEM768` through the egress proxy (R2)

## Commit Points

- [x] `feature-0128` The plan, with its entry in `record.md`
- [x] `feature-0128` The image on trixie and the documents that name it
- [x] `feature-0128` The record of the checks on the host
