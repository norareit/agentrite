---
kind: feature
status: draft
timestamp: 2026-11-30T15:46:40Z
---

# 0125 Several reviewers, merged into one review

## Log

- 2026-11-30T15:46:40Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master`, on the human's request
  after a session in which they chose a role that merges the reviews of several models into one review per round over
  reviewing in independent lanes, and frontmatter in the files of reviews. Made it a feature, since the work needs
  decisions. Wrote `spec.md`. The status is `draft`
- 2026-12-01T14:12:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `3fafcdc`, revised
  `spec.md` on the human's request, made while 0121 walked the spec-reviewer's role file, that one unit gives the file
  of every review one form and that it be this one. R11 and R12 now say that `process.md` gives the frontmatter and the
  name `<prefix>-<instant>-<model>.md` for every file of a review, whichever role saves it, and that each role file
  gives its prefix: `review`, `merged`, `spec-review`, `security-review` and `security-audit`. The human decided that
  the form is written in `process.md`, that it covers the name and the frontmatter and not the body, and that the
  security reviewer's name no longer holds the commit. A merged review's name now holds the model too, so that every
  name has one form. R18 has the role files of the spec-reviewer and the security reviewer say what R11 and R12 say of
  them. A decision gives the reasons, and the non-goal that left out those two roles is removed. Read the role files of
  the reviewer, the spec-reviewer and the security reviewer, and `finish-security-audit.sh`, which matches only
  `security-audit-*.md`: no command reads the names. The status stays `draft`
- 2026-12-01T14:32:28Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `136c5b3`, revised
  `spec.md` on the human's decision, after the walk of 0121 found that the security reviewer's record entry names the
  commit "as the name of your findings file gives it", which R12 no longer holds. R12 now says that the entry takes its
  `<commit>` from the `commit` of the file's frontmatter. The status stays `draft`
- 2026-12-02T12:05:50Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `37f07fb`, revised
  `spec.md` on the human's decision, after they asked how the labels of the source reviews map to those of the merged
  review. R3 now has the merged review open with a table of a row per merged finding and a column per source review,
  each cell holding that source's labels of the finding, whether a delta source reports it again or says it is
  corrected, or `-`. A decision gives the reasons. The status stays `draft`
- 2026-12-02T12:30:22Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `0cdd998`, revised
  `spec.md` on the human's decisions. The human took the item of "Beyond the request" on `init`: R19 now has `init`
  write the review-merger into `roles` after the four roles, without making it one `roles` must hold, and the item is
  removed, the next one renumbered to 2. The human also decided that `process.md` holds the minimum: R18 now has it
  hold R11 and R12 alone, and names the role file that says each of the other rules on the roles. R18 no longer has
  the unit log `wc -w`, which 0122 ended. Decisions give the reasons, and the one on adding the role by hand is
  replaced. The status stays `draft`
- 2026-12-02T12:36:53Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `beaa376`,
  corrected "Beyond the request" to the form of the template: a taken item stays in its place with the line that says
  so, and no number changes. The revision before had removed item 2 and renumbered item 3, which is 3 again. Item 1
  is taken by the human as unit 0127, which the non-goal on reviewers at the same time now names. The status stays
  `draft`
- 2026-12-02T12:41:57Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, on `master` at `f468e69`, revised
  `spec.md` on the human's decision, after finding that the orchestrator keeps a session by role and harness, as 0065
  decided, so that two reviewers of a round on one harness would continue one session. R20 now keeps a session by
  role, harness and model, with a resume of a run from before it reading its sessions by role and harness, and R18
  has `ORCHESTRATOR.md` say it. A decision gives the reasons and the alternative. The status stays `draft`
- 2026-12-02T12:51:48Z [OpenCode, openai/gpt-6.2-sol] as the spec-reviewer, reviewed `spec.md` and `record.md` in full
  at `cd8f17dbd240`. Returned F1 to F13. The findings are in
  `.reviews/0125-several-reviewers-merged-into-one-review/spec-review-2026-12-02T125039Z.md`.
  Could not verify the original discussion or the 0121 walkthrough. No live reviewer sessions were run.

## Amendments
