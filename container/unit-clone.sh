# The git work of a unit run: the functions container/sandbox.sh calls to find the unit's
# branch, to make the clone it mounts at /work and to bring the work back. It also holds
# the git work of a run on a branch in a sandbox-only project, which finds or cuts the
# branch by its name alone and makes and brings back its clone as a unit run's. Sourced
# by the wrapper when it is given a variant, a unit or a branch, and holds no top-level
# code: the wrapper orders the steps and talks to Docker.
#
# It runs git, and node once, for the default branch, when a branch is cut.
#
# The clone is the agent's to write, its .git included, so nothing here runs git in
# it but as it is made, to fetch the default branch into it: git run in a repository
# runs what that repository's configuration and hooks say, and before any container has
# written the clone they are those git wrote. After that the clone is only ever the
# source of a fetch, which runs nothing of its own, and its tree is compared from the
# host's repository.

# Cuts the branch of a unit that the default branch holds and that has none, and prints
# its name. The unit is given by its digits, and is the one directory of changes/ on the
# default branch whose name opens with them and a dash. The default branch is given by
# its name, and is read as a local branch and as nothing else. The unit's branch is named
# after the kind in the unit's record and its directory, as process.md names a unit's
# branch, and is cut at the head of the default branch. Only that branch is read, never
# the working tree, and nothing is checked out, so what the host has checked out and what
# it has not committed do not matter and are left as they are. Says on standard error
# what it cut, because standard output is the branch's name. Says why and fails
# otherwise, with 1 when the default branch holds no such unit and 3 when it holds one
# that no branch can be cut for. A unit that is draft, implemented or cancelled on the
# default branch is one of those, and gets no branch: a draft unit gets one once it is
# approved there, and the work of an implemented or a cancelled one is done or dropped.
cut_unit_branch() {
  local root="$1" unit="$2" default_branch="$3" directories directory record line kind="" status="" prefix name
  local base="refs/heads/$default_branch"
  if ! git -C "$root" show-ref --verify --quiet "$base"; then
    say_no_default_branch "$unit" "$default_branch"
    return 3
  fi
  directories="$(git -C "$root" ls-tree -d --name-only "$base" changes/ | grep -E "^changes/$unit-")" \
    || directories=""
  if [ -z "$directories" ]; then
    echo "sandbox.sh: '$unit' names no local branch, by its name or as a unit's number." >&2
    echo "$default_branch holds no unit of that number in changes/, so there is no branch to cut." >&2
    return 1
  fi
  if [ "$(grep -c '' <<< "$directories")" -gt 1 ]; then
    echo "sandbox.sh: '$unit' names no local branch, and $default_branch holds more than one unit of that number:" >&2
    echo "  ${directories//$'\n'/$'\n'  }" >&2
    echo "So no branch is cut." >&2
    return 3
  fi
  directory="${directories#changes/}"
  record="changes/$directory/record.md"
  if ! git -C "$root" cat-file -e "$base:$record" 2>/dev/null; then
    echo "sandbox.sh: $record cannot be read on $default_branch, so no branch is cut for '$unit'." >&2
    return 3
  fi
  while IFS= read -r line; do
    if [ -z "$kind" ] && [[ "$line" =~ ^kind:[[:space:]]*([^[:space:]]+)[[:space:]]*$ ]]; then
      kind="${BASH_REMATCH[1]}"
    elif [ -z "$status" ] && [[ "$line" =~ ^status:[[:space:]]*([^[:space:]]+)[[:space:]]*$ ]]; then
      status="${BASH_REMATCH[1]}"
    fi
    if [ -n "$kind" ] && [ -n "$status" ]; then
      break
    fi
  done < <(git -C "$root" show "$base:$record")
  case "$status" in
    draft)
      echo "sandbox.sh: changes/$directory is draft on $default_branch and not approved, so no branch is cut" \
        "for it." >&2
      echo "Approve it on $default_branch with 'npx agentrite approve $directory', and run the same command again." >&2
      return 3
      ;;
    implemented)
      echo "sandbox.sh: changes/$directory is implemented on $default_branch, so its work is done and no branch is" \
        "cut for it." >&2
      echo "Undoing or correcting implemented work is a new unit that names $directory in supersedes." >&2
      return 3
      ;;
    cancelled)
      echo "sandbox.sh: changes/$directory is cancelled on $default_branch, so no branch is cut for it." >&2
      echo "Taking its idea up again is a new unit that names $directory in supersedes." >&2
      return 3
      ;;
  esac
  case "$kind" in
    feature) prefix="feature" ;;
    bug) prefix="bugfix" ;;
    task) prefix="task" ;;
    *)
      echo "sandbox.sh: $record on $default_branch names no kind the kit has, which are feature, bug and task," >&2
      echo "so no branch is cut for '$unit'." >&2
      return 3
      ;;
  esac
  name="$prefix-$directory"
  if ! git -C "$root" branch --quiet --no-track "$name" "$base"; then
    echo "sandbox.sh: cutting $name from $default_branch failed." >&2
    return 3
  fi
  echo "sandbox.sh: cut $name from $default_branch at $(git -C "$root" rev-parse --short "$base")," \
    "for changes/$directory." >&2
  echo "$name"
}

