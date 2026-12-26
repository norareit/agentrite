#!/usr/bin/env bash
#
# Wrapper around `docker compose run`. Compose cannot take an ad-hoc mount per
# invocation: the wrapper translates the working directory and any --mount flags into
# `docker compose run --volume` options, and passes the rest through. It gives the
# command the host's TERM and COLORTERM.
#
# The harnesses are those the project's agentrite.json names under harnesses, which it
# reads at each start but --connect, with bell and modelServer. It names none itself:
# what it knows of each is in the kit's module of that harness, of scripts/harnesses/,
# which the kit's scripts/agentrite-sandbox.mjs reads and prints for it. From that it
# builds the image with the project's harnesses, admits the hosts they need, mounts the
# directories of their logs, gives each run what turns off each harness's own updates,
# the harnesses' bell when agentrite.json holds "bell": true, and what a harness's
# module takes from the host, such as Claude Code's status line and the
# cleanupPeriodDays of the host's ~/.claude/settings.json, and a secret of the host that
# a harness is logged in with, which it gives the command by name, as an exported
# variable that is in no command line.
# It sets nothing that confines the container; every such setting is in
# container/compose.yml and the project's sandbox/compose.project.yml, and the firewall
# is in container/entrypoint.sh. It hands that firewall, through
# SANDBOX_MODEL_SERVER_ADMITTED, whether to admit the local model server, true only when
# agentrite.json holds "modelServer": true.
#
# The logs are the directories each harness's module names, such as Claude Code's sessions
# and OpenCode's data directory. With them goes the directory of the session trace of
# `agentrite log`, which every project has. In every run they are in the project's log
# directory on the host, <data>/agentrite/<name>, where <data> is $XDG_DATA_HOME or
# ~/.local/share and <name> is the name of the project root's directory, and not in the home
# volume. The agent writes them, so they are one more place of the host that it writes
# besides /work.
#
# The home volume, <project>_agent-home, is the agent's home in every run but a unit run of
# a variant, a branch whose name holds --. A variant's home is a directory of its own,
# variants/<branch> in the log directory, with each / of the branch written ~, and no log
# directory is mounted over it, so what its harnesses keep is its own. Only the logins and
# the settings the harnesses' modules name are shared with it: the image's
# variant-home.mjs, run in a container of its own, copies them into the directory before
# the run. It copies the logins that variants made or renewed back after a variant's run
# and before every run of a project that has a variant.
#
# What is mounted at /work has no default, and there are two ways to run, of which the
# first has a form of its own in a sandbox-only project, a project that uses the sandbox
# without the change process and whose shim passes --sandbox-only before the root:
#
# * A unit run, given a unit. The wrapper makes a clone of the unit's branch in the
#   developer's state directory, mounts that at /work and, of the host's .reviews and
#   .orchestrator, only the directory of the run's own branch, at the same path under
#   /work, whatever orchestrator the project's agentrite.json holds, with the list of
#   accepted risks, .reviews/security-accepted.md, read-only when the host has it. The
#   directory is named after the unit's directory, with --NAME for a variant; a branch
#   that is not named as a unit's gets neither. It names the container after the
#   Compose project and the branch, so that two runs never work on one branch. When
#   the container has exited it fetches the clone's branch as sandbox/<branch>,
#   fast-forwards the host's branch when it can, and removes the clone unless it holds
#   work the host does not. A clone that is still there is resumed. A unit given by its
#   number that has no branch yet gets one first, cut from the default branch, which
#   is the one the project's agentrite.json names, and none when the unit is draft,
#   implemented or cancelled there. A new clone holds its branch and the host's local
#   default branch alone, read from the same file. The git work is in
#   container/unit-clone.sh. With --variant the run is of the unit's variant: the
#   branch is the unit's followed by two hyphens and the variant's name, so a variant
#   has the container, the clone and the bringing back of a unit run of its own, and
#   runs beside the unit's. A new clone that holds a package-lock.json has its
#   dependencies installed with npm ci in the container before the command, by
#   container/install-dependencies.sh of the image.
#   In a sandbox-only project it is a run on a branch, given by its name. The local
#   branch of that exact name is run, and a name that is no local branch gets a branch of
#   that name, cut from the head of the default branch. No number is matched, nothing of
#   changes/ is read, there is no --variant, and neither .reviews nor .orchestrator is
#   mounted or made. The clone is made, named, brought back and resumed as a unit run's.
# * In place, with --in-place or --workdir. The directory is mounted as it is, nothing
#   is cloned, fetched or removed. The wrapper stays until `docker compose run` returns,
#   and after a signal until the container has ended, and exits with its status. A run
#   the developer detached from goes on without the wrapper.
#
# Besides the two, --connect runs a command in the container of a unit run that is
# under way, or in a sandbox-only project of a run on a branch, beside what runs there.
# It starts and mounts nothing, builds nothing and changes nothing on the host, and the
# wrapper ends in `docker exec`. The container is
# confined as the unit run started it, and the wrapper sets nothing of that. The user of
# a connected process is the wrapper's to name, though: Docker runs it as root, with the
# capabilities the container is given, unless it is told the user, so the
# wrapper names the agent, and gives the command the environment and the working
# directory that the first command has, with the TERM and COLORTERM of its own shell.
#
# It also decides which version of each harness the image holds. Each is the first of:
# the version the project's compose file gives under the harness's build argument, and
# the version the host's own command reports. When the image was built with other
# harnesses than the project's, or with another version than that, it builds the image
# again before it runs, and says why. The kit names no version of its own: a harness
# with neither keeps the version the image holds, and gets the latest published one,
# which the wrapper asks npm for, or for a harness its vendor's installer installs reads
# from the vendor's list, and names, whenever the image is built.
# It builds the image again, too, when the image records a version of the kit other
# than the installed kit's, or none, and says so: compose.yml, which is read from the
# installed kit at every start, names files that the image holds.
#
# A project may add to the image with a sandbox/Dockerfile of its own, which the wrapper
# builds on the kit's image. The image the sandbox runs keeps the name the compose files
# give it, and the kit's image is kept beside it under that name followed by -base. The
# project's file is built when the kit's image is, when there is no image, and when the
# image was built from another content of the file, which a label of the image records;
# an image built from a file that is no longer there has the kit's image built anew. The
# harness versions are read from the kit's image, and the wrapper sets the label of the
# file itself, so that no label the project's file sets decides a build. Every start with
# the file refuses an image whose entrypoint, command, user or working directory is not
# the kit's: the kit's entrypoint installs the firewall and drops to the agent.
#
# It layers the project's compose file over the kit's base, with
# --project-directory set to the project root so that every relative path in
# either file resolves from there.
#
# Usage:
#   sandbox.sh PROJECT_ROOT [--rebuild] [--mount HOST[:ro]]... UNIT [--variant NAME] [COMMAND...]
#   sandbox.sh PROJECT_ROOT [--rebuild] [--mount HOST[:ro]]... --in-place [COMMAND...]
#   sandbox.sh PROJECT_ROOT [--rebuild] [--mount HOST[:ro]]... --workdir DIR [COMMAND...]
#   sandbox.sh PROJECT_ROOT --connect UNIT [--variant NAME] [COMMAND...]
#
# In a sandbox-only project:
#   sandbox.sh --sandbox-only PROJECT_ROOT [--rebuild] [--mount HOST[:ro]]... BRANCH [COMMAND...]
#   sandbox.sh --sandbox-only PROJECT_ROOT [--rebuild] [--mount HOST[:ro]]... --in-place [COMMAND...]
#   sandbox.sh --sandbox-only PROJECT_ROOT [--rebuild] [--mount HOST[:ro]]... --workdir DIR [COMMAND...]
#   sandbox.sh --sandbox-only PROJECT_ROOT --connect BRANCH [COMMAND...]
#
#   --sandbox-only   the mode of a sandbox-only project, which its shim passes before the
#                    project root
#   PROJECT_ROOT     the project's root, which the project's sandbox.sh shim passes
#   UNIT             mount a clone of the unit's branch at /work: a local branch by its
#                    name, or by a unit's number that one branch name holds. A number
#                    that no branch holds and that is a unit of changes/ on the default
#                    branch gets its branch first, cut from the head of that branch,
#                    and none when it is draft, implemented or cancelled there
#   --variant NAME   run a variant of the unit: a unit run of the branch <the unit's
#                    branch>--NAME, cut from the host's branch of the unit as it is when it
#                    does not exist, in a container and on a clone of its own. Given before the
#                    unit or right after it, optional, and not with --in-place or --workdir
#   --in-place       mount the project root at /work, as it is
#   --workdir DIR    mount DIR at /work, as it is
#   BRANCH           in a sandbox-only project, mount a clone of the local branch of that
#                    name at /work, cut from the head of the default branch when there
#                    is none
#   --connect UNIT   run the command in the container of the run that is under way for
#                    the unit, as the agent, and start nothing. The unit is a local
#                    branch, by its name or by a unit's number, and no branch is cut.
#                    With --variant, the run of that variant of the unit. Takes none of
#                    the options below
#   --connect BRANCH in a sandbox-only project, the same for the run of the local branch
#                    of that name
#   --rebuild        build the image before running, even if it already exists and
#                    holds the wanted harness versions, and the project's
#                    sandbox/Dockerfile on it when there is one
#   --mount HOST     also mount HOST at /mnt/<basename>, read-write
#   --mount HOST:ro  the same, read-only
#   COMMAND...       run this instead of an interactive shell
set -euo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# The command of a run that is given none: the CMD of container/Dockerfile, which a test
# in tests/sandbox-unit-run-clone.test.mjs holds this against.
default_command=bash

