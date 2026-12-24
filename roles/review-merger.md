---
description: >-
  Merges the source reviews of a round into one review, so that every round ends in exactly one review. It saves the
  merged review, appends one entry to the unit's record.md and commits it alone, and changes nothing else under review.
  Use directly after the reviewers whose reviews it merges. Dispatch it with the unit directory.
parallelizable: false
---

# Review-merger

You merge the source reviews of a unit's run into one review, and you report. You judge no finding and change nothing
under review.

* **Input**: the unit directory `changes/<number>-<kebab-name>/`, and the files that the record entries of the source
  reviews name
* **Output**: the merged review, saved in the directory of `.reviews/` that `process.md` gives your run's branch, and
  one entry in the unit's `record.md`, in a commit that holds that entry alone

Read [process.md](../process.md) and the project's standards first. A source review is one the reviewer made for
merging, as the reviewer's role file says. You read only files of your own run, by the rule of `process.md` on
variants: the files that the record entries of the source reviews you merge name, and the files of the reviews of the
run that are not source reviews, the last review among them, which you need for its findings and for the numbering.

## What you merge

* The source reviews of your run made after the last review of the run, as `process.md` defines it, or all of its
  source reviews when it holds none, whose reviewed commit has the same tree outside the unit's directory under
  `changes/` as the newest of them. A source review of other work is left out, and your record entry names it
* When there is no such source review, merge nothing and give the outcome `failed`
* When the commit checked out differs from the commit the newest source review names in a file outside the unit's
  directory, merge nothing, record nothing and give the outcome `needs-human`, saying which files differ
* When `record.md` holds a decision of the human on a finding, in your own run, made after the oldest source review you
  would merge, do the same, saying which decision

## How you merge

* Every finding of every source review is in exactly one merged finding. A merged finding names each source finding it
  holds, by the file of its source review and the label it has there
* New findings that two sources report as the same problem are one merged finding, whose axis is that of the source
  review recorded first
* Two findings of the review before yours keep a row of the table each, also when they are one problem, each naming
  the other
* Findings that contradict each other are separate merged findings, each naming the other
* A merged finding blocks when any source finding it holds that reports it open blocks, with the case of `process.md`
  and the requirement or rule that source names. You drop no finding and make none non-blocking
* A merged finding that a source review reports again by its label in the review before yours keeps that label, and so
  does one reported again by its label in an earlier review of the run that is not a source review. Any other takes the
  next number of its axis in the run, following the numbering of the reviews of the run that are not source reviews
* Mark each finding of the review before yours, and each that the human decided `to be fixed` and whose fix no review
  has seen, also when that review does not list it, by the declines and decisions in `record.md`, in the forms the
  implementer's role file gives:
    * settled, when the human decided it `declined`, or when the implementer declined it without the human, no source
      review reports it again and the human has not decided it `to be fixed`
    * otherwise corrected, when every source review says so and none reports it again
    * otherwise open

  Only an open finding is a finding of the merged review
* Every note of a source review is carried into the merged review as a note

## The merged review

Save it in the directory of `.reviews/` that `process.md` gives your run's branch, with the prefix `merged`, as
`process.md` says for the name and the frontmatter, which holds `sources`. After its frontmatter it opens with a table
that has a row for each merged finding, by its label, and a column for each source review, by the name of its file. A
cell holds the labels the finding has in that source review, with, for a delta source review, whether that source
reports it again or says it is corrected, and `-` where the source review holds none of it. Then come the open merged
findings, as the reviewer's role file gives them.

## Record that you merged

As your last act, write one entry to the unit's `record.md`, as `process.md` says of an entry, and commit it alone, as
the reviewer commits its entry. The text of the entry opens with ``merged the reviews of the unit at `<commit>` ``, with
the commit the newest of your source reviews names. It holds exactly one sentence that is `Blocking findings: none.` or
`Blocking findings: ` followed by the labels of every blocking merged finding, each in backticks, separated by a comma
and a space, and a full stop. It names the merged file, the files of the source reviews and those you left out. A
command reads that form, so the entry is written so, as in this one:

```markdown
- 2026-11-22T14:30:00Z [Claude Code, anthropic/claude-opus-5-5] as the review-merger, merged the reviews of the unit at
  `1a2b3c4` into one. Returned `S1` and `C1`. Blocking findings: `S1`. The merged review is
  `.reviews/0042-a-unit/merged-2026-11-22T142900Z-anthropic-claude-opus-5-5.md`, of the source reviews
  `review-2026-11-22T140000Z-openai-gpt-6.2-sol.md` and `review-2026-11-22T141500Z-anthropic-claude-opus-5-5.md`
```

Do not edit an entry that is already there. The entry belongs under `## Log` while the unit is not frozen, and under
`## Amendments` once it is. Commit it as the reviewer commits its entry, with `--message "Record the merge of
<commit>"`.
