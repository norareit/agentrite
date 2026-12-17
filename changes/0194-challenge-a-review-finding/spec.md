# 0194 Challenge a review finding

## Context

The human wants the implementer to be able to dispute a finding with reasons and carry on with the work. The next
ordinary review may catch a mistaken reading without a stop for the human or a costly fix. Where the reviewers are not
unanimous, the human decides.

In 0155 the human had to decide two proposed declines about branch names, one ending in a no-break space and one
containing a backtick. Whether the promise covered those inputs was worth questioning. In 0165 the original requirement
really did promise a whole line. Only the human could narrow it, and the fix for a command that hung on a named pipe was
worth keeping. Neither an unusual input nor the cost of the fix answers whether the finding stands.

## Requirements

- R1: When acting on the last review of its run, the implementer may **challenge** a particular case of a finding,
  blocking or not. It states what the finding claims and why the evidence, the approved scope or the rule cited does not
  support the change sought. It continues with the other cases. A challenge leaves the case open, clears no blocker and
  puts nothing in `declines` or `questions` that would stop the run for the human.
- R2: The implementer still fixes findings it agrees with, records qualifying agent-accepted risks under 0192 and may
  propose a decline for the human alone to decide. A challenge cannot replace a decision on a proposal already made or
  follow a rejected risk acceptance for the same case. No agreement may narrow approved usage, waive an applicable
  promise, process rule or standard, override a human decision or accept a security risk. Whether a rule applies or was
  actually broken is open to challenge.
- R3: The implementer's committed entry identifies the review, the finding by its existing label, the particular case
  and the reasoning of R1. Each challenge has a distinct reference within the run, also when two concern the same label.
  The required reviewers are known and recorded before they assess it: the sole reviewer or all the source reviewers
  assigned to the next review by the definition or, by hand, by the human. The implementer cannot choose a subset.
  Without a known next independent review the implementer uses the ordinary alternatives, not a challenge.
- R4: In that next review, full or delta, each required reviewer independently checks each challenge against the work
  and the contract, even if the only change was the entry. Each gives an explicit answer and reason by challenge
  reference in the saved review and response. A reviewer may continue its own reviewer session, never the implementing
  session. A source reviewer reads no other source review and leaves escalation to the merger. The default workflow adds
  no step or model call.
- R5: Only explicit agreement by **every** required reviewer that the challenge is justified settles that case without
  the human. This includes a sole reviewer. The review-merger reports the answers by source and case, never votes or
  resolves a disagreement. A missing, omitted or ineligible source, silence, a claim of correction, a risk note or a mix
  of dispositions is not agreement. Only answers to that challenge in that review of the same work count. A successful
  challenge is reported as such, not as a fix, risk or human decline.
- R6: The sole reviewer or merger records the result for each reference in the entry that ends the round, including who
  agreed and whose agreement was missing, with the reasons for any dispute in the review. No source entry settles a
  challenge. The review accounts separately for the other cases under the label. An outstanding case keeps its finding
  open with the same label. Every open source finding survives merging, blocking if any source reports it open as
  blocking.
- R7: At the end of that review, every challenge without unanimity goes to the human, with the case, the argument and
  the objections or missing answers. The run stops for this decision even on a non-blocking case and even when no
  implementer follows. Only a recorded human decision by challenge reference, `declined` or `to be fixed`, settles the
  dispute. A declined case is not put to the human again on resume. A decision to fix requires the fix and a review
  after the decision. Neither decision settles an ordinary proposed decline by shared label, nor does the converse hold.
- R8: A stop before the review finishes leaves the challenge pending. A resume carries it forward, including when some
  source reviews are kept. If the review will not follow, the outstanding challenges go to the human as in R7. The
  orchestrator cannot report success with a challenge pending or disputed, whatever the repeat condition, round limit or
  custom sequence of
  steps. A manual handover names what still needs review or a human decision. A rerun, a new label or a later review
  cannot give the same case another challenge in that run or substitute agreement for a decision now due. New evidence
  that changes the judgement remains reportable under the existing rules.
- R9: Ordinary `complete` checks the committed record of the run for every challenge, not just the last list of
  blockers. It refuses an unresolved case, naming it and what is missing, even after a later clean review. Settlement by
  review requires an explicit concluding account matching the required reviewers and case. A human decision to fix
  requires a subsequent review. All existing checks still apply, including those for unmerged reviews, the work as it
  stands, blockers and ordinary proposed declines. Records without challenges and the human's explicit `--force`
  exception work as before.
- R10: The process, roles, supplied definitions, this project's definition and the documented forms and workflows agree
  on these choices. Tests cover a single reviewer and a merge, two cases under one label, missing and mixed answers, a
  stop and resume, a final non-blocking dispute, a definition without a following review, both human decisions and
  completion on the unit's branch and a variant.

## Decisions

- Supported usage: ordinary implementation reviews by hand or orchestrated, with the kit's roles or replacements
  following their contracts. A run here is the unit's branch or one variant's, not a single invocation of the
  orchestrator. The assigned review is independent of the implementer. Existing project rules on who may review still
  apply.
- This feature depends on 0192. A risk acceptance acknowledges a potential failure that meets that unit's narrow test. A
  challenge contests the need for a change on the merits. It gives no second route to leave a known failure alone. A
  real promise that costs too much goes to the human and specifier, not to a vote.
- The next review gets one opportunity. Another round to seek agreement would spend the time the challenge is meant to
  save. A failed step can still finish on resume, but a completed review with a missing answer cannot be retried for
  consensus.
- The reviewers are named in advance because the files that arrive cannot tell the merger who is missing. A separate
  reference for each challenge costs an extra name, but a decision keyed only by finding label could settle a different
  case under it.
- The record carries a short, checkable account, not the reviews. An ignored review file may no longer be present at
  completion. The command checks the recorded participants and dispositions, not the merits of the reasoning or the
  truth of an entry. Merely instructing reviewers to remember the challenge would let a clean blocking list hide an
  omission, especially at the round limit.

## Non-goals

- Changing the grounds for blocking, reviewer selection, round limits, spec or security reviews, or the test for an
  agent-accepted risk
- A new review service, an appeal round or an evaluation of models on historical cases

## Beyond the request

None.