# Says that the name names no local branch and that the default branch, from which one
# would be cut, is no local branch either. It is the one wording of a missing default
# branch, for a unit and for a branch of a sandbox-only project.
say_no_default_branch() {
  local name="$1" default_branch="$2"
  echo "sandbox.sh: '$name' names no local branch, and there is no local branch $default_branch to cut one from." >&2
  echo "agentrite.json names $default_branch as the default branch." >&2
}

# Whether git takes the name as the name of a branch: as the full name of its ref, which
# refuses such as a space, '..', a part that ends in .lock and '@{', and as git branch
# takes it, which also refuses HEAD and a name that opens with a dash.
is_branch_name() {
  local root="$1" name="$2"
  git -C "$root" check-ref-format "refs/heads/$name" \
    && git -C "$root" check-ref-format --branch "$name" >/dev/null 2>&1
}

# Prints the name when it is the name of a local branch, and fails with 1, saying
# nothing, when it is not. Only that exact name is looked at: a sandbox-only project
# matches no number, and nothing of changes/ is read.
find_branch() {
  local root="$1" name="$2"
  git -C "$root" show-ref --verify --quiet "refs/heads/$name" 2>/dev/null || return 1
  echo "$name"
}

# Cuts the branch of the name at the head of the local default branch, with nothing
# checked out, as cut_unit_branch cuts, and prints its name. Says on standard error what
# it cut, because standard output is the branch's name. Says why and fails with 1 when
# there is no local default branch or the cut fails.
cut_branch() {
  local root="$1" name="$2" default_branch="$3"
  local base="refs/heads/$default_branch"
  if ! git -C "$root" show-ref --verify --quiet "$base"; then
    say_no_default_branch "$name" "$default_branch"
    return 1
  fi
  if ! git -C "$root" branch --quiet --no-track "$name" "$base"; then
    echo "sandbox.sh: cutting $name from $default_branch failed." >&2
    return 1
  fi
  echo "sandbox.sh: cut $name from $default_branch at $(git -C "$root" rev-parse --short "$base")." >&2
  echo "$name"
}

# Prints the branch of a run in a sandbox-only project: the local branch of the name
# when there is one, and otherwise a branch of that name, cut by cut_branch from the
# default branch. The default branch is read only then, as resolve_unit_branch reads it,
# by the reader given as the third argument. Says why and fails with 1 for a name git
# takes for no branch, for a file the reader refuses, and for a cut that fails.
resolve_branch() {
  local root="$1" name="$2" reader="$3" default_branch
  find_branch "$root" "$name" && return 0
  if ! is_branch_name "$root" "$name"; then
    echo "sandbox.sh: '$name' is not a name git takes for a branch, so no branch is cut." >&2
    return 1
  fi
  if ! default_branch="$(node "$reader" "$root")"; then
    echo "sandbox.sh: so no branch is cut for '$name'." >&2
    return 1
  fi
  cut_branch "$root" "$name" "$default_branch"
}

