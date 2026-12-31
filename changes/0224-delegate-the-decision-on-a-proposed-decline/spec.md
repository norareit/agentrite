# Delegate the decision on a proposed decline

## Context

An implementer that disagrees with a finding that blocks proposes to decline it, and only an entry of `[human]` decides
that. 0216 let a project delegate the approval of a unit and its setting to `implemented` to a role of an extension, and
left this decision with the human as a non-goal. A run that nobody watches therefore still stops at every proposed
decline. In `agentrite-epic`, which takes units through unattended, units 0002, 0008 and 0010 each stopped at one, and
the human declined the finding each time.

The human wants a project to be able to delegate this decision too, in the way of 0216, with a record that names the
role and the delegation and never the human.

## Requirements

The grant:

- R1: `delegations` beside an extension's name in `agentrite.json`, and `delegations` in the manifest of an extension,
  may hold the key `decide` beside `approve` and `complete`, under the rules that R1, R2 and R3 of 0216 set for those
  two. The message for a key that is none of the three names all three actions

The command:

- R2: `npx agentrite decide <unit> <label> (--declined | --to-be-fixed) --role <role> --author <author>` records the
  decision of a delegated role on one proposed decline of the run of the branch checked out. All of it is required. A
  missing, repeated or unknown argument, both decisions, a label that is empty or holds white space or a backtick, and a
  value of `--role` or `--author` that `approve` takes for a wrong argument, the author `human` among them, are wrong
  arguments: the command prints what is wrong and its usage and exits 2
- R3: The command refuses, writing nothing and exiting 1 with a message that says why, when:
    - `approve` or `complete` would refuse the delegation, with `decide` as the action: the grant and the role's line
      are read from the head of the local default branch, as R6 and R12 of 0216 say
    - the branch checked out is neither the unit's branch nor a variant's branch of it
    - the unit is not `in-progress`
    - a file of the unit's directory is not committed as it stands
    - the run holds no proposed decline of the label, or holds a decision on it after the last one. The message says
      which of the two it is
    - the last entry of the run is not one of that role by that author. A decision the command wrote for them is such an
      entry, so that a role that logged its reasons once can have several declines decided one after another
- R4: The entry it writes names the author, the role, the variant on a variant's branch, and the extension, and reads:

  ```text
  - 2026-12-31T11:22:32Z [OpenCode, openai/gpt-6.3-astra] as the run-settler, decided the proposed decline of `S1` by
    the delegation of `agentrite-epic`: declined
  ```

  or `to be fixed` in the place of `declined`. The command commits `record.md` alone, with a subject such as
  `feature-0224 Decide the proposed decline of S1 by delegation`, changes no status, and prints one line that names the
  unit, the label, the decision, the branch and the commit. The lock, the wrapping, the hooks and what a failed commit
  leaves are those of `approve`. It writes no line of the session trace

What takes the decision:

- R5: `complete`, with and without its options, takes an entry of the form of R4 as it takes the human's decision on a
  proposed decline: the decline is decided, and one `to be fixed` after the last review is refused until a review
  follows it, with a message that does not say that the human decided what a role did. An agent's entry that
  names no delegation decides nothing, as today
- R6: `process.md` states once that a role that `agentrite.json` delegates it to may decide a proposed decline, by
  `npx agentrite decide`, and that its decision then counts wherever the process or a role file asks for or speaks of
  the human's decision on a proposed decline
- R7: The instructions of the implementer, the reviewer and the review-merger agree with R6, and none of them says that
  only the human can decide a proposed decline. By them:
    - the implementer acts on a delegated decision as on the human's: it does not propose the decline again after
      `declined`, and applies the finding after `to be fixed`. It never decides its own proposal, and still writes a
      `[human]` decision only for one the human made
    - the reviewer takes a finding decided `declined` as settled and never reports it again
    - the review-merger marks it settled, and merges nothing when a decision was made after the oldest source review it
      would merge
    - where a run holds more than one decision on a label, the last one holds, so that the human can overrule the role
- R8: In a project that never granted `decide` nothing changes but two things: by R1 a manifest may ask for `decide` and
  the message for an unknown key names it, and `decide` is now the name of a command of the kit. Otherwise `decide`
  refuses, `approve`, `complete`, `refresh` and `log` do and print what they do today, and a proposed decline waits for
  the human. With a grant the human can still decide any decline, in the form they use today

The documents and tests:

- R9: The reference documents are true of the unit: `EXTENSIONS.md` (what an extension may add, the manifest, taking a
  delegation, what the kit enforces, that this delegation sets no status, and how an extension goes on after a stop,
  by the role's entry, the command and a resume whose `--prompt` does not give the decision as the human's, and that an
  extension that asks for `decide` names a kit of 9.10.0 or later as its peer),
  `CONTRACTS.md` (the entries on the log entry, the proposed decline, its decision, the accounting for open findings,
  the manifest and the grant), `COMMANDS.md` (a section and a row for `decide`, and what `complete`, `log` and `refresh`
  say of the commands and forms), `SETUP.md`, `ROLES.md`, `ORCHESTRATOR.md`, and the row of `implemented` in the table
  of statuses of `README.md`