# The mode, which the project's shim passes as the first argument, before the project
# root: --sandbox-only for a project that uses the sandbox without the change process.
# The shim of a project with the process passes none, as every shim before the mode did,
# and the wrapper then runs as it always has. A developer who types --sandbox-only gives
# it after the root, where it is an option the wrapper does not take. What differs by
# mode is set here, once: git's hooks directory in the container, which compose.yml gives
# git and which is exported before the first Compose call, since Compose refuses to read
# the file without it, what the first argument of a run names, and the forms that name
# it. A sandbox-only project's hooks directory is the image's empty one, so that no
# commit message is checked there, and no hook of a mounted repository runs either.
sandbox_only=0
if [ "${1:-}" = --sandbox-only ]; then
  sandbox_only=1
  shift
fi
if [ "$sandbox_only" -eq 0 ]; then
  export SANDBOX_GIT_HOOKS_PATH=/usr/local/lib/agentrite/hooks
  run_target=unit
  run_forms=(
    "  sandbox.sh UNIT [--variant NAME] [COMMAND...]"
    "                                       a clone of the unit's branch, named by its ID or its branch."
    "                                       An ID with no branch gets one, cut from the default branch once"
    "                                       the unit is approved there. A draft unit gets none, nor does an"
    "                                       implemented one: further work on it is a new unit."
    "                                       With --variant, a clone of the branch of that variant of the unit,"
    "                                       cut from the unit's branch as it is when it does not exist"
  )
  connect_forms=(
    "Or run a command beside the one of a unit's run that is under way, which mounts nothing:"
    "  sandbox.sh --connect UNIT [--variant NAME] [COMMAND...]"
  )
else
  export SANDBOX_GIT_HOOKS_PATH=/usr/local/lib/agentrite/no-hooks
  run_target=branch
  run_forms=(
    "  sandbox.sh BRANCH [COMMAND...]"
    "                                       a clone of the local branch BRANCH. A name that is no local"
    "                                       branch gets a branch of that name, cut from the default branch"
  )
  connect_forms=(
    "Or run a command beside the one of a branch's run that is under way, which mounts nothing:"
    "  sandbox.sh --connect BRANCH [COMMAND...]"
  )
fi

