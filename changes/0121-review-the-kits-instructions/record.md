---
kind: feature
status: implemented
timestamp: 2026-11-23T00:34:59Z
---

# 0121 Review the kit's instructions

## Log

- 2026-11-23T00:34:59Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  for a short draft that holds the place of a review of the kit's instructions, to be specified with the human in a
  session of its own. Made it a feature, since the work needs decisions. Wrote `spec.md` with the growth by 0117 and
  0118, from their records and `wc -w`, and without requirements yet. The status is `draft`
- 2026-11-25T12:28:07Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  wrote the requirements in a session with them. Split off keeping the files short into 0122, so that what this unit
  teaches can shape it. Widened the scope, on the human's request, to the templates of instructions and this
  repository's `AGENTS.md` and `CLAUDE.md`. Recorded as decisions that the specifier writes the plan in the human's
  session once the branch is cut, with the walk of each file as its tasks, and that the edits are made in that
  session. The status stays `draft`
- 2026-11-28T16:07:51Z [human] approved the spec. The status is `approved`
- 2026-11-28T16:10:13Z [Claude Code, anthropic/claude-opus-5-5] as the planner, wrote `plan.md` on the branch cut from
  `58c5b4d`, in the human's session, as the spec's decision asks. The tasks are the walk: a task per part of each file,
  a scan per file, and the word counts before and after. The plan keeps unchanged the text that code reads or tests
  pin. The status stays `approved`
- 2026-11-28T16:19:18Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, began the work in the human's
  session. `wc -w` at `58c5b4d`: `process.md` 2562, `standards.md` 1205, `AGENTS.md` 2096, `roles/specifier.md` 954,
  `roles/planner.md` 764, `roles/implementer.md` 1363, `roles/reviewer.md` 2482, `extra-roles/spec-reviewer.md` 1475,
  `extra-roles/security-reviewer.md` 3137, `templates/changes/spec.md` 97, `templates/changes/plan.md` 54,
  `templates/changes/record.md` 57, `templates/project/AGENTS.md` 269, `templates/project/CLAUDE.md` 95 and
  `CLAUDE.md` 97. The status is `in-progress`
- 2026-11-28T17:21:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's request scanned the
  earlier sessions on the kit for reads of `COMMANDS.md`, 14169 words, since the walk found that `process.md` should not
  describe a command's options and the human wants the whole file read by no unrelated task. The scan was made by a
  subagent on `anthropic/claude-haiku-5-5`, and its counts are not checked by hand. Of 264 Claude Code transcripts in
  the kit's project directories, 223 of sessions and 41 of subagents, none read the file with the Read tool. One read it
  whole by `cat`, in another project, where the human had asked to look at the kit for context. 29 more printed a part
  of it, after finding its headings with `grep`, when their task named a command, and 44 only searched it with `grep`.
  Of 375 OpenCode sessions, 137 in the kit's directories, 23 read the file with the `read` tool, 15 of them whole and 8
  only in part. All 15 whole reads were of the reviewer or the spec-reviewer, for 0086, 0090, 0091, 0094, 0095, 0097,
  0100, 0101, 0104, 0105, 0106, 0107, twice for 0103, and for 0123. By `git log`, 6 of the 12 units reviewed, 0086,
  0090, 0091, 0101, 0105 and 0107, have no commit that changes `COMMANDS.md`. What made those sessions read it whole is
  not established. "Read before making changes" of `AGENTS.md` names `COMMANDS.md`, which the human considers dropping
  when the walk reaches `AGENTS.md`
- 2026-11-28T17:49:45Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request corrected the
  decision of `spec.md` on commits: the commits of a file are folded into one once the file is done, with every change
  named in its message and the message of each commit kept. Changed the loop and the commit points of `plan.md` to
  match. The status stays `in-progress`
- 2026-11-28T18:11:45Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, checked the trimmed parts of
  "Changes" of `process.md` against the requirements of the units that wrote them, before the human decided each, except
  the statuses, checked after: the statuses against 0074 R1; the rule for `implemented` against 0117 R1 and R6 and 0120
  R1, for which the sentence on which entries belong to a variant's run and "under `changes/`" were kept; the findings
  that block against 0117 R1; cancelling against 0074 R2 to R5; the change check against 0074 R7; where findings are
  saved against 0108 R1 and R2; the variants against 0047 R15 to R17; what is committed where against 0099 R14, R16 and
  R21; the unit's branch against 0033 R9 and 0052 R12. Every rule of these still holds. Removed as descriptions, by the
  human's decision: what the change check rejects (0074 R7), the sentence that work committed on the default branch
  skips the freeze check (0033 R9), and what each way of cancelling keeps (0099 R14), which "agentrite cancel" of
  `COMMANDS.md` also gives. The opening, "General guidelines" and the parts of "Changes" up to the form of an entry were
  not checked against the units that wrote them, and are checked in the scan of the file
