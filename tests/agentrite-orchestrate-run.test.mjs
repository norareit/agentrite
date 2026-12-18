// `orchestrate` with fake effects: definitions, repeats, ask again, sessions, positions, the end report and a step out
// of time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  duration,
  endLine,
  endReport,
  exitStatus,
  judgeStep,
  modelText,
  resumePosition,
  ranTable,
  runOfDirectory,
  stepEntry,
  stepFileName,
  stepHead,
  ownDirectoryName,
  stepLine,
  variantOf,
} from '../scripts/agentrite-orchestrate.mjs';
import { readOutcome } from '../scripts/agentrite-outcome.mjs';
import { BLOCKING, DONE, FENCE, MINOR, responseOf } from './orchestrate-project.mjs';
import {
  KIT_DEFAULT,
  DEFAULT,
  done,
  blocked,
  clean,
  runWith,
  summary,
  NOT_JSON,
  LABEL_FOR_FINDING,
  LABEL_FAULT,
  REVIEWER_STEP,
  OTHER_REVIEWER_STEP,
  MERGER_STEP,
  sessionKey,
  reviewer,
  ended,
  WHERE,
  WHERE_LINES,
  reportOf,
  TIMED_OUT,
  NO_ERROR_LINE,
  resumeLine,
} from './orchestrate-helpers.mjs';

const planner = {
  number: 0,
  item: 0,
  round: undefined,
  index: undefined,
  step: DEFAULT.steps[0],
  session: undefined,
  asked: false,
};

const roles = (run) => run.planned.map(({ step }) => step.role);

const later = (...afterwards) => done({ afterwards });

// Unit 0087, R2 to R5: the two values of until, in a repeat of 3 rounds of the step of a reviewer, and a planner after
// it.

function untilRepeat(until) {
  return {
    steps: [
      { repeat: { times: 3, until, steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }] } },
      { role: 'planner', harness: 'claude', model: 'm' },
    ],
  };
}

const UNTIL_NO_FINDINGS = untilRepeat('no-findings');
const UNTIL_NO_BLOCKING = untilRepeat('no-blocking-findings');

const reviewsThenPlanner = (reviews) => [...Array(reviews).fill('reviewer'), 'planner'];

// The run of a repeat of `untilRepeat` whose three reviews each blocked.
function assertRanOut(run) {
  assert.deepEqual(roles(run), ['reviewer', 'reviewer', 'reviewer']);
  assert.equal(run.end.kind, 'ran-out');
  assert.equal(run.end.rounds, 3);
  assert.equal(run.end.ran.planned.number, 2);
  assert.equal(exitStatus(run.end), 3);
  assert.deepEqual(run.unfixed, []);
}

// Unit 0089, R2, R4, R6: a run that starts at the position of the step that stopped a run.

const IMPLEMENTER_SESSION = [
  { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: 'implementer-session' },
];

const positionAt = (at, sessions = []) => resumePosition(at, sessions);
const REVIEW_ROUND_2 = { number: 4, item: 1, round: { at: 2, of: 3 }, index: 1 };
const IMPLEMENT_ROUND_2 = { number: 3, item: 1, round: { at: 2, of: 3 }, index: 0 };

// R21

const SPEC_STEPS = [
  [DEFAULT.steps[0], 724000],
  [DEFAULT.steps[1].repeat.steps[0], 2497000],
  [DEFAULT.steps[1].repeat.steps[1], 492000],
  [DEFAULT.steps[1].repeat.steps[0], 950000],
  [DEFAULT.steps[1].repeat.steps[1], 363000],
];

// Unit 0087, R4 and R6: the non-blocking findings a repeat with until no-findings left open, in the end report.

const UNFIXED_LINES = ['Non-blocking findings still open after step 2:', '  C1: A name could be clearer'];

// R12, R19, R20

test('the default with no finding at the first review runs steps 0 to 2 and ends complete', async () => {
  const run = await runWith(DEFAULT, [done(), done(), done()]);
  assert.deepEqual(summary(run.planned), [
    [0, 'planner', '-'],
    [1, 'implementer', '1/3'],
    [2, 'reviewer', '1/3'],
  ]);
  assert.deepEqual(
    run.planned.map(({ item, index }) => [item, index]),
    [
      [0, undefined],
      [1, 0],
      [1, 1],
    ],
  );
  assert.deepEqual(run.end, { kind: 'complete' });
  assert.equal(exitStatus(run.end), 0);
  assert.equal(run.ran.length, 3);
});

test(
  'the default with blocking findings at the first two reviews runs seven steps, and at all three runs out',
  async () => {
    const seven = await runWith(DEFAULT, [done(), done(), blocked(), done(), blocked(), done(), clean()]);
    assert.equal(seven.planned.length, 7);
    assert.deepEqual(seven.end, { kind: 'complete' });
    assert.deepEqual(summary(seven.planned).slice(5), [
      [5, 'implementer', '3/3'],
      [6, 'reviewer', '3/3'],
    ]);

    const out = await runWith(DEFAULT, [done(), done(), blocked(), done(), blocked(), done(), blocked()]);
    assert.equal(out.planned.length, 7);
    assert.equal(out.end.kind, 'ran-out');
    assert.equal(out.end.rounds, 3);
    assert.equal(out.end.ran.planned.number, 6);
    assert.equal(exitStatus(out.end), 3);
  },
);

test('a repeat without until runs all its rounds, whatever the findings, and then the step after it', async () => {
  const definition = {
    steps: [
      { repeat: { times: 2, steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }] } },
      { role: 'planner', harness: 'claude', model: 'm' },
    ],
  };
  const run = await runWith(definition, [blocked(), blocked(), done()]);
  assert.deepEqual(summary(run.planned), [
    [0, 'reviewer', '1/2'],
    [1, 'reviewer', '2/2'],
    [2, 'planner', '-'],
  ]);
  assert.deepEqual(run.end, { kind: 'complete' });
});

test('a repeat with until that holds at once goes on with the item after it', async () => {
  const definition = {
    steps: [
      {
        repeat: {
          times: 3,
          until: 'no-blocking-findings',
          steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }],
        },
      },
      { role: 'planner', harness: 'claude', model: 'm' },
    ],
  };
  const run = await runWith(definition, [clean(), done()]);
  assert.deepEqual(summary(run.planned), [
    [0, 'reviewer', '1/3'],
    [1, 'planner', '-'],
  ]);
  assert.deepEqual(run.end, { kind: 'complete' });
});

test('until no-findings ends the repeat at a review with no finding, and goes on with the planner', async () => {
  const run = await runWith(UNTIL_NO_FINDINGS, [done(), done()]);
  assert.deepEqual(summary(run.planned), [
    [0, 'reviewer', '1/3'],
    [1, 'planner', '-'],
  ]);
  assert.deepEqual(run.end, { kind: 'complete' });
  assert.deepEqual(run.unfixed, []);
});

test('until no-findings goes on to the next round after a review with only a non-blocking finding', async () => {
  const run = await runWith(UNTIL_NO_FINDINGS, [clean(), clean(), done(), done()]);
  assert.deepEqual(summary(run.planned), [
    [0, 'reviewer', '1/3'],
    [1, 'reviewer', '2/3'],
    [2, 'reviewer', '3/3'],
    [3, 'planner', '-'],
  ]);
  assert.deepEqual(run.end, { kind: 'complete' });
  assert.deepEqual(run.unfixed, []);
});