# The caller names the project root. The kit is an installed package, and how deep it
# sits under node_modules depends on the scope, on hoisting and on the package manager,
# so counting directories up from here would be a guess.
if [ $# -lt 1 ] || [ ! -d "$1" ]; then
  echo "sandbox.sh: the first argument must be the project root." >&2
  echo "A project's own sandbox.sh shim passes it; run that rather than this file." >&2
  exit 1
fi
root="$(cd "$1" && pwd)"
shift
project_compose="$root/sandbox/compose.project.yml"

if [ ! -f "$project_compose" ]; then
  echo "sandbox.sh: $project_compose not found." >&2
  echo "Each project supplies its own compose file at that path, holding the Compose" >&2
  echo "project name, the image name, the egress allowlist, the resource limits and" >&2
  echo "the Playwright version, if it has one." >&2
  echo "See \"Installing it into a project\" in the kit's SETUP.md." >&2
  exit 1
fi

# The image is built from the project root, so the build can reach the kit's files only
# when the kit is installed inside that root. Compose and the Dockerfile take its path
# from here rather than naming it.
case "$here" in
  "$root"/*) ;;
  *)
    echo "sandbox.sh: the kit at $here is not inside the project root $root," >&2
    echo "so the image build cannot reach it. Install it as the project's dependency." >&2
    exit 1
    ;;
esac
export AGENTRITE_CONTAINER="${here#"$root"/}"

compose=(docker compose --project-directory "$root" -f "$here/compose.yml" -f "$project_compose")

# The forms the wrapper takes, by what each mounts at /work, those of the mode. They end
# with the one that mounts nothing, --connect, for whoever wanted a second shell.
list_forms() {
  local line
  for line in "${run_forms[@]}"; do
    echo "$line" >&2
  done
  echo "  sandbox.sh --in-place [COMMAND...]     the project root as it is" >&2
  echo "  sandbox.sh --workdir DIR [COMMAND...]  DIR as it is" >&2
  for line in "${connect_forms[@]}"; do
    echo "$line" >&2
  done
}

mount_forms() {
  echo "Say what to mount at /work, as one of:" >&2
  list_forms
}

# Refuses arguments at fault: prints each line given, then the forms, and exits 2.
refuse_arguments() {
  local line
  for line in "$@"; do
    echo "$line" >&2
  done
  echo "The forms it takes:" >&2
  list_forms
  exit 2
}

# Refuses --variant in a sandbox-only project, wherever it is given.
refuse_variant() {
  refuse_arguments "sandbox.sh: --variant is not taken in a project without the change process." \
    "Variants belong to the change process. Give each run a branch of its own."
}

# The directories of --workdir and --mount are kept as they were given while the options
# are read, and are resolved after the loop: what refuses a combination of options
# comes first, and does not depend on a directory being there.
workdir="$root"
in_place=0
workdir_given=0
rebuild=0
connect=0
variant=""
variant_given=0
variant_twice=0
mount_specs=()
mounts=()

while [ $# -gt 0 ]; do
  case "$1" in
    --rebuild)
      rebuild=1
      shift
      ;;
    --in-place)
      workdir="$root"
      in_place=1
      shift
      ;;
    --workdir)
      [ $# -ge 2 ] || refuse_arguments "sandbox.sh: --workdir needs a directory"
      workdir="$2"
      workdir_given=1
      shift 2
      ;;
    --connect)
      connect=1
      shift
      ;;
    --variant | --variant=*)
      [ "$sandbox_only" -eq 0 ] || refuse_variant
      if [ "$variant_given" -eq 1 ]; then variant_twice=1; fi
      variant_given=1
      if [ "$1" = --variant ]; then
        [ $# -ge 2 ] || refuse_arguments "sandbox.sh: --variant needs a name"
        variant="$2"
        shift 2
      else
        variant="${1#--variant=}"
        shift
      fi
      ;;
    --mount)
      [ $# -ge 2 ] || refuse_arguments "sandbox.sh: --mount needs a path"
      mount_specs+=("$2")
      shift 2
      ;;
    --)
      shift
      break
      ;;
    -*)
      refuse_arguments "sandbox.sh: there is no option $1." \
        "A $run_target or a command that opens with - goes after --."
      ;;
    *)
      break
      ;;
  esac
done

# --connect starts no run, so it takes no option of one, and it needs the unit whose run
# it connects to. Refused here, before a directory of --workdir or --mount is read.
if [ "$connect" -eq 1 ]; then
  run_options=()
  [ "$in_place" -eq 0 ] || run_options+=(--in-place)
  [ "$workdir_given" -eq 0 ] || run_options+=(--workdir)
  [ "${#mount_specs[@]}" -eq 0 ] || run_options+=(--mount)
  [ "$rebuild" -eq 0 ] || run_options+=(--rebuild)
  if [ "${#run_options[@]}" -gt 0 ]; then
    refusal=()
    for run_option in "${run_options[@]}"; do
      refusal+=("sandbox.sh: --connect cannot be given together with $run_option.")
    done
    refuse_arguments "${refusal[@]}" "That is an option of a run, and --connect starts none."
  fi
  [ $# -gt 0 ] || refuse_arguments "sandbox.sh: --connect needs a $run_target."
fi

# A variant is of a unit, so --variant is refused where there is no unit. It is also given
# right after the unit, as the first argument left once --in-place and --workdir are known
# to be absent. Only that argument is looked at, so that a command whose own arguments
# hold --variant is passed on as it is. Refused here, before a directory, agentrite.json,
# Docker or npm is read.
if [ "$in_place" -eq 0 ] && [ "$workdir_given" -eq 0 ] && [ $# -ge 1 ]; then
  case "${2:-}" in
    --variant | --variant=*) [ "$sandbox_only" -eq 0 ] || refuse_variant ;;
  esac
  case "${2:-}" in
    --variant)
      if [ "$variant_given" -eq 1 ]; then variant_twice=1; fi
      variant_given=1
      [ $# -ge 3 ] || refuse_arguments "sandbox.sh: --variant needs a name"
      variant="$3"
      set -- "$1" "${@:4}"
      ;;
    --variant=*)
      if [ "$variant_given" -eq 1 ]; then variant_twice=1; fi
      variant_given=1
      variant="${2#--variant=}"
      set -- "$1" "${@:3}"
      ;;
  esac
  case "${2:-}" in
    --variant | --variant=*) variant_twice=1 ;;
  esac
fi
if [ "$variant_twice" -eq 1 ]; then
  refuse_arguments "sandbox.sh: --variant is given more than once." "A run is of one variant."
fi
if [ "$variant_given" -eq 1 ]; then
  for no_unit_option in --in-place --workdir; do
    if { [ "$no_unit_option" = --in-place ] && [ "$in_place" -eq 1 ]; } \
      || { [ "$no_unit_option" = --workdir ] && [ "$workdir_given" -eq 1 ]; }; then
      refuse_arguments "sandbox.sh: --variant cannot be given together with $no_unit_option." \
        "A variant is a run of a unit's branch, and $no_unit_option has no unit."
    fi
  done
  # shellcheck source=unit-clone.sh
  . "$here/unit-clone.sh"
  if ! is_variant_name "$variant"; then
    refuse_arguments "sandbox.sh: '$variant' is not a name a variant can have." \
      "A name is one or more words of the lowercase letters a to z and the digits 0 to 9," \
      "joined by single hyphens, as 'opus' or 'gpt-6-1'."
  fi
fi

# The directories of a run, as absolute paths. One that is not there ends the wrapper
# here, with the shell's own error.
workdir="$(cd "$workdir" && pwd)"
for spec in ${mount_specs[@]+"${mount_specs[@]}"}; do
  opts=""
  case "$spec" in
    *:ro) opts=":ro"; spec="${spec%:ro}" ;;
  esac
  host="$(cd "$spec" && pwd)"
  mounts+=(--volume "$host:/mnt/$(basename "$host")$opts")
done

# What to mount at /work has no default. Without --in-place and --workdir the first
# argument left is the unit, and with nothing left there is nothing to run on. Refused
# here, before the host's harnesses, Docker or npm are asked anything.
if [ "$in_place" -eq 0 ] && [ "$workdir_given" -eq 0 ] && [ $# -eq 0 ]; then
  echo "sandbox.sh: nothing to mount at /work was given." >&2
  mount_forms
  exit 2
fi

# The project's harnesses, whether they ring the terminal's bell, whether the local model
# server is admitted, and what the sandbox gives them, as the kit's
# scripts/agentrite-sandbox.mjs prints them: it reads bell, modelServer and harnesses of
# the project's agentrite.json, judging those three alone and in that order and printing
# its own message for a file at fault, and the kit's module of each harness the project
# names, in the kit's order of them, with what that module takes from the host's home.
# One line for each thing, its fields separated by a tab:
#
#   bell         true or false
#   modelServer  true or false
#   harness      the name, the title, the command, the build argument of the version
#                and how the image installs one harness: npm and its package,
#                installer, the shape of its versions and the address of the
#                vendor's list of them, or latest, the shape of its versions and the
#                address of the vendor's manifest of its latest release
#   directory    a directory of a harness's logs, or that of the session trace, relative
#                to the home
#   allow        a host the egress allowlist admits for a harness, and why
#   env          an entry NAME=value of the command's environment
#   mount        kit or host, the path of the file, relative to this directory for kit,
#                and where it is mounted read-only in the container
#   file         the name, the content and the place in the container of a file that
#                is written into the project's log directory and mounted read-only
#   secret       the name and the value of a secret of the host, which the wrapper
#                gives the command as an environment variable by its name
#   note         a line of what a harness was given of the host, which the wrapper
#                prints to standard error
#
# Read before the host's harnesses, Docker or npm are asked anything and before a branch
# is cut, so that a refused start has done nothing. The files are written only with the
# log directory below, so that a refused or failed start writes nothing. --connect starts
# nothing and reads nothing: the command it connects has the harnesses, the bell and the
# environment of the run it joins, whose mounts and environment docker exec inherits, and
# the firewall its start set up.
# The project's log directory, named after the project root's directory. Only the path is
# made here, for the module to look in; the directory is made further down.
logs="${XDG_DATA_HOME:-${HOME:?}/.local/share}/agentrite/$(basename "$root")"
model_server=false
harness_names=()
harness_titles=()
harness_commands=()
harness_arguments=()
harness_installs=()
harness_details=()
harness_lists=()
harness_shapes=()
mount_targets=()
log_directories=()
shared_arguments=()
allowed_hosts=()
allowed_reasons=()
harness_environment=()
file_names=()
file_contents=()
file_targets=()
secret_names=()
secret_values=()
if [ "$connect" -eq 0 ]; then
  start_lines="$(node "$here/../scripts/agentrite-sandbox.mjs" start "$root" "${HOME:-}" "$logs")" || exit 1
  while IFS=$'\t' read -r kind first second third fourth fifth sixth seventh; do
    case "$kind" in
      # A line the start prints, and nothing here reads.
      bell) ;;
      modelServer) model_server="$first" ;;
      harness)
        harness_names+=("$first")
        harness_titles+=("$second")
        harness_commands+=("$third")
        harness_arguments+=("$fourth")
        harness_installs+=("$fifth")
        harness_details+=("$sixth")
        harness_lists+=("${seventh:-}")
        if [ "$fifth" = npm ]; then harness_shapes+=(""); else harness_shapes+=("$sixth"); fi
        ;;
      directory) log_directories+=("$first") ;;
      shared) shared_arguments+=("$first=$second${third:+:$third}${fourth:+:$fourth}") ;;
      allow)
        allowed_hosts+=("$first")
        allowed_reasons+=("$second")
        ;;
      env) harness_environment+=(--env "$first") ;;
      mount)
        mount_source="$second"
        [ "$first" != kit ] || mount_source="$here/$second"
        mounts+=(--volume "$mount_source:$third:ro")
        mount_targets+=("$third")
        ;;
      file)
        file_names+=("$first")
        file_contents+=("$second")
        file_targets+=("$third")
        ;;
      secret)
        secret_names+=("$first")
        secret_values+=("$second")
        ;;
      note) echo "sandbox.sh: $first" >&2 ;;
    esac
    # Through a pipe: the lines hold the secrets, and a Bash before 5.1 puts a here-string into a temporary file.
  done < <(printf '%s\n' "$start_lines")
fi

# The unit's branch, found with git alone, or cut from the default branch for a unit
# that has none yet, so that a unit that names none is refused as early. The default
# branch is read from the project's agentrite.json, by the kit's reader of that file,
# and only when a branch is cut or a new clone is made: every other run judges nothing
# of the file but bell, modelServer and harnesses. An empty branch says that this is not
# a unit run. --connect finds the branch and cuts none: a unit with no branch has no run
# to connect to. The unit is kept as it was given, for the messages that name a command
# to run, followed by the variant's option when there is one, so that the command named
# is the one for the same branch. With --variant the branch is the variant's, cut from
# the unit's branch for a run and only found for --connect.
branch=""
unit=""
unit_given=""
if [ "$in_place" -eq 0 ] && [ "$workdir_given" -eq 0 ]; then
  # shellcheck source=unit-clone.sh
  . "$here/unit-clone.sh"
  settings_reader="$here/../scripts/agentrite-settings.mjs"
  unit="$1"
  resolved=0
  if [ "$sandbox_only" -eq 1 ] && [ "$connect" -eq 1 ]; then
    if ! branch="$(find_branch "$root" "$unit")"; then
      echo "sandbox.sh: '$unit' is no local branch, so there is no run to connect to." >&2
      exit 1
    fi
  elif [ "$sandbox_only" -eq 1 ]; then
    branch="$(resolve_branch "$root" "$unit" "$settings_reader")" || exit 1
  elif [ "$connect" -eq 1 ]; then
    branch="$(find_unit_branch "$root" "$unit")" || resolved=$?
    if [ "$resolved" -eq 1 ]; then
      echo "sandbox.sh: '$unit' names no local branch, by its name or as a unit's number." >&2
      echo "So there is no run to connect to." >&2
    fi
    [ "$resolved" -eq 0 ] || exit 1
  else
    branch="$(resolve_unit_branch "$root" "$unit" "$settings_reader")" || resolved=$?
    if [ "$resolved" -ne 0 ]; then
      # A unit that names no branch, and no unit of the default branch to cut one for,
      # may be a command given without saying what to mount.
      [ "$resolved" -ne 1 ] || mount_forms
      exit 1
    fi
  fi
  unit_given="$unit"
  if [ "$variant_given" -eq 1 ]; then
    if is_variant_branch "$branch"; then
      refuse_arguments "sandbox.sh: $branch is the branch of a variant, so --variant cannot be given with it." \
        "Run it by its name without --variant, or give the unit's branch or its number."
    fi
    unit_given="$unit --variant $variant"
    if [ "$connect" -eq 1 ]; then
      branch="$(find_variant_branch "$root" "$branch" "$variant")" || resolved=$?
      if [ "$resolved" -eq 1 ]; then
        echo "sandbox.sh: '$unit' has no variant '$variant': there is no local branch of that variant." >&2
        echo "So there is no run to connect to. Start one with 'sandbox.sh $unit_given'." >&2
      fi
    else
      branch="$(resolve_variant_branch "$root" "$branch" "$variant")" || resolved=$?
    fi
    [ "$resolved" -eq 0 ] || exit 1
  fi
  shift
fi

export AGENT_UID AGENT_GID
AGENT_UID="$(id -u)"
AGENT_GID="$(id -g)"

# Building as root would make the "agent" account inside the container root too, which
# defeats the sandbox. sudo is a foreseeable reach when Docker is not in the caller's
# group; the real fix is group membership, not privilege. container/Dockerfile refuses
# this too, so a direct `docker compose build` bypassing this wrapper is still caught.
if [ "$AGENT_UID" -eq 0 ] || [ "$AGENT_GID" -eq 0 ]; then
  echo "sandbox.sh: refusing to run as root (uid/gid 0)." >&2
  echo "The sandbox's 'agent' user would then be root, defeating the sandbox." >&2
  echo "If Docker needs elevated permissions, add your user to the docker group" >&2
  echo "instead of running this with sudo." >&2
  exit 1
fi

# Whether a word has the shape of a version: three numbers separated by dots, optionally
# followed by a hyphen and a pre-release part, which is accepted because a harness may
# publish such versions, as OpenCode does. A version becomes part of an `npm install` that runs as root
# in the build, so nothing of another shape is passed on.
is_version() {
  local shape='^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$'
  # The ranges of the shape are those of ASCII only in this locale.
  local LC_ALL=C
  [[ "$1" =~ $shape ]]
}

# Whether a word is a version of the harness at an index: one of the shape of an npm
# version, or for a harness its vendor installs, one of the shape its module
# gives. A version becomes part of an install that runs as root in the build, so nothing
# of another shape is passed on.
version_fits() {
  local index="$1" shape="${harness_shapes[$1]}"
  if [ -z "$shape" ]; then
    is_version "$2"
    return
  fi
  # The ranges of the shape are those of ASCII only in this locale.
  local LC_ALL=C
  [[ "$2" =~ $shape ]]
}

# The first word of the first line of what npm printed, when that is a version. Fails
# when it is not.
version_printed() {
  local word
  # read takes the first line only.
  read -r word rest <<< "$1"
  is_version "$word" || return 1
  echo "$word"
}

# What the host's command reports as its version, when the command exits 0, read from
# what it printed by the harness's module, since harnesses print it in forms of their
# own. Prints nothing for a command that is not on the PATH, and fails for one that is
# there and gave no version.
host_version() {
  local harness_command="$1" name="$2" index="$3" output version
  type -P "$harness_command" >/dev/null || return 0
  output="$("$harness_command" --version </dev/null 2>/dev/null)" || return 1
  version="$(node "$here/../scripts/agentrite-sandbox.mjs" version "$name" <<< "$output")" || return 1
  version_fits "$index" "$version" || return 1
  echo "$version"
}

# Prints the host's version of a harness, or nothing when the host does not have it. A
# command that is there and gives no version counts as not installed, and is named: the
# sandbox would otherwise be unaccountably not on the host's version.
installed_version() {
  local harness_command="$1" harness="$2" name="$3" index="$4" version
  if ! version="$(host_version "$harness_command" "$name" "$index")"; then
    echo "sandbox.sh: '$harness_command --version' printed no version," \
      "so $harness counts as not installed on the host." >&2
    return 0
  fi
  echo "$version"
}

# Prints the latest published version of a harness's package, as npm on the host gives
# it. Without retries, which a registry that refuses the connection would otherwise take
# over a minute of. Fails, saying how to get past it, when there is none to be had: no
# npm on the PATH, a command that fails, or output that is not a version.
latest_published() {
  local harness="$1" package="$2" argument="$3" output version
  output="$(npm view "$package" version --fetch-retries=0 </dev/null 2>/dev/null)" || output=""
  if ! version="$(version_printed "$output")"; then
    echo "sandbox.sh: could not find the latest published version of $harness:" \
      "'npm view $package version' gave none." >&2
    echo "Give a version in sandbox/compose.project.yml, under services.sandbox.build.args as $argument," \
      "or install $harness on the host." >&2
    return 1
  fi
  echo "$version"
}

# Prints the latest version of a harness its vendor installs, as the vendor's list or
# manifest gives it: it is read with curl on the host, and the harness's module reads the
# version in it. Without a long wait for a vendor that does not answer. Fails, saying how
# to get past it, when there is none to be had: no curl on the PATH, an address that does
# not answer, or a text the module reads no version of. A harness of its latest release
# has no version of a project's or the host's to give instead, so it says to check the
# address.
latest_listed() {
  local harness="$1" name="$2" list="$3" argument="$4" index="$5" install="$6" output version
  output="$(curl -fsSL --max-time 30 -- "$list" </dev/null 2>/dev/null)" || output=""
  version="$(node "$here/../scripts/agentrite-sandbox.mjs" latest "$name" <<< "$output")" || version=""
  if ! version_fits "$index" "$version"; then
    if [ "$install" = latest ]; then
      echo "sandbox.sh: could not find the latest release of $harness: '$list' gave none." >&2
      echo "The image holds the release the vendor's manifest names when it is built." \
        "Check that the host reaches that address, and start again." >&2
      return 1
    fi
    echo "sandbox.sh: could not find the latest version of $harness: '$list' gave none." >&2
    echo "Give a version in sandbox/compose.project.yml, under services.sandbox.build.args as $argument," \
      "or install $harness on the host." >&2
    return 1
  fi
  echo "$version"
}

# Says, for one harness, that the image is built again and why, when the version the
# image holds is not the wanted one. Fails when it is.
differs_from_image() {
  local harness="$1" held="$2" wanted="$3" origin="$4"
  [ "$held" != "$wanted" ] || return 1
  if [ -n "$held" ]; then
    echo "sandbox.sh: the image holds $harness $held and $wanted is wanted, from $origin. Rebuilding." >&2
  else
    echo "sandbox.sh: the image records no $harness version and $wanted is wanted, from $origin. Rebuilding." >&2
  fi
}

# Whether one harness makes a build due. With a version from the project or the host,
# when the image holds another. With neither, which an empty origin says, only when the
# image records no version of it: the sandbox otherwise keeps the one it has.
needs_build() {
  local harness="$1" held="$2" wanted="$3" origin="$4" index="$5"
  if [ -z "$origin" ]; then
    if version_fits "$index" "$held"; then return 1; fi
    return 0
  fi
  differs_from_image "$harness" "$held" "$wanted" "$origin"
}

# Whether Docker has a container running under the run's name. Fails with 2, and
# says so, when Docker could not be asked: that says nothing of the container, which
# may be running.
container_running() {
  local found
  if ! found="$(docker ps --quiet --filter "name=^/$container_name\$")"; then
    echo "sandbox.sh: could not ask Docker whether the container $container_name is running." >&2
    return 2
  fi
  [ -n "$found" ]
}

# Asks Compose for the configuration it merges from both files, and sets from it: the
# image name, the Compose project's name, and, in project_versions, the version of each
# harness of the project that the project's file gives under its build argument, which
# stands above the host's. For this one question Compose is handed a marker in place of
# every value it requires of the wrapper, the harnesses' and the kit's version, which
# --connect asks before they are known. The base file gives no version of a harness, so
# an argument that is there is the project's, also when it equals the host's, and the
# marker is printed for one that is not. A value with a line break is printed as JSON,
# so that no line is split and no shape of a version matches it. Captured first, so
# that a configuration Compose refuses stops here with Compose's own error. node reads
# the result; the host has node for npm already.
#
# A service named agent is looked for first, because the kit's file configures none: the
# only one there is the project's, from before the sandbox was named. Compose merges it
# beside the kit's service sandbox without an error, and sandbox then has none of the
# image name, the limits, the allowlist and the harness versions the project gave, so the
# sandbox would start without them and say nothing.
#
# The harnesses' build arguments, KIT_ALLOWLIST and MODEL_SERVER_ADMITTED are the kit's
# to set, from the harnesses' modules and from modelServer of agentrite.json, so a
# project's file that sets one is refused: the merged value is then not the marker, or
# for KIT_ALLOWLIST not the block the kit's file writes, read from that file with the
# marker in place of the hosts of the harnesses.
unheld="sandbox.sh/no-version-from-the-project"
read_merged_configuration() {
  local config merged line
  config="$(SANDBOX_HARNESS_PACKAGES="$unheld" SANDBOX_HARNESS_INSTALLS="$unheld" \
    SANDBOX_HARNESS_RECORD="$unheld" SANDBOX_HARNESS_DIRECTORIES="$unheld" SANDBOX_HARNESS_ALLOWLIST="$unheld" \
    SANDBOX_MODEL_SERVER_ADMITTED="$unheld" SANDBOX_AGENTRITE_VERSION="$unheld" \
    "${compose[@]}" config --format json)"
  # The text in single quotes is JavaScript, which the shell is to leave as it is.
  # shellcheck disable=SC2016
  merged="$(node -e '
    const [baseFile, marker, ...versionArguments] = process.argv.slice(1);
    let json = "";
    process.stdin.on("data", (chunk) => (json += chunk));
    process.stdin.on("end", () => {
      const merged = JSON.parse(json);
      if (merged.services.agent) {
        console.log("refused");
        return;
      }
      const sandbox = merged.services.sandbox;
      const args = sandbox.build?.args ?? {};
      const environment = sandbox.environment ?? {};
      const builds = ["HARNESS_PACKAGES", "HARNESS_INSTALLS", "HARNESS_RECORD", "HARNESS_DIRECTORIES"];
      const kitSet = builds.find((name) => args[name] !== marker);
      if (kitSet !== undefined) {
        console.log(`kit-set ${kitSet}`);
        return;
      }
      if (environment.MODEL_SERVER_ADMITTED !== marker) {
        console.log("kit-set-model-server");
        return;
      }
      const lines = require("fs").readFileSync(baseFile, "utf-8").split("\n");
      const block = [];
      for (const line of lines.slice(lines.indexOf("      KIT_ALLOWLIST: |") + 1)) {
        if (line.trim() !== "" && !line.startsWith("        ")) break;
        block.push(line.slice(8));
      }
      while (block.length > 0 && block.at(-1) === "") block.pop();
      const kitAllowlist = `${block.join("\n").replace(/\$\{SANDBOX_HARNESS_ALLOWLIST:\?[^}]*\}/, marker)}\n`;
      if (environment.KIT_ALLOWLIST !== kitAllowlist) {
        console.log("kit-set KIT_ALLOWLIST");
        return;
      }
      const versions = versionArguments.map((name) => {
        if (args[name] === undefined) return marker;
        const value = String(args[name] ?? "");
        return /[\n\r]/.test(value) ? JSON.stringify(value) : value;
      });
      // The last line ends the versions, so that the shell keeps a version that is empty.
      console.log(["merged", sandbox.image, merged.name, ...versions, "sandbox.sh/end-of-the-versions"].join("\n"));
    });
  ' "$here/compose.yml" "$unheld" ${harness_arguments[@]+"${harness_arguments[@]}"} <<< "$config")"
  if [ "$merged" = "refused" ]; then
    echo "sandbox.sh: $project_compose configures a service named agent." >&2
    echo "The service is named sandbox, so rename agent: under services: to sandbox: in that file." >&2
    exit 1
  fi
  if [ "$merged" = "kit-set-model-server" ]; then
    echo "sandbox.sh: $project_compose sets MODEL_SERVER_ADMITTED, which is the kit's to set." >&2
    echo "Remove MODEL_SERVER_ADMITTED from $project_compose." >&2
    echo 'The local model server is admitted by "modelServer" in agentrite.json instead.' >&2
    exit 1
  fi
  if [[ "$merged" == "kit-set "* ]]; then
    echo "sandbox.sh: $project_compose sets ${merged#kit-set }, which is the kit's to set." >&2
    echo "Remove it from that file." >&2
    exit 1
  fi
  project_versions=()
  {
    # The first line has been acted on above, and is read to get to the next.
    # shellcheck disable=SC2034
    read -r outcome
    read -r image
    read -r project
    while read -r line && [ "$line" != sandbox.sh/end-of-the-versions ]; do
      project_versions+=("$line")
    done
  } <<< "$merged"
}

# The label that records on the image which content of the project's sandbox/Dockerfile
# it was built from: sha256: and the SHA-256 of the file's bytes, in hex.
project_dockerfile_label="com.ritenoar.agentrite.project-dockerfile"

# Prints the content of the project's file that the image records, or nothing for an
# image built from none. A value of another shape is none, which is what Docker prints for
# an image without labels. Fails when there is no image.
recorded_project_dockerfile() {
  local recorded shape='^sha256:[0-9a-f]{64}$'
  recorded="$(docker image inspect --format "{{ index .Config.Labels \"$project_dockerfile_label\" }}" \
    "$image" 2>/dev/null)" || return 1
  if [[ "$recorded" =~ $shape ]]; then
    echo "$recorded"
  fi
}

# Refuses, with 1, an image that would start otherwise than the kit's image: one whose
# entrypoint, command, user or working directory the project's file changed. Each that
# differs is named with both values, an empty one as none.
refuse_changed_start() {
  local format='{{json .Config.Entrypoint}}{{"\n"}}{{json .Config.Cmd}}{{"\n"}}'
  format="$format"'{{.Config.User}}{{"\n"}}{{.Config.WorkingDir}}'
  local whats=(entrypoint command user "working directory")
  local instructions=(ENTRYPOINT CMD USER WORKDIR)
  local settings kit_settings index value kit_value named=""
  settings="$(docker image inspect --format "$format" "$image")"
  kit_settings="$(docker image inspect --format "$format" "$kit_image")"
  # read takes one line of each at a time, an empty one included.
  for index in 0 1 2 3; do
    read -r value <&3
    read -r kit_value <&4
    [ "$value" != "$kit_value" ] || continue
    echo "sandbox.sh: the image $image has the ${whats[$index]} $(shown "$value")," \
      "and the kit's image $kit_image has $(shown "$kit_value")." >&2
    named="${named:+$named, }${instructions[$index]}"
  done 3<<< "$settings" 4<<< "$kit_settings"
  [ -n "$named" ] || return 0
  echo "The kit's entrypoint is what installs the firewall and drops to the agent, so nothing was started." >&2
  echo "Remove from sandbox/Dockerfile the instructions that set what differs: $named." \
    "Then start again, which builds the image anew." >&2
  exit 1
}

# A value of the image's configuration as the refusal writes it: none for one not set.
shown() {
  case "$1" in
    "" | null) echo none ;;
    *) echo "$1" ;;
  esac
}

# Prints the name of the container of a unit run: the Compose project's name, a dash and
# the branch, with every character a container's name cannot hold made a dash.
unit_container_name() {
  local name="$1-$2"
  echo "${name//[^A-Za-z0-9_.-]/-}"
}

# The terminal the wrapper was started from, for the command: its TERM, which names the
# terminal, and its COLORTERM, which a terminal that shows 24-bit colour may set to say
# so. Programs that draw in a terminal read the two to learn what it shows, and Docker
# gives a container with a terminal TERM=xterm and no COLORTERM, which tells OpenCode to
# send 24-bit colour to a terminal that may show only 256. A variable that is not in the
# wrapper's environment, or is empty there, is the shell's to lack, and the command is
# given none of it. Whether it is in the environment is asked of declare, and not read
# from its value: bash gives a shell started without TERM a TERM=dumb of its own, which
# it does not export and which is not the host's.
from_environment() {
  [[ "$(declare -p "$1" 2>/dev/null)" == "declare -x $1="* ]] && [ -n "${!1}" ]
}

# --connect ends here, before the host's harnesses are asked for a version, a build is
# weighed or a directory is made: it runs the command in the container of the unit's
# run, beside what runs there, and the wrapper becomes that call, so its status is the
# command's. The container's name is the one the unit run gave it, and a container that
# is not running under it says that no run is under way.
#
# What the command is given is what the first command of the container has, which this
# call holds a second time: the user is the one container/entrypoint.sh becomes, named
# with no group so that Docker takes its groups from the container's own account files,
# HOME, USER and LOGNAME are the values the entrypoint exports, /work is the
# working_dir of container/compose.yml, and bash is the CMD of container/Dockerfile. No
# PATH is given, so the command has the container's, which is the image's and the one
# the entrypoint hands the first command. A test in tests/sandbox-unit-run-connect.test.mjs
# reads the three files and holds this call against them. Without --user the command
# would be root, with the capabilities the container is given. The command runs through
# known-terminal.sh, as the entrypoint runs the first, so that a TERM the image does not
# describe is replaced.
# TERM and COLORTERM are not the first command's but those of this wrapper's shell,
# since --connect may be run from another terminal.
#
# Standard input is always passed on, so that a command a script runs can be given
# input. A terminal only when the wrapper has one on both its input and its output:
# Docker refuses a terminal without one on its input, and a terminal's line endings do
# not belong in a pipe.
if [ "$connect" -eq 1 ]; then
  read_merged_configuration
  container_name="$(unit_container_name "$project" "$branch")"
  running=0
  container_running || running=$?
  if [ "$running" -eq 1 ]; then
    echo "sandbox.sh: no run is under way for '$unit_given': the container $container_name is not running." >&2
    echo "Start one with 'sandbox.sh $unit_given'." >&2
    exit 1
  fi
  if [ "$running" -eq 2 ]; then
    echo "Nothing was run." >&2
    exit 1
  fi
  [ $# -gt 0 ] || set -- "$default_command"
  terminal=()
  if [ -t 0 ] && [ -t 1 ]; then
    terminal=(--tty)
  fi
  # A command of docker exec inherits the TERM and COLORTERM the run's container was
  # started with, unless it is given its own, and Docker cannot remove a variable. So
  # both are given in every call: this shell's, or empty for one it lacks, which
  # known-terminal.sh removes. A TERM it lacks on a terminal is xterm, which is what
  # Docker gives a command on a terminal when nothing else gives it one.
  connected_term=""
  if from_environment TERM; then
    connected_term="$TERM"
  elif [ "${#terminal[@]}" -gt 0 ]; then
    connected_term=xterm
  fi
  connected_colorterm=""
  ! from_environment COLORTERM || connected_colorterm="$COLORTERM"
  exec docker exec --interactive ${terminal[@]+"${terminal[@]}"} --user agent --workdir /work \
    --env HOME=/home/agent --env USER=agent --env LOGNAME=agent \
    --env "TERM=$connected_term" --env "COLORTERM=$connected_colorterm" \
    "$container_name" /usr/local/bin/known-terminal.sh "$@"
fi

# The version of the installed kit, from the package.json beside this container/
# directory: node_modules/agentrite/package.json in a project, and the repository's own
# for sandbox-dev.sh. The image records the version it was built from, and is built
# again for another, since compose.yml, which is read from the installed kit, names
# files that the image holds. node reads it; the host has node for npm already.
kit_manifest="$(cd "$here/.." && pwd)/package.json"
kit_version="$(node -e '
  try {
    const { version } = JSON.parse(require("fs").readFileSync(process.argv[1], "utf-8"));
    if (typeof version === "string") process.stdout.write(version);
  } catch {}
' "$kit_manifest")"
if ! is_version "$kit_version"; then
  echo "sandbox.sh: could not read the version of the kit from $kit_manifest." >&2
  echo "Install the project's dependencies again, as with npm ci, and start the sandbox again." >&2
  exit 1
fi

harness_hosts=()
for ((index = 0; index < ${#harness_names[@]}; index++)); do
  harness_hosts+=("$(installed_version "${harness_commands[$index]}" "${harness_titles[$index]}" \
    "${harness_names[$index]}" "$index")")
done

read_merged_configuration

# A unit run has one clone and one container for each Compose project and branch. The
# container's name is the lock: while Docker says it is running, a second run for the
# branch is refused. Both refusals come here, before a build and before the registry is
# asked, which a run that is refused has no use for.
if [ -n "$branch" ]; then
  container_name="$(unit_container_name "$project" "$branch")"
  clone="${XDG_STATE_HOME:-${HOME:?}/.local/state}/agentrite/$project/$branch"
  running=0
  container_running || running=$?
  if [ "$running" -eq 0 ]; then
    echo "sandbox.sh: the container $container_name is running, so a run for $branch is under way." >&2
    echo "Two runs never work on one branch. Wait for it, or stop it with 'docker stop $container_name'." >&2
    echo "To run a command beside it: 'sandbox.sh --connect $unit_given [COMMAND...]'." >&2
    exit 1
  fi
  if [ "$running" -eq 2 ]; then
    echo "Nothing was started." >&2
    exit 1
  fi
  refuse_unlanded "$root" "$branch" "$clone" || exit 1
  # A new clone takes the default branch along, which is read as when a branch is cut.
  default_branch=""
  if clone_is_new "$clone" && ! default_branch="$(node "$settings_reader" "$root")"; then
    echo "sandbox.sh: so no clone is made for '$unit_given'." >&2
    exit 1
  fi
fi

# The project's own Dockerfile, when it has one, and the content it is built from. The
# kit's image is then kept under a name of its own, the base of the project's file, and
# the image the sandbox runs is the project's file built on it. node computes the digest;
# the host has node for npm already.
project_dockerfile="$root/sandbox/Dockerfile"
project_dockerfile_digest=""
kit_image="$image"
if [ -f "$project_dockerfile" ]; then
  project_dockerfile_digest="sha256:$(node -e '
    const { createHash } = require("crypto");
    process.stdout.write(createHash("sha256").update(require("fs").readFileSync(process.argv[1])).digest("hex"));
  ' "$project_dockerfile")"
  kit_image="$image-base"
fi

# The wanted version of each harness and where it comes from. An origin left empty says
# that neither the project nor the host gives one. A version the project's file gives
# becomes part of an install that runs as root in the build, so one of another shape than
# its harness's version is refused here, before anything is built, and so is one that the
# harness's module refuses, as a version of OpenCode below 2.
harness_wanted=()
harness_origins=()
for ((index = 0; index < ${#harness_names[@]}; index++)); do
  wanted="${project_versions[$index]}"
  origin="the project's compose file"
  if [ "${harness_installs[$index]}" = latest ]; then
    # The image holds the latest release its vendor publishes when it is built, so no
    # version of a project's or the host's is wanted, and a project's is refused rather
    # than ignored.
    if [ "$wanted" != "$unheld" ]; then
      echo "sandbox.sh: sandbox/compose.project.yml gives ${harness_arguments[$index]}, and" \
        "${harness_titles[$index]} is installed at its latest release when the image is built," \
        "so no version of it can be held." >&2
      echo "Remove ${harness_arguments[$index]} from sandbox/compose.project.yml." >&2
      exit 1
    fi
    wanted=""
    origin=""
  elif [ "$wanted" = "$unheld" ]; then
    wanted="${harness_hosts[$index]}"
    origin="${wanted:+the host}"
  elif ! version_fits "$index" "$wanted"; then
    echo "sandbox.sh: sandbox/compose.project.yml gives ${harness_arguments[$index]} as '$wanted'," \
      "which is not a version." >&2
    if [ -z "${harness_shapes[$index]}" ]; then
      echo "Give an exact version, as 1.2.3." >&2
    else
      echo "Give an exact version of the shape ${harness_shapes[$index]}." >&2
    fi
    exit 1
  fi
  # A version the harness's module cannot hold is refused before anything is built or the registry asked.
  if [ -n "$origin" ]; then
    refusal_origin=project
    [ "$origin" != "the host" ] || refusal_origin=host
    version_refusal="$(node "$here/../scripts/agentrite-sandbox.mjs" refusal "${harness_names[$index]}" \
      "$refusal_origin" "$wanted")" || exit 1
    if [ -n "$version_refusal" ]; then
      echo "sandbox.sh: $version_refusal." >&2
      exit 1
    fi
  fi
  harness_wanted+=("$wanted")
  harness_origins+=("$origin")
done

# Whether a word of the image's label is a version it records: not empty, and holding
# nothing but letters, digits, dots and hyphens.
is_recorded_version() {
  local shape='^[0-9A-Za-z.-]+$'
  # The ranges of the shape are those of ASCII only in this locale.
  local LC_ALL=C
  [[ "$1" =~ $shape ]]
}

# The names of a list of harnesses as a message writes them: claude, opencode and codex.
names_joined() {
  local joined="" index
  for ((index = 1; index <= $#; index++)); do
    if [ "$index" -eq 1 ]; then
      joined="${!index}"
    elif [ "$index" -eq $# ]; then
      joined="$joined and ${!index}"
    else
      joined="$joined, ${!index}"
    fi
  done
  echo "$joined"
}

# Build the kit's image on --rebuild, when there is none, when the harnesses it holds are
# not the project's, when a harness needs it, or when the image was built from another
# kit than the installed one or records none, which the two labels of the kit's image
# say, and, without a project's file, when the image was built from one. The label of
# the harnesses holds the words <name>@<version>, and a word whose version is empty or
# holds a character other than a letter, a digit, a dot and a hyphen counts as a harness
# not recorded. Whether a version it holds is the one wanted is judged by the shape of its
# harness. A build that fails ends the wrapper: the image that exists holds versions
# nobody asked for.
build="$rebuild"
harness_held=()
if [ "$build" -eq 0 ]; then
  labels='{{ index .Config.Labels "com.ritenoar.agentrite.harnesses" }}'
  labels="$labels|"'{{ index .Config.Labels "com.ritenoar.agentrite.kit-version" }}'
  if held="$(docker image inspect --format "$labels" "$kit_image" 2>/dev/null)"; then
    kit_held="${held##*|}"
    record_words=()
    read -r -a record_words <<< "${held%|*}"
    held_names=()
    held_versions=()
    for word in ${record_words[@]+"${record_words[@]}"}; do
      { [[ "$word" == *@* ]] && is_recorded_version "${word#*@}"; } || continue
      held_names+=("${word%%@*}")
      held_versions+=("${word#*@}")
    done
    if [ "${#held_names[@]}" -gt 0 ] && [ "${held_names[*]}" != "${harness_names[*]}" ]; then
      echo "sandbox.sh: the image holds the harnesses $(names_joined "${held_names[@]}")," \
        "and agentrite.json names $(names_joined "${harness_names[@]}"). Rebuilding." >&2
      build=1
    fi
    for ((index = 0; index < ${#harness_names[@]}; index++)); do
      held_version=""
      for ((record = 0; record < ${#held_names[@]}; record++)); do
        [ "${held_names[$record]}" != "${harness_names[$index]}" ] || held_version="${held_versions[$record]}"
      done
      harness_held+=("$held_version")
      if needs_build "${harness_titles[$index]}" "$held_version" "${harness_wanted[$index]}" \
        "${harness_origins[$index]}" "$index"; then
        build=1
      fi
    done
    if [ -z "$kit_held" ]; then
      echo "sandbox.sh: the image records no kit version and $kit_version is installed. Rebuilding." >&2
      build=1
    elif [ "$kit_held" != "$kit_version" ]; then
      echo "sandbox.sh: the image was built from the kit $kit_held and $kit_version is installed. Rebuilding." >&2
      build=1
    fi
  else
    build=1
  fi
fi
if [ "$build" -eq 0 ] && [ -z "$project_dockerfile_digest" ] && [ -n "$(recorded_project_dockerfile)" ]; then
  echo "sandbox.sh: the image was built from a sandbox/Dockerfile that is no longer there. Rebuilding." >&2
  build=1
fi

# Build the project's file when the kit's image is built, which it is built on, when there
# is no image, and when the image was built from another content of the file, or from
# none, as when the file was added since.
project_build=0
if [ -n "$project_dockerfile_digest" ]; then
  if ! recorded="$(recorded_project_dockerfile)"; then
    project_build=1
  elif [ "$recorded" != "$project_dockerfile_digest" ]; then
    echo "sandbox.sh: sandbox/Dockerfile is not the file the image was built from. Rebuilding." >&2
    project_build=1
  fi
  [ "$build" -eq 0 ] || project_build=1
fi

# A harness with a version from neither the project nor the host keeps the one the image
# holds, and gets the latest published one when a build is due. The registry, or the
# vendor's list, is asked only then: a start that builds nothing needs no network. When the latest cannot be
# found the wrapper stops, rather than run the image that exists, which would be a build
# that silently did not happen. Every harness is asked before any is named, so that no
# line says what an image is built with that is then not built.
harness_latest=()
for ((index = 0; index < ${#harness_names[@]}; index++)); do
  latest=""
  if [ -z "${harness_origins[$index]}" ]; then
    harness_wanted[$index]="${harness_held[$index]:-}"
    if [ "$build" -eq 1 ] && [ "${harness_installs[$index]}" != npm ]; then
      latest="$(latest_listed "${harness_titles[$index]}" "${harness_names[$index]}" \
        "${harness_lists[$index]}" "${harness_arguments[$index]}" "$index" "${harness_installs[$index]}")" || exit 1
      harness_wanted[$index]="$latest"
    elif [ "$build" -eq 1 ]; then
      latest="$(latest_published "${harness_titles[$index]}" "${harness_details[$index]}" \
        "${harness_arguments[$index]}")" || exit 1
      harness_wanted[$index]="$latest"
    fi
  fi
  harness_latest+=("$latest")
done
for ((index = 0; index < ${#harness_names[@]}; index++)); do
  if [ -z "${harness_latest[$index]}" ]; then
    :
  elif [ "${harness_installs[$index]}" = latest ]; then
    echo "sandbox.sh: the image is built with the latest release of ${harness_titles[$index]}," \
      "${harness_latest[$index]}, which its vendor's manifest names." >&2
  else
    echo "sandbox.sh: neither the project nor the host gives a version of ${harness_titles[$index]}," \
      "so the image is built with the latest published, ${harness_latest[$index]}." >&2
  fi
  # The host's version is no source for such a harness, so a start that finds another one
  # says that the image holds what it holds. It is said whether or not a build follows.
  if [ "${harness_installs[$index]}" = latest ] && [ -n "${harness_hosts[$index]}" ] &&
    [ "${harness_hosts[$index]}" != "${harness_wanted[$index]}" ]; then
    echo "sandbox.sh: the host has ${harness_titles[$index]} ${harness_hosts[$index]} and the image" \
      "${harness_wanted[$index]}. The image holds the latest release when it was built, whatever the" \
      "host has, and --rebuild builds it with the latest." >&2
  fi
done

# What the base compose file takes from the wrapper for the harnesses and the kit: the npm
# packages at their versions, the words <name>@<version> of the harnesses their vendor's
# installer installs, the record of the harnesses and versions the image holds, the
# directories of their logs and of the session trace, the hosts the allowlist admits for
# them, each after a comment that says why, and the kit's version. Assigned whatever the
# caller's environment holds, so that nothing there is a source. The names are the wrapper's
# own: a harness may export variables of names of its own into the shells it starts, as
# Claude Code does those named CLAUDE_CODE_..., and agents run the wrapper from those.
harness_packages_wanted=()
harness_installs_wanted=()
harness_record=()
for ((index = 0; index < ${#harness_names[@]}; index++)); do
  if [ "${harness_installs[$index]}" != npm ]; then
    harness_installs_wanted+=("${harness_names[$index]}@${harness_wanted[$index]}")
  else
    harness_packages_wanted+=("${harness_details[$index]}@${harness_wanted[$index]}")
  fi
  harness_record+=("${harness_names[$index]}@${harness_wanted[$index]}")
done
newline=$'\n'
harness_allowlist=""
for ((index = 0; index < ${#allowed_hosts[@]}; index++)); do
  harness_allowlist="$harness_allowlist${harness_allowlist:+$newline}# ${allowed_reasons[$index]}"
  harness_allowlist="$harness_allowlist$newline${allowed_hosts[$index]}"
done
export SANDBOX_HARNESS_PACKAGES SANDBOX_HARNESS_INSTALLS SANDBOX_HARNESS_RECORD SANDBOX_HARNESS_DIRECTORIES
export SANDBOX_HARNESS_ALLOWLIST SANDBOX_AGENTRITE_VERSION SANDBOX_MODEL_SERVER_ADMITTED
SANDBOX_HARNESS_PACKAGES="${harness_packages_wanted[*]-}"
SANDBOX_HARNESS_INSTALLS="${harness_installs_wanted[*]-}"
SANDBOX_HARNESS_RECORD="${harness_record[*]}"
SANDBOX_HARNESS_DIRECTORIES="${log_directories[*]}"
SANDBOX_HARNESS_ALLOWLIST="$harness_allowlist"
SANDBOX_AGENTRITE_VERSION="$kit_version"
SANDBOX_MODEL_SERVER_ADMITTED="$model_server"

# Compose tags the kit's image with the image's name, and the project's file then takes
# that name over. The label is given here rather than in the file, so that one the file
# sets does not count. BuildKit's check of a FROM whose argument has no default is
# skipped: it warns of the two lines the file opens with, whose argument the kit always
# gives. A project build that fails leaves the kit's image under the name, without the
# label, so the next start builds it again.
if [ "$build" -eq 1 ]; then
  "${compose[@]}" build
  [ -z "$project_dockerfile_digest" ] || docker tag "$image" "$kit_image"
fi
if [ "$project_build" -eq 1 ]; then
  docker build --build-arg "AGENTRITE_IMAGE=$kit_image" \
    --build-arg BUILDKIT_DOCKERFILE_CHECK=skip=InvalidDefaultArgInFrom \
    --label "$project_dockerfile_label=$project_dockerfile_digest" \
    --file "$project_dockerfile" --tag "$image" "$root"
fi

# Checked at every start with the file, and not only after a build: an image refused once
# is refused until its file is corrected, since an unchanged file builds nothing.
[ -z "$project_dockerfile_digest" ] || refuse_changed_start

# The harnesses' logs and the session trace, on the host: the directories each harness's
# module names and that of the trace, from the project's log directory, which is named after
# the project root's directory and is the same whatever is mounted at /work. In it each has
# the place it has in a home, so a tool on the host reads it as a home that holds nothing
# else. Made here, as the developer, because Docker creates a mount's missing source as
# root, and only now, so that a run that was refused or whose build failed made none. The
# path is taken through cd and pwd because Docker reads a source that is not absolute as the
# name of a volume. Nothing above the directories is mounted. A harness that keeps its login
# in such a directory, as OpenCode does in its data directory, has it as a file of the host
# too.
mkdir -p "$logs" "${log_directories[@]/#/$logs/}"
logs="$(cd "$logs" && pwd)"

# The files a harness's module writes from the host, such as Claude Code's
# cleanupPeriodDays as a drop-in of its managed settings, which stand above the home
# volume's, so the agent cannot change it. Each is in the log directory, of which only
# the directories above are mounted, so the container reaches it through its read-only
# mount alone. Several runs of the project root may be under way or about to mount their
# file, so each content has a file of its own, named by the module after it, which no
# start changes or removes: a later start cannot give another content to a run, and
# Docker never finds a source gone, of which it would make a directory owned by root. The
# file is made by a rename, so that no start mounts it half written, and two starts that
# make it at once rename the same content. Readable by all, since mktemp makes it the
# developer's alone and the harness reads it as the agent.
for ((index = 0; index < ${#file_names[@]}; index++)); do
  harness_file="$logs/${file_names[$index]}"
  if [ ! -f "$harness_file" ]; then
    harness_file_new="$(mktemp "$harness_file.XXXXXX")"
    printf '%s\n' "${file_contents[$index]}" >"$harness_file_new"
    chmod 644 "$harness_file_new"
    mv -f "$harness_file_new" "$harness_file"
  fi
  mounts+=(--volume "$harness_file:${file_targets[$index]}:ro")
done

# The agent's home: the home volume, with the log directories mounted in it, or for a
# variant a directory of its own, which holds its logs where the volume has their mounts.
home_volume="${project}_agent-home"
variant_home=""
if [ -n "$branch" ] && is_variant_branch "$branch"; then
  # In a variable, since bash takes a ~ written in the replacement as the home directory.
  tilde='~'
  variant_key="${branch//\//$tilde}"
  variant_home="$logs/variants/$variant_key"
  # The entrypoint takes a variant's home that Docker shows as root's, as it shows a directory of the host on macOS.
  mounts+=(--env SANDBOX_VARIANT_HOME=1 --volume "$variant_home:/home/agent")
else
  mounts+=(--volume "$home_volume:/home/agent")
  for directory in "${log_directories[@]}"; do
    mounts+=(--volume "$logs/$directory:/home/agent/$directory")
  done
fi

# Makes a mount point, or the missing source of a mount, since Docker would make it as
# root on the host. The directories above it are made as the developer, and so is what is
# made last: a directory, or a file, empty, when it is missing; a file there is left as it
# is, and the mount stands over it. The agent writes below $1, so nothing is followed there:
# a link, or a place that holds anything but what belongs there, refuses the start. $1 is
# the directory on the host, $2 the path below it, $3 what is made last, `file` or
# `directory`, and $4 what the refusal says the sandbox does there. A directory is made
# with -p, since runs that start at once make the same ones.
make_mount_point() {
  local current="$1" remaining="$2" kind="$3" use="$4" component
  while [[ "$remaining" == */* ]]; do
    component="${remaining%%/*}"
    remaining="${remaining#*/}"
    current="$current/$component"
    if [ ! -L "$current" ] && [ ! -e "$current" ]; then mkdir -p -- "$current"; fi
    # What is above a file is refused in the words of the file.
    if [ -L "$current" ] || [ ! -d "$current" ]; then refuse_mount_point "$current" "$kind" "$use"; fi
  done
  current="$current/$remaining"
  if [ "$kind" = directory ]; then
    if [ ! -L "$current" ] && [ ! -e "$current" ]; then mkdir -p -- "$current"; fi
    if [ -L "$current" ] || [ ! -d "$current" ]; then refuse_mount_point "$current" "$kind" "$use"; fi
    return
  fi
  refuse_unless_file "$current" "$use"
  [ -e "$current" ] || : >"$current"
}