- 2026-11-28T18:15:26Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on the human's request added
  requirement 7 to `spec.md`: every change is checked against the requirements of the units that wrote the text it
  changes, and the record names them per part. Extended the decision on the review, so that the reviewer finds those
  units itself by `git log -S` and checks them again. Changed the loop, the scan of `process.md` and the verification of
  `plan.md` to match. The status stays `in-progress`
- 2026-11-28T18:25:13Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `process.md` with the human
  part by part and scanned it whole. `wc -w process.md` is 1756, from 2562 at `58c5b4d`. Removed by the human's
  decision: the summary of what the file holds; that a rule for every project belongs in the kit, which this
  repository's `AGENTS.md` and `CLAUDE.md` still say; what `approve`, `cancel` and `complete` do by themselves, which
  `COMMANDS.md` describes; what the change check rejects, the rules it enforces kept as rules; the warning that work on
  the default branch skips the freeze check; and the reasons given for rules, as for the sort order of timestamps.
  Moved: what each way of cancelling keeps, to "agentrite cancel" of `COMMANDS.md`, which already gave it; that only the
  human cancels and that a cancellation gives its reason and the unit that did the work, into the paragraph on the
  commands; which documents each kind needs, from "Features", "Bugs" and "Tasks" into the paragraph on a unit's
  documents; the prefix for each kind, from the paragraph on the branch to "Commits" alone. New as a rule: a frozen unit
  is never deleted, which only the description of the change check said. Checked against, by `git log -S` on the removed
  lines: the opening against 0052 and 0054 R17; "Commits" against 0052 and 0108 R4; the commands against 0077 R21, 0099
  R21 and 0117 R2; a unit's documents against the records of 0019 and 0070; the form of an entry against the record of
  0040, 0047 R18, 0108 R3 and 0117 R6 and R9; the blank lines against 0064 R1; the statuses against 0074 R1; the rule
  for `implemented` against 0117 R1 and R6 and 0120 R1; what blocks against 0052 R9 and 0117 R1; cancelling against 0074
  R2 to R5; the change check against 0045 R31 and 0074 R7; where findings go against 0108 R1 and R2; the variants
  against 0047 R15 to R17; what is committed where against 0045 and 0099 R14, R16 and R21; the branch against 0033 R9
  and 0052 R12; the roles against 0052 R8 and 0054. 45 of the 135 removed lines come from the first commit of the kit,
  which has no spec. No longer held as worded, each by the human's decision: 0033 R9, 0052 R8, 0054 R17, 0064 R1, 0074
  R1, R2, R3 and R7, 0099 R14 and R21, and 0117 R2. Every other requirement found still holds. For 0122: what grew the
  file was summaries of what follows, descriptions of what a command or the change check does by itself, the reasons for
  rules, and one rule said in two places
- 2026-11-28T18:28:11Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, found while checking `standards.md`
  against 0052 that the opening of `process.md` was also written by 0052 R5, which the entry on `process.md` does not
  name: R5 has each file open by saying what it holds, and `process.md` no longer does, by the human's decision to point
  only to the standards and to `AGENTS.md`. 0052 R5 is added to the requirements no longer held as worded
- 2026-11-29T17:08:49Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `standards.md` with the
  human part by part and scanned it whole. `wc -w standards.md` is 872, from 1205 at `58c5b4d`. Moved: the rule on
  messages to the human under `**Needed from you**`, to its own subsection "Messages to the human" of "General
  guidelines" in `process.md`, by the human's decision, since the kit relies on it and a project may replace its
  standards but not `process.md`. `process.md` grows by it from 1756 to 1912 words, which the human accepted. Removed by
  the human's decision: the summary of what the file holds; the reasons given for rules, as why the human's messages
  are not quoted, why the session trailer does not belong in the history and why version control makes commented-out
  code needless; the examples of text the em-dash rule covers; and what a rule said twice, as "one reason to change" in
  "Separate concerns", which "Single responsibility" keeps. The two rules on trailers are one, naming `Co-Authored-By`
  in any letter case, Codex's `Co-authored-by` and `Claude-Session`. The tie-break between the principles keeps its
  reasons in short, and the rule that a spec's need bounds the build keeps that each needless parameter, abstraction or
  hook guesses at a case that has not come. Checked against, by `git log -S` on the removed lines: the opening against
  0052 R5; "Text" against 0052 and 0060 R1 and R2 with its amendment, the rule on quoting coming from `c51c89a` of no
  unit; "Documentation changes" against 0052; "Commits" against 0052 and 0100 R15; "How code is written" against 0052,
  the ban on one-character variables coming from `1f840fa` of no unit; "Testing" against 0052. Every other removed line
  comes from the first commit of the kit, which has no spec. No longer held as worded, each by the human's decision:
  0052 R5, since the opening no longer says what the file holds, and 0060 R1 and R2, since the rule on messages is in
  `process.md` and not in `standards.md`. What R1 asks the rule to say still holds, word for word apart from the
  shortened bullets on the prose and on a message that needs nothing. Every other requirement found still holds. For
  0122: what grew the file was the summary of what follows and the reasons for rules
