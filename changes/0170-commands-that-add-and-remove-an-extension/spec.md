# 0170 Commands that add and remove an extension

## Context

Unit 0166 gives the kit extensions. Under it a developer names an extension in `extensions` of `agentrite.json` and
writes a line in `roles` for each role file the extension brings, by hand, from the extension's documentation, and takes
them out by hand when the extension goes. 0166 names a command that writes these as a unit of its own. This is that
unit: the kit offers the command, so that every extension has it and no extension edits a project's files with a script
of its own, and it offers the way back.

The unit is built after 0166 has landed. It changes nothing 0166 requires: `roles` of `agentrite.json` stays the one
place that says which roles a project has. Where this spec names a requirement of 0166 it writes it as "R4 of 0166".

## Requirements

The roles a manifest offers:

- R1: The manifest of an extension may hold `roles`, beside `commands`: an object from the name of a role to the path
  of a role file of the package. A path is of the form R3 of 0166 gives for the file of a command: relative to the
  package's root, not leading outside the package as it is written, and naming a regular file, symbolic links followed.
  A name is one that `roles` of `agentrite.json` takes for a role. As:

  ```json
  {
    "commands": { "findings": "commands/findings.mjs" },
    "roles": { "security-reviewer": "roles/security-reviewer.md" }
  }
  ```

- R2: The kit reads `roles` of a manifest in `extend` alone. To every other command it is a key the kit does not know:
  whatever it holds, it puts no extension at fault under R4 of 0166 and adds no role, and R11 of 0166 holds as written

Adding an extension:

- R3: `npx agentrite extend <package>`, run from the project root, takes one argument, the name of a package in the
  form R1 of 0166 gives. Given none, more than one, an option or a name of another form, it prints its usage, writes
  nothing and exits 2
- R4: It refuses, writes nothing and exits 1:
    - in a project without `agentrite.json` or with one that is not valid, as every command that reads the whole file
      refuses
    - when the extensions of the project, with the package among them, after the others where `extensions` does not
      name it yet, are not valid together under R4 of 0166. The message is the one R5 of 0166 gives, so for a package
      that is not installed it names the `npm install` that installs it
    - when `roles` of the package's manifest is not of the form of R1. The message names the package, the manifest,
      the name or the path at fault and what must be there
    - when `refresh` would refuse in the project as the command would leave it, as for a role file whose front matter
      is not of the form. The message is the one `refresh` gives
- R5: Otherwise it makes true in `agentrite.json`:
    - `extensions` names the package. Where it did not, the package is added after the last member, with the empty
      object `{}` as its value. Where it did, its member is left as it is
    - `roles` holds each role name of the manifest. A name that `roles` did not hold is added after its last member,
      in the order of the manifest, with the path that names the role's file from the project root, under
      `node_modules/<package>/`. A name that `roles` held already is left as the project has it, whatever path it has
    - nothing is removed, also a line of `roles` whose role the manifest no longer offers
- R6: Outside the members it adds, the text of `agentrite.json` is afterwards what it was: the order of the keys, the
  layout and a key the kit does not know are kept. A member it adds is on a line of its own where the members before it
  in its object are. When there is nothing to add, the file is not written
- R7: It prints one line for the package, saying that it was added to `extensions` or was named there already, and one
  line for each role of the manifest, in its order: that the role was added, with its path, or that it was left as the
  project has it, with the path the project has, and with the path the extension offers where the two differ
- R8: It then does what `refresh` does, printing what `refresh` prints, and exits 0. It runs no `npm` and commits
  nothing
- R9: Run for a package that `extensions` names already, it is not refused. It does R4 to R8 again, so after an update
  of the extension it adds the roles the manifest has gained, and run a second time with nothing changed it leaves
  `agentrite.json` as it is and exits 0

Removing an extension:

- R10: `npx agentrite unextend <package>`, run from the project root, takes the one argument of R3 and is refused for
  any other arguments as R3 says
- R11: It reads nothing of the package, so it does the same whether the package is installed or not. It refuses,
  writes nothing and exits 1:
    - in a project without `agentrite.json` or with one that is not valid, as every command that reads the whole file
      refuses, but that a path of `roles` under `node_modules/<package>/` that names no file is no fault to it
    - when `extensions` does not name the package. The message names the package and says that `extensions` does not
      name it
    - when one of the four roles `specifier`, `planner`, `implementer` and `reviewer` has a path under
      `node_modules/<package>/`. The message names the role and says that its line is to name another file first