# Whether a branch is a variant's: a branch whose name holds two hyphens in a row. A
# unit's branch is in single hyphens, so the mark tells the two apart wherever it stands,
# and it is decided here and nowhere else.
is_variant_branch() {
  [[ "$1" == *--* ]]
}

# Whether a name is a variant's: words of lowercase letters and digits, joined by single hyphens.
is_variant_name() {
  local shape='^[a-z0-9]+(-[a-z0-9]+)*$'
  # The ranges of the shape are those of ASCII only in this locale.
  local LC_ALL=C
  [[ "$1" =~ $shape ]]
}

# Prints the name of the directory that a run on the branch keeps its reviews and its
# orchestrator runs in, below .reviews and .orchestrator: the branch as process.md names a
# unit's, without the prefix of the kind. Fails, printing nothing, for a branch that is not
# named so. The shape admits no / and no .., so the name is safe as a path below them.
own_directory_of_branch() {
  local shape='^(feature|bugfix|task)-([0-9]{4}-[a-z0-9]+(-[a-z0-9]+)*)(--(.*))?$'
  # The ranges of the shape are those of ASCII only in this locale.
  local LC_ALL=C
  [[ "$1" =~ $shape ]] || return 1
  local own="${BASH_REMATCH[2]}" suffix="${BASH_REMATCH[4]}" variant="${BASH_REMATCH[5]}"
  if [ -n "$suffix" ]; then
    is_variant_name "$variant" || return 1
  fi
  echo "$own$suffix"
}

# Prints the branch a unit names: the local branch of that name, or else, for a unit of
# digits only, the one local branch whose name holds it as a whole number, a variant's
# branch left out, so that a number names the unit's branch alone. Runs git in
# the host's repository only, and changes nothing there: it finds a branch and never
# cuts one. Fails with 1, and says nothing, when the unit names no branch, which is the
# caller's to say. Fails with 3, and lists them, when it names several.
find_unit_branch() {
  local root="$1" unit="$2" candidates="" candidate matches="" match
  if git -C "$root" show-ref --verify --quiet "refs/heads/$unit" 2>/dev/null; then
    echo "$unit"
    return 0
  fi
  if [[ "$unit" =~ ^[0-9]+$ ]]; then
    candidates="$(git -C "$root" for-each-ref --format='%(refname:short)' refs/heads \
      | grep -E "(^|[^0-9A-Za-z])$unit([^0-9A-Za-z]|\$)")" || candidates=""
  fi
  while IFS= read -r candidate; do
    [ -n "$candidate" ] || continue
    ! is_variant_branch "$candidate" || continue
    matches+="${matches:+$'\n'}$candidate"
  done <<< "$candidates"
  [ -n "$matches" ] || return 1
  if [ "$(grep -c '' <<< "$matches")" -gt 1 ]; then
    echo "sandbox.sh: '$unit' names more than one branch. Give one by its name:" >&2
    while read -r match; do
      echo "  $match" >&2
    done <<< "$matches"
    return 3
  fi
  echo "$matches"
}

# Prints the branch a unit names, as find_unit_branch finds it, whose failure for
# several branches is this function's too. A unit of digits that no branch holds gets
# its branch cut from the default branch, by cut_unit_branch, whose failures are this
# function's too. The default branch is read only then, from the agentrite.json in the
# working tree of the project root, by the reader that is given as the third argument:
# the kit's scripts/agentrite-settings.mjs, which node runs. A project with no file, or
# with one that is not valid, gets the reader's own message and no branch, with 3. Says
# why and fails otherwise, with 1 when no branch is named and 3 when several are.
resolve_unit_branch() {
  local root="$1" unit="$2" reader="$3" found=0 default_branch
  find_unit_branch "$root" "$unit" || found=$?
  [ "$found" -eq 1 ] || return "$found"
  if [[ "$unit" =~ ^[0-9]+$ ]]; then
    if ! default_branch="$(node "$reader" "$root")"; then
      echo "sandbox.sh: so no branch is cut for '$unit'." >&2
      return 3
    fi
    cut_unit_branch "$root" "$unit" "$default_branch"
    return
  fi
  echo "sandbox.sh: '$unit' names no local branch, by its name or as a unit's number." >&2
  echo "A unit's branch is cut from the default branch when the unit is given by its number." >&2
  return 1
}