- 2026-11-29T17:26:56Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's request had a
  subagent on Haiku count, in the transcripts on this host, the sessions in this repository that read the documents
  "Read before making changes" of `AGENTS.md` lists and the role files, whole or in part. The counts are the
  subagent's and were not checked by hand. Claude Code, 266 sessions (224 main, 42 subagents), whole, partial only and
  grep only: `README.md` 19, 88, 34; `ORCHESTRATOR.md` 0, 17, 10; `SETUP.md` 0, 20, 9; `SANDBOX.md` 4, 78, 20;
  `CONTRIBUTING.md` 7, 50, 31; `roles/specifier.md` 81, 1, 2; `roles/planner.md` 61, 0, 1; `roles/implementer.md` 84,
  17, 3; `roles/reviewer.md` 14, 23, 6; `extra-roles/spec-reviewer.md` 6, 6, 4; `extra-roles/security-reviewer.md` 5,
  6, 1. OpenCode, 131 of 375 sessions in this repository, whole and partial only: `README.md` 89, 5;
  `ORCHESTRATOR.md` 17, 5; `SETUP.md` 16, 6; `SANDBOX.md` 50, 8; `CONTRIBUTING.md` 56, 2; `roles/specifier.md` 64, 0;
  `roles/planner.md` 86, 0; `roles/implementer.md` 85, 0; `roles/reviewer.md` 102, 1; `extra-roles/spec-reviewer.md`
  17, 1; `extra-roles/security-reviewer.md` 6, 2. The whole reads sampled in Claude Code were asked for by the human or
  made for a unit on the document read, as 0039 on the sandbox reference. Those of OpenCode were nearly all reviews;
  some review prompts named `README.md` as required reading, and the cause of the others is not established. The
  reviewer reads the files of the specifier, planner and implementer whole by its role file, which accounts for the
  role files OpenCode read outside their role. Claude Code implementers read `roles/specifier.md` whole in about 16
  sessions with no cause visible in the prompt; the opening of `AGENTS.md`, which calls the file of each role required
  reading before any change, is a likely cause, not established. Which version of `AGENTS.md` each session saw was not
  checked
- 2026-11-29T18:01:24Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `AGENTS.md` with the human
  part by part and scanned it whole. `wc -w AGENTS.md` is 1895, from 2096 at `58c5b4d`. Changed in strength, each by
  the human's decision: the role files are no longer required reading before any change, only a role's file when the
  role is taken on, as `process.md` has it; and the list "Read before making changes" is gone, `COMMANDS.md` first and
  then the other five documents, so that a document is read, in the parts a change touches, before a change to what
  it covers, which the table of "The documents" says, and not before every change. Widened in substance, by the
  human's decision and as an exception to the spec's non-goal: no document of the repository holds HTML, which held for
  `SANDBOX.md` alone, since nothing in the rule is specific to the sandbox and no document holds HTML. Removed by the
  human's decision: the summary of what `process.md` and the standards hold; that nothing is stated in both places,
  which `process.md` says; "every other line keeps the limit"; "the commands are complete", which the rule spells out;
  the description of the reader of `SANDBOX.md` and the restatement of where text does not go in it; the reasons given
  for rules, as why a command given to `./sandbox.sh` runs the working tree's and that the agent of a unit run may
  have been misled. Checked against, by `git log -S` on the removed lines: the opening against `314070e`, of no unit,
  and 0055 R13; the list against 0037 R15; "Line limit" against 0094 R25; "The documents" against 0037 R15, 0039 R16
  and 0094 R20 to R23; "The kit's command" against 0055 R3 and the record of 0124; "Exit statuses" against 0066 R8;
  "Code on the host" against 0103 R1; "Ways of working" against the record of 0071; "Security findings" against 0086
  R18, the record of 0102 and 0107; "Releasing" against 0025 and 0028 R5. "Ways of working", "Security findings" and
  "Releasing" are unchanged, and "The length of the kit's instructions" is left to 0122. No longer held as worded, by
  the human's decision: 0055 R13, since the opening no longer says what `process.md` and the standards hold. Every
  other requirement found still holds. For 0122: what grew the file was the summary of what other files hold, reasons
  for rules, and lists of documents to read before every change. The reads counted above show what such a list costs,
  above all in OpenCode, which reads a file whole. The practices that follow: a file every session loads stays short;
  it points to another document by a trigger, as when a change touches what the document covers, and never by a
  blanket "read before any change"; it imports no large document; and the part a change touches is read rather than
  the whole document. They hold for every project's `AGENTS.md`, so 0122 decides whether they go in `process.md` or
  the standards