- R10: Unit tests cover the new logic. An end-to-end test, with an extension made for the tests, takes a proposed
  decline through each decision to a unit that `complete` sets `implemented`, on the unit's branch and on a variant's,
  and through each refusal of R3. The contract tests hold the form of R4 and the grant

## Decisions

- **The usage supported.** That of 0216: a human who trusts an extension as the kit itself grants one of its roles the
  action, and the role, or the extension's command on that role's decision, runs `decide`. The kit takes the caller's
  word for who it is, which model decided and what was decided. It is a true record for an extension that follows the
  rule and a refusal of what was not granted, and no barrier against an agent that means to deceive
- **A command of its own, and not `log`.** `log` writes free text and checks no grant, so a role could record a decision
  that nobody delegated by a slip of wording. `approve` and `complete` do not fit, since each sets a status. The name is
  the key of the grant, as with the other two. An extension that has a command `decide` is at fault until it renames it,
  as `EXTENSIONS.md` says of every new command of the kit
- **The peer is 9.10.0**, taken as the number of the next release, since 9.9.0 refuses a manifest or a grant with the
  key `decide`. A release under another number corrects the documents that name it
- **`decide` is for delegation alone.** The human's decision keeps its form and its way of being written. A form of the
  command for the human was left out by 0117 as its BTR2 and is BTR2 here
- **The role gives its reasons in its own entry, before the command runs**, as for `approve` and `complete`. An option
  for the reason was rejected: it would make the third delegated command differ from the two others
- **The delegation stands before the outcome in the entry**, and not after it, since "to be fixed by the delegation"
  reads as if the extension did the fixing
- **`complete` does not look up the grant behind a decision.** The grant was checked when `decide` wrote the entry. A
  grant taken back later leaves earlier decisions standing, as it leaves an approval standing. An entry written by hand
  in this form passes, as one written by hand as `[human]` does today. The check is BTR1
- **The messages of `complete` and of the orchestrator that say the human decides an undecided decline stay.** They are
  true with a grant too, and changing them would change what a project without one sees
- **A run still stops at a proposed decline.** The orchestrator knows no grants. What ends the wait for the human is
  that the extension can now decide and resume the run, which `agentrite-epic` already does after an answer of the human
- **A blocking finding decided `declined` still needs a review after the decision**, as with the human's, because
  `complete` reads the blocking findings from the last review. 0117 decided so, and it holds here
- **The implementer's declines without the human stay with the human.** They stop no run, and the human may overrule one
  at any time. The rare one that `complete` refuses, a decline of a finding that did block, is a breach of the
  implementer's instructions, which the human should see
- **The role overrules nobody.** `decide` refuses a label already decided, so a role never replaces a decision of the
  human. The human replaces the role's by an entry made later. As with a late decision of the human today, one `to be
  fixed` that comes after a review took the finding as settled is taken up only when the human asks for the fix
- **`complete` asks for a review after every decision `to be fixed`, also one the human then reversed.** It does so
  today for two decisions of the human. The fix may have been begun, and the cost is one review
- **A role named `reviewer` or `review-merger` is outside the supported usage of `decide`.** `complete` takes an entry
  of such a role for a review, so the reasons it logs would stand as a last review that is not of the form, and
  `complete` would refuse until another review. None of the extensions known here, `agentrite-epic` and
  `agentrite-noar`, has a deciding role of such a name
- **A misspelled overruling by the human is not caught**, which is a limitation. `complete` refuses a decline that has
  no decision, but where a role decided it already, an entry of the human in another form is not seen and the role's
  decision stands. BTR2 speaks only of the first case
- **No trial in `agentrite-evals` comes first.** The roles read one more form of an entry they act on already. No text
  asks for another judgement of a finding, which is what the trials of 0192, 0204 and 0207 were for

## Non-goals

- How a role judges a proposed decline, and any change to `agentrite-epic`, which takes this up in a unit of its own
- Correcting the spec after a decline. In all three units of `agentrite-epic` a limitation was added to the spec beside
  the decision, and who may do so without the human is not settled here
- Delegating a cancellation, `complete --force`, the decision on a decline made without the human, or an answer to a
  question of a step
- A step of the orchestrator that decides, or a run that goes on past a proposed decline
- The section of `CHANGELOG.md`, which is written at the release

## Beyond the request

1. `complete` accepting a delegated decision only while the default branch grants `decide` to that role of that
   extension. It costs `complete` a read of the grant in every project whose record holds such an entry, and a grant
   taken back would then block units decided under it. Without it, an entry an agent writes by hand in the form of R4
   counts in a project that granted nothing, which shows in the record
2. `decide` without `--role` and `--author` writing the human's decision as `[human]`, as `approve` and `complete` do.
   It costs a second mode of the command, its text and its tests. Without it the human, or an agent for them, writes
   the entry with `log`, and a misspelled form is caught by the refusal of `complete`