test('until no-findings goes on to the next round after a review with a blocking finding', async () => {
  const run = await runWith(UNTIL_NO_FINDINGS, [blocked(), done(), done()]);
  assert.deepEqual(roles(run), reviewsThenPlanner(2));
  assert.deepEqual(run.end, { kind: 'complete' });
  assert.deepEqual(run.unfixed, []);
});

test('until no-findings runs out at a blocking finding in the last round, and runs nothing after it', async () => {
  assertRanOut(await runWith(UNTIL_NO_FINDINGS, [blocked(), blocked(), blocked()]));
});

test('until no-findings with only non-blocking findings in the last round goes on, leaving them open', async () => {
  const run = await runWith(UNTIL_NO_FINDINGS, [clean(), clean(), clean(), done()]);
  assert.deepEqual(roles(run), reviewsThenPlanner(3));
  assert.deepEqual(run.end, { kind: 'complete' });
  assert.equal(exitStatus(run.end), 0);
  assert.equal(run.unfixed.length, 1);
  assert.equal(run.unfixed[0], run.ran[2]);
});

test('until no-blocking-findings ends the repeat at the first review that blocks nothing, as before', async () => {
  const cases = [
    [[done(), done()], 1],
    [[clean(), done()], 1],
    [[blocked(), done(), done()], 2],
    [[blocked(), clean(), done()], 2],
    [[blocked(), blocked(), done(), done()], 3],
    [[blocked(), blocked(), clean(), done()], 3],
  ];
  for (const [results, reviews] of cases) {
    const run = await runWith(UNTIL_NO_BLOCKING, results);
    assert.deepEqual(roles(run), reviewsThenPlanner(reviews));
    assert.deepEqual(run.end, { kind: 'complete' });
    assert.deepEqual(run.unfixed, []);
  }
  assertRanOut(await runWith(UNTIL_NO_BLOCKING, [blocked(), blocked(), blocked()]));
});

// The review's finding S1: an outcome in a blockquote lets the run go on.
test('a step that gives its outcome in a blockquote does not stop the run', async () => {
  const quoted = (outcome) => ({ response: responseOf(outcome).replace(/^/gm, '> ') });
  const run = await runWith(DEFAULT, [quoted(DONE), quoted(DONE), quoted(DONE)]);
  assert.equal(run.planned.length, 3);
  assert.deepEqual(run.end, { kind: 'complete' });
});

// The delta review's finding S2: a quoted block left open does not hide the outcome after it.
test('a step whose quoted block is left open before its outcome does not stop the run', async () => {
  const after = (outcome) => ({ response: `> ${FENCE}bash\n> npm test\n\n${responseOf(outcome)}` });
  const run = await runWith(DEFAULT, [after(DONE), after(DONE), after(DONE)]);
  assert.equal(run.planned.length, 3);
  assert.deepEqual(run.end, { kind: 'complete' });
});

// R18, R19: stopWhen, and the step judged before the repeat.