- 2026-11-30T12:02:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `roles/specifier.md` with
  the human part by part and scanned it whole. `wc -w roles/specifier.md` is 799, from 954 at `58c5b4d`. Removed by
  the human's decision: the list of what `process.md` holds, which now reads that it holds what every role follows,
  since every session has it loaded and a list would have to follow every change to it; that this file holds only what
  specifying adds; what `process.md` says of the documents of each kind, of the commit of the specifier's documents and
  of when the plan is written, and the second "you write no plan", which the output says; and the reasons given for
  rules, kept in short where they guide, as what a decision's rationale is for, that leaving out a non-goal is visibly
  a decision, and what the adversary of a unit lets a reviewer tell apart. The description of what the standards hold
  stays, by the human's decision, since `tests/package-documents.test.mjs` pins it by 0054 R17. The one "user" is
  "human". Checked against, by `git log -S` on the removed lines: the opening against 0033 R2, 0052 R17 and 0054 R17;
  "Choosing the kind" and "Writing a task record" against 0033 R2; "Writing the spec" against 0033 R2, 0019 and 0119
  R1; "Handing over" against 0033 R2. The rest comes from the first commit of the kit, which has no spec. Every
  requirement found still holds. For 0122: a description of another file is a trigger to read it and may stay, but a
  list of what a loaded file holds only has to be kept in step with it; what grew the file was such a list, rules
  restated from `process.md`, and reasons
- 2026-11-30T12:26:48Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `roles/planner.md` with the
  human part by part and scanned it whole, the scan finding nothing more. `wc -w roles/planner.md` is 621, from 764 at
  `58c5b4d`. The paragraph on reading `process.md` and the standards is the one the human decided for every role file:
  `process.md` holds what every role follows, and the description of the standards stays as the test pins it. Removed
  by the human's decision: that this file holds only what planning adds; who cuts the unit's branch and from where,
  which `process.md` says; the second statement of the threshold for a bug's plan, whose example went into the bullet
  on a bug; "Handing over", which the output says in full, with "which stays `approved`", which follows from not
  changing the status; "write the trace down", which the example shows; and the reasons given for rules, kept in short
  where they guide, as what a task that traces to nothing is. Checked against, by `git log -S` on the removed lines:
  the opening against 0033 R3, 0052 R14 and R17 and 0054 R17; "Before starting" against 0033 R3 and 0045 R31;
  "Writing the plan" against 0033 R3 and 0118 R8; "Handing over" against 0052 R14. The rest comes from the first
  commit of the kit, which has no spec. Every requirement found still holds. For 0122: what grew the file was rules
  restated from `process.md` or from the file itself, as the hand-over and the threshold, and reasons
- 2026-11-30T21:01:05Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `roles/implementer.md` with
  the human part by part and scanned it whole. The scan found only "by hand as in a step of the orchestrator" said
  twice, which 0117 R5 and R8 each ask for, and it stays. `wc -w roles/implementer.md` is 1128, from 1363 at
  `58c5b4d`. The paragraph on reading `process.md` and the standards is the one the human decided for every role
  file, which adds to this file that where they meet it, they are the rule and it is how to apply them, as the other
  role files say. Added by the human's decision, as an exception to the non-goal on changing what the kit does: where
  a unit has no plan, a task without a spec answers to the description of the task in its record, which closes a gap
  the walk found. Removed by the human's decision: the list of what `process.md` holds and that this file holds only
  what implementing adds; that not every unit has every document, and which kinds lack one, which `process.md` says;
  which files of `.reviews` a run takes findings from and how a role reads its variant, now a pointer to
  `process.md`, which says both; that `process.md` says where an outcome goes; the opening line of "Finishing", which
  read as if the end of the work were the end of the unit; "say what you would not change and why, and leave it
  there", which giving the reason covers; that writing a decline as a decision puts an opinion where the human's
  belongs, which "only the human" covers; the bullet that the rule on claims holds for the record, a plan and a commit
  message, now in its first sentence; the long reason in the example of a proposed decline; and reasons given for
  rules, kept in short where they guide, as that the plan stays a true map and that an untested universal claim costs
  the rest its credibility. Checked against, by `git log -S` on the removed lines: the opening against 0033 R5, 0052
  R17 and 0054 R17; "Before starting" against 0052 R15; "Working the plan" against 0118 R1 to R4; "Review findings"
  against 0047 R16, R17 and R19 and 0117 R5, R8 and R9. The rest comes from the first commit of the kit, which has no
  spec. No longer held as worded, by the human's decision: 0047 R19, which has this file say itself which files of a
  run it takes findings from, where it now points to `process.md`. Every other requirement found still holds. For
  0122: what grew the file was rules restated from `process.md`, reasons, and an example longer than its form needs
