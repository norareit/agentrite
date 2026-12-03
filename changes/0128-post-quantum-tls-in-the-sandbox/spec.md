# 0128 Post-quantum TLS in the sandbox

## Context

Public guidance of December 2026 urges moving to post-quantum cryptography sooner than planned, so that traffic
recorded today cannot be decrypted later. The kit's sandbox image is built on `node:26-bookworm`. Its Node bundles
OpenSSL 3.5 and already negotiates the hybrid key exchange `X25519MLKEM768`, but the system's OpenSSL, which curl
links against, is Debian bookworm's 3.0. A connection from curl in the sandbox to a server that offers the hybrid
exchange therefore settles on the classical `X25519`.

Debian 13, trixie, ships OpenSSL 3.5, and `node:26-trixie` exists for both architectures the image is built for. On
it, curl negotiates `X25519MLKEM768` with a server that offers it.

Debian's git reaches HTTPS through `libcurl-gnutls`, and so through GnuTLS rather than OpenSSL. Trixie's GnuTLS,
3.8.9, negotiates the classical `X25519` with a server that offers the hybrid exchange, as `gnutls-cli` shows in
`node:26-trixie`.

A project's own `sandbox/Dockerfile` is built on the kit's image, and `SANDBOX.md` shows one that installs
`openjdk-17-jdk-headless` from the image's Debian packages. Trixie has no `openjdk-17-jdk-headless`. It ships
`openjdk-21-jdk-headless` and `openjdk-25-jdk-headless`.

## What it defends against

The unit makes the TLS connections that curl opens from the sandbox resist decryption, by a future quantum
computer, of traffic recorded now. It does not change git's HTTPS, which Debian builds on GnuTLS, the TLS stacks the
harnesses bring of their own, SSH, signatures of any kind, or anything on the host. A server that offers no hybrid exchange is still reached with a
classical one.

## Requirements

1. The kit's sandbox image is built on `node:26-trixie`, with and without `PLAYWRIGHT_VERSION`, on `linux/amd64` and
   `linux/arm64`.
2. The image's system OpenSSL is 3.5 or later, so that curl in the sandbox negotiates `X25519MLKEM768` with a server
   that offers it.
3. The sandbox starts and its start-up checks pass on the new image, and the kit's test suites pass.
4. The documents and comments of the repository that name the image's Debian release name trixie, and the example of
   `SANDBOX.md` installs `openjdk-25-jdk-headless`, with `JAVA_HOME=/usr/lib/jvm/java-25-openjdk-${TARGETARCH}`.

## Decisions

* **Trixie over a newer OpenSSL on bookworm.** Bookworm has no OpenSSL 3.5 in its official packages or backports.
  Building OpenSSL, curl and git into the image would make the kit maintain their security updates itself. Moving to
  the Debian release that ships them keeps those updates Debian's.
* **A project's `sandbox/Dockerfile` that names a package of bookworm only may stop building.** The kit's image is
  its base, and a project that installs a package trixie lacks, such as `openjdk-17-jdk-headless`, changes the package
  it names. The change is a failed build with apt's own error, which the project recovers from by editing its own
  file, so the kit offers no compatibility layer. The release notes of the release that ships the unit say so.
* **git's HTTPS stays classical.** Debian builds git against GnuTLS, whose release in trixie offers no hybrid
  exchange. Building git against OpenSSL in the image would make the kit maintain git's security updates itself,
  against the decision above. git in the sandbox works on a local clone, so it rarely opens an HTTPS connection, and
  git over SSH is a matter of the host.
* **A project on an older Playwright may fail to build the image.** With `PLAYWRIGHT_VERSION`, the image installs
  Chromium's system libraries with `npx playwright install-deps chromium`, which resolves its packages by the image's
  Debian release. A Playwright release that predates its support of Debian 13 may fail there. The build fails visibly,
  and the project recovers by moving to a newer Playwright, so the kit requires no minimum version. The release notes
  of the release that ships the unit say so, as for a project's own `sandbox/Dockerfile`.
* **Screenshots of a project's own tests may differ by pixels.** Chromium is still copied from the Playwright image,
  but the system libraries and fonts it renders with come from trixie's packages. A project whose committed baselines
  change regenerates them, as it does after any update of Playwright.

## Non-goals

* The harnesses' own TLS. Claude Code, Codex and opencode ship binaries with TLS libraries of their own, which the
  image does not provide
* git's HTTPS, which stays on GnuTLS, as decided above
* The egress proxy. It never terminates TLS, passes the hello on unchanged, and already reassembles a hello split
  across records, as the larger hello of a hybrid exchange may be
* Post-quantum signatures, SSH and the host's tools

## Beyond the request

1. A test that checks, in the built image, that the system OpenSSL is 3.5 or later. It costs a test that needs a built
   image, which the suites do not build today. Without it, a later change of the base image could bring a classical
   key exchange back unnoticed until someone checks again, which is not a failure anyone would see.