- R12: Otherwise it removes from `agentrite.json` the member of `extensions` for the package, and every member of
  `roles` whose path is under `node_modules/<package>/`, judged on the path as it is written. A member of `roles` with
  a path elsewhere stays, also one for a role name the extension offers. Outside what it removes, the text of the file
  is kept as R6 says
- R13: It prints one line for the package and one for each role it removed, with its path. It then does what `refresh`
  does, printing what `refresh` prints, which removes the wrappers of the roles taken out and writes the list
  `.agentrite/instructions.md` without them, and exits 0. It runs no `npm`, commits nothing and does not read the
  orchestrator's definition
- R14: When what `refresh` does refuses after the file was written, as for another extension at fault, the file stays
  as written. The command prints the refusal, then a line that says `agentrite.json` was changed and that
  `npx agentrite refresh` is to be run once the fault is put right, and exits 1

Where the commands run:

- R15: Each command reads and writes the `agentrite.json` of the directory it is run in alone, and `extend` reads the
  package under the `node_modules` of that directory alone, as R14 of 0166 says. Nothing of the kit that runs on the
  host runs either command on the clone of a unit run. Neither starts a program of the package

The names:

- R16: `extend` and `unextend` are commands of the kit, in the usage the kit prints among the others. An extension that
  has a command of either name is at fault under R4 of 0166

The documents:

- R17: The documents hold what `AGENTS.md` requires of them:
    - `COMMANDS.md` has a row and a section for each of the two commands, with every argument, R3 to R14 and their
      exit statuses, and names `extend` beside `refresh` where it says which commands read the extensions
    - `SETUP.md`, in its part on installing an extension, gives `npm install --save-dev <package>` and then
      `npx agentrite extend <package>` as how an extension is installed, and `npx agentrite unextend <package>` and
      then `npm uninstall <package>` as how it is removed. It says that a role name the project has already is left, so
      that a project keeps a file of its own for a role by naming it in `roles`, that after an update of an extension
      `extend` is run again for a role it gained, and that a line of a role an extension no longer offers is taken out
      by hand. It keeps the lines written by hand as what the commands write. "The project's settings" names the two
      commands as writing `extensions` and `roles`, and says the file is committed after them
    - `EXTENSIONS.md` gives `roles` of the manifest with the example of R1 and says that the kit reads it in `extend`
      alone. Where it said that a project writes the lines of `roles` from the extension's documentation, it says that
      the manifest lists the roles, that `extend` writes their lines, and that the extension's documentation gives the
      two commands of installing. It names `extend` and `unextend` as names a command of an extension cannot have
    - no other document changes but where it says which commands write `agentrite.json` or how an extension is
      installed. `SANDBOX.md`, `WORKFLOWS.md`, `HARNESSES.md`, the README and every instruction file stay as they are
- R18: The entry of `CONTRACTS.md` that R17 of 0166 adds for the manifest covers `roles` too: its form as R1 gives it,
  written by whoever writes an extension and relied on by `extend`. Its test reads the example of `EXTENSIONS.md`,
  `roles` among it, with the kit's reader of a manifest, and runs `extend` on an extension made for the test, checking
  the lines of `agentrite.json`. No entry is added

## Decisions

- **The usage the unit supports.** A developer installs the package of an extension with npm, runs `extend` from the
  project root, on the host in their checkout or in the sandbox, and commits `agentrite.json`, the wrappers and the
  list with `package.json` and its lock. To remove it they run `unextend` and then uninstall the package, in either
  order. `agentrite.json` is a file of JSON that `JSON.parse` reads. The requirements hold for one command at a time in
  a project: two run at once, or an edit by hand while one runs, is outside the usage
- **The threat model.** As in 0166: running `extend` for a package is naming it, and naming it is trusting it as the
  kit is trusted. The commands read and write from the directory they are run in alone (R15), so what a unit run
  brings back selects nothing that the kit reads or writes on the host. They start nothing of the package. The unit
  does not defend against a hostile package that the developer names, whose manifest then decides which lines are
  written, nor against a command of the kit run on the host from inside a clone, which is outside the usage
  `SANDBOX.md` supports
- **The names are `extend` and `unextend`**, the specifier's choice, put to the human. `extend` is the name the request
  gave. `unextend` reads as its opposite at a glance and is found beside it in a list. Rejected: `add` and `remove`,
  which say nothing of what is added and are names an extension is likely to want. `install` and `uninstall`, which
  read as npm's and the commands run no npm. `extension add` and `extension remove`, which reserve one name and leave
  room for a listing, but give the kit its first command with commands of its own. `extend --remove`, since an option
  that turns a command into its opposite is easy to miss in a script