- 2026-12-01T11:43:09Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, on the human's request logged
  `wc -w` of the files in scope at `v8.5.0`, `1d92f23`, since this unit was started for how much they had grown since:
  `process.md` 2311, `standards.md` 1205, `AGENTS.md` 1755, `roles/specifier.md` 863, `roles/planner.md` 686,
  `roles/implementer.md` 949, `roles/reviewer.md` 2001, `extra-roles/spec-reviewer.md` 1436,
  `extra-roles/security-reviewer.md` 2843, `templates/changes/spec.md` 69, `templates/changes/plan.md` 36, and the other
  four as at `58c5b4d`, 14672 words in all against 16707 there. The 2035 words added between them came from, by `wc -w`
  before and after each commit of `git log v8.5.0..58c5b4d` on the files: 0117 724, in `process.md`, the implementer and
  the reviewer; 0118 398, in the planner, the implementer, the reviewer and the plan's template; 0107 324, most of it
  the fields of a finding in the security reviewer; the section "The length of the kit's instructions" of `AGENTS.md`
  199; 0119 147, in the specifier, the spec-reviewer and the spec's template; 0108 143; 0124 76; and 0115 24. For 0122:
  most of the growth came from units that changed the rules of the record and of tests, each stating its rules in
  several role files at once, and 0117 in `process.md` too
- 2026-12-01T12:06:27Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `roles/reviewer.md` with the
  human part by part and scanned it whole, the scan finding nothing more. `wc -w roles/reviewer.md` is 2141, from 2482
  at `58c5b4d`. The paragraph on reading `process.md` and the standards opens with the text the human decided for every
  role file, which adds to this file that where they meet it, they are the rule and it is how to apply them, and keeps
  the sentences on the other role files that the tests pin. The reviewer still reads the role files of the specifier,
  the planner and the implementer whole, by the human's decision: it judges the work by what each role was to do.
  Changed by the human's decision, as an exception to the non-goal on changing what the kit does: the reviewer runs the
  suites on the tree under review whether or not the record claims they passed, as its description already said, where
  before it ran them only on such a claim, so that a record that claims no run let failing tests through. Removed by the
  human's decision: that this file holds only what reviewing adds; that not every unit has every document, which
  `process.md` says; the lead into "You change nothing under review" and the reason that a reviewer that wants to write
  finds a way around tool restrictions; why the axes are assessed apart, kept in short; that a finding that does not
  block is worth saying; why a decided limitation does not block, which `process.md` says; the names of the files of a
  variant and of the unit's branch, in saving the findings and in finding the review before, now pointers to
  `process.md`; that saving the findings is where writing about them stops, which the rule on changing nothing says;
  "for each accepted finding", which the reviewer cannot know since 0117; why the review is recorded, kept in short; the
  timestamp, the harness and model, and the variant among what the entry gives, which `process.md` says of every entry;
  and that naming the findings file lets a reader find them, kept as the rule to name it. Checked against, by `git log
  -S` on the removed lines: the opening against 0033, 0052 R17, 0054 R17 and R18 and 0056 R10; "What you read" against
  0068 R4; "The three axes" against 0118 R5 to R7; "What blocks" against 0052 and 0117 R4; "Reporting" against 0047 R15
  and R19 and 0117 R4; "Re-reviewing a unit" against 0117 R4; "Record that you reviewed" against 0047 R18, 0068 R4 and
  R5 and 0117 R7. The rest comes from the first commit of the kit, which has no spec. No longer held as worded, by the
  human's decision: 0047 R19 for this file too, which now points to `process.md` for the names of the files of a run.
  Every other requirement found still holds. For 0122: what grew the file was the rules of 0117 and 0118 on findings and
  tests, rules restated from `process.md`, and reasons
