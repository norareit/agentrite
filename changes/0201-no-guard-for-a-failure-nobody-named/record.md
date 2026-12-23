---
kind: feature
status: draft
timestamp: 2026-12-19T15:25:54Z
---

# No guard for a failure that nobody named

## Log

- 2026-12-19T15:26:36Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, wrote `spec.md` on the human's
  request, from unit 0001 of another project on the kit, where two requirements worded as absolutes led to a mechanism
  nobody needed and to a blocking finding outside the supported usage. Chose the kind, a feature. Read `process.md` and
  the role files of the specifier, the planner, the implementer, the reviewer and the spec reviewer as they are: the two
  blocking cases of `process.md` are enough for what the planner records, so the reviewer's and the implementer's files
  stay unchanged. Put the spec reviewer's finding on an absolute that names no failure under "Beyond the request", as
  BTR1. Named three statements on how an agent reads the new texts as untested, which the human noted may be tested in
  `agentrite-evals` first. Left at `draft` for the human
- 2026-12-20T12:48:54Z [Claude Code, anthropic/claude-fable-5-2] logged, on the human's request and in no role, what
  unit 0004 of the project of the Context showed, a command that sends a push message, whose spec was written and
  revised with this unit's concern in mind. Two things. First, a requirement can cover every failure without an absolute
  word, which R1 looks for. The spec asked that a line of a failure holds the reason a service gives when its answer is
  a JSON object with one, and that a request is sent once. Neither holds one of always, never or whatever, and both were
  read as covering every form of answer and every cause of a second request: a reason that is a number, a compressed
  answer, a client that replays a request on a rare status. Each became a blocking finding, and the guard against the
  last brought a regression that took two more rounds. Second, the mechanism can come in by a revision after a spec
  review and not by the first spec or the plan. The spec reviewer found, rightly, that a page could claim a subscription
  the server had lost, and the specifier recommended a fix that also handled a lost server key, a failure nobody had
  met. Three rounds of review findings then stood on that handling, each on a narrower case, until the human recorded
  the rest as a limitation. The repeat ran out after 3 rounds. Unit 0192 holds the account of the review side
- 2026-12-23T00:01:34Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on `master`, on the human's request,
  cut the spec down to the planner's rule, the former R2 to R5, now R1 to R4, and took out the rule for the specifier on
  a requirement worded as an absolute, with the reasons among the decisions: this record's entry of 2026-12-20, and the
  trial of unit 0207 in `agentrite-evals`. Added the decision that nothing of the unit is planned or built before its
  trial exists there, with its cases, its pass marks and its result with the planner's role file as it is, which the
  human confirms by an entry here, and that the unit is merged only once the trial has passed. The bound on words is now
  110, for the one file. BTR1 lapsed with the specifier's rule and keeps its number, and BTR2 names R2 where it named
  R3. The spec went from 1945 words to 2053, 6% longer, since the decision on the trial is longer than the rule taken
  out. The status stays `draft`

## Amendments