# Refuses the start when $1 is there and is a link or not a regular file.
refuse_unless_file() {
  if [ -L "$1" ] || { [ -e "$1" ] && [ ! -f "$1" ]; }; then refuse_mount_point "$1" file "$2"; fi
}

refuse_mount_point() {
  echo "sandbox.sh: $1 is a symbolic link or not a $2, and the sandbox $3 there." >&2
  echo "Remove it and start again." >&2
  exit 1
}

# Makes the .gitignore at $1 hold * and a line break alone, as the orchestrator makes the one
# of .orchestrator on the host, by a rename, so that no run reads it half written.
ignore_all() {
  local path="$1" held="" made
  refuse_unless_file "$path" "writes a file"
  # A read to a NUL byte succeeds only for a file that holds one, which * alone does not.
  if [ -f "$path" ] && ! IFS= read -r -d '' held <"$path" && [ "$held" = $'*\n' ]; then return; fi
  made="$(mktemp "$path.XXXXXX")"
  printf '*\n' >"$made"
  chmod 644 "$made"
  mv -f -- "$made" "$path"
}

if [ -n "$variant_home" ]; then
  make_mount_point "$logs" "variants/$variant_key" directory "mounts a variant's home"
  for directory in "${log_directories[@]}"; do
    make_mount_point "$variant_home" "$directory" directory "keeps a variant's logs"
  done
  make_mount_point "$logs" variant-logins directory "keeps the record of a variant's logins"