- 2026-12-01T14:23:27Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked
  `extra-roles/spec-reviewer.md` with the human part by part and scanned it whole, the scan finding nothing more. `wc -w
  extra-roles/spec-reviewer.md` is 1373, from 1475 at `58c5b4d`. The paragraph on reading `process.md` and the standards
  is the one the human decided for every role file, with this file's link, and keeps the sentence on the specifier's
  role file. Its output now names the commit of its entry on the default branch, which it made by 0067 R16 and its
  output left out, in the reviewer's words, so that the three reviewer roles give their input and output in one form, as
  the human asked. On the human's request the form of the file of every review, its name and frontmatter, is left to
  0125, whose spec the human had revised for it on `master` in `136c5b3`, and the walk left this file's text on saving
  the findings as it is. Removed by the human's decision: that this file holds only what reviewing a spec adds; who
  moves the statuses; the list of what a spec must hold, which the specifier's role file gives; that the findings inform
  the approval; why the rule on changing nothing rests on the reviewer, as for the reviewer; the timestamp and the
  harness among what the entry gives, which `process.md` says; and the words on the commit's contents and prefix that
  `process.md` says. Checked against, by `git log -S` on the removed lines: the whole file against 0067 R5 to R16, and
  the output against 0108. Every requirement found still holds. For 0122: the reviewer roles each restated the rules of
  `process.md` on entries and commits, and the reasons of the reviewer's file
- 2026-12-01T14:48:23Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked
  `extra-roles/security-reviewer.md` with the human part by part and scanned it whole, the scan finding nothing more.
  `wc -w extra-roles/security-reviewer.md` is 2993, from 3137 at `58c5b4d`. The paragraph on reading `process.md` and
  the standards is the one the human decided for every role file, with this file's link and its sentence on "Security
  findings" of `AGENTS.md`, and stays first in the file, as 0086 R1 asks. Its output now names the commit of its entry,
  in the reviewer's words, as for the spec-reviewer. The titles "First, check that GitHub cannot be reached", "Then, in
  a unit review, check the status" and "Then, read the list of accepted risks" are now "Reaching GitHub", "The unit's
  status" and "Accepted risks", by the human's decision, with the order in their text: "Before you read anything" and
  "In a unit review" in bold. No text outside the file names them. The text on saving the findings and the commit in the
  name of the findings file are left to 0125, which the human had revised on `master` in `010009c` to say where the
  entry then takes its commit from. Removed by the human's decision: that this file holds only what reviewing for
  security adds; who moves the statuses; that an audit makes no status check, which "In a unit review" says; the pointer
  to "Accepted risks seen again" within the file; "at the least" said twice; the parts of a step for the human and that
  no proof of concept is made against the network controls, where "What needs the host" and "Proofs of concept" say
  them; why the rule on changing nothing rests on the reviewer; and the timestamp, the harness and the variant among
  what the entry gives, which `process.md` says. Checked against, by `git log -S` on the removed lines: the opening and
  the two modes against 0086 R1, R3, R5 and R6 and 0101; the checks and the accepted risks against 0086 R4 and R7 and
  0101; what it judges against and looks for against 0086 R9 to R11; the proofs of concept against 0086 R8 and R12 and
  0101 R1 to R3; reporting against 0086 R13 and R14, 0101 and the record of 0107; and the record entry against 0086 R16
  and R17. No longer held as worded, by the human's decision: 0101 R3, which has the role file say what a step for the
  human holds where the network controls are concerned, which it now leaves to "What needs the host". Every other
  requirement found still holds. For 0122: the reviewer roles each restated the rules of `process.md` on entries, and
  titles carried the order their text could carry
- 2026-12-01T15:06:03Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `templates/changes/spec.md`
  with the human and scanned it whole, and left it as it is, by the human's decision: its words are the placeholder of
  "Beyond the request", which 0019, the numbering of its items and 0119 R3 ask for. `wc -w` is 97, as at `58c5b4d`
- 2026-12-01T15:06:03Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `templates/changes/plan.md`
  with the human and scanned it whole, and left it as it is, by the human's decision: its line for the commit of the
  planned tests is what 0118 R12 asks for. `wc -w` is 54, as at `58c5b4d`
- 2026-12-01T15:06:03Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `templates/changes/record.md`
  with the human and scanned it whole. `wc -w` is 67, from 57 at `58c5b4d`. The scan found that its line under `## Log`
  and its line under `## Amendments` put `as the [role]` after `human`, where `process.md` gives an entry of `[human]`
  no role. Added by the human's decision, as an exception to the non-goal on changing what the kit does, and the reason
  the file grew: each section shows an agent's entry, `[[harness], [provider/model]] as the [role]`, and a line of its
  own for the human's, `[human]` with no role. The `status` line that `tests/package-documents.test.mjs` pins by 0052 is
  unchanged. For 0122: the templates hold the forms the units asked of them and nothing more
