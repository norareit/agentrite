#!/bin/sh
# Installs Junie at the build given as the one argument, as root, in the image's build. The image's
# Dockerfile runs it for the word junie@<build> of HARNESS_INSTALLS, with the kit's harnesses/ mounted.
#
# The vendor's installer puts a shell shim at ~/.local/bin/junie and the build under ~/.local/share/junie,
# in the home of the user who runs it. Run as root with HOME=/opt/junie, so that both land in /opt/junie,
# which is root's, readable and executable by all and writable by the agent in no run. The shim finds the
# build by $JUNIE_DATA, which it defaults to $HOME/.local/share/junie. The agent's HOME is /home/agent, so
# that ~/.junie is its log directory, and the shim is therefore started through /usr/local/bin/junie, which
# sets JUNIE_DATA to where the build is. This is the second of the ways the plan of unit 0129 names, read from
# the shim of the npm package @jetbrains/junie, which the installer writes too. The installer itself, at
# https://junie.jetbrains.com/install.sh, was not read: this script does not depend on how it finds the
# build.
set -eu

build="${1:-}"
case "$build" in
  '' | *[!0-9.]* | .* | *. | *..* | *.*.*)
    echo "install.sh: '$build' is not a Junie build, which is two numbers separated by a dot." >&2
    exit 1
    ;;
  *.*) ;;
  *)
    echo "install.sh: '$build' is not a Junie build, which is two numbers separated by a dot." >&2
    exit 1
    ;;
esac

# The three defaults are the image's, and are set by the tests of this script alone.
home="${JUNIE_INSTALL_HOME:-/opt/junie}"
launcher="${JUNIE_INSTALL_LAUNCHER:-/usr/local/bin/junie}"
url="${JUNIE_INSTALLER_URL:-https://junie.jetbrains.com/install.sh}"
data="$home/.local/share/junie"
installer="$(mktemp)"
mkdir -p "$home"

# Downloaded to a file first, so that a failed download fails the build and no half of a script runs.
curl -fsSL --max-time 120 -o "$installer" "$url"
HOME="$home" JUNIE_VERSION="$build" bash "$installer"
rm -f "$installer"

shim="$home/.local/bin/junie"
if [ ! -x "$shim" ] || [ ! -d "$data/versions/$build" ]; then
  echo "install.sh: the installer left no shim at $shim or no build in $data/versions/$build." >&2
  exit 1
fi

cat > "$launcher" <<SCRIPT
#!/bin/sh
JUNIE_DATA="$data"
export JUNIE_DATA
exec "$shim" "\$@"
SCRIPT
chmod 755 "$launcher"

# Nothing under the install is writable by anyone but root, and all of it is readable and runnable by the agent.
# The image builds as root, and a run of the tests is not.
[ "$(id -u)" -ne 0 ] || chown -R root:root "$home"
chmod -R go-w "$home"
chmod -R a+rX "$home"

# The build the agent will run reports the build it was given, or the image is not the one asked for.
printed="$(HOME=/tmp JUNIE_SKIP_UPDATE_CHECK=1 "$launcher" --version </dev/null 2>/dev/null | head -n 1)"
case "$printed" in
  *"($build)") ;;
  *)
    echo "install.sh: 'junie --version' printed '$printed' and the build $build was installed." >&2
    exit 1
    ;;
esac
