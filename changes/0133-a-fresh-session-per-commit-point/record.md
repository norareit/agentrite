---
kind: feature
status: cancelled
timestamp: 2026-12-04T18:34:51Z
---

# A fresh session per commit point

## Log

- 2026-12-04T18:34:51Z [Claude Code, anthropic/claude-opus-5-5] as the specifier, wrote the spec. The status is
  `draft`. The unit is under consideration: the human decides whether it is needed after measuring the implementer
  runs that follow `changes/0132-compact-claude-code-at-300k`
- 2026-12-13T22:28:52Z [human] cancelled the unit: The compaction of Claude Code at 300k, of unit 0132, proved enough.
  The four long implementer runs before it, of 0127, 0129, 0130 and 0134, reached a context of about 365k and cost 7 to
  12 dollars each at list prices. No implementer run of 0137 to 0171 went above 265k or cost more than 4.19 dollars, of
  which at most 1.87 was for reading the context again, the part this unit could have saved. The later units may have
  been smaller, and whether compaction made the implementer lose track of its work was not checked. The status is
  `cancelled`

## Amendments
