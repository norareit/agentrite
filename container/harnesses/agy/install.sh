#!/bin/sh
# Installs Antigravity CLI at the version given as the one argument, as root, in the image's build. The image's
# Dockerfile runs it for the word agy@<version> of HARNESS_INSTALLS, with the kit's harnesses/ mounted.
#
# The vendor publishes only its latest release, in a manifest for each platform that holds its version, the address
# of its download and the SHA-512 of that download. The wrapper read the version from the manifest on the host and
# gives it here, so the label of the image and what it holds name one release. This script reads the manifest again
# and fails when it names another version, as a release published since the start read it. The manifest's address
# and its fields are those of the vendor's installer, https://antigravity.google/cli/install.sh, read on 2026-12-04.
# The download is a .tar.gz of one file, `antigravity`, whose SHA-512 the manifest gives as lowercase hex of the
# archive; a download whose address does not end in .tar.gz is the binary itself.
set -eu

version="${1:-}"
case "$version" in
  '' | *[!0-9.]* | .* | *. | *..* | *.*.*.*) shape_ok=0 ;;
  *.*.*) shape_ok=1 ;;
  *) shape_ok=0 ;;
esac
if [ "$shape_ok" -ne 1 ]; then
  echo "install.sh: '$version' is not an Antigravity CLI version, which is three numbers separated by dots." >&2
  exit 1
fi

case "$(uname -m)" in
  x86_64 | amd64) platform=linux_amd64 ;;
  aarch64 | arm64) platform=linux_arm64 ;;
  *)
    echo "install.sh: Antigravity CLI is published for x86_64 and aarch64, and this is $(uname -m)." >&2
    exit 1
    ;;
esac

# The two defaults are the image's, and are set by the tests of this script alone.
base=https://antigravity-cli-auto-updater-974169037036.us-central1.run.app
manifest_url="${AGY_MANIFEST_URL:-$base/manifests/$platform.json}"
destination="${AGY_INSTALL_PATH:-/usr/local/bin/agy}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# Each download is to a file first, so that a failed download fails the build and nothing half read is used.
curl -fsSL --max-time 60 -o "$work/manifest.json" "$manifest_url"
manifest_version="$(jq -er '.version' "$work/manifest.json")"
download_url="$(jq -er '.url' "$work/manifest.json")"
expected="$(jq -er '.sha512' "$work/manifest.json")"

if [ "$manifest_version" != "$version" ]; then
  echo "install.sh: the vendor's manifest names Antigravity CLI $manifest_version and $version was given," \
    "so a release was published since the start read it. Start the sandbox again." >&2
  exit 1
fi

curl -fsSL --max-time 900 -o "$work/download" "$download_url"
actual="$(sha512sum "$work/download" | cut -d ' ' -f 1)"
if [ "$actual" != "$expected" ]; then
  echo "install.sh: the download's SHA-512 is $actual and the manifest gives $expected." >&2
  exit 1
fi

case "$download_url" in
  *.tar.gz)
    tar -xzf "$work/download" -C "$work" antigravity
    binary="$work/antigravity"
    ;;
  *) binary="$work/download" ;;
esac

# Outside the agent's home and every mount, owned by root, so that no run writes it. The image builds as root, and a
# run of the tests is not.
install -m 755 "$binary" "$destination"
[ "$(id -u)" -ne 0 ] || chown root:root "$destination"

# The binary the agent will run reports the version it was given, or the image is not the one asked for.
printed="$(HOME=/tmp AGY_CLI_DISABLE_AUTO_UPDATE=true "$destination" --version </dev/null 2>/dev/null | head -n 1)"
if [ "$printed" != "$version" ]; then
  rm -f "$destination"
  echo "install.sh: 'agy --version' printed '$printed' and the version $version was installed." >&2
  exit 1
fi
