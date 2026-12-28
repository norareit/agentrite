#!/usr/bin/env bash
# This repository's pre-commit hook: refuses a commit while rumdl, at .rumdl.toml, reports a staged Markdown file.
# "pre-commit.sh" under "Commands" of CONTRIBUTING.md describes it. It writes no file and stages nothing.

set -u -o pipefail

top=$(git rev-parse --show-toplevel) || exit 1
cd "$top" || exit 1
rumdl="$top/node_modules/rumdl/bin/rumdl"

# The index is the one git gives the hook, as the temporary one of `git commit -- <path>`.
staged_markdown() {
  git diff --cached --name-only -z --diff-filter=ACMR -- '*.md'
}

# Run once on its own, since the status of a process substitution is lost.
staged_markdown >/dev/null || exit 1
paths=()
while IFS= read -r -d '' path; do
  paths+=("$path")
done < <(staged_markdown)

[ "${#paths[@]}" -gt 0 ] || exit 0

if ! command -v node >/dev/null 2>&1; then
  echo "pre-commit: node is not on the PATH that git gives the hook, so the Markdown cannot be checked." >&2
  echo "Make node reachable from git, as by adding its directory to the PATH git is started with, and commit again." >&2
  exit 1
fi

if [ ! -f "$rumdl" ]; then
  echo "pre-commit: rumdl is not at $rumdl." >&2
  echo "Install the project's dependencies in this work tree, as with npm ci, and commit again." >&2
  exit 1
fi

reported=()
for path in "${paths[@]}"; do
  report=$(git cat-file blob ":0:$path" |
    node "$rumdl" check --no-cache --quiet --config "$top/.rumdl.toml" --stdin --stdin-filename "$path")
  status=$?
  [ "$status" -eq 0 ] && continue
  # rumdl that cannot run reports nothing on standard output, and says why on standard error.
  if [ -z "$report" ]; then
    echo "pre-commit: $path could not be judged, as the message above says. Correct that and commit again." >&2
    exit 1
  fi
  printf '%s\n' "$report" >&2
  reported+=("$path")
done

[ "${#reported[@]}" -gt 0 ] || exit 0

echo "pre-commit: rumdl reports these files. Run npx rumdl fmt on them, stage them and commit again:" >&2
printf '  %s\n' "${reported[@]}" >&2
exit 1