test('stopWhen on a step outside a repeat stops after it at a blocking finding, and not without one', async () => {
  const definition = {
    steps: [
      { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' },
      { role: 'planner', harness: 'claude', model: 'm' },
    ],
  };
  const stopped = await runWith(definition, [blocked()]);
  assert.equal(stopped.planned.length, 1);
  assert.equal(stopped.end.kind, 'stopped');
  assert.equal(stopped.end.by, 'stopWhen');
  assert.equal(exitStatus(stopped.end), 3);

  const going = await runWith(definition, [clean(), done()]);
  assert.equal(going.planned.length, 2);
  assert.deepEqual(going.end, { kind: 'complete' });
});

test('stopWhen on the last step of a repeat with until stops at its first blocking finding, before until', async () => {
  const reviewer = { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' };
  const definition = {
    steps: [
      {
        repeat: {
          times: 3,
          until: 'no-blocking-findings',
          steps: [{ role: 'implementer', harness: 'claude', model: 'm' }, reviewer],
        },
      },
    ],
  };
  const run = await runWith(definition, [done(), blocked()]);
  assert.equal(run.planned.length, 2);
  assert.equal(run.end.kind, 'stopped');
  assert.equal(run.end.by, 'stopWhen');
  assert.equal(run.end.ran.planned.number, 1);
});

// R18: each case stops at the step it holds for.

test('each case of requirement 18 stops at the step it holds for and runs nothing after it', async () => {
  for (const [result, by] of [
    [{ status: 1, ...done() }, 'harness'],
    [{ status: null, signal: 'SIGTERM', ...done() }, 'harness'],
    [{ response: 'No block here.' }, 'none'],
    [{ response: undefined }, 'none'],
    [{ response: `${responseOf(DONE)}\n${responseOf(DONE)}` }, 'several'],
    [{ response: `${FENCE}json\n{"outcome": "done"}\n${FENCE}` }, 'malformed'],
    [done({ outcome: 'needs-human', questions: ['Which?'] }), 'needs-human'],
    [done({ outcome: 'failed' }), 'failed'],
    [done({ questions: ['Which?'] }), 'questions'],
    [done({ declines: [{ finding: 'S1', reason: 'It holds.' }] }), 'declines'],
  ]) {
    const run = await runWith(DEFAULT, [done(), done(), result]);
    assert.equal(run.planned.length, 3, by);
    assert.equal(run.end.kind, 'stopped', by);
    assert.equal(run.end.by, by, by);
    assert.equal(run.end.ran.planned.number, 2, by);
    assert.equal(exitStatus(run.end), 3, by);
  }
});

// Unit 0088, R1 to R3: the ask again.

test('a step without a final response, or without a block, is asked again as itself, numbered next', async () => {
  for (const response of [undefined, 'No block here.']) {
    const run = await runWith(DEFAULT, [done(), { response, session: 'abc' }, done(), done()]);
    assert.deepEqual(
      run.planned.map(({ number, step, item, round, index, asked }) => [number, step.role, item, round, index, asked]),
      [
        [0, 'planner', 0, undefined, undefined, false],
        [1, 'implementer', 1, { at: 1, of: 3 }, 0, false],
        [2, 'implementer', 1, { at: 1, of: 3 }, 0, true],
        [3, 'reviewer', 1, { at: 1, of: 3 }, 1, false],
      ],
    );
    assert.equal(run.planned[2].step, run.planned[1].step);
    assert.equal(run.planned[2].session, 'abc');
    assert.equal(run.ran[1].reading.kind, 'none');
    assert.equal(run.ran[1].stop, undefined);
    assert.deepEqual(run.end, { kind: 'complete' });
    assert.equal(run.left, 0);
  }
});

test('an ask again without an outcome stops the run by none at the ask again, and is not asked again', async () => {
  const run = await runWith(DEFAULT, [done(), { response: 'No block.', session: 'abc' }, { response: 'None.' }]);
  assert.equal(run.planned.length, 3);
  assert.equal(run.end.kind, 'stopped');
  assert.equal(run.end.by, 'none');
  assert.equal(run.end.ran.planned.number, 2);
  assert.equal(run.end.ran.planned.asked, true);
});

test('the ask again of the last step of a round stands for it under until', async () => {
  const noBlock = { response: 'No block.', session: 'r' };
  const again = await runWith(DEFAULT, [done(), done(), noBlock, blocked(), done(), done()]);
  assert.deepEqual(summary(again.planned), [
    [0, 'planner', '-'],
    [1, 'implementer', '1/3'],
    [2, 'reviewer', '1/3'],
    [3, 'reviewer', '1/3'],
    [4, 'implementer', '2/3'],
    [5, 'reviewer', '2/3'],
  ]);
  assert.deepEqual(again.end, { kind: 'complete' });

  const ends = await runWith(DEFAULT, [done(), done(), noBlock, done()]);
  assert.equal(ends.planned.length, 4);
  assert.deepEqual(ends.end, { kind: 'complete' });
});

test('the ask again of a step with stopWhen that gives a blocking finding stops by stopWhen', async () => {
  const definition = {
    steps: [
      { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' },
      { role: 'planner', harness: 'claude', model: 'm' },
    ],
  };
  const run = await runWith(definition, [{ response: 'No block.', session: 's' }, blocked()]);
  assert.equal(run.planned.length, 2);
  assert.equal(run.end.by, 'stopWhen');
  assert.equal(run.end.ran.planned.number, 1);
});

test('a failed harness, a time limit reached, several blocks and an unknown session are not asked again', async () => {
  for (const [result, by] of [
    [{ status: 1, response: 'No block.', session: 'abc' }, 'harness'],
    [{ status: null, signal: 'SIGTERM', timedOut: true, response: 'No block.', session: 'abc' }, 'timeout'],
    [{ response: `${responseOf(DONE)}\n${responseOf(DONE)}`, session: 'abc' }, 'several'],
    [{ response: 'No block.' }, 'none'],
  ]) {
    const run = await runWith(DEFAULT, [done(), done(), result]);
    assert.equal(run.planned.length, 3, by);
    assert.equal(run.end.by, by, by);
    assert.equal(run.end.ran.planned.number, 2, by);
  }
});

// Unit 0152, R1, R3 to R6, R9: a step with a block not of the form is asked again, with the fault of the block.

test('a step with a block not of the form is asked again with its fault, and the run goes on', async () => {
  for (const response of [NOT_JSON, LABEL_FOR_FINDING]) {
    const fault = readOutcome(response).fault;
    assert.equal(readOutcome(response).kind, 'malformed');
    const run = await runWith(DEFAULT, [done(), { response, session: 'abc' }, done(), done()]);
    assert.deepEqual(
      run.planned.map(({ number, step, item, round, index, asked, fault: given, session }) => [
        number,
        step.role,
        item,
        round,
        index,
        asked,
        given,
        session,
      ]),
      [
        [0, 'planner', 0, undefined, undefined, false, undefined, undefined],
        [1, 'implementer', 1, { at: 1, of: 3 }, 0, false, undefined, undefined],
        [2, 'implementer', 1, { at: 1, of: 3 }, 0, true, fault, 'abc'],
        [3, 'reviewer', 1, { at: 1, of: 3 }, 1, false, undefined, undefined],
      ],
    );
    assert.equal(run.planned[2].step, run.planned[1].step);
    assert.equal(run.ran[1].reading.kind, 'malformed');
    assert.equal(run.ran[1].stop, undefined);
    assert.deepEqual(run.end, { kind: 'complete' });
    assert.equal(run.left, 0);
  }
  assert.equal(readOutcome(LABEL_FOR_FINDING).fault, LABEL_FAULT);
});

test('a step without a block or a final response is asked again with no fault, and so is no other step', async () => {
  for (const response of [undefined, 'No block here.']) {
    const run = await runWith(DEFAULT, [done(), { response, session: 'abc' }, done(), done()]);
    assert.deepEqual(
      run.planned.map(({ fault }) => fault),
      [undefined, undefined, undefined, undefined],
    );
    assert.equal(run.planned[2].asked, true);
  }
});

test('the ask again of a block not of the form gives declines, which stop the run at the ask again', async () => {
  const proposed = done({ declines: [{ finding: 'S1', reason: 'It holds.' }] });
  const run = await runWith(DEFAULT, [done(), { response: LABEL_FOR_FINDING, session: 'abc' }, proposed]);
  assert.equal(run.planned.length, 3);
  assert.equal(run.end.by, 'declines');
  assert.equal(run.end.ran.planned.number, 2);
  assert.equal(run.end.ran.planned.asked, true);
});

test('an ask again whose block is again not of the form stops the run by malformed', async () => {
  const again = { response: LABEL_FOR_FINDING };
  const run = await runWith(DEFAULT, [done(), { response: NOT_JSON, session: 'abc' }, again]);
  assert.equal(run.planned.length, 3);
  assert.equal(run.end.kind, 'stopped');
  assert.equal(run.end.by, 'malformed');
  assert.equal(run.end.ran.planned.number, 2);
  assert.equal(run.end.ran.planned.asked, true);
  assert.equal(
    endLine(run.end),
    `Step 2 stopped the run: its outcome is not of the form asked for. ${LABEL_FAULT}.`,
  );
});

test('an ask again with a block not of the form stops by its harness or its time limit', async () => {
  for (const [result, by] of [
    [{ status: 1, response: LABEL_FOR_FINDING }, 'harness'],
    [{ status: null, signal: 'SIGTERM', timedOut: true, response: LABEL_FOR_FINDING }, 'timeout'],
  ]) {
    const run = await runWith(DEFAULT, [done(), { response: NOT_JSON, session: 'abc' }, result]);
    assert.equal(run.planned.length, 3, by);
    assert.equal(run.end.by, by, by);
    assert.equal(run.end.ran.planned.number, 2, by);
  }
});

test('a block not of the form stops the run at the step if its harness failed or it has no session', async () => {
  for (const [result, by] of [
    [{ status: 1, response: LABEL_FOR_FINDING, session: 'abc' }, 'harness'],
    [{ signal: 'SIGTERM', response: LABEL_FOR_FINDING, session: 'abc' }, 'harness'],
    [{ errors: ['It broke.'], response: LABEL_FOR_FINDING, session: 'abc' }, 'harness'],
    [{ status: null, signal: 'SIGTERM', timedOut: true, response: LABEL_FOR_FINDING, session: 'abc' }, 'timeout'],
    [{ response: LABEL_FOR_FINDING }, 'malformed'],
  ]) {
    const run = await runWith(DEFAULT, [done(), done(), result]);
    assert.equal(run.planned.length, 3, by);
    assert.equal(run.end.by, by, by);
    assert.equal(run.end.ran.planned.number, 2, by);
  }
});

test('of two cases that hold, the first of the order is named', () => {
  const step = { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' };
  const reading = (outcome) => readOutcome(responseOf(outcome));
  const ok = { status: 0, signal: null, timedOut: false, errors: [] };
  assert.equal(judgeStep(step, { ...ok, status: 1 }, { kind: 'none' }), 'harness');
  assert.equal(judgeStep(step, ok, { kind: 'none' }), 'none');
  assert.equal(judgeStep(step, ok, { kind: 'several', count: 2 }), 'several');
  assert.equal(judgeStep(step, ok, { kind: 'malformed', fault: 'x' }), 'malformed');
  const all = { ...DONE, outcome: 'needs-human', findings: [BLOCKING], declines: [{ finding: 'S1', reason: 'r' }] };
  assert.equal(judgeStep(step, ok, reading(all)), 'needs-human');
  assert.equal(judgeStep(step, ok, reading({ ...all, outcome: 'failed' })), 'failed');
  assert.equal(judgeStep(step, ok, reading({ ...all, outcome: 'done' })), 'declines');
  const asked = { ...all, questions: ['Which?'] };
  assert.equal(judgeStep(step, ok, reading(asked)), 'needs-human');
  assert.equal(judgeStep(step, ok, reading({ ...asked, outcome: 'failed' })), 'failed');
  assert.equal(judgeStep(step, ok, reading({ ...asked, outcome: 'done' })), 'questions');
  assert.equal(judgeStep(step, ok, reading({ ...all, outcome: 'done', declines: [] })), 'stopWhen');
  assert.equal(judgeStep(step, ok, reading({ ...DONE, findings: [MINOR] })), undefined);
  assert.equal(judgeStep({ ...step, stopWhen: undefined }, ok, reading({ ...DONE, findings: [BLOCKING] })), undefined);
});

// R7 to R9 of unit 0076: items for after the run stop no run, and questions of a done outcome do.

test('a run whose steps give done with items in afterwards and no question runs to its end', async () => {
  const run = await runWith(DEFAULT, [later('Read the plan.'), later('Check it in the IDE.'), later('Try macOS.')]);
  assert.equal(run.planned.length, 3);
  assert.deepEqual(run.end, { kind: 'complete' });
  assert.equal(exitStatus(run.end), 0);
  assert.ok(run.ran.every((entry) => entry.stop === undefined));
});

test('a harness that exits 1 with an outcome that is done stops by harness, and its outcome is read', async () => {
  const run = await runWith(DEFAULT, [{ status: 1, ...done() }]);
  assert.equal(run.end.by, 'harness');
  assert.equal(run.ran[0].reading.kind, 'outcome');
});

// R13: the sessions.

test(
  'a later step of one role and harness gets the session the earlier one returned, and another harness none',
  async () => {
    const definition = {
      steps: [
        { role: 'implementer', harness: 'claude', model: 'm' },
        { role: 'implementer', harness: 'opencode', model: 'm' },
        { role: 'reviewer', harness: 'claude', model: 'm' },
        { role: 'implementer', harness: 'claude', model: 'm' },
        { role: 'implementer', harness: 'opencode', model: 'm' },
        { role: 'implementer', harness: 'claude', model: 'm' },
      ],
    };
    const run = await runWith(definition, [
      { ...done(), session: 'claude-1' },
      { ...done(), session: 'ses_1' },
      { ...done(), session: 'claude-review' },
      { ...done(), session: 'claude-2' },
      { ...done() },
      { ...done() },
    ]);
    assert.deepEqual(
      run.planned.map(({ session }) => session),
      [undefined, undefined, undefined, 'claude-1', 'ses_1', 'claude-2'],
    );
  },
);

test('started and ended are called once each per step, in order, ended with the reading and the stop', async () => {
  const run = await runWith(DEFAULT, [done(), done(), done()]);
  assert.deepEqual(
    run.calls.map(([kind, value]) => [kind, kind === 'ended' ? value.planned.number : value.number]),
    [
      ['started', 0],
      ['run', 0],
      ['ended', 0],
      ['started', 1],
      ['run', 1],
      ['ended', 1],
      ['started', 2],
      ['run', 2],
      ['ended', 2],
    ],
  );
  const [, ended] = run.calls[2];
  assert.equal(ended.reading.kind, 'outcome');
  assert.equal(ended.stop, undefined);
  assert.equal(ended.result.milliseconds, 1000);
});

// 0125 R13: the steps whose review the review-merger merges.

test('a planned step is marked merged when the review-merger merges its review, and no other', async () => {
  const implementer = { role: 'implementer', harness: 'claude', model: 'm' };
  const definition = {
    steps: [{ repeat: { times: 1, steps: [implementer, REVIEWER_STEP, OTHER_REVIEWER_STEP, MERGER_STEP] } }],
  };
  const run = await runWith(definition, [done(), done(), done(), done()]);
  assert.deepEqual(
    run.planned.map(({ step, merged }) => [step.role, merged]),
    [
      ['implementer', false],
      ['reviewer', true],
      ['reviewer', true],
      ['review-merger', false],
    ],
  );
  const alone = await runWith({ steps: [REVIEWER_STEP] }, [done()]);
  assert.equal(alone.planned[0].merged, false);
});

test('the rerun of a resume at a merged reviewer step is marked merged too', async () => {
  const definition = { steps: [{ repeat: { times: 2, steps: [REVIEWER_STEP, MERGER_STEP] } }] };
  const at = { number: 2, item: 0, round: { at: 2, of: 2 }, index: 0 };
  const run = await runWith(definition, [done(), done()], positionAt(at));
  assert.deepEqual(
    run.planned.map(({ rerun, merged }) => [rerun, merged]),
    [
      [true, true],
      [false, false],
    ],
  );
});

test('until is judged on the outcome of the review-merger step as the last step of its round', async () => {
  const definition = {
    steps: [{ repeat: { times: 3, until: 'no-findings', steps: [REVIEWER_STEP, OTHER_REVIEWER_STEP, MERGER_STEP] } }],
  };
  const clean = await runWith(definition, [blocked(), blocked(), done()]);
  assert.equal(clean.end.kind, 'complete');
  assert.equal(clean.planned.length, 3);
  const open = await runWith(definition, [done(), done(), blocked(), done(), done(), done()]);
  assert.equal(open.planned.length, 6);
  assert.equal(open.end.kind, 'complete');
});

// 0125 R20: the sessions of a run are kept by role, harness and model.

test('two steps of one role and harness on two models start two sessions, each continued in its own', async () => {
  const [opus, sonnet] = [REVIEWER_STEP, { ...REVIEWER_STEP, model: 'sonnet' }];
  const definition = { steps: [{ repeat: { times: 2, steps: [opus, sonnet] } }] };
  const run = await runWith(definition, [
    { ...done(), session: 'opus-1' },
    { ...done(), session: 'sonnet-1' },
    { ...done(), session: 'opus-2' },
    { ...done(), session: 'sonnet-2' },
  ]);
  assert.deepEqual(
    run.planned.map(({ session }) => session),
    [undefined, undefined, 'opus-1', 'sonnet-1'],
  );
});

test('a resume continues the session of the step role, harness and model, and one with no model no step', async () => {
  const opus = { role: 'reviewer', harness: 'claude', model: 'opus', session: 'opus-1' };
  const sonnet = { role: 'reviewer', harness: 'claude', model: 'sonnet', session: 'sonnet-1' };
  const definition = { steps: [{ ...REVIEWER_STEP, model: 'sonnet' }, REVIEWER_STEP] };
  const start = { number: 0, item: 0, round: null, index: null };
  const run = await runWith(definition, [done(), done()], positionAt(start, [opus, sonnet]));
  assert.deepEqual(
    run.planned.map(({ session }) => session),
    ['sonnet-1', 'opus-1'],
  );
  const without = { role: 'reviewer', harness: 'claude', session: 'old' };
  const old = await runWith(definition, [done(), done()], positionAt(start, [without]));
  assert.deepEqual(
    old.planned.map(({ session }) => session),
    [undefined, undefined],
  );
});

test('the position of a resume is the step at names, and for an ask again the step it asked', () => {
  const sessions = [
    { role: 'planner', harness: 'claude', model: 'm1', session: 'p' },
    { role: 'reviewer', harness: 'opencode', model: 'm2', session: 'ses_r' },
  ];
  const map = new Map([
    [sessionKey('planner', 'claude', 'm1'), 'p'],
    [sessionKey('reviewer', 'opencode', 'm2'), 'ses_r'],
  ]);
  assert.deepEqual(resumePosition({ number: 0, item: 0, round: null, index: null }, sessions), {
    item: 0,
    round: undefined,
    index: undefined,
    number: 0,
    sessions: map,
  });
  const inRepeat = { number: 4, item: 1, round: { at: 2, of: 3 }, index: 1 };
  for (const asked of [undefined, false]) {
    assert.deepEqual(resumePosition({ ...inRepeat, asked }, sessions), {
      item: 1,
      round: { at: 2, of: 3 },
      index: 1,
      number: 4,
      sessions: map,
    });
  }
  assert.deepEqual(resumePosition({ ...inRepeat, number: 5, asked: true }, []), {
    item: 1,
    round: { at: 2, of: 3 },
    index: 1,
    number: 4,
    sessions: new Map(),
  });
});

test('a run from a position runs no item before it, and goes on from its round and index', async () => {
  const run = await runWith(DEFAULT, [done(), blocked(), done(), clean()], positionAt(IMPLEMENT_ROUND_2));
  assert.deepEqual(
    run.planned.map(({ number, step, item, round, index, rerun }) => [number, step.role, item, round, index, rerun]),
    [
      [3, 'implementer', 1, { at: 2, of: 3 }, 0, true],
      [4, 'reviewer', 1, { at: 2, of: 3 }, 1, false],
      [5, 'implementer', 1, { at: 3, of: 3 }, 0, false],
      [6, 'reviewer', 1, { at: 3, of: 3 }, 1, false],
    ],
  );
  assert.deepEqual(run.end, { kind: 'complete' });

  const outside = await runWith(DEFAULT, [done(), done(), done()], positionAt({ number: 0, item: 0, round: null }));
  assert.deepEqual(summary(outside.planned), [
    [0, 'planner', '-'],
    [1, 'implementer', '1/3'],
    [2, 'reviewer', '1/3'],
  ]);
  assert.equal(outside.planned[0].rerun, true);
});

test('a run without a position marks no step as a rerun', async () => {
  const run = await runWith(DEFAULT, [done(), done(), done()]);
  assert.ok(run.planned.every(({ rerun }) => rerun === false));
});

test('the rerun continues the session the position holds for its role and harness, and none without', async () => {
  const sessions = [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: 'implementer-session' },
    { role: 'planner', harness: 'claude', model: 'claude-opus-5-5', session: 'planner-session' },
  ];
  const run = await runWith(DEFAULT, [done(), done()], positionAt(IMPLEMENT_ROUND_2, sessions));
  assert.deepEqual(
    run.planned.map(({ session }) => session),
    ['implementer-session', undefined],
  );
  const fresh = await runWith(DEFAULT, [{ ...done(), session: 'new' }, done()], positionAt(REVIEW_ROUND_2, sessions));
  assert.equal(fresh.planned[0].session, undefined);
});

test('a rerun without an outcome is asked again in its session, numbered one more, and not a rerun', async () => {
  const from = positionAt(IMPLEMENT_ROUND_2, IMPLEMENTER_SESSION);
  const run = await runWith(DEFAULT, [{ response: 'No block.' }, done(), done()], from);
  assert.deepEqual(
    run.planned.map(({ number, step, asked, rerun, session }) => [number, step.role, asked, rerun, session]),
    [
      [3, 'implementer', false, true, 'implementer-session'],
      [4, 'implementer', true, false, 'implementer-session'],
      [5, 'reviewer', false, false, undefined],
    ],
  );
  assert.deepEqual(run.end, { kind: 'complete' });
});

test('a rerun of a step that stopped for questions goes on when done, and stops again when not', async () => {
  const from = positionAt(IMPLEMENT_ROUND_2, IMPLEMENTER_SESSION);
  const goes = await runWith(DEFAULT, [done(), done()], from);
  assert.deepEqual(summary(goes.planned), [
    [3, 'implementer', '2/3'],
    [4, 'reviewer', '2/3'],
  ]);
  assert.deepEqual(goes.end, { kind: 'complete' });

  const stops = await runWith(DEFAULT, [done({ questions: ['Which branch?'] })], from);
  assert.equal(stops.planned.length, 1);
  assert.equal(stops.end.by, 'questions');
  assert.equal(stops.end.ran.planned.number, 3);
});

test('a rerun of a step that stopped by stopWhen goes on when clean, and stops again at a blocking one', async () => {
  const definition = {
    steps: [
      { role: 'implementer', harness: 'claude', model: 'm' },
      { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' },
      { role: 'planner', harness: 'claude', model: 'm' },
    ],
  };
  const from = positionAt({ number: 1, item: 1, round: null, index: null });
  const goes = await runWith(definition, [clean(), done()], from);
  assert.deepEqual(summary(goes.planned), [
    [1, 'reviewer', '-'],
    [2, 'planner', '-'],
  ]);
  assert.deepEqual(goes.end, { kind: 'complete' });

  const stops = await runWith(definition, [blocked()], from);
  assert.equal(stops.planned.length, 1);
  assert.equal(stops.end.by, 'stopWhen');
});

test('a rerun of the last step of a repeat that ran out ends it when until holds, else runs out again', async () => {
  const definition = { steps: [...DEFAULT.steps, { role: 'planner', harness: 'claude', model: 'm' }] };
  const from = positionAt({ number: 6, item: 1, round: { at: 3, of: 3 }, index: 1 });
  const goes = await runWith(definition, [done(), done()], from);
  assert.deepEqual(summary(goes.planned), [
    [6, 'reviewer', '3/3'],
    [7, 'planner', '-'],
  ]);
  assert.deepEqual(goes.end, { kind: 'complete' });

  const out = await runWith(definition, [blocked()], from);
  assert.equal(out.planned.length, 1);
  assert.equal(out.end.kind, 'ran-out');
  assert.equal(out.end.rounds, 3);
  assert.equal(out.end.ran.planned.number, 6);
});

// R14

test('the head of a step gives its number, its round in a repeat, its role, harness and model', () => {
  assert.equal(stepHead(reviewer), 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol');
  assert.equal(stepHead(planner), 'step 0, planner, claude, claude-opus-5-5');
});

// 0112 R7, R8: the effort of a step, after its model.

test('the head of a step names its effort after its model, and the head of one without has none', () => {
  assert.equal(
    stepHead({ ...reviewer, step: KIT_DEFAULT.steps[1].repeat.steps[1] }),
    'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high',
  );
  assert.equal(stepHead(planner), 'step 0, planner, claude, claude-opus-5-5');
  assert.equal(modelText({ model: 'm', effort: 'high' }), 'm, effort high');
  assert.equal(modelText({ model: 'm' }), 'm');
});

test('the name of a step file has as many digits as the highest step number needs, and two at least', () => {
  assert.equal(stepFileName(DEFAULT, {}, 0, 'planner', 'outcome.json'), '00-planner.outcome.json');
  const many = { steps: [{ repeat: { times: 101, steps: [DEFAULT.steps[0]] } }] };
  assert.equal(stepFileName(many, {}, 0, 'implementer', 'followed.jsonl'), '000-implementer.followed.jsonl');
  assert.equal(stepFileName(many, {}, 100, 'implementer', 'followed.jsonl'), '100-implementer.followed.jsonl');
});

// Unit 0088, R4: room for an ask again after every step.
test('the name of a step file leaves room for an ask again after every step the definition can reach', () => {
  const fifty = { steps: [{ repeat: { times: 50, steps: [DEFAULT.steps[0]] } }] };
  assert.equal(stepFileName(fifty, {}, 0, 'planner', 'outcome.json'), '00-planner.outcome.json');
  const fiftyOne = { steps: [{ repeat: { times: 51, steps: [DEFAULT.steps[0]] } }] };
  assert.equal(stepFileName(fiftyOne, {}, 0, 'planner', 'outcome.json'), '000-planner.outcome.json');
  assert.equal(stepFileName(fiftyOne, {}, 101, 'planner', 'outcome.json'), '101-planner.outcome.json');
});

test('the variant of a run is what follows the last -- of its branch, and none without one', () => {
  assert.equal(variantOf(null), null);
  assert.equal(variantOf('feature-0029-try-the-orchestrator'), null);
  assert.equal(variantOf('feature-0029-try-the-orchestrator--opus'), 'opus');
  assert.equal(variantOf('a--b--gpt-6-1'), 'gpt-6-1');
});

test('a variant that is not words of a to z and 0 to 9 joined by single hyphens is refused', () => {
  for (const [branch, variant] of [
    ['feature-0029-x--Opus', 'Opus'],
    ['feature-0029-x--', ''],
    ['feature-0029-x--a/b', 'a/b'],
  ]) {
    assert.throws(
      () => variantOf(branch),
      new Error(
        `the branch ${branch} gives the variant "${variant}", and a variant is one or more words of the lowercase ` +
          'letters a to z and the digits 0 to 9, joined by single hyphens',
      ),
    );
  }
});

test('a directory of .orchestrator gives the unit and the variant of its runs, and null when it is no run own', () => {
  assert.deepEqual(runOfDirectory('0081-export'), { unit: '0081-export', variant: null });
  assert.deepEqual(runOfDirectory('0081-export--opus'), { unit: '0081-export', variant: 'opus' });
  assert.deepEqual(runOfDirectory('0081-export--gpt-6-1'), { unit: '0081-export', variant: 'gpt-6-1' });
  for (const name of ['export', '0081-export--Opus', '0081-export--', '0081']) {
    assert.equal(runOfDirectory(name), null, name);
  }
});

test('the directory of a run is read back as the unit and the variant that named it', () => {
  for (const variant of [null, 'opus', 'gpt-6-1']) {
    assert.deepEqual(runOfDirectory(ownDirectoryName('0081-export', variant)), { unit: '0081-export', variant });
  }
});

test('the line before a step gives its number, its round in a repeat, its role, harness and model', () => {
  assert.equal(stepLine(planner), 'step 0, planner, claude, claude-opus-5-5: started');
  assert.equal(stepLine(reviewer), 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol: started');
});

test('the line after a step adds its outcome and how long it took, the harness case first', () => {
  const head = 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol';
  for (const [result, said] of [
    [done(), 'done'],
    [done({ outcome: 'needs-human' }), 'needs-human'],
    [done({ outcome: 'failed' }), 'failed'],
    [{ response: 'Nothing.' }, 'no outcome'],
    [{ response: undefined }, 'no outcome'],
    [{ response: `${responseOf(DONE)}${responseOf(DONE)}${responseOf(DONE)}` }, '3 outcomes'],
    [{ response: `${FENCE}json\n[]\n${FENCE}` }, 'an outcome not of the form asked for'],
    [{ status: 2, ...done() }, 'the harness exited with 2'],
    [{ status: null, signal: 'SIGKILL' }, 'the harness was ended by SIGKILL'],
  ]) {
    assert.equal(stepLine(reviewer, ended(reviewer, result)), `${head}: ${said} after 0m 08s`);
  }
  const line = 'step 0, planner, claude, claude-opus-5-5: done after 0m 08s';
  assert.equal(stepLine(planner, ended(planner, done())), line);
});

// Unit 0088, R4
test('the lines of an ask again say that it asked again for the outcome, and its head does not', () => {
  const asked = { ...reviewer, number: 3, asked: true };
  const head = 'step 3, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, asked again for its outcome';
  assert.equal(stepLine(asked), `${head}: started`);
  assert.equal(stepLine(asked, ended(asked, done())), `${head}: done after 0m 08s`);
  assert.equal(stepLine(asked, ended(asked, { response: 'No.' })), `${head}: no outcome after 0m 08s`);
  assert.equal(stepHead(asked), 'step 3, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol');
});

test('duration rounds to whole seconds, and gives hours from an hour on', () => {
  assert.equal(duration(0), '0m 00s');
  assert.equal(duration(999), '0m 01s');
  assert.equal(duration(8000), '0m 08s');
  assert.equal(duration(724000), '12m 04s');
  assert.equal(duration(3723000), '1h 02m 03s');
});

test('the table of the steps that ran is the spec example, line for line', () => {
  const ran = SPEC_STEPS.map(([step, milliseconds], number) => {
    const planned = { number, item: 0, round: undefined, index: undefined, step, session: undefined };
    return ended(planned, { ...done(), milliseconds });
  });
  assert.equal(
    ranTable(ran),
    [
      '0  planner      claude    claude-opus-5-5     12m 04s',
      '1  implementer  claude    claude-sonnet-5-5   41m 37s',
      '2  reviewer     opencode  openai/gpt-6.2-sol   8m 12s',
      '3  implementer  claude    claude-sonnet-5-5   15m 50s',
      '4  reviewer     opencode  openai/gpt-6.2-sol   6m 03s',
    ].join('\n'),
  );
});

test('the table gives the effort in the cell of the model, aligned to the widest cell', () => {
  const steps = [KIT_DEFAULT.steps[1].repeat.steps[1], DEFAULT.steps[0], KIT_DEFAULT.steps[0]];
  const ran = steps.map((step, number) => {
    const planned = { number, item: 0, round: undefined, index: undefined, step, session: undefined };
    return ended(planned, { ...done(), milliseconds: 724000 });
  });
  assert.equal(
    ranTable(ran),
    [
      '0  reviewer  opencode  openai/gpt-6.2-sol, effort high  12m 04s',
      '1  planner   claude    claude-opus-5-5                  12m 04s',
      '2  planner   claude    claude-opus-5-5, effort medium   12m 04s',
    ].join('\n'),
  );
});

// Unit 0142, R1
test('stepEntry gives the keys of a step that starts, null for no round and no effort', () => {
  const step = { role: 'planner', harness: 'claude', model: 'claude-opus-5-5' };
  const outside = stepEntry({ number: 0, round: undefined, step, asked: false });
  assert.deepEqual(Object.keys(outside), [
    ...['number', 'round', 'rounds', 'role', 'harness', 'model', 'effort', 'asked'],
  ]);
  assert.deepEqual(outside, { number: 0, round: null, rounds: null, ...step, effort: null, asked: false });
  const inRepeat = { number: 3, round: { at: 2, of: 3 }, step: { ...step, effort: 'high' }, asked: true };
  assert.deepEqual(stepEntry(inRepeat), { number: 3, round: 2, rounds: 3, ...step, effort: 'high', asked: true });
});

// Unit 0088, R4
test('the table marks an ask again in a last column, and its other rows end with no space', () => {
  const ran = SPEC_STEPS.slice(0, 3).map(([step, milliseconds], number) => {
    const asked = number === 2;
    const planned = { number, item: 0, round: undefined, index: undefined, step, session: undefined, asked };
    return ended(planned, { ...done(), milliseconds });
  });
  assert.equal(
    ranTable(ran),
    [
      '0  planner      claude    claude-opus-5-5     12m 04s',
      '1  implementer  claude    claude-sonnet-5-5   41m 37s',
      '2  reviewer     opencode  openai/gpt-6.2-sol   8m 12s  asked again',
    ].join('\n'),
  );
});

test('the end report gives the findings under the run own directory of .reviews', async () => {
  const run = await runWith(DEFAULT, [done(), done(), done()]);
  for (const ownDirectory of ['0029-x', '0029-x--opus']) {
    const report = endReport(run.ran, run.end, run.unfixed, { ...WHERE, ownDirectory });
    assert.ok(report.split('\n').includes(`The reviewer's findings are under .reviews/${ownDirectory}/.`), report);
  }
});

test(
  'the report of a run that ran every item gives the table, the line of the end, the summary and where',
  async () => {
    const lines = await reportOf([done(), done(), done({ summary: 'Reviewed it.' })]);
    assert.deepEqual(lines.slice(3), [
      '',
      'The run ran every item of the definition to its end.',
      'Summary: Reviewed it.',
      ...WHERE_LINES,
      '',
    ]);
    assert.match(lines[0], /^0 {2}planner {6}claude {4}claude-opus-5-5 {5}0m 01s$/);
  },
);

test('the report of a repeat that ran out gives the open blocking findings and the rounds', async () => {
  const findings = [BLOCKING, MINOR, { ...BLOCKING, id: 'S2', summary: 'R2' }];
  const last = done({ summary: 'Reviewed again.', findings });
  const lines = await reportOf([done(), done(), blocked(), done(), blocked(), done(), last]);
  assert.deepEqual(lines.slice(8), [
    'Step 6 stopped the run: the repeat ran its 3 rounds, and its until did not hold after the last.',
    'Summary: Reviewed again.',
    'Blocking findings still open:',
    '  S1: R1 is not met',
    '  S2: R2',
    ...WHERE_LINES,
    '',
  ]);
});

test('the report of a stop by stopWhen gives the open blocking findings', async () => {
  const definition = { steps: [{ role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' }] };
  const lines = await reportOf([blocked()], definition);
  assert.deepEqual(lines.slice(2), [
    'Step 0 stopped the run: it holds stopWhen "blocking-findings", and a finding of its outcome blocks.',
    'Summary: Did it.',
    'Blocking findings still open:',
    '  S1: R1 is not met',
    ...WHERE_LINES,
    '',
  ]);
});

test('the report of a stop for the human gives the questions and the proposed declines', async () => {
  const asks = done({
    outcome: 'needs-human',
    summary: 'Stopped.',
    questions: ['Which branch?', 'May I add a dependency?'],
    declines: [{ finding: 'S1', reason: 'The spec allows it.' }],
  });
  assert.deepEqual((await reportOf([done(), asks])).slice(3), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'Summary: Stopped.',
    'Questions:',
    '  - Which branch?',
    '  - May I add a dependency?',
    'Proposed declines:',
    '  S1: The spec allows it.',
    ...WHERE_LINES,
    '',
  ]);
  const declines = done({ declines: [{ finding: 'S1', reason: 'The spec allows it.' }] });
  assert.deepEqual((await reportOf([done(), declines])).slice(3, 7), [
    'Step 1 stopped the run: it proposes declines of findings, which the human decides.',
    'Summary: Did it.',
    'Proposed declines:',
    '  S1: The spec allows it.',
  ]);
  assert.equal(
    (await reportOf([done(), done({ outcome: 'failed' })]))[3],
    'Step 1 stopped the run: its outcome is failed.',
  );
});

test(
  'the report of a step with no outcome of the form gives the path of its response, or that there is none',
  async () => {
    const where = { ...WHERE, responsePath: '.orchestrator/0029-x/2026-10-21T10:00:00Z/01-implementer.response.md' };
    const malformed = { response: `${FENCE}json\n{"outcome": "done", "summary": "Secret."}\n${FENCE}` };
    assert.deepEqual((await reportOf([done({ summary: 'Planned.' }), malformed], DEFAULT, where)).slice(3), [
      'Step 1 stopped the run: its outcome is not of the form asked for. questions is missing. ' +
        'It must hold a list of strings.',
      `The final response of step 1 is at ${where.responsePath}.`,
      ...WHERE_LINES,
      '',
    ]);
    assert.deepEqual((await reportOf([done(), { response: 'No block.' }], DEFAULT, where)).slice(3, 5), [
      'Step 1 stopped the run: its final response holds no block marked json.',
      `The final response of step 1 is at ${where.responsePath}.`,
    ]);
    assert.deepEqual((await reportOf([done(), { response: undefined }], DEFAULT, where)).slice(3, 5), [
      'Step 1 stopped the run: the harness gave no final response.',
      'The harness gave step 1 no final response.',
    ]);
    assert.equal(
      (await reportOf([done(), { response: `${responseOf(DONE)}${responseOf(DONE)}` }], DEFAULT, where))[3],
      'Step 1 stopped the run: its final response holds 2 blocks marked json, not one.',
    );
    assert.deepEqual((await reportOf([done(), { status: 1 }])).slice(3, 6), [
      'Step 1 stopped the run: its harness exited with 1.',
      NO_ERROR_LINE,
      resumeLine(false),
    ]);
    assert.equal((await reportOf([done(), { status: 1 }]))[6], 'The harness gave step 1 no final response.');
    assert.equal(
      (await reportOf([done(), { status: null, signal: 'SIGTERM' }]))[3],
      'Step 1 stopped the run: its harness was ended by SIGTERM.',
    );
  },
);

test('the report of a harness that failed after it gave an outcome gives the outcome', async () => {
  assert.deepEqual((await reportOf([done(), { status: 1, ...done({ summary: 'Half done.' }) }])).slice(3, 7), [
    'Step 1 stopped the run: its harness exited with 1.',
    NO_ERROR_LINE,
    resumeLine(false),
    'Summary: Half done.',
  ]);
});

test('the report gives the non-blocking findings still open after the summary of the last step', async () => {
  const lines = await reportOf([clean(), clean(), clean(), done()], UNTIL_NO_FINDINGS);
  assert.deepEqual(lines.slice(4), [
    '',
    'The run ran every item of the definition to its end.',
    'Summary: Did it.',
    ...UNFIXED_LINES,
    ...WHERE_LINES,
    '',
  ]);
});

test('the non-blocking findings still open stand before the items for after the run', async () => {
  const lines = await reportOf([clean(), clean(), clean(), later('Check it on macOS.')], UNTIL_NO_FINDINGS);
  assert.deepEqual(lines.slice(6, -WHERE_LINES.length - 1), [
    'Summary: Did it.',
    ...UNFIXED_LINES,
    'After the run:',
    '  step 3, planner:',
    '    - Check it on macOS.',
  ]);
});

test('the non-blocking findings still open are given when a later step stops the run', async () => {
  const asks = done({ outcome: 'needs-human', summary: 'Stopped.' });
  const lines = await reportOf([clean(), clean(), clean(), asks], UNTIL_NO_FINDINGS);
  assert.deepEqual(lines.slice(5), [
    'Step 3 stopped the run: its outcome is needs-human.',
    'Summary: Stopped.',
    ...UNFIXED_LINES,
    ...WHERE_LINES,
    '',
  ]);
});

test('the non-blocking findings still open of two repeats are given for each, in the order they ran', async () => {
  const review = { role: 'reviewer', harness: 'opencode', model: 'm' };
  const once = { repeat: { times: 1, until: 'no-findings', steps: [review] } };
  const other = { id: 'C1', blocking: false, summary: 'A comment could be shorter' };
  const lines = await reportOf([clean(), done({ findings: [other] })], { steps: [once, once] });
  assert.deepEqual(lines.slice(3), [
    'The run ran every item of the definition to its end.',
    'Summary: Did it.',
    'Non-blocking findings still open after step 0:',
    '  C1: A name could be clearer',
    'Non-blocking findings still open after step 1:',
    '  C1: A comment could be shorter',
    ...WHERE_LINES,
    '',
  ]);
});

test('the report of a repeat with until no-findings that ran out gives the blocking findings alone', async () => {
  const lines = await reportOf([blocked(), blocked(), blocked()], UNTIL_NO_FINDINGS);
  assert.deepEqual(lines.slice(4), [
    'Step 2 stopped the run: the repeat ran its 3 rounds, and its until did not hold after the last.',
    'Summary: Did it.',
    'Blocking findings still open:',
    '  S1: R1 is not met',
    ...WHERE_LINES,
    '',
  ]);
});

// R8, R10 to R13 of unit 0076: the items for after the run, from every step, in the end report.

test('the report gives the items for after the run of every step, grouped by step, after the last step', async () => {
  const implementer = later(
    'Check the new action in a running IDE',
    'Decide the label of the button; the step built "Export"',
  );
  const lines = await reportOf([done(), implementer, later('Check the dialog on macOS')]);
  assert.deepEqual(lines.slice(4), [
    'The run ran every item of the definition to its end.',
    'Summary: Did it.',
    'After the run:',
    '  step 1, round 1 of 3, implementer:',
    '    - Check the new action in a running IDE',
    '    - Decide the label of the button; the step built "Export"',
    '  step 2, round 1 of 3, reviewer:',
    '    - Check the dialog on macOS',
    ...WHERE_LINES,
    '',
  ]);
});

test('a step outside a repeat is named without a round, an empty list is left out, and a repeat is kept', async () => {
  const lines = await reportOf([later('Check it on macOS.'), later(), later('Check it on macOS.')]);
  assert.deepEqual(lines.slice(6, -WHERE_LINES.length - 1), [
    'After the run:',
    '  step 0, planner:',
    '    - Check it on macOS.',
    '  step 2, round 1 of 3, reviewer:',
    '    - Check it on macOS.',
  ]);
});

test('the items of the steps before a last step without an outcome of the form are given', async () => {
  const where = { ...WHERE, responsePath: '.orchestrator/0029-x/2026-10-21T10:00:00Z/02-reviewer.response.md' };
  const lines = await reportOf([done(), later('Check it in the IDE.'), { response: 'No block.' }], DEFAULT, where);
  assert.deepEqual(lines.slice(4), [
    'Step 2 stopped the run: its final response holds no block marked json.',
    `The final response of step 2 is at ${where.responsePath}.`,
    'After the run:',
    '  step 1, round 1 of 3, implementer:',
    '    - Check it in the IDE.',
    ...WHERE_LINES,
    '',
  ]);
});

test('a run in which no step left an item has no part for after the run', async () => {
  const lines = await reportOf([done(), done(), done({ outcome: 'needs-human', questions: ['Which?'] })]);
  assert.ok(!lines.some((line) => line.startsWith('After the run')), lines.join('\n'));
});

test('the report of a stop by a done outcome with questions gives its end line, questions and items', async () => {
  const asks = done({ summary: 'Built it.', questions: ['Which branch?'], afterwards: ['Check it in the IDE.'] });
  assert.deepEqual((await reportOf([done(), asks])).slice(3), [
    'Step 1 stopped the run: its outcome is done, but holds questions, which the human answers.',
    'Summary: Built it.',
    'Questions:',
    '  - Which branch?',
    'After the run:',
    '  step 1, round 1 of 3, implementer:',
    '    - Check it in the IDE.',
    ...WHERE_LINES,
    '',
  ]);
});

// R5, R6 and R11 of unit 0069: a step that ran out of time.

test('a step that ran out of time is judged so before its status, its signal and every case of its outcome', () => {
  const step = { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' };
  const reading = (outcome) => readOutcome(responseOf(outcome));
  for (const result of [TIMED_OUT, { ...TIMED_OUT, signal: 'SIGKILL' }, { ...TIMED_OUT, status: 1, signal: null }]) {
    for (const read of [
      { kind: 'none' },
      { kind: 'several', count: 2 },
      { kind: 'malformed', fault: 'x' },
      reading(DONE),
      reading({ ...DONE, outcome: 'needs-human' }),
      reading({ ...DONE, outcome: 'failed' }),
      reading({ ...DONE, declines: [{ finding: 'S1', reason: 'r' }] }),
      reading({ ...DONE, findings: [BLOCKING] }),
    ]) {
      assert.equal(judgeStep(step, result, read), 'timeout', JSON.stringify([result, read]));
    }
  }
  assert.equal(judgeStep(step, { status: 0, signal: null, timedOut: true }, reading(DONE)), 'timeout');
});

test('a step that ran out of time with a done outcome stops the run, read as no outcome, in a repeat too', async () => {
  const outside = await runWith(DEFAULT, [{ ...TIMED_OUT, ...done() }]);
  assert.equal(outside.planned.length, 1);
  assert.equal(outside.end.kind, 'stopped');
  assert.equal(outside.end.by, 'timeout');
  assert.deepEqual(outside.ran[0].reading, { kind: 'none' });
  assert.equal(outside.left, 0);

  const inside = await runWith(DEFAULT, [done(), { ...TIMED_OUT, ...done() }]);
  assert.equal(inside.planned.length, 2);
  assert.equal(inside.end.by, 'timeout');
  assert.equal(inside.end.ran.planned.number, 1);
  assert.deepEqual(inside.ran[1].reading, { kind: 'none' });
  assert.equal(exitStatus(inside.end), 3);
});

test('the line after a step that ran out of time says so, whatever it printed and however it ended', () => {
  const head = 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol';
  for (const result of [{ ...TIMED_OUT, ...done() }, { ...TIMED_OUT, signal: 'SIGKILL' }]) {
    assert.equal(stepLine(reviewer, ended(reviewer, result)), `${head}: ran out of time after 0m 08s`);
  }
});

test('the report of a step out of time gives its limit, and where its response is, or that it has none', async () => {
  const limited = (timeoutMinutes) => ({
    steps: [{ role: 'implementer', harness: 'claude', model: 'm', timeoutMinutes }],
  });
  const where = { ...WHERE, responsePath: '.orchestrator/0029-x/2026-10-21T10:00:00Z/00-implementer.response.md' };
  assert.deepEqual((await reportOf([{ ...TIMED_OUT, ...done() }], limited(30), where)).slice(2), [
    'Step 0 stopped the run: it ran past its time limit of 30 minutes.',
    `The final response of step 0 is at ${where.responsePath}.`,
    ...WHERE_LINES,
    '',
  ]);
  assert.deepEqual((await reportOf([TIMED_OUT], limited(1))).slice(2, 4), [
    'Step 0 stopped the run: it ran past its time limit of 1 minute.',
    'The harness gave step 0 no final response.',
  ]);
  assert.equal(
    (await reportOf([TIMED_OUT], limited(0.05)))[2],
    'Step 0 stopped the run: it ran past its time limit of 0.05 minutes.',
  );
});