# Prints the branch of a variant of a unit: the unit's branch, two hyphens and the
# variant's name. The branch is the local one of that name when there is one, and is
# run as it is. Otherwise it is cut at the commit the host's branch of the unit is at,
# with nothing checked out, as cut_unit_branch cuts, and says on standard error what it
# cut, because standard output is the branch's name. Fails with 3, and says so, when the
# cut fails.
resolve_variant_branch() {
  local root="$1" unit_branch="$2" name="$3"
  local variant="$unit_branch--$name"
  if git -C "$root" show-ref --verify --quiet "refs/heads/$variant"; then
    echo "$variant"
    return 0
  fi
  if ! git -C "$root" branch --quiet --no-track "$variant" "refs/heads/$unit_branch"; then
    echo "sandbox.sh: cutting $variant from $unit_branch failed." >&2
    return 3
  fi
  echo "sandbox.sh: cut $variant from $unit_branch at" \
    "$(git -C "$root" rev-parse --short "refs/heads/$unit_branch")." >&2
  echo "$variant"
}

# Prints the branch of a variant of a unit when that local branch exists, for --connect,
# which cuts nothing. Fails with 1, and says nothing, when there is none, which is the
# caller's to say.
find_variant_branch() {
  local root="$1" unit_branch="$2" name="$3"
  local variant="$unit_branch--$name"
  git -C "$root" show-ref --verify --quiet "refs/heads/$variant" || return 1
  echo "$variant"
}

# Whether no earlier run left a clone at the path, so that this run makes it anew.
clone_is_new() {
  [ ! -e "$1" ]
}

# Fails, saying what to do first, when a new clone would be made while sandbox/<branch>
# holds commits the branch lacks: they are an earlier run's, which the fetch after this
# run would overwrite.
refuse_unlanded() {
  local root="$1" branch="$2" clone="$3"
  local ref="refs/remotes/sandbox/$branch"
  clone_is_new "$clone" || return 0
  git -C "$root" show-ref --verify --quiet "$ref" || return 0
  [ -n "$(git -C "$root" rev-list --max-count=1 "refs/heads/$branch..$ref")" ] || return 0
  echo "sandbox.sh: sandbox/$branch holds commits of an earlier run that $branch does not have," >&2
  echo "and a new run would overwrite them. Merge it first, with 'git merge sandbox/$branch'," >&2
  echo "or delete it, with 'git branch --remotes --delete sandbox/$branch'." >&2
  return 1
}

# Makes the clone of the branch, or says that one is still there and is resumed as it
# is. A new clone holds its branch and the host's local default branch, as
# origin/<default branch>, and no other branch, no tag and no object that only something
# else reaches. --no-local makes git use the pack protocol, which sends what the refs it
# is asked for reach, where a clone from a path copies the host's whole object store, and
# so no hard link is made either: a hard-linked object is one file in both repositories,
# which the agent could rewrite. A single clone cannot take the default branch as well,
# so it is fetched in a call of its own. Without a local default branch the clone holds
# its branch alone, and a failed fetch leaves the clone at its path, which is said.
prepare_clone() {
  local root="$1" branch="$2" clone="$3" default_branch="$4"
  if ! clone_is_new "$clone"; then
    echo "sandbox.sh: resuming the clone of $branch that an earlier run left at $clone." >&2
    return 0
  fi
  mkdir -p "$(dirname "$clone")"
  # The remote is named origin whatever clone.defaultRemoteName says.
  git clone --quiet --no-local --single-branch --no-tags --origin origin --branch "$branch" -- "$root" "$clone"
  [ "$default_branch" != "$branch" ] || return 0
  git -C "$root" show-ref --verify --quiet "refs/heads/$default_branch" || return 0
  # --update-shallow: a host whose default branch is shallow beyond what the branch reaches
  # would otherwise warn, drop the ref and succeed.
  if ! git -C "$clone" fetch --quiet --no-tags --update-shallow origin \
    "+refs/heads/$default_branch:refs/remotes/origin/$default_branch"; then
    echo "sandbox.sh: fetching $default_branch into the clone of $branch failed." >&2
    echo "The clone is at $clone without origin/$default_branch. Discard it as 'Where things are kept on the host'" >&2
    echo "of SANDBOX.md says, and run the same command again." >&2
    return 1
  fi
}

