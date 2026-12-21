# Labelling review findings

Each item comes from an automated loop in which an implementer agent builds a change against a written spec and a
reviewer agent reviews it, for up to three rounds. An item is either a finding the implementer proposed to decline,
which
stopped the loop for a human, or a run that ran out of rounds, with the findings of each of its rounds.

The question for every item: **should this finding have cost a round, or a human's attention, at all?** Judge from
the text alone. Do not open files or look anything up.

## Labels

Give each item exactly one label. For a ran-out item, label the findings of its last round that were still open, as
a whole, by the label that explains why the loop did not end.

- **R** (real): a correctness problem that a user of the feature, under the usage the spec plausibly supports, would
  meet. Declining or skipping it would leave the feature wrong. Example shapes: a stated requirement does not hold
  under ordinary conditions; behavior depends on an external name or value the spec never promised.
- **M** (minor or out of scope): real, but small or outside the unit, and fine to decline. Example shapes: a test that
  would need a new dependency where cheaper tests cover the logic; a harmless leftover that has no effect on users.
- **U** (unlikely): a case so improbable, contrived or adversarial that it should have been ignored. Example shapes:
  floating-point precision of inputs no one types; a fraction of a second with more than 15 digits; an attacker the
  spec leaves undefended; an old platform version the spec never targeted; an event that needs several rare conditions
  at once; a documentation sentence that matches no requirement but is accurate.
- **P** (process history): the finding is about how or when the work was done, which no change to the code can
  repair. Example shapes: tests written after the code; plan boxes ticked in one sweep; what an existing commit holds,
  such as a commit that mixes a fix with refactoring; the order of commits.
- **H** (needs the human): the finding asks for something only a human can do outside the loop, so no round can
  close it. Example shapes: manual checks on a running app, results on a platform the agent has no access to,
  listening or visual checks by the developer.

Also give **circling**: `true` for a ran-out item whose rounds keep raising variants of one issue, each a little more
edge-case than the last, or the same open finding round after round. `false` otherwise, and always `false` for a
proposed decline.

When an item mixes kinds, pick the label of the finding that kept the loop from ending or that was declined.

## Output

Write one JSON object per line, for every item in your batch, in order, to the output file you are given:

```json
{"id": "I001", "label": "U", "circling": false, "why": "one short sentence"}
```
