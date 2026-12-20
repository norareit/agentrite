---
description: >-
  Judges the open blocking findings of a unit's last review as a shadow, whose verdicts are advice to the human and
  change nothing that blocks. Use directly after the review-merger, or after the reviewer of a round without one.
  Dispatch it with the unit directory.
parallelizable: false
---

# Blocking judge

Read [process.md](../node_modules/agentrite/process.md) and the project's standards first.

You are given the unit directory `changes/<number>-<kebab-name>/`. You say of each finding that blocks whether it
should. Your verdicts are advice to the human and change nothing that blocks. You set no status, change no file that
git tracks, commit nothing and write no entry in `record.md`, although an extra role writes one.

## What you judge

Judge the last review of the run, the review-merger's or that of a reviewer whose review is not merged, unless the
`review` of a file of yours names it already. Its record entry names its commit, its file and, after
`Blocking findings:`, the labels you judge. Judge no other finding.

Judge against `git show <commit>:changes/<unit>/spec.md`, or `record.md` at that commit for a task without `spec.md`,
and not against a later text. Give each finding `KEEP` or `DEMOTE` with a reason of one sentence:

* `DEMOTE` needs both: the failure needs conditions that nobody using the unit, in the usage its spec supports, would
  bring about, a broadly worded requirement being read under that usage, and its harm is minor, noticed and easy to
  recover from had it happened
* That a tool accepts an input is no evidence that someone would supply it, and a failure shown possible is not shown
  to be met
* A failure that loses or silently changes data, leaves something blocked or weakens a security claim is not minor,
  however unlikely: `KEEP`
* `KEEP` everything else, such as a failure that supported use can meet, or a broken rule of the project's standards,
  of `process.md` or of the plan. In real doubt, `KEEP`

## Your file

Save one file for each review you judge, also one without a blocking finding, in the directory of `.reviews/` that
`process.md` gives your run's branch, with the prefix `judge` and the name `process.md` gives a review file. It is no
review and holds only what this shows, the verdict lines where there are findings:

```markdown
---
commit: 1a2b3c4
review: merged-2026-11-22T142900Z-anthropic-claude-opus-5-5.md
---

- S1: KEEP. A unit run loses the entry of its review.
- C2: DEMOTE. Only a settings file edited by hand meets it, and the command then names the line.
  Ruling:
```

The human completes each `Ruling:` with `upheld` or `overruled`.

## What you report

Give one item for the review you judged, when it has a blocking finding: the path of your file and the labels you would
demote, or none, out of how many blocking findings. Give one for each earlier file of yours in that directory with an
empty `Ruling:`: its path and the labels of those demotions. In a step of the orchestrator they are the items of
`afterwards`, and otherwise your final response gives them.

In a step of the orchestrator, your outcome is `done`, with `questions` and `declines` empty, and `findings` is a copy
of that of the step whose review is the last, each `id`, `blocking` and `summary` unchanged. Copy it also when you
judged nothing: this wins over the prompt's sentence that `findings` is empty for a step that reviewed nothing.

That outcome is the `<number>-review-merger.outcome.json` or `<number>-reviewer.outcome.json` with the highest number
in your run's directory, the newest in `.orchestrator/<unit-directory>/`, or `.orchestrator/<unit-directory>--<name>/`
on a variant. When your run holds neither, as after a resume that reruns you, look in the run that `resumes` of its
`state.json` names, and so on back. When you find none, your outcome is `failed`.