# Moves the host's branch to sandbox/<branch> when that is a fast-forward, and removes
# sandbox/<branch> then. Fails when the branch cannot be fast-forwarded, and leaves both
# as they are. Where a reference-transaction hook of the host refused the move, leaves
# what git and the hook printed in hook_refusal, which is empty otherwise.
fast_forward_branch() {
  local root="$1" branch="$2"
  local ref="refs/remotes/sandbox/$branch"
  hook_refusal=""
  if ! git -C "$root" merge-base --is-ancestor "$ref" "refs/heads/$branch"; then
    move_branch "$root" "$branch" "$ref" || return 1
    echo "sandbox.sh: $branch is now at $(git -C "$root" rev-parse --short "refs/heads/$branch")." >&2
  fi
  git -C "$root" update-ref -d "$ref"
}

# Fast-forwards the branch to the ref. A branch that is checked out is moved by a merge,
# because git refuses to fetch into it, and its working tree follows. The merge is told
# not to overwrite an ignored file of the host with a file the commits add at its path,
# which git otherwise does without a word.
move_branch() {
  local root="$1" branch="$2" ref="$3" said status=0 saved
  if [ "$(git -C "$root" symbolic-ref --quiet HEAD || true)" != "refs/heads/$branch" ]; then
    said="$(LC_ALL=C git -C "$root" fetch --quiet . "$ref:refs/heads/$branch" 2>&1)" || status=$?
    note_hook_refusal "$said"
    # What a fetch says is shown for a hook's refusal alone, since the advice after it says enough.
    [ -z "$hook_refusal" ] || printf '%s\n' "$hook_refusal" >&2
    return "$status"
  fi
  # A merge writes the work tree and the index before the hooks are asked, and git does
  # not undo that when they refuse, so what it may write is copied first.
  saved="$(mktemp -d)" || return 1
  save_work_tree "$root" "$ref" "$saved" || { rm -rf "$saved"; return 1; }
  said="$(LC_ALL=C git -C "$root" merge --quiet --ff-only --no-overwrite-ignore "$ref" 2>&1)" || status=$?
  [ -z "$said" ] || printf '%s\n' "$said" >&2
  note_hook_refusal "$said"
  if [ "$status" -ne 0 ] && [ -n "$hook_refusal" ] && ! restore_work_tree "$root" "$saved"; then
    echo "sandbox.sh: the work tree and index of the host could not all be put back after the refused merge." >&2
    echo "Copies of what they held are in $saved: see 'git status' before the next commit." >&2
    return "$status"
  fi
  rm -rf "$saved"
  return "$status"
}

# Copies into $3 the index of the host and each file that a merge of $2 may write: those
# the commits change, and those the developer changed, which an autostash takes out of
# the work tree. A file is copied as it is, its mode and a link included, and one that is
# not there, or is there only through a link, is listed alone.
save_work_tree() {
  local root="$1" ref="$2" saved="$3" path
  cp -p "$(git_file "$root" index)" "$saved/index" || return 1
  {
    git -C "$root" diff --name-only --no-renames -z HEAD "$ref" -- &&
      git -C "$root" diff --name-only --no-renames -z HEAD --
  } >"$saved/paths" || return 1
  while IFS= read -r -d '' path; do
    file_at "$root" "$path" || continue
    mkdir -p "$(dirname "$saved/files/$path")" && cp -pPR "$root/$path" "$saved/files/$path" || return 1
  done <"$saved/paths"
}

# Puts back what save_work_tree copied into $2: first takes away the file at each listed
# path, with the directories that leaves empty, then copies the files back, so that
# nothing is written through a link the merge made. The autostash a refused merge leaves
# behind goes too, since the work tree holds its changes again.
restore_work_tree() {
  local root="$1" saved="$2" path status=0
  while IFS= read -r -d '' path; do
    ! file_at "$root" "$path" || remove_file "$root" "$path" || status=1
  done <"$saved/paths"
  while IFS= read -r -d '' path; do
    ! file_at "$saved/files" "$path" || copy_back "$saved" "$root" "$path" || status=1
  done <"$saved/paths"
  cp -p "$saved/index" "$(git_file "$root" index)" || status=1
  rm -f "$(git_file "$root" MERGE_AUTOSTASH)" || status=1
  return "$status"
}