- 2026-12-01T15:16:11Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `templates/project/AGENTS.md`
  with the human and scanned it whole, the scan finding nothing more. `wc -w` is 229, from 269 at `58c5b4d`. Its opening
  is now that of this repository's `AGENTS.md`: of the files `.agentrite/instructions.md` names, `process.md` and the
  project's standards are required reading before any change, and a role's file when the role is taken on. Before, it
  made the file of each role required reading before any change, against `process.md`, which has a role's file read when
  the role is taken on, so that a session of every project that uses the kit was told to read about 4,500 words of role
  files it did not need. Removed by the human's decision: that list of role files, what `process.md` and the standards
  hold, and that this file holds only what is specific to the project and states nothing twice, which `process.md` says.
  `README.md` is no longer read before every change: it stays the source of truth for the project, and its parts a
  change touches are read. The assertion of `tests/agentrite-init.test.mjs` that pinned the old opening now pins the new
  one, by the human's decision, as the plan allows, and two more take a line break where the new wrapping puts one.
  Checked against, by `git log -S` on the removed lines: 0010, which wrote the file and whose R3 the test checks, 0052,
  which made the files required reading, and 0054, which named the list. Every requirement found still holds. For 0122:
  the template every project starts from carried a blanket "read before any change" of files that are read by a trigger,
  and every session of every project pays for it
- 2026-12-01T15:19:52Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked `templates/project/CLAUDE.md`
  with the human and scanned it whole, and left it as it is, by the human's decision: it says once that it only imports
  the files and where instructions live, and its imports and its sentence on the canonical source are what
  `tests/agentrite-init.test.mjs` checks, by 0048, 0052 and 0054. `wc -w` is 95, as at `58c5b4d`
- 2026-12-01T15:19:52Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, walked this repository's `CLAUDE.md`
  with the human and scanned it whole. `wc -w` is 83, from 97 at `58c5b4d`. By the human's decision it now takes the
  form of the template: it says once that it only imports the files, and lists the two places instructions live, the
  kit's instruction files at the root and `AGENTS.md`, where it said twice, in two forms, that instructions are kept in
  `AGENTS.md` files or the kit's files and not in it. The imports are unchanged. Checked against 0053 and 0055, which
  wrote it. Every requirement found still holds. For 0122: a file that only imports says so once
- 2026-12-01T15:20:24Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, logged `wc -w` of every file in
  scope once the walk is done, against `58c5b4d`: `process.md` 1912 from 2562, `standards.md` 872 from 1205, `AGENTS.md`
  1895 from 2096, `roles/specifier.md` 799 from 954, `roles/planner.md` 621 from 764, `roles/implementer.md` 1128 from
  1363, `roles/reviewer.md` 2141 from 2482, `extra-roles/spec-reviewer.md` 1373 from 1475,
  `extra-roles/security-reviewer.md` 2993 from 3137, `templates/changes/spec.md` 97 and `templates/changes/plan.md` 54
  as they were, `templates/changes/record.md` 67 from 57, `templates/project/AGENTS.md` 229 from 269,
  `templates/project/CLAUDE.md` 95 as it was and `CLAUDE.md` 83 from 97. In all 14359 words from 16707, and below the
  14672 at `v8.5.0`. One file grew, `templates/changes/record.md`, by the human's decision recorded in its entry: the
  line of its own for an entry of the human. No heading that the walk removed or renamed is named outside `changes/` and
  `CHANGELOG.md`
- 2026-12-01T15:20:24Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, logged for 0122 what the walk found
  about why the files grew, from the entry of each file. A rule that every role follows was stated in `process.md` and
  again in each role file it touched, as the units that changed the record and the reviews did, 0047, 0108, 0117 and
  0118: the documents of each kind, the form of an entry, its timestamp and who made it, the names of a variant's files
  and where an outcome goes. A role file said what it holds and listed what `process.md` holds, a list that has to
  follow every change to `process.md`. Rules carried more than the one reason that guides, and an example more than its
  form needs. `AGENTS.md` and the template every project starts from told every session to read whole documents before
  any change, where a trigger, as a change touching what a document covers, does it at the cost of the part read; the
  scan of the sessions on the kit found the whole files read. The practices that follow: a file every session loads
  stays short; a rule is stated once, in `process.md` when every role follows it, and a role file points to it; a file
  points to another by a trigger and imports no large document; a description of another file may stay as its trigger,
  while a list of what a loaded file holds does not; and the part a change touches is read rather than the whole
  document