- **The commands run no npm.** `extend` refuses a package that is not installed and names the `npm install`, as R5 of
  0166 does. A project chooses its package manager, the version it pins and whether the package is a development
  dependency, and an install needs the network, which a sandbox may not admit for it. `unextend` leaves the package
  installed for the same reason
- **`agentrite.json` is edited as text and not written anew.** `init` and `config` write the whole file in the kit's
  layout, into a project that has none. A project's file has been edited by hand since, and writing it anew from its
  value would change lines the developer did not touch, as a list of `harnesses` kept on one line, in a file whose diff
  they are to read. So the members are put in and taken out of the text. Where a member
  goes when the object's members are not on lines of their own, as an object written on one line, is left to the plan:
  the file must parse to the value R5 or R12 gives and keep the rest of its text
- **A file that is not valid is refused and not repaired**, with the one exception of R11. `unextend` is what a
  developer runs to be rid of an extension, and under the known limitation of 0166 a package uninstalled first leaves
  role lines that stop every command. Were `unextend` stopped by them too, the way back would work in one order only
- **`unextend` goes by the path and reads no manifest.** The lines of an extension are those whose path is under its
  package, which holds whether the package is installed, whichever release of it wrote them, and for a line the
  developer wrote by hand. A role the project pointed at a file of its own is the project's and stays, with its
  wrappers: the command cannot tell it from any other role of the project. BTR3 would name it
- **A manifest's `roles` is judged in `extend` alone** (R2), the specifier's reading of the human's decision that the
  kit reads the list only in this command. A fault in it then stops `extend` and not the extension's commands or
  `refresh` in the projects that have the extension. Rejected: judging it wherever R4 of 0166 judges a manifest, which
  reads the role files of every extension at each command of any extension
- **`extend` adds and never removes.** A role an update no longer offers keeps its line. Where its file is gone, every
  command that reads the whole file names the key and the path, and the developer takes the line out. Where the file
  is still there, it stays a role of the project. Removing by the manifest would take out a line the project wrote
  itself for another file of the package. BTR2 is the removal
- **`unextend` does not read the orchestrator's definition.** A definition that still names a role taken out is
  refused by `orchestrate` at its next start, with a message that names the step and the roles `roles` holds, as after
  a role taken out by hand today. BTR1 is the check
- **`extend` judges everything before it writes, and `unextend` does not** (R14). An `extend` that wrote and then
  failed would leave an extension at fault in the file. An `unextend` that refused for a fault of another extension
  could not be used to take out one of two extensions at fault, each stopping the removal of the other
- **A sandbox-only project is no special case.** The commands write the lines as in any project and do what `refresh`
  does there, which writes no wrapper
- **`extend` and `unextend` join the commands that read the extensions**, beside those R6 of 0166 names. R6 of 0166
  lists the commands that exist with it and is not contradicted
- **The two names are new names of the kit**, so an extension that has a command `extend` or `unextend` is at fault
  from the release that ships the unit, as `EXTENSIONS.md` says a later release may do. No extension is published yet

## Non-goals

- Delegation: a role of an extension approving a unit or setting it implemented. It is a later unit
- Installing, updating or uninstalling a package. npm does that
- Any key of an extension's object in `extensions`. The command writes `{}` and reads none
- Changing what `init`, `config` or `refresh` write. `refresh` still never writes `agentrite.json`
- Listing the extensions of a project and their commands, which is BTR3 of 0166
- Any extension. The unit ships the commands, with an extension made for its tests alone

## Beyond the request

1. `unextend` reads the orchestrator's definition and refuses, or warns, when a step names a role it takes out. Cost:
   the command reads a second file of the project, which may be at fault itself, with its cases and tests. Without it:
   the next `orchestrate` refuses and names the step, and the developer edits the definition
2. `extend` removes a line of `roles` whose path is under the package and whose role the manifest does not offer. Cost:
   a rule for a line the project wrote itself for another file of the package, and its tests. Without it: a line whose
   file is gone is named by every command that reads the whole file and is taken out by hand, and one whose file is
   still there stays a role
3. `unextend`, where the package is still installed, reads its manifest and names each role it offers that stays
   because the project points it at a file of its own. Cost: a second path through the command, for a package that is
   installed and one that is not. Without it: such a role stays without a word, and the developer who no longer wants
   it takes its line out and runs `refresh`
4. `extend` with no argument does R4 to R8 for every extension `extensions` names, for use after an update of several.
   Cost: a second form of the command and what it prints for many. Without it: the developer runs `extend` once per
   extension