# True when a file or a link is at the path $2 of $1, reached through no link.
file_at() {
  ! clone_path_unreachable "$1" "$2" && { [ -L "$1/$2" ] || [ -f "$1/$2" ]; }
}

# Removes the file at the path $2 of $1, and each directory above it that this empties.
remove_file() {
  local above="$2"
  rm -f "$1/$2" || return 1
  while [[ "$above" == */* ]]; do
    above="${above%/*}"
    rmdir "$1/$above" 2>/dev/null || return 0
  done
}

# Copies the file save_work_tree kept at the path $3 in $1 back into $2.
copy_back() {
  mkdir -p "$(dirname "$2/$3")" && ! clone_path_unreachable "$2" "$3" && cp -pPR "$1/files/$3" "$2/$3"
}

# Prints the path of a file of the git directory of the host.
git_file() {
  local path
  path="$(git -C "$1" rev-parse --git-path "$2")" || return 1
  [[ "$path" == /* ]] || path="$1/$path"
  printf '%s\n' "$path"
}

# Keeps in hook_refusal what git printed, where a hook refused to let a ref move.
note_hook_refusal() {
  [[ "$1" != *"fatal: ref updates aborted by hook"* ]] || hook_refusal="$1"
}

# Says why the host's branch was not moved to the commits of a run, and what to do, by
# what a hook printed in refusing the move, when one did.
say_not_forwarded() {
  local branch="$1" refusal=$'\n'"$2"
  if [[ "$refusal" == *$'\n'"$branch was not moved. Make these commits again"* ]]; then
    echo "sandbox.sh: $branch was not moved, and the commits of this run are at sandbox/$branch." >&2
    echo "Make those commits again without those lines before $branch is moved to them." >&2
  elif [[ "$refusal" == *$'\n'"reference-transaction:"* ]]; then
    echo "sandbox.sh: $branch was not moved: the commits of this run wait at sandbox/$branch." >&2
    echo "Merge them, with $branch checked out by 'git merge sandbox/$branch', once what the hook names is mended." >&2
  else
    echo "sandbox.sh: $branch cannot be fast-forwarded to the commits of this run, which are at sandbox/$branch." >&2
    echo "With $branch checked out, merge them with 'git merge sandbox/$branch'." >&2
  fi
}

# Prints a path of the clone, on a line of its own. A path that holds a control
# character is printed quoted, so that it can neither break the listing nor reach the
# terminal as one.
print_clone_path() {
  if [[ "$1" == *[[:cntrl:]]* ]]; then printf '%q\n' "$1"; else printf '%s\n' "$1"; fi
}

# True when a directory above the path $2 of the clone at $1 is a symbolic link, or is
# not a directory: the clone then has nothing at the path, and a file read through it
# would be read outside the clone.
clone_path_unreachable() {
  local clone="$1" above="$2"
  while [[ "$above" == */* ]]; do
    above="${above%/*}"
    if [ -L "$clone/$above" ] || [ ! -d "$clone/$above" ]; then return 0; fi
  done
  return 1
}

# Prints the files of the clone that are not committed: those whose bytes or whose
# executable bit differ from the commit, those of the commit the clone lacks, and those
# it has besides, ignored files apart. A file's bytes are compared as they are, and no
# conversion or filter of git is run, whatever the attributes in the clone, its .git,
# the commit or the host name: git would run a program the host's configuration names
# over files the agent wrote. The executable bit is compared unless core.fileMode of the
# host's repository is false. A link is compared by its target, which update-index takes
# as its content, and a submodule by there being a directory at its path. Every git call
# is asked of the host's repository with its own index in a scratch directory, so that
# ignored files are read as the host reads them and only files of the clone are read,
# and the host's own file system monitor, if it has one, is not asked about a tree that
# is not the host's. The files of the clone are read by bash and by git alone.
clone_changed_files() {
  local root="$1" clone="$2" commit="$3" git_dir scratch status=0 file_mode=true
  git_dir="$(git -C "$root" rev-parse --absolute-git-dir)" || return 1
  if [ "$(git --git-dir="$git_dir" config --type=bool --get core.fileMode)" = false ]; then
    file_mode=false
  fi
  scratch="$(mktemp -d)" || return 1
  clone_compare "$git_dir" "$clone" "$commit" "$scratch" "$file_mode" || status=1
  rm -rf "$scratch"
  return "$status"
}