- 2026-12-01T15:24:08Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, read `git diff 58c5b4d` of each file
  in scope against its entry, as the plan's verification asks. Each change is in its file's entry, but for these, which
  the human decided in the walk and the entries do not name. In `process.md`: that the project's `AGENTS.md` points to
  the role files, by 0054, which `.agentrite/instructions.md` does; and that a feature is a larger change and a task a
  small one, which went with the moving of what each kind needs. In `standards.md`: "treat existing documentation as
  intentional", by 0052, of which the rule against removing or condensing it without approval is what stays; and "user",
  now "human". In `AGENTS.md`: that it holds only what is specific to this project, by 0055. Then ran `git log -S` on
  fifteen removed phrases from every file walked: each found a unit the entry of its file names, or the first commit of
  the kit, but for one phrase of `AGENTS.md` that `a6d2f9a`, task 0062, carried when it moved the kit to a new release,
  and which no requirement asks for
- 2026-12-01T15:36:05Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `4b7b794` as a full review.
  Returned `S1`, `S2`, `S3`, `S4`, `S5`, `P1`, `P2`, `P3` and `C1`. Blocking findings: `S1`, `S2`, `S3`, `S4`, `S5`.
  The findings are in `.reviews/0121-review-the-kits-instructions/review-4b7b794.md`. Could not verify the private
  walkthrough sessions, the timing of the earlier provenance checks or the earlier test runs.
- 2026-12-01T19:06:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied `S1`, by the human's
  decision: the rule for `implemented` again says that every task in `plan.md` is ticked where the unit has one, as 0117
  R1 asks, which the entry on `process.md` already gave as held
- 2026-12-01T19:06:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied `S2`, by the human's
  decision: the one bullet on trailers in `standards.md` again forbids `Co-Authored-By` in any letter case and
  `Claude-Session` whoever adds them, and every other trailer a harness injects, as 0052 and 0100 R15 ask and as the
  check of a commit message refuses them. The entry on `standards.md` said the two rules became one without saying that
  the merged bullet had narrowed them
- 2026-12-01T19:06:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied `S3`, by the human's
  decision: "Verifying reported problems" of `process.md` again forbids answering a report that does not reproduce with
  measurements from the agent's own environment, asks without a condition to observe the developer's browser or ask for
  the exact error text before forming a theory, and prefers asking for one decisive detail rather than ordering it, as
  `03112fb` of no unit wrote them
- 2026-12-01T19:06:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied `S4`, by the human's
  decision: `process.md` again has an agent record a cancellation only on the branch the human chose. Of 0099 R21, which
  the entry on `process.md` lists as no longer held as worded, only the description of what `cancel` does by itself
  stays dropped, and the human deciding the branch holds again
- 2026-12-01T19:06:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, applied `S5`, by the human's
  decision, by naming the units the review's `git log -S` found missing from the entries of five files, each of whose
  requirements still holds: the hand-over of `roles/specifier.md` against 0045 R31, as `process.md` names the default
  branch once; where `roles/implementer.md` takes findings from against 0108, as it points to the place `process.md`
  defines; where an outcome belongs in `roles/reviewer.md` against 0074 R11, as it leaves which units are frozen to
  `process.md`; the opening of `templates/project/AGENTS.md` against 0011 R2 and R3, as it names AgentRite and
  `agentrite`, R3's scoped path being already replaced by a later release; and the entry lines of
  `templates/changes/record.md` against task 0040, as the agent's line is unchanged and the human's follows `process.md`
- 2026-12-01T19:06:30Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, recorded the human's decisions to
  decline `P1`, `P2` and `C1` and change nothing for them. `wc -w` after the fixes: `process.md` 1939, from 1912, and
  `standards.md` 873, from 872, both below their counts at `58c5b4d` and at `v8.5.0`. In all 14387 words from 16707 at
  `58c5b4d`, against 14672 at `v8.5.0`. The status stays `in-progress`
- 2026-12-01T19:07:49Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, ran the suites on the final tree,
  `d1cca97`, for `P3`: `npm test` passed 2080 of 2080 tests, none failed or skipped, and `npm run check-changes` exited
  0. Earlier runs, after each part, are not claimed, since their trees and results were not logged. The status stays
  `in-progress`
- 2026-12-01T19:16:59Z [OpenCode, openai/gpt-6.2-sol] as the reviewer, reviewed the unit at `51b5406` as a delta review
  from `4b7b794`. Returned `P4`. Blocking findings: none. The findings are in
  `.reviews/0121-review-the-kits-instructions/review-51b5406.md`. Could not verify the per-part test runs or the
  timing of the earlier provenance checks.
- 2026-12-01T20:17:53Z [Claude Code, anthropic/claude-opus-5-5] as the implementer, recorded the human's decision to
  decline `P4` and change nothing for it: the plan's box for `npm test` after every part stays ticked, and the entry for
  `P3` already says that only the final run is logged. The status stays `in-progress`
- 2026-12-01T22:43:56Z [human] set the unit to implemented, on the review at `51b5406`. The status is `implemented`

## Amendments