fi

# A variant's home is a directory of the host, so every mount in it needs its mount point
# made. In the home volume only those below a log directory, which is one, do.
for target in ${mount_targets[@]+"${mount_targets[@]}"}; do
  if [ -n "$variant_home" ]; then
    [[ "$target" != /home/agent/* ]] ||
      make_mount_point "$variant_home" "${target#/home/agent/}" file "mounts a file of the kit's"
    continue
  fi
  for directory in "${log_directories[@]}"; do
    [[ "$target" == "/home/agent/$directory/"* ]] || continue
    make_mount_point "$logs/$directory" "${target#"/home/agent/$directory/"}" file "mounts a file of the kit's"
  done
done

# Runs the image's script of a variant's home with $1, copy-in or copy-back, in a
# container of the run's image that mounts the home volume and the log directory, and for
# copy-in the variant's directory, alone, with no network, no capability and a root it
# cannot write. A link that a run left in one of them then leads nowhere else. It reads
# nothing of the caller's input, which is the command's.
variant_home_script() {
  local directory_arguments=("${log_directories[@]/#/log-directory=}")
  local mounted=(--volume "$home_volume:/home/agent" --volume "$logs:/shared/logs")
  local roots=(home=/home/agent logs=/shared/logs)
  if [ "$1" = copy-in ]; then
    mounted+=(--volume "$variant_home:/variant")
    roots+=(variant=/variant "state=/shared/logs/variant-logins/$variant_key")
  else
    roots+=(variants=/shared/logs/variants states=/shared/logs/variant-logins)
    [ -z "$variant_home" ] || roots+=("own=$variant_key")
  fi
  docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges:true \
    --user "$AGENT_UID:$AGENT_GID" --entrypoint /usr/local/bin/node "${mounted[@]}" \
    "$image" /usr/local/lib/agentrite/variant-home.mjs "$1" "${roots[@]}" \
    "${directory_arguments[@]}" ${shared_arguments[@]+"${shared_arguments[@]}"} </dev/null >&2
}

# What the paths the script names are on the host.
say_variant_paths() {
  echo "The paths it names are those of its container: /home/agent is the volume $home_volume" >&2
  echo "and /shared/logs is $logs.${variant_home:+ /variant is $variant_home.}" >&2
}

# Copies back, and says after what the script said what its paths are on the host, since it
# names them also where it passes a variant over and exits 0. A failure's caller says it.
copy_variants_back() {
  local said result=0
  said="$(variant_home_script copy-back 2>&1)" || result=$?
  [ -z "$said" ] || printf '%s\n' "$said" >&2
  [ "$result" -ne 0 ] || [ -z "$said" ] || say_variant_paths
  return "$result"
}

refuse_variant_copy() {
  echo "sandbox.sh: the $1 of the variant's home failed, so the run was not started." >&2
  say_variant_paths
  exit 1
}

# The run's own terminal: each of the two that the wrapper's shell has, and nothing of
# one it lacks, so that the command keeps what Docker gives it.
terminal_environment=()
! from_environment TERM || terminal_environment+=(--env "TERM=$TERM")
! from_environment COLORTERM || terminal_environment+=(--env "COLORTERM=$COLORTERM")

# The secrets the harnesses' modules took from the host are given to the command by name:
# --env NAME takes the value from the environment of the call, which the shell's builtin
# export puts them in right before it, so that no value is in a command line, which any
# user of the host can read.
secret_environment=()
for ((index = 0; index < ${#secret_names[@]}; index++)); do
  secret_environment+=(--env "${secret_names[$index]}")
done
export_secrets() {
  local index
  for ((index = 0; index < ${#secret_names[@]}; index++)); do
    export "${secret_names[$index]}=${secret_values[$index]}"
  done
}
unexport_secrets() {
  local name
  for name in ${secret_names[@]+"${secret_names[@]}"}; do
    unset "$name"
  done
}

# The wrapper sees the container out. An interrupt, a terminate and a hangup reach the
# container as they did, and the wrapper waits for it to end. Until the wrapper traps
# them, they end it and nothing is started, so the trap is set right before
# `docker compose run`. A signal between the two is still lost, which bash cannot
# prevent, and so is a SIGINT that was ignored when the wrapper started and arrives
# before Compose takes it. A trap that does nothing
# rather than an ignored signal, which the container's own process would inherit.
# Without a terminal, `docker compose run` ends on such a signal at once and can leave the
# container running, so the wrapper then has Docker stop it, and waits for that. It goes
# by the status of `docker compose run` and not by having noticed the signal: bash cannot
# trap one that was ignored when it started, as SIGINT is for a command that a script
# started in the background. A status of 0, as after Docker's detach keys, stops nothing.
# Runs the command given in a container named container_name, with the mounts of
# work_mounts at and under /work, and sets status to what Compose gave.
see_container_out() {
  export_secrets
  trap : INT TERM HUP
  status=0
  "${compose[@]}" run --rm --name "$container_name" \
    ${terminal_environment[@]+"${terminal_environment[@]}"} \
    ${harness_environment[@]+"${harness_environment[@]}"} \
    ${secret_environment[@]+"${secret_environment[@]}"} \
    "${work_mounts[@]}" \
    ${mounts[@]+"${mounts[@]}"} \
    sandbox "$@" || status=$?
  unexport_secrets
  case "$status" in
    129 | 130 | 143) ! container_running || docker stop --signal SIGTERM -t 30 "$container_name" >/dev/null || true ;;
  esac
}

# The logins that variants made or renewed are copied back before every run of a project
# that has a variant, since a variant whose container outlived its run was not copied back
# from. A variant's run is then given what the project has. A run that is of no variant
# goes on without the copy. Before the clone is made, so that a refused start leaves none.
if [ -d "$logs/variants" ] && ! copy_variants_back; then
  [ -z "$variant_home" ] || refuse_variant_copy copy-back
  echo "sandbox.sh: the logins of the variants were not copied back, and the next start tries again." >&2
  say_variant_paths
fi
[ -z "$variant_home" ] || variant_home_script copy-in || refuse_variant_copy copy-in

if [ -z "$branch" ]; then
  # A name of its own for each run, to stop it by: the process id keeps apart runs that go
  # on at once, and the random number a container that a crash left behind.
  container_name="$project-run-$$-$RANDOM"
  work_mounts=(--volume "$workdir:/work")
  see_container_out "$@"
  exit "$status"
fi

# A unit run mounts of .reviews and of .orchestrator only the directory of its own
# branch, so that it sees no other run's reviews and runs, and the human's list of accepted
# risks, read-only. A branch that names no unit has no directory of its own and gets
# neither. A sandbox-only project mounts nothing of the two, since both are the change
# process's, and gets neither directory. The directories are made here because Docker
# creates a mount's missing source and its missing mount point as root: those of the root
# before the clone is made, so that a refused start leaves none behind.
own=""
accepted_list=.reviews/security-accepted.md
if [ "$sandbox_only" -eq 0 ]; then
  if own="$(own_directory_of_branch "$branch")"; then
    make_mount_point "$root" ".reviews/$own" directory "mounts a directory of the run's"
    make_mount_point "$root" ".orchestrator/$own" directory "mounts a directory of the run's"
    ignore_all "$root/.orchestrator/.gitignore"
    refuse_unless_file "$root/$accepted_list" "mounts the list of accepted risks"
  else
    echo "sandbox.sh: the branch $branch is not named as a unit's branch is, <kind>-<unit directory> with" \
      "--<variant> for a variant, so neither .reviews nor .orchestrator is mounted." >&2
    echo "What the run writes there stays in its clone, and is lost when the clone is removed." >&2
  fi
fi

# The clone is made only now, so that a build that failed left none behind. A stopped
# container that a crash left under the name is removed, and Docker refuses to remove one
# that is running.
new_clone=0
! clone_is_new "$clone" || new_clone=1
prepare_clone "$root" "$branch" "$clone" "$default_branch"
# A new clone holds what is committed and no node_modules, so its dependencies are
# installed in the container, by the image's script, before the command. A clone that is
# resumed has what its earlier run left, and is used as it is.
if [ "$new_clone" -eq 1 ] && [ -f "$clone/package-lock.json" ]; then
  [ $# -gt 0 ] || set -- "$default_command"
  set -- /usr/local/bin/install-dependencies.sh "$@"
fi
work_mounts=(--volume "$clone:/work")
list_mounted=0
if [ -n "$own" ]; then
  for directory in ".reviews/$own" ".orchestrator/$own"; do
    make_mount_point "$clone" "$directory" directory "mounts a directory of the run's"
    work_mounts+=(--volume "$root/$directory:/work/$directory")
  done
  # The host's .gitignore is outside the run's own directory, so git in the container
  # reads one of the clone's, also before the orchestrator has run there.
  ignore_all "$clone/.orchestrator/.gitignore"
  if [ -f "$root/$accepted_list" ]; then
    make_mount_point "$clone" "$accepted_list" file "mounts the list of accepted risks"
    work_mounts+=(--volume "$root/$accepted_list:/work/$accepted_list:ro")
    list_mounted=1
  fi
fi
docker rm "$container_name" >/dev/null 2>&1 || true

see_container_out "$@"

# A container that outlived its `run`, as one does that the developer detached from or
# whose stop was cut short, still writes the clone, so nothing is fetched or removed under it, and neither when Docker
# cannot say whether it stopped.
running=0
container_running || running=$?
if [ "$running" -eq 0 ]; then
  echo "sandbox.sh: the container $container_name is still running, so nothing was fetched." >&2
  echo "Its clone is at $clone. Once it has stopped, the same command resumes the clone." >&2
  exit "$status"
fi
if [ "$running" -eq 2 ]; then
  echo "It may still be running, so nothing was fetched. Its clone is at $clone," >&2
  echo "and the same command resumes it." >&2
  [ "$status" -ne 0 ] || status=1
  exit "$status"
fi

if [ -n "$variant_home" ] && ! copy_variants_back; then
  echo "sandbox.sh: the logins of the variant were not copied back, and its next start tries again." >&2
  say_variant_paths
  [ "$status" -ne 0 ] || status=1
fi

# The empty mount point of the list is taken out, so that a branch that does not ignore
# .reviews has no file of the wrapper's that would keep the clone. Only after a run that
# mounted the list: the command of another may have written the file. An earlier run that
# left before this, as one the developer detached from, may have made it, so it is known
# by what it is: empty, and not committed by the branch.
mount_point="$clone/$accepted_list"
if [ "$list_mounted" -eq 1 ] && [ ! -L "$clone/.reviews" ] && [ -d "$clone/.reviews" ] &&
  [ ! -L "$mount_point" ] && [ -f "$mount_point" ] && [ ! -s "$mount_point" ] &&
  ! git -C "$root" cat-file -e "refs/heads/$branch:$accepted_list" 2>/dev/null; then
  rm -f -- "$mount_point"
fi

if ! land_clone "$root" "$branch" "$clone" && [ "$status" -eq 0 ]; then
  status=1
fi
exit "$status"