# The comparison of clone_changed_files, with the scratch directory $4 to keep its
# indexes and listings in, and $5 false when the executable bit is not compared.
clone_compare() {
  local git_dir="$1" clone="$2" commit="$3" scratch="$4" file_mode="$5"
  local entry meta path mode object file id index
  local -a hashed=() hashed_ids=() links=() link_ids=()
  local git=(git -c core.fsmonitor=false -c core.symlinks=true --git-dir="$git_dir")
  "${git[@]}" ls-tree -r -z --full-tree "$commit" > "$scratch/tree" || return 1
  while IFS= read -r -d '' entry; do
    meta="${entry%%$'\t'*}" path="${entry#*$'\t'}"
    mode="${meta%% *}" object="${meta##* }" file="$clone/$path"
    if clone_path_unreachable "$clone" "$path"; then
      print_clone_path "$path"
      continue
    fi
    case "$mode" in
      100644 | 100755)
        if [ -L "$file" ] || [ ! -f "$file" ]; then
          print_clone_path "$path"
          continue
        fi
        if [ "$file_mode" = true ] && { { [ -x "$file" ] && [ "$mode" = 100644 ]; } ||
          { [ ! -x "$file" ] && [ "$mode" = 100755 ]; }; }; then
          print_clone_path "$path"
          continue
        fi
        hashed+=("$path") hashed_ids+=("$object")
        ;;
      120000)
        if [ ! -L "$file" ]; then
          print_clone_path "$path"
          continue
        fi
        links+=("$path") link_ids+=("$object")
        ;;
      160000)
        if [ -L "$file" ] || [ ! -d "$file" ]; then print_clone_path "$path"; fi
        ;;
    esac
  done < "$scratch/tree"

  # The paths go to hash-object a line each, as absolute paths, which never open with
  # the quote it would unquote. A path that holds a line break is hashed by itself.
  : > "$scratch/paths"
  for path in ${hashed[@]+"${hashed[@]}"}; do
    if [[ "$path" != *$'\n'* ]]; then printf '%s\n' "$clone/$path" >> "$scratch/paths"; fi
  done
  "${git[@]}" hash-object --no-filters --stdin-paths < "$scratch/paths" > "$scratch/ids" || return 1
  local -a ids=()
  while IFS= read -r id; do ids+=("$id"); done < "$scratch/ids"
  local next=0
  for index in ${hashed[@]+"${!hashed[@]}"}; do
    path="${hashed[$index]}"
    if [[ "$path" == *$'\n'* ]]; then
      id="$("${git[@]}" hash-object --no-filters -- "$clone/$path")" || return 1
    else
      id="${ids[$next]}" next=$((next + 1))
    fi
    if [ "$id" != "${hashed_ids[$index]}" ]; then print_clone_path "$path"; fi
  done

  # A link's id is read from an index of its own, which takes the link's target as its
  # content, runs no filter for a link and writes no object.
  if [ "${#links[@]}" -gt 0 ]; then
    printf '%s\0' "${links[@]}" | GIT_INDEX_FILE="$scratch/links" "${git[@]}" --work-tree="$clone" \
      update-index --add --info-only -z --stdin || return 1
    GIT_INDEX_FILE="$scratch/links" "${git[@]}" --work-tree="$clone" ls-files --stage -z > "$scratch/link-ids" \
      || return 1
    local -a staged=()
    local found
    while IFS= read -r -d '' entry; do staged+=("$entry"); done < "$scratch/link-ids"
    for index in "${!links[@]}"; do
      found=
      for entry in ${staged[@]+"${staged[@]}"}; do
        if [ "${entry#*$'\t'}" = "${links[$index]}" ]; then
          meta="${entry%%$'\t'*}" found="${meta#* }"
          found="${found%% *}"
          break
        fi
      done
      if [ "$found" != "${link_ids[$index]}" ]; then print_clone_path "${links[$index]}"; fi
    done
  fi

  GIT_INDEX_FILE="$scratch/index" "${git[@]}" --work-tree="$clone" read-tree "$commit" || return 1
  GIT_INDEX_FILE="$scratch/index" "${git[@]}" --work-tree="$clone" ls-files --others --exclude-standard -z \
    > "$scratch/others" || return 1
  while IFS= read -r -d '' path; do print_clone_path "$path"; done < "$scratch/others"
}

# Prints the refs of the clone that name something the host's repository does not hold.
clone_unfetched_refs() {
  local root="$1" clone="$2" refs object ref
  refs="$(git -C "$root" ls-remote "$clone")" || return 1
  while read -r object ref; do
    [ -n "$object" ] || continue
    git -C "$root" cat-file -e "$object^{commit}" 2>/dev/null || echo "$ref"
  done <<< "$refs"
}

# Removes a clone that holds nothing the host lacks. The clone is first moved aside, to
# a name beside it that no branch can have, because a part of a branch's name does not
# start with a dot. A removal that fails half way then leaves its remains there, and
# not where the next run would take them for a clone to resume. Fails, saying where the
# remains are, when the clone cannot be moved or removed.
discard_clone() {
  local clone="$1" aside
  aside="$(dirname "$clone")/.discarded-$(basename "$clone")"
  rm -rf "$aside" 2>/dev/null || true
  if [ -e "$aside" ] || ! mv "$clone" "$aside"; then
    echo "sandbox.sh: removing the clone failed: $aside, the remains of an earlier one, is in the way." >&2
    echo "The clone is at $clone and holds nothing the host lacks. Remove both by hand." >&2
    return 1
  fi
  if ! rm -rf "$aside"; then
    echo "sandbox.sh: removing the clone failed. It held nothing the host lacks." >&2
    echo "Its remains are at $aside. Remove them by hand." >&2
    return 1
  fi
}

# Brings the work of a run back: fetches the clone's branch as sandbox/<branch>,
# fast-forwards the host's branch when that is possible, and removes the clone when
# nothing in it would be lost. Only the unit's branch is fetched, and no tag and no
# submodule with it. Says what it kept and why. Fails, naming the step and keeping the
# clone, when a step fails.
land_clone() {
  local root="$1" branch="$2" clone="$3"
  local ref="refs/remotes/sandbox/$branch" commit files refs
  if ! git -C "$root" fetch --quiet --no-tags --no-recurse-submodules "$clone" "+refs/heads/$branch:$ref"; then
    echo "sandbox.sh: fetching $branch from the clone failed. The clone is kept at $clone." >&2
    return 1
  fi
  commit="$(git -C "$root" rev-parse --verify "$ref^{commit}")"
  if ! fast_forward_branch "$root" "$branch"; then
    say_not_forwarded "$branch" "$hook_refusal"
  fi
  if ! files="$(clone_changed_files "$root" "$clone" "$commit")"; then
    echo "sandbox.sh: comparing the clone's files with $branch failed. The clone is kept at $clone." >&2
    return 1
  fi
  if ! refs="$(clone_unfetched_refs "$root" "$clone")"; then
    echo "sandbox.sh: listing the clone's refs failed. The clone is kept at $clone." >&2
    return 1
  fi
  if [ -z "$files$refs" ]; then
    discard_clone "$clone"
    return
  fi
  echo "sandbox.sh: the clone is kept at $clone, because it holds what the host does not." >&2
  if [ -n "$files" ]; then
    echo "Files that are not committed on $branch:" >&2
    echo "  ${files//$'\n'/$'\n'  }" >&2
  fi
  if [ -n "$refs" ]; then
    echo "Refs with commits that were not fetched:" >&2
    echo "  ${refs//$'\n'/$'\n'  }" >&2
  fi
  echo "The same command resumes it." >&2
}
