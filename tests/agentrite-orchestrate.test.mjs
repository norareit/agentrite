import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync,
  closeSync,
  existsSync,
  ftruncateSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { parseDefinition } from '../scripts/agentrite-definition.mjs';
import {
  callLabel,
  callText,
  clockTime,
  duration,
  endError,
  endLine,
  endReport,
  endState,
  exitStatus,
  followedLine,
  followedText,
  CLOSING_RULE,
  framedOutput,
  followPrinter,
  OPENING_RULE,
  plainOutput,
  judgeStep,
  isSession,
  modelText,
  oneLine,
  nextRoundPosition,
  resumePosition,
  roundLimit,
  orchestrate,
  openingLine,
  orchestrateUsage,
  parseOrchestrateArgs,
  ranTable,
  runOfDirectory,
  stepEntry,
  stepFileName,
  stepHead,
  startedMessage,
  ownDirectoryName,
  terminalTitle,
  stepLine,
  timedItems,
  variantOf,
} from '../scripts/agentrite-orchestrate.mjs';
import {
  createFile,
  followedFile,
  heartbeatText,
  instantOf,
  lineSplitter,
  relayStandardError,
  startHeartbeat,
  writeWhole,
} from '../scripts/agentrite.mjs';
import { harnessNamed } from '../scripts/agentrite-harness.mjs';
import { junie as junieHarness } from '../scripts/harnesses/junie.mjs';
import { opencode as opencodeHarness } from '../scripts/harnesses/opencode.mjs';
import { askAgainRequest, outcomeRequest, readOutcome, RESUMED } from '../scripts/agentrite-outcome.mjs';
import { recordDirectory, recordName, recordText } from '../scripts/agentrite-run-records.mjs';
import {
  APPROVED,
  BLOCKING,
  DONE,
  FAKE_HARNESS,
  FENCE,
  LN,
  MINOR,
  MV,
  SETTINGS,
  UNIT,
  UUID,
  AGY_CONVERSATION,
  agyPrinted,
  claudePrinted,
  CODEX_THREAD,
  codexPrinted,
  onBranch,
  opencodePrinted,
  project,
  responseOf,
  JUNIE_SESSION,
  juniePrinted,
  copilotPrinted,
} from './orchestrate-project.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { TERMINAL_SKIP } from './terminal-skip.mjs';

const NAMES = { roles: ['specifier', 'planner', 'implementer', 'reviewer'], harnesses: ['claude', 'opencode'] };
const KIT_DEFAULT = parseDefinition(readFileSync(new URL('../orchestrator.json', import.meta.url), 'utf-8'), {
  path: 'orchestrator.json',
  ...NAMES,
});
// The default definition without its efforts, so that the tests of the lines and the table of steps with no effort
// keep reading it. The tests of an effort name `KIT_DEFAULT`.
const withoutEffort = ({ effort, ...step }) => step;
const DEFAULT = {
  steps: KIT_DEFAULT.steps.map((item) =>
    item.repeat === undefined
      ? withoutEffort(item)
      : { repeat: { ...item.repeat, steps: item.repeat.steps.map(withoutEffort) } },
  ),
};

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');

const HEARTBEAT_FORM = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\n$/;
const done = (overrides = {}) => ({ response: responseOf({ ...DONE, ...overrides }) });
const blocked = () => done({ findings: [BLOCKING, MINOR] });
const clean = () => done({ findings: [MINOR] });
const later = (...afterwards) => done({ afterwards });

// Runs `definition` with effects whose `run` gives the results listed, in turn, and records what it is given. With
// `from`, it starts at that position, as a resume does.
async function runWith(definition, results, from, rounds) {
  const calls = [];
  const queue = [...results];
  const effects = {
    started: (planned) => calls.push(['started', planned]),
    run: async (planned) => {
      calls.push(['run', planned]);
      assert.ok(queue.length > 0, `step ${planned.number} ran, and no result was listed for it`);
      const result = { status: 0, signal: null, response: undefined, session: undefined, milliseconds: 1000 };
      return { ...result, timedOut: false, refused: [], errors: [], ...queue.shift() };
    },
    ended: (ran) => calls.push(['ended', ran]),
  };
  const outcome = await orchestrate(definition, effects, from, rounds);
  const planned = calls.filter(([kind]) => kind === 'run').map(([, step]) => step);
  return { ...outcome, calls, planned, left: queue.length };
}

const summary = (planned) =>
  planned.map(({ number, round, step }) => [number, step.role, round === undefined ? '-' : `${round.at}/${round.of}`]);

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

const roles = (run) => run.planned.map(({ step }) => step.role);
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

const NOT_JSON = `${FENCE}json\n{not json\n${FENCE}`;
const LABEL_FOR_FINDING = responseOf({ ...DONE, declines: [{ label: 'S1', reason: 'It holds.' }] });
const LABEL_FAULT = 'declines[0].label is no key of a decline. A decline holds finding and reason';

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

const REVIEWER_STEP = { role: 'reviewer', harness: 'claude', model: 'opus' };
const OTHER_REVIEWER_STEP = { role: 'reviewer', harness: 'opencode', model: 'gpt' };
const MERGER_STEP = { role: 'review-merger', harness: 'claude', model: 'opus' };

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

// Unit 0089, R2, R4, R6: a run that starts at the position of the step that stopped a run.

const sessionKey = (role, harness, model) => JSON.stringify([role, harness, model]);
const IMPLEMENTER_SESSION = [
  { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: 'implementer-session' },
];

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

const positionAt = (at, sessions = []) => resumePosition(at, sessions);
const REVIEW_ROUND_2 = { number: 4, item: 1, round: { at: 2, of: 3 }, index: 1 };
const IMPLEMENT_ROUND_2 = { number: 3, item: 1, round: { at: 2, of: 3 }, index: 0 };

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

const planner = {
  number: 0,
  item: 0,
  round: undefined,
  index: undefined,
  step: DEFAULT.steps[0],
  session: undefined,
  asked: false,
};
const reviewer = {
  number: 2,
  item: 1,
  round: { at: 1, of: 3 },
  index: 1,
  step: DEFAULT.steps[1].repeat.steps[1],
  session: undefined,
  asked: false,
};

function ended(planned, result) {
  const defaults = { status: 0, signal: null, response: undefined, session: undefined, milliseconds: 8000 };
  const full = { ...defaults, timedOut: false, errors: [], ...result };
  const reading = full.response === undefined || full.timedOut ? { kind: 'none' } : readOutcome(full.response);
  return { planned, result: full, reading, stop: judgeStep(planned.step, full, reading) };
}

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

// R21

const SPEC_STEPS = [
  [DEFAULT.steps[0], 724000],
  [DEFAULT.steps[1].repeat.steps[0], 2497000],
  [DEFAULT.steps[1].repeat.steps[1], 492000],
  [DEFAULT.steps[1].repeat.steps[0], 950000],
  [DEFAULT.steps[1].repeat.steps[1], 363000],
];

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

const WHERE = {
  runDirectory: '.orchestrator/0029-x/2026-10-21T10:00:00Z',
  unitDirectory: '0029-x',
  ownDirectory: '0029-x',
  responsePath: undefined,
  skipPermissions: false,
};
const WHERE_LINES = [
  '',
  "The run's directory: .orchestrator/0029-x/2026-10-21T10:00:00Z/",
  "The reviewer's findings are under .reviews/0029-x/.",
];

async function reportOf(results, definition = DEFAULT, where = WHERE) {
  const run = await runWith(definition, results);
  return endReport(run.ran, run.end, run.unfixed, where).split('\n');
}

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

// Unit 0087, R4 and R6: the non-blocking findings a repeat with until no-findings left open, in the end report.

const UNFIXED_LINES = ['Non-blocking findings still open after step 2:', '  C1: A name could be clearer'];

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

const TIMED_OUT = { status: null, signal: 'SIGTERM', timedOut: true };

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

// Unit 0075, R5 to R7: what is printed of a step that is followed.

const dim = (text) => `\x1b[2m${text}\x1b[22m`;
const NO_LABEL = { description: undefined, path: undefined, pattern: undefined, command: undefined };
const call = (fields, time = Date.UTC(2026, 9, 22, 14, 3, 31)) => ({
  kind: 'call',
  time,
  tool: 'Bash',
  ...NO_LABEL,
  ...fields,
});

test('clockTime gives the time in UTC as HH:MM:SS', () => {
  assert.equal(clockTime(Date.UTC(2026, 9, 22, 14, 3, 27, 900)), '14:03:27');
  assert.equal(clockTime(Date.UTC(2026, 9, 22, 0, 0, 5)), '00:00:05');
});

test('callLabel takes the description, then the path, the pattern and the first line of the command', () => {
  const all = { description: 'Run the tests', path: '/work/a.mjs', pattern: 'follow', command: 'npm test' };
  assert.equal(callLabel(call(all)), 'Run the tests');
  assert.equal(callLabel(call({ ...all, description: undefined })), '/work/a.mjs');
  assert.equal(callLabel(call({ ...all, description: undefined, path: undefined })), 'follow');
  assert.equal(callLabel(call({ command: 'npm test' })), 'npm test');
  assert.equal(callLabel(call({ command: 'cd /work\nnpm test' })), 'cd /work');
  assert.equal(callLabel(call({ description: '', path: '/work/a.mjs' })), '/work/a.mjs');
  assert.equal(callLabel(call({})), undefined);
});

test('callLabel writes a line feed or a carriage return of a description, a path or a pattern as \\n or \\r', () => {
  assert.equal(callLabel(call({ description: 'Run\nthe tests', path: '/work/a.mjs' })), 'Run\\nthe tests');
  assert.equal(callLabel(call({ path: '/work/a\r.mjs', pattern: 'follow' })), '/work/a\\r.mjs');
  assert.equal(callLabel(call({ pattern: 'first\r\nsecond', command: 'grep' })), 'first\\r\\nsecond');
  assert.equal(callLabel(call({ command: 'cd /work\r\nnpm test' })), 'cd /work\\r');
});

// Unit 0090, R3
test('callText gives the tool and its label after a space, or the tool alone for a call without a label', () => {
  assert.equal(callText(call({ path: '/work/a.mjs' })), 'Bash /work/a.mjs');
  assert.equal(callText(call(NO_LABEL)), 'Bash');
});

// What a harness's follower makes of one line, for a step that starts a session and reads no file of the home.
const followed = (harness, line) => harness.headless.follower(undefined, () => undefined)(line);

test('a call with a pattern of two lines is printed on one line, in each harness', () => {
  const claude = JSON.stringify({
    type: 'assistant',
    message: { content: [{ type: 'tool_use', name: 'Grep', input: { pattern: 'first\nsecond', multiline: true } }] },
    parent_tool_use_id: null,
    timestamp: '2026-10-22T14:03:27.000Z',
  });
  const opencode = JSON.stringify({
    type: 'tool_use',
    timestamp: Date.UTC(2026, 9, 22, 14, 3, 27),
    part: { type: 'tool', tool: 'grep', state: { status: 'completed', input: { pattern: 'first\nsecond' } } },
  });
  for (const [harness, line, tool] of [
    ['claude', claude, 'Grep'],
    ['opencode', opencode, 'grep'],
  ]) {
    /** @type {string[]} */ const written = [];
    followPrinter((text) => written.push(text))(timedItems(followed(harnessNamed(harness), line), Date.now));
    assert.equal(written.join(''), `${dim(`14:03:27 → ${tool} first\\nsecond`)}\n`, harness);
  }
});

test('a call of Junie is printed at the instant Junie gives for it', () => {
  const line = JSON.stringify({ type: 'step', name: 'Read file', timestamp: Date.UTC(2026, 9, 22, 14, 3, 27) });
  /** @type {string[]} */ const written = [];
  followPrinter((text) => written.push(text))(timedItems(followed(junieHarness, line), Date.now));
  assert.equal(written.join(''), `${dim('14:03:27 → Read file')}\n`);
});

test('calls OpenCode makes known in the reverse of the order made are printed as made known, each at its time', () => {
  const ended = (second, command) =>
    JSON.stringify({
      type: 'tool_use',
      timestamp: Date.UTC(2026, 9, 22, 17, 12, second),
      part: { type: 'tool', tool: 'shell', state: { status: 'completed', input: { command } } },
    });
  /** @type {string[]} */ const written = [];
  const print = followPrinter((text) => written.push(text));
  for (const line of [ended(7, 'true'), ended(9, 'sleep 2')]) {
    print(timedItems(followed(opencodeHarness, line), Date.now));
  }
  assert.equal(written.join(''), `${dim('17:12:07 → shell true')}\n${dim('17:12:09 → shell sleep 2')}\n`);
});

// Unit 0142, R4
test('oneLine writes a line feed as \\n and a carriage return as \\r, and leaves other text as it is', () => {
  assert.equal(oneLine('a\nb\r\nc'), 'a\\nb\\r\\nc');
  assert.equal(oneLine('a\tb \\n é'), 'a\tb \\n é');
});

test('callLabel cuts a command to its first 100 code points, splitting no character', () => {
  const hundred = 'a'.repeat(100);
  assert.equal(callLabel(call({ command: hundred })), hundred);
  assert.equal(callLabel(call({ command: `${hundred}b` })), hundred);
  assert.equal(callLabel(call({ command: '😀'.repeat(101) })), '😀'.repeat(100));
});

test('followedText gives a call as one dimmed line, and a text as its time and its full text', () => {
  const time = '14:03:31';
  assert.equal(
    followedText(call({ description: 'Run the tests' }), time),
    '\x1b[2m14:03:31 → Bash Run the tests\x1b[22m',
  );
  assert.equal(followedText(call({}), time), '\x1b[2m14:03:31 → Bash\x1b[22m');
  assert.equal(
    followedText({ kind: 'text', time: undefined, text: 'First line.\n\nSecond line.\n\n' }, time),
    '14:03:31 First line.\n\nSecond line.',
  );
});

test('timedItems keeps the time of an item and gives one without the instant now gives, changing no item', () => {
  const given = [
    { kind: 'text', time: Date.UTC(2026, 9, 22, 9, 0, 3), text: 'Kept.' },
    { kind: 'text', time: undefined, text: 'Stamped.' },
    { ...call({ command: 'ls' }), time: undefined },
  ];
  const before = structuredClone(given);
  let calls = 0;
  const now = () => Date.UTC(2026, 9, 22, 9, 0, ++calls);
  const timed = timedItems(given, now);
  assert.deepEqual(
    timed.map((item) => item.time),
    [Date.UTC(2026, 9, 22, 9, 0, 3), Date.UTC(2026, 9, 22, 9, 0, 1), Date.UTC(2026, 9, 22, 9, 0, 2)],
  );
  assert.equal(calls, 2);
  assert.deepEqual(given, before);
});

test('followedLine gives a text as one line of JSON holding its full text, with the keys in order', () => {
  const words = 'First "line".\n\nSecond line.\n';
  const line = followedLine({ kind: 'text', time: 0, text: words }, '2026-10-22T14:03:27Z');
  assert.equal(line.indexOf('\n'), line.length - 1);
  assert.deepEqual(JSON.parse(line), { time: '2026-10-22T14:03:27Z', kind: 'text', text: words });
  assert.deepEqual(Object.keys(JSON.parse(line)), ['time', 'kind', 'text']);
});

test('followedLine gives a call with the label callLabel gives, or null for none', () => {
  const instant = '2026-10-22T14:03:31Z';
  const parsed = (fields) => JSON.parse(followedLine(call(fields), instant));
  assert.deepEqual(parsed({ description: 'Run the tests' }), {
    time: instant,
    kind: 'call',
    tool: 'Bash',
    label: 'Run the tests',
  });
  assert.equal(parsed({ pattern: 'first\nsecond' }).label, 'first\\nsecond');
  assert.equal(parsed({}).label, null);
  assert.deepEqual(Object.keys(parsed({})), ['time', 'kind', 'tool', 'label']);
});

test('followedLine takes the instant it is given, with its date in UTC', () => {
  const time = Date.UTC(2026, 9, 22, 14, 3, 27, 900);
  const line = followedLine({ kind: 'text', time, text: 'Hello' }, instantOf(time));
  assert.equal(JSON.parse(line).time, '2026-10-22T14:03:27Z');
  assert.ok(`${instantOf(time)}`.endsWith(clockTime(time) + 'Z'));
});

test('followPrinter sets each text apart by one blank line, and the calls on lines of their own', () => {
  /** @type {string[]} */ const written = [];
  const now = () => Date.UTC(2026, 9, 22, 9, 0, 0);
  const print = followPrinter((text) => written.push(text));
  const text = (words, time) => ({ kind: 'text', time, text: words });
  print(timedItems([text('First.', undefined)], now));
  print(timedItems([call({ command: 'ls' }), call({ path: '/work/a.mjs' }, Date.UTC(2026, 9, 22, 9, 0, 2))], now));
  print(timedItems([text('Second.', Date.UTC(2026, 9, 22, 9, 0, 3)), text('Third.', undefined)], now));
  assert.equal(
    written.join(''),
    [
      '09:00:00 First.',
      '',
      '\x1b[2m14:03:31 → Bash ls\x1b[22m',
      '\x1b[2m09:00:02 → Bash /work/a.mjs\x1b[22m',
      '',
      '09:00:03 Second.',
      '',
      '09:00:00 Third.',
      '',
      '',
    ].join('\n'),
  );
});

// Unit 0090, R2 to R6: the tool calls the harness refused for lack of permission, in the end report.

const WRITE_PLAN = call({ tool: 'Write', path: '/work/changes/0029-x/plan.md' }, undefined);
const UNLABELLED = call({ tool: 'Agent' }, undefined);
const RUN_TESTS = call({ command: 'npm test' }, undefined);
const REFUSED_ONE = 'The harness refused 1 tool call for lack of permission:';
const REFUSED_TWO = 'The harness refused 2 tool calls for lack of permission:';
const WITHOUT_OPTION_LINES = [
  'The run was started without --skip-permissions, so a headless step had nobody to ask.',
  'In the sandbox, resume the run with the option: npx agentrite orchestrate 0029-x --resume --skip-permissions',
  "On the host, allow the refused calls in the harness's settings instead.",
];
const stopsForHuman = (refused) => ({ ...done({ outcome: 'needs-human', summary: 'Stopped.' }), refused });

test('the report gives the calls refused of the step that stopped the run after the line of the end', async () => {
  assert.deepEqual((await reportOf([done(), stopsForHuman([WRITE_PLAN, UNLABELLED])])).slice(3), [
    'Step 1 stopped the run: its outcome is needs-human.',
    REFUSED_TWO,
    '  Write /work/changes/0029-x/plan.md',
    '  Agent',
    ...WITHOUT_OPTION_LINES,
    'Summary: Stopped.',
    ...WHERE_LINES,
    '',
  ]);
});

test('the report of a run with --skip-permissions gives the refused calls, without the lines on it', async () => {
  const where = { ...WHERE, skipPermissions: true };
  assert.deepEqual((await reportOf([done(), stopsForHuman([WRITE_PLAN, UNLABELLED])], DEFAULT, where)).slice(3), [
    'Step 1 stopped the run: its outcome is needs-human.',
    REFUSED_TWO,
    '  Write /work/changes/0029-x/plan.md',
    '  Agent',
    'Summary: Stopped.',
    ...WHERE_LINES,
    '',
  ]);
});

test('the report says 1 tool call for one refused call', async () => {
  assert.deepEqual((await reportOf([done(), stopsForHuman([WRITE_PLAN])])).slice(4, 6), [
    REFUSED_ONE,
    '  Write /work/changes/0029-x/plan.md',
  ]);
});

test('the report of a stopping ask again gives the calls of the step it follows before its own', async () => {
  const noBlock = { response: 'No block.', session: 'abc', refused: [WRITE_PLAN] };
  assert.deepEqual((await reportOf([done(), noBlock, stopsForHuman([RUN_TESTS])])).slice(4, 8), [
    'Step 2 stopped the run: its outcome is needs-human.',
    REFUSED_TWO,
    '  Write /work/changes/0029-x/plan.md',
    '  Bash npm test',
  ]);
});

test('the report gives the refused calls of a step stopped by its harness or by running out of time', async () => {
  const lines = await reportOf([done(), { status: 1, refused: [RUN_TESTS] }]);
  assert.deepEqual(lines.slice(3, 8), [
    'Step 1 stopped the run: its harness exited with 1.',
    NO_ERROR_LINE,
    resumeLine(false),
    REFUSED_ONE,
    '  Bash npm test',
  ]);
  const limited = { steps: [{ role: 'implementer', harness: 'claude', model: 'm', timeoutMinutes: 30 }] };
  assert.deepEqual((await reportOf([{ ...TIMED_OUT, refused: [RUN_TESTS] }], limited)).slice(2, 5), [
    'Step 0 stopped the run: it ran past its time limit of 30 minutes.',
    REFUSED_ONE,
    '  Bash npm test',
  ]);
});

test('the report of a repeat that ran out gives the refused calls of its last review', async () => {
  const last = { ...blocked(), refused: [RUN_TESTS] };
  const lines = await reportOf([done(), done(), blocked(), done(), blocked(), done(), last]);
  assert.deepEqual(lines.slice(8, 11), [
    'Step 6 stopped the run: the repeat ran its 3 rounds, and its until did not hold after the last.',
    REFUSED_ONE,
    '  Bash npm test',
  ]);
});

test('the report gives no refused call of a step that went on, nor of a run that ran every item', async () => {
  const went = { ...done(), refused: [WRITE_PLAN] };
  const asks = stopsForHuman([]);
  assert.deepEqual(await reportOf([done(), went, asks]), await reportOf([done(), done(), asks]));
  assert.deepEqual(await reportOf([done(), went, done()]), await reportOf([done(), done(), done()]));
});

// Unit 0110, R3 to R5, R7, R11: a harness that ended its step with an error.

const NO_ERROR_LINE =
  'The harness reported no error on its standard output. What it printed on its standard error stood on the terminal.';
const resumeLine = (skipPermissions) =>
  'Once the cause of the failure has been dealt with or has passed, resume the run: ' +
  `npx agentrite orchestrate 0029-x --resume${skipPermissions ? ' --skip-permissions' : ''}`;
const ERROR_PATH = '.orchestrator/0029-x/2026-10-21T10:00:00Z/01-implementer.error.txt';
const ERROR_WHERE = { ...WHERE, errorPath: ERROR_PATH };
const numberedLines = (count) => Array.from({ length: count }, (_, index) => `line ${index + 1}`);
const reportWithError = (errors, where = ERROR_WHERE, status = 1) =>
  reportOf([done(), { status, errors }], DEFAULT, where);

test('a step whose harness reported an error stops by harness, also at exit 0, and is not asked again', async () => {
  const noBlock = { response: 'API Error: 500', session: 'abc', errors: ['API Error: 500'] };
  const run = await runWith(DEFAULT, [done(), noBlock]);
  assert.equal(run.end.by, 'harness');
  assert.equal(run.left, 0);
  assert.equal(run.planned.length, 2);
  assert.equal(exitStatus(run.end), 3);
  const withOutcome = await runWith(DEFAULT, [done(), { ...done(), errors: ['API Error: 500'] }]);
  assert.equal(withOutcome.end.by, 'harness');
  assert.equal(withOutcome.ran[1].reading.kind, 'outcome');
});

test('a step that ran out of time with an error is judged to have run out of time', async () => {
  const run = await runWith(DEFAULT, [{ ...TIMED_OUT, errors: ['API Error: 500'] }]);
  assert.equal(run.end.by, 'timeout');
});

test('a step whose harness exited 0, reported no error and gave no block is asked again, as before', async () => {
  const run = await runWith(DEFAULT, [done(), { response: 'No block.', session: 'abc' }, done(), done()]);
  assert.equal(run.planned[2].asked, true);
});

test('the line after a step says that its harness reported an error only when it exited 0 with no signal', () => {
  const head = 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol';
  const errors = ['API Error: 500'];
  for (const [result, said] of [
    [{ errors }, 'the harness reported an error'],
    [{ errors, ...done() }, 'the harness reported an error'],
    [{ errors, status: 1 }, 'the harness exited with 1'],
    [{ errors, status: null, signal: 'SIGTERM' }, 'the harness was ended by SIGTERM'],
    [{ status: 1 }, 'the harness exited with 1'],
  ]) {
    assert.equal(stepLine(reviewer, ended(reviewer, result)), `${head}: ${said} after 0m 08s`);
  }
});

test('the end line of a harness that exited 0 with an error says that it reported one', async () => {
  const run = await runWith(DEFAULT, [done(), { errors: ['API Error: 500'] }]);
  assert.equal(endLine(run.end), 'Step 1 stopped the run: its harness reported an error.');
  const exited = await runWith(DEFAULT, [done(), { status: 1, errors: ['API Error: 500'] }]);
  assert.equal(endLine(exited.end), 'Step 1 stopped the run: its harness exited with 1.');
  const ended = await runWith(DEFAULT, [done(), { status: null, signal: 'SIGKILL', errors: ['x'] }]);
  assert.equal(endLine(ended.end), 'Step 1 stopped the run: its harness was ended by SIGKILL.');
});

test('the report gives the error under its line, indented by two spaces, and then how to resume the run', async () => {
  const lines = await reportWithError(['stub: Internal server error', 'second\nthird\r\n']);
  assert.deepEqual(lines.slice(3, 11), [
    'Step 1 stopped the run: its harness exited with 1.',
    'The harness reported this error:',
    '  stub: Internal server error',
    '  second',
    '  third\\x0d',
    resumeLine(false),
    'The harness gave step 1 no final response.',
    '',
  ]);
});

test('the report gives an error of 20 lines in full, and of more with the count left out and the file', async () => {
  const header = 'The harness reported this error:';
  const twenty = await reportWithError([numberedLines(20).join('\n')]);
  assert.equal(twenty[4], header);
  assert.deepEqual(twenty.slice(5, 25), numberedLines(20).map((text) => `  ${text}`));
  assert.equal(twenty[25], resumeLine(false));
  const twentyOne = await reportWithError([numberedLines(21).join('\n')]);
  assert.deepEqual(twentyOne.slice(5, 25), numberedLines(20).map((text) => `  ${text}`));
  assert.equal(twentyOne[25], `The other line of the error is in ${ERROR_PATH}.`);
  assert.equal(twentyOne[26], resumeLine(false));
  const twentyFive = await reportWithError([numberedLines(25).join('\n')]);
  assert.equal(twentyFive[25], `The other 5 lines of the error are in ${ERROR_PATH}.`);
  assert.equal(twentyFive[26], resumeLine(false));
});

test('the report of a harness that reported no error says so, and gives the resume line', async () => {
  const lines = await reportWithError([]);
  assert.deepEqual(lines.slice(3, 6), [
    'Step 1 stopped the run: its harness exited with 1.',
    NO_ERROR_LINE,
    resumeLine(false),
  ]);
});

test('the resume line has --skip-permissions when the run had it, and the refused lines follow it', async () => {
  const where = { ...ERROR_WHERE, skipPermissions: true };
  const refusing = [done(), { status: 1, errors: ['boom'], refused: [RUN_TESTS] }];
  assert.deepEqual((await reportOf(refusing, DEFAULT, where)).slice(3, 9), [
    'Step 1 stopped the run: its harness exited with 1.',
    'The harness reported this error:',
    '  boom',
    resumeLine(true),
    REFUSED_ONE,
    '  Bash npm test',
  ]);
  const without = await reportOf(refusing, DEFAULT, ERROR_WHERE);
  assert.deepEqual(without.slice(6, 9), [resumeLine(false), REFUSED_ONE, '  Bash npm test']);
});

test('a stop by any other case gives neither the lines of an error nor the resume line', async () => {
  const other = [
    [done(), stopsForHuman([])],
    [done(), { response: 'No block.' }],
    [done(), blocked(), done(), blocked()],
  ];
  for (const results of other) {
    const text = (await reportOf(results, DEFAULT, ERROR_WHERE)).join('\n');
    assert.doesNotMatch(text, /The harness reported|Once the cause|resume the run/);
  }
});

// Unit 0110, R8: the error of an end, as state.json holds it.

test('the error of an end is the first line of the errors of a stop by harness, cut to 100 code points', async () => {
  const of = async (errors, status = 1) => endError((await runWith(DEFAULT, [done(), { status, errors }])).end);
  assert.equal(await of(['first\nsecond']), 'first');
  assert.equal(await of(['first\r\nsecond']), 'first');
  assert.equal(await of(['one', 'two']), 'one');
  assert.equal(await of(['a'.repeat(150)]), 'a'.repeat(100));
  const wide = `${'a'.repeat(99)}😀😀`;
  assert.equal(await of([wide]), `${'a'.repeat(99)}😀`);
  assert.equal(await of([]), null);
  assert.equal(endError((await runWith(DEFAULT, [done(), done(), done()])).end), null);
  assert.equal(endError((await runWith(DEFAULT, [done(), stopsForHuman([])])).end), null);
  const ranOut = await runWith(DEFAULT, [done(), done(), blocked(), done(), blocked(), done(), blocked()]);
  assert.equal(endError(ranOut.end), null);
});


// R5, R6

function runThrough(output) {
  const now = () => Date.UTC(2026, 9, 22, 9, 0, 0);
  const text = (words) => ({ kind: 'text', time: undefined, text: words });
  output.started('step 0: started');
  output.items(timedItems([text('First.'), call({ command: 'ls' })], now));
  output.ended('step 0: done');
  output.started('step 1: started');
  output.items(timedItems([call({ command: 'pwd' })], now));
  output.ended('step 1: done');
  output.report('The report.\n');
}

test('plainOutput writes the line of each step and a blank line before the report, and nothing of the items', () => {
  /** @type {string[]} */ const written = [];
  runThrough(plainOutput((text) => written.push(text)));
  assert.equal(
    written.join(''),
    'step 0: started\nstep 0: done\nstep 1: started\nstep 1: done\n\nThe report.\n',
  );
});

// Unit 0089, R10: the opening line of a resume.

test('the opening line names the run resumed and the step rerun, by its head', () => {
  const step = { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' };
  assert.equal(
    openingLine(`.orchestrator/${'0029-x'}/2026-10-21T10:00:00Z`, { number: 2, round: { at: 1, of: 3 }, step }),
    'Resuming the run .orchestrator/0029-x/2026-10-21T10:00:00Z/ at step 2, round 1 of 3, implementer, claude, ' +
      'claude-sonnet-5-5',
  );
  assert.equal(
    openingLine('.orchestrator/0029-x--opus/2026-10-21T10:00:00Z', { number: 0, round: undefined, step }),
    'Resuming the run .orchestrator/0029-x--opus/2026-10-21T10:00:00Z/ at step 0, implementer, claude, ' +
      'claude-sonnet-5-5',
  );
});

test('the opening line names the effort of the step rerun, after its model', () => {
  const step = { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', effort: 'medium' };
  assert.equal(
    openingLine('.orchestrator/0029-x/2026-10-21T10:00:00Z', { number: 0, round: undefined, step }),
    'Resuming the run .orchestrator/0029-x/2026-10-21T10:00:00Z/ at step 0, implementer, claude, ' +
      'claude-sonnet-5-5, effort medium',
  );
});

test('plainOutput writes the opening line as a line before the line of the first step', () => {
  /** @type {string[]} */ const written = [];
  const output = plainOutput((text) => written.push(text));
  output.opening('Resuming the run x/ at step 2');
  output.started('step 2: started');
  output.ended('step 2: done');
  output.report('The report.\n');
  assert.equal(written.join(''), 'Resuming the run x/ at step 2\nstep 2: started\nstep 2: done\n\nThe report.\n');
});

// R4, R8

test('the rules are 80 plain characters, the opening one naming agentrite', () => {
  assert.equal(OPENING_RULE, `==== agentrite ${'='.repeat(65)}`);
  assert.equal(CLOSING_RULE, '='.repeat(80));
  for (const rule of [OPENING_RULE, CLOSING_RULE]) {
    assert.equal(rule.length, 80);
    assert.ok(!rule.includes('\x1b'));
  }
});

const framed = (...lines) => lines.join('\n');

test('framedOutput frames a step with no item and the report, no two rules on consecutive lines', () => {
  /** @type {string[]} */ const written = [];
  const output = framedOutput((text) => written.push(text));
  output.started('step 0: started');
  output.ended('step 0: done');
  output.report('The report.\nIts end.\n');
  assert.equal(
    written.join(''),
    framed(
      OPENING_RULE,
      'step 0: started',
      CLOSING_RULE,
      '',
      OPENING_RULE,
      'step 0: done',
      '',
      'The report.',
      'Its end.',
      CLOSING_RULE,
      '',
    ),
  );
});

test('framedOutput puts two steps in the frames of the run, with a blank line between a rule and an item', () => {
  /** @type {string[]} */ const written = [];
  const output = framedOutput((text) => written.push(text));
  const now = () => Date.UTC(2026, 9, 22, 9, 0, 0);
  const text = (words) => ({ kind: 'text', time: undefined, text: words });
  output.started('step 0: started');
  output.items(timedItems([call({ command: 'ls' })], now));
  output.ended('step 0: done');
  output.started('step 1: started');
  output.items(timedItems([text('Only.')], now));
  output.ended('step 1: done');
  output.report('The report.\n');
  assert.equal(
    written.join(''),
    framed(
      OPENING_RULE,
      'step 0: started',
      CLOSING_RULE,
      '',
      dim('14:03:31 → Bash ls'),
      '',
      OPENING_RULE,
      'step 0: done',
      'step 1: started',
      CLOSING_RULE,
      '',
      '09:00:00 Only.',
      '',
      OPENING_RULE,
      'step 1: done',
      '',
      'The report.',
      CLOSING_RULE,
      '',
    ),
  );
});

// Unit 0089, R10
test('framedOutput puts the opening line and the line of the first step in one frame', () => {
  /** @type {string[]} */ const written = [];
  const output = framedOutput((text) => written.push(text));
  output.opening('Resuming the run x/ at step 2');
  output.started('step 2: started');
  output.ended('step 2: done');
  output.report('The report.\n');
  assert.equal(
    written.join(''),
    framed(
      OPENING_RULE,
      'Resuming the run x/ at step 2',
      'step 2: started',
      CLOSING_RULE,
      '',
      OPENING_RULE,
      'step 2: done',
      '',
      'The report.',
      CLOSING_RULE,
      '',
    ),
  );
});

test('framedOutput leaves no frame open while a step runs', () => {
  /** @type {string[]} */ const written = [];
  const output = framedOutput((text) => written.push(text));
  output.started('step 0: started');
  const before = written.join('');
  assert.ok(before.endsWith(`${CLOSING_RULE}\n\n`), before);
  output.items(timedItems([call({ command: 'ls' })], Date.now));
  assert.equal(written.join('').split(OPENING_RULE).length, 2);
});

// R10

const USAGE_FORM =
  'usage: agentrite orchestrate <unit> [--definition <file>] [--resume [--prompt <text>]] ' +
  '[--rounds <name>=<count>] [--skip-permissions] [--follow]';
const PARSED = {
  definition: undefined,
  skipPermissions: false,
  follow: false,
  resume: false,
  prompt: undefined,
  rounds: {},
};

test('parseOrchestrateArgs takes the unit, --definition, --skip-permissions and --follow, at any place', () => {
  assert.deepEqual(parseOrchestrateArgs(['0029']), { unit: '0029', ...PARSED });
  for (const args of [
    ['0029', '--definition', 'other.json', '--skip-permissions'],
    ['--definition=other.json', '0029', '--skip-permissions'],
    ['--skip-permissions', '--definition', 'other.json', '0029'],
  ]) {
    assert.deepEqual(
      parseOrchestrateArgs(args),
      { unit: '0029', ...PARSED, definition: 'other.json', skipPermissions: true },
      args.join(' '),
    );
  }
  assert.equal(parseOrchestrateArgs(['0029', '--definition=-odd.json']).definition, '-odd.json');
  for (const [args, expected] of [
    [['--follow', '0029'], { unit: '0029', ...PARSED, follow: true }],
    [['0029', '--follow', '--skip-permissions'], { unit: '0029', ...PARSED, skipPermissions: true, follow: true }],
    [
      ['0029', '--definition', 'other.json', '--follow'],
      { unit: '0029', ...PARSED, definition: 'other.json', follow: true },
    ],
  ]) {
    assert.deepEqual(parseOrchestrateArgs(args), expected, args.join(' '));
  }
});

// Unit 0089, R3, R9, R12
test('parseOrchestrateArgs takes --resume and --prompt <text>, at any place, and --definition with them', () => {
  for (const args of [
    ['0029', '--resume', '--prompt', 'Take the second reading.'],
    ['--prompt=Take the second reading.', '--resume', '0029'],
    ['--resume', '--prompt', 'Take the second reading.', '0029'],
  ]) {
    assert.deepEqual(
      parseOrchestrateArgs(args),
      { unit: '0029', ...PARSED, resume: true, prompt: 'Take the second reading.' },
      args.join(' '),
    );
  }
  assert.deepEqual(parseOrchestrateArgs(['0029', '--resume']), { unit: '0029', ...PARSED, resume: true });
  assert.equal(parseOrchestrateArgs(['0029', '--resume', '--prompt=-a\nb']).prompt, '-a\nb');
  assert.deepEqual(parseOrchestrateArgs(['0029', '--resume', '--definition', 'other.json', '--follow']), {
    unit: '0029',
    ...PARSED,
    definition: 'other.json',
    follow: true,
    resume: true,
  });
});

test('orchestrateUsage says what --resume and --prompt do', () => {
  const lines = orchestrateUsage().split('\n');
  assert.equal(lines[0], USAGE_FORM);
  for (const line of [
    '  --resume             resume the latest run of the unit on the branch checked out, which stopped for the',
    '  --prompt <text>      with --resume, the words of the human to every step the resume starts with: the steps',
  ]) {
    assert.ok(lines.includes(line), orchestrateUsage());
  }
});

test('orchestrateUsage says what --follow does', () => {
  assert.ok(
    orchestrateUsage()
      .split('\n')
      .includes("  --follow             print each step's messages and tool calls while it runs"),
    orchestrateUsage(),
  );
});

test('parseOrchestrateArgs gives the usage alone for no argument', () => {
  assert.throws(
    () => parseOrchestrateArgs([]),
    (error) => {
      assert.ok(error.message.startsWith(`${USAGE_FORM}\n\n`), error.message);
      return true;
    },
  );
});

test('parseOrchestrateArgs names what it does not take, and gives the usage after it', () => {
  for (const [args, line] of [
    [['0029', '--model', 'x'], 'unknown option: --model'],
    [['0029', '--definition'], '--definition takes a file, and none was given'],
    [['0029', '--definition='], '--definition takes a file, and none was given'],
    [['0029', '--definition', '--skip-permissions'], '--definition takes a file, and none was given'],
    [['0029', '--skip-permissions=yes'], '--skip-permissions takes no value'],
    [['--skip-permissions'], 'no unit given'],
    [['0029', '--follow=yes'], '--follow takes no value'],
    [['0029', '--resume=yes'], '--resume takes no value'],
    [['0029', '--resume', '--prompt'], '--prompt takes a text, and none was given'],
    [['0029', '--resume', '--prompt='], '--prompt takes a text, and none was given'],
    [['0029', '--prompt', '--resume'], '--prompt takes a text, and none was given'],
    [['0029', '--prompt', 'Go on.'], '--prompt is taken only with --resume'],
    [['0029', '--prompt=Go on.', '--follow'], '--prompt is taken only with --resume'],
    [['--follow'], 'no unit given'],
    [['0029', '0030'], 'unexpected argument: 0030'],
    [['0029', '--'], 'unexpected argument: --'],
    [['0029', '--', '--model'], 'unexpected argument: --'],
  ]) {
    assert.throws(
      () => parseOrchestrateArgs(args),
      (error) => {
        assert.ok(error.message.startsWith(`${line}\n${USAGE_FORM}\n\n`), `${args.join(' ')}: ${error.message}`);
        return true;
      },
    );
  }
});

// What Claude Code prints for a final response in a turn in which it refused the calls of `denials`, which its result
// event lists in permission_denials.
function claudeRefusing(response, denials) {
  return claudePrinted(response)
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => JSON.parse(line))
    .map((event) => (event.type === 'result' ? { ...event, permission_denials: denials } : event))
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

const OPENCODE_REFUSAL =
  'This non-interactive run cannot ask the user for permission, so the request was rejected. ' +
  'Continue without this action.';

// What OpenCode prints for a call of `tool` that it refused for lack of permission.
function opencodeRefused(tool, input) {
  const state = { status: 'error', input, error: OPENCODE_REFUSAL };
  const part = { messageID: 'msg_1', sessionID: 'ses_test', id: 'prt_t', type: 'tool', tool, state };
  return `${JSON.stringify({ type: 'tool_use', sessionID: 'ses_test', part })}\n`;
}

const PRINTED = { claude: claudePrinted, opencode: opencodePrinted };
// The harness of each call of the default definition, from 1: the planner, then the implementer and the reviewer in
// turn.
const DEFAULT_HARNESSES = ['claude', 'claude', 'opencode', 'claude', 'opencode', 'claude', 'opencode'];

// Answers the calls of the default definition, from 1, with the outcomes given, each as its harness prints it.
function answerDefault(answer, outcomes) {
  outcomes.forEach((outcome, index) => {
    const harness = DEFAULT_HARNESSES[index];
    answer(index + 1, PRINTED[harness](responseOf({ ...DONE, ...outcome })));
  });
}

function runDirectoryOf(base) {
  const unitDirectory = join(base, '.orchestrator', UNIT);
  const runs = readdirSync(unitDirectory);
  assert.equal(runs.length, 1, runs.join(', '));
  assert.match(runs[0], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  return { name: `.orchestrator/${UNIT}/${runs[0]}`, path: join(unitDirectory, runs[0]) };
}

// The lines of requirement 14, before and after each step, as the command printed them.
function stepLines(stdout) {
  return stdout.split('\n').filter((line) => line.startsWith('step '));
}

const REQUEST_LINE = "AgentRite's orchestrator runs this step";
const IMPLEMENTER_PROMPT =
  "From round 2, this definition accepts review findings you agree with. Propose declining others.";

test('a run whose every item ends runs the default definition and exits 0', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answerDefault(answer, [{ summary: 'Planned.' }, { summary: 'Built.' }, { summary: 'Reviewed.' }]);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const lines = stepLines(result.stdout);
  assert.equal(lines.length, 6);
  assert.equal(lines[0], 'step 0, planner, claude, claude-opus-5-5, effort medium: started');
  assert.match(lines[1], /^step 0, planner, claude, claude-opus-5-5, effort medium: done after 0m 0\ds$/);
  assert.equal(lines[2], 'step 1, round 1 of 3, implementer, claude, claude-sonnet-5-5, effort medium: started');
  assert.equal(lines[4], 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high: started');
  assert.match(lines[5], /^step 2, round 1 of 3, reviewer, opencode, openai\/gpt-6\.2-sol, effort high: done after /);

  const run = runDirectoryOf(base);
  assert.ok(
    result.stdout.endsWith(
      '\nThe run ran every item of the definition to its end.\nSummary: Reviewed.\n\n' +
        `The run's directory: ${run.name}/\nThe reviewer's findings are under .reviews/${UNIT}/.\n`,
    ),
    result.stdout,
  );

  const [planner, implementer, reviewer] = calls();
  assert.equal(calls().length, 3);
  assert.equal(planner.harness, 'claude');
  assert.deepEqual(planner.options.slice(0, 8), [
    '--print',
    '--agent',
    'planner',
    '--model=claude-opus-5-5',
    '--effort=medium',
    '--output-format',
    'stream-json',
    '--verbose',
  ]);
  assert.equal(planner.options[8], '--session-id');
  assert.match(planner.options[9], UUID);
  assert.ok(implementer.options.includes('--model=claude-sonnet-5-5'));
  assert.equal(implementer.options[implementer.options.indexOf('--model=claude-sonnet-5-5') + 1], '--effort=medium');
  assert.ok(planner.prompt.startsWith(`The unit is changes/${UNIT}/.\n\n${REQUEST_LINE}, and reads`), planner.prompt);
  assert.ok(implementer.prompt.startsWith(`The unit is changes/${UNIT}/.\n\n${IMPLEMENTER_PROMPT}\n\n`));
  assert.ok(implementer.prompt.includes(`${REQUEST_LINE}, in round 1 of a repeat of at most 3 rounds, and reads`));
  assert.equal(reviewer.harness, 'opencode');
  assert.deepEqual(reviewer.options, [
    'run',
    '--standalone',
    '--agent',
    'reviewer',
    '--model=openai/gpt-6.2-sol#high',
    '--format',
    'json',
  ]);
  assert.ok(reviewer.prompt.includes(`${REQUEST_LINE}, in round 1 of a repeat of at most 3 rounds, and reads`));

  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-planner.followed.jsonl',
    '00-planner.outcome.json',
    '01-implementer.followed.jsonl',
    '01-implementer.outcome.json',
    '02-reviewer.followed.jsonl',
    '02-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  assert.equal(read(`${run.name}/definition.json`), read('node_modules/agentrite/orchestrator.json'));
  assert.deepEqual(JSON.parse(read(`${run.name}/00-planner.outcome.json`)), { ...DONE, summary: 'Planned.' });
  const state = JSON.parse(read(`${run.name}/state.json`));
  assert.equal(state.unit, UNIT);
  assert.equal(state.definition, 'node_modules/agentrite/orchestrator.json');
  assert.equal(state.branch, null);
  assert.deepEqual(state.at, { number: 2, item: 1, round: { at: 1, of: 3 }, index: 1, place: null, asked: false });
  assert.deepEqual(state.sessions, [
    { role: 'planner', harness: 'claude', model: 'claude-opus-5-5', session: planner.options[9] },
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: implementer.options[9] },
    { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.2-sol', session: 'ses_test' },
  ]);
  const line = 'The run ran every item of the definition to its end.';
  assert.deepEqual(state.ended, { status: 0, line, error: null, ranOut: false });
});

// 0125 R13: what the steps of a round with the review-merger are told.

const MERGED_SENTENCE =
  'The review-merger merges your review of this round, so make it a source review, a review made for merging, as ' +
  'your role file says.';
const FINDINGS_SENTENCE =
  'Give as "findings" the open findings of the merged review, each by its label in the merged review, with whether ' +
  'it blocks.';

test('the reviewers whose review is merged and the review-merger are told so in their prompts, no other step', (t) => {
  const { write, read, agentrite, answer, calls } = project(t);
  const settings = JSON.parse(read('agentrite.json'));
  settings.roles['review-merger'] ??= 'node_modules/agentrite/roles/review-merger.md';
  write('agentrite.json', JSON.stringify(settings, null, 2));
  assert.equal(agentrite('refresh').status, 0);
  const own = { prompt: 'Review it.' };
  write(
    'definitions/merging.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 1,
            steps: [
              { role: 'implementer', harness: 'claude', model: 'm' },
              { role: 'reviewer', harness: 'claude', model: 'opus', ...own },
              { role: 'reviewer', harness: 'opencode', model: 'gpt' },
              { role: 'review-merger', harness: 'claude', model: 'opus', prompt: 'Merge them.' },
            ],
          },
        },
        { role: 'planner', harness: 'claude', model: 'm' },
      ],
    }),
  );
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(responseOf(DONE)));
  answer(3, opencodePrinted(responseOf(DONE)));
  answer(4, claudePrinted(responseOf(DONE)));
  answer(5, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/merging.json');

  assert.equal(result.status, 0, result.stderr);
  const [implementer, first, second, merger, planner] = calls().map(({ prompt }) => prompt);
  assert.ok(
    first.includes(`Review it.\n\n${MERGED_SENTENCE}\n\n${REQUEST_LINE}`),
    `C25 of CONTRACTS.md: a reviewer whose review is merged is asked for a source review in its prompt: ${first}`,
  );
  assert.ok(
    second.includes(`\n\n${MERGED_SENTENCE}\n\n${REQUEST_LINE}`),
    `C25 of CONTRACTS.md: every reviewer whose review is merged is asked for a source review: ${second}`,
  );
  assert.ok(
    merger.includes(`Merge them.\n\n${FINDINGS_SENTENCE}\n\n${REQUEST_LINE}`),
    `C25 of CONTRACTS.md: the review-merger is given the request of its findings in its prompt: ${merger}`,
  );
  assert.ok(
    !merger.includes(MERGED_SENTENCE),
    `C25 of CONTRACTS.md: the review-merger is not asked for a source review: ${merger}`,
  );
  for (const prompt of [implementer, planner]) {
    assert.ok(
      !prompt.includes(MERGED_SENTENCE) && !prompt.includes(FINDINGS_SENTENCE),
      `C25 of CONTRACTS.md: no other step is given these requests: ${prompt}`,
    );
  }
});

test('two reviewers on one harness and two models keep their sessions apart, with the model in state.json', (t) => {
  const { write, agentrite, answer, calls, read, base } = project(t);
  write(
    'definitions/two.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 2,
            steps: [
              { role: 'reviewer', harness: 'claude', model: 'opus' },
              { role: 'reviewer', harness: 'claude', model: 'sonnet' },
            ],
          },
        },
      ],
    }),
  );
  for (const number of [1, 2, 3, 4]) answer(number, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/two.json');

  assert.equal(result.status, 0, result.stderr);
  const ids = calls().map(({ options }) => options[options.indexOf('--session-id') + 1]);
  assert.equal(new Set(ids.slice(0, 2)).size, 2);
  const resumed = calls().map(({ options }) => options[options.indexOf('--resume') + 1]);
  assert.deepEqual(resumed.slice(2), ids.slice(0, 2));
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(
    state.sessions.map((session) => Object.keys(session)),
    [
      ['role', 'harness', 'model', 'session'],
      ['role', 'harness', 'model', 'session'],
    ],
  );
  assert.deepEqual(
    state.sessions.map(({ model }) => model),
    ['opus', 'sonnet'],
  );
});

// R7, R10, R11, R14, R17 of unit 0076

test('a run whose steps leave items for after the run exits 0, and gives them grouped by step', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  const built = ['Check the new action in a running IDE', 'Check it on Windows'];
  answerDefault(answer, [{}, { afterwards: built }, { afterwards: ['Check the dialog on macOS'] }]);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 3);
  const run = runDirectoryOf(base);
  assert.ok(
    result.stdout.endsWith(
      '\nThe run ran every item of the definition to its end.\nSummary: Did it.\nAfter the run:\n' +
        '  step 1, round 1 of 3, implementer:\n    - Check the new action in a running IDE\n' +
        '    - Check it on Windows\n  step 2, round 1 of 3, reviewer:\n    - Check the dialog on macOS\n\n' +
        `The run's directory: ${run.name}/\nThe reviewer's findings are under .reviews/${UNIT}/.\n`,
    ),
    result.stdout,
  );
  assert.deepEqual(JSON.parse(read(`${run.name}/01-implementer.outcome.json`)).afterwards, built);
  assert.deepEqual(JSON.parse(read(`${run.name}/02-reviewer.outcome.json`)).afterwards, ['Check the dialog on macOS']);
  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-planner.followed.jsonl',
    '00-planner.outcome.json',
    '01-implementer.followed.jsonl',
    '01-implementer.outcome.json',
    '02-reviewer.followed.jsonl',
    '02-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
});

test('a run whose repeat ends at its first round goes on with the item after the repeat', (testContext) => {
  const { base, write, agentrite, answer, calls } = project(testContext);
  write(
    'definitions/after.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 3,
            until: 'no-blocking-findings',
            steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }],
          },
        },
        { role: 'planner', harness: 'claude', model: 'claude-opus-5-5' },
      ],
    }),
  );
  answer(1, opencodePrinted(responseOf({ ...DONE, findings: [MINOR] })));
  answer(2, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/after.json');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    calls().map((call) => [call.harness, call.options[call.harness === 'opencode' ? 3 : 2]]),
    [
      ['opencode', 'reviewer'],
      ['claude', 'planner'],
    ],
  );
  assert.equal(stepLines(result.stdout)[2], 'step 1, planner, claude, claude-opus-5-5: started');
  assert.ok(readdirSync(runDirectoryOf(base).path).includes('01-planner.outcome.json'));
});

// Unit 0087, R11
test('a run whose repeat with until no-findings ends on non-blocking findings exits 0, listing them', (testContext) => {
  const { write, agentrite, answer, calls } = project(testContext);
  write(
    'definitions/until.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 2,
            until: 'no-findings',
            steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }],
          },
        },
      ],
    }),
  );
  for (const number of [1, 2]) answer(number, opencodePrinted(responseOf({ ...DONE, findings: [MINOR] })));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/until.json');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 2);
  assert.ok(
    result.stdout.includes('\nNon-blocking findings still open after step 1:\n  C1: A name could be clearer\n'),
    result.stdout,
  );
});

test(
  'a run whose repeat runs out exits 3, with the open findings and the rounds, the sessions continued',
  (testContext) => {
    const { agentrite, answer, calls } = project(testContext);
    const blocking = { findings: [BLOCKING, MINOR] };
    answerDefault(answer, [{}, {}, blocking, {}, blocking, {}, { ...blocking, summary: 'Still blocked.' }]);

    const result = agentrite('orchestrate', '0029');

    assert.equal(result.status, 3, result.stderr);
    assert.equal(stepLines(result.stdout).length, 14);
    assert.ok(
      result.stdout.includes(
        '\nStep 6 stopped the run: the repeat ran its 3 rounds, and its until did not hold after the last.\n' +
          'Summary: Still blocked.\nBlocking findings still open:\n  S1: R1 is not met\n\n',
      ),
      result.stdout,
    );
    const made = calls();
    assert.equal(made.length, 7);
    const session = made[1].options.at(-1);
    assert.equal(made[1].options.at(-2), '--session-id');
    for (const later of [made[3], made[5]]) assert.deepEqual(later.options.slice(-2), ['--resume', session]);
    assert.deepEqual(made[2].options.slice(-2), ['--format', 'json']);
    for (const later of [made[4], made[6]]) assert.deepEqual(later.options.slice(-2), ['--session', 'ses_test']);
    assert.ok(made[3].prompt.includes('in round 2 of a repeat of at most 3 rounds'));
    assert.ok(made[6].prompt.includes('in round 3 of a repeat of at most 3 rounds'));
  },
);

test('a Claude Code session that prints another id is resumed by the id it printed', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  const blocking = responseOf({ ...DONE, findings: [BLOCKING] });
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(responseOf(DONE), 'printed-by-the-second'));
  answer(3, opencodePrinted(blocking));
  answer(4, claudePrinted(responseOf(DONE), 'printed-by-the-fourth'));
  answer(5, opencodePrinted(blocking));
  answer(6, claudePrinted(responseOf(DONE)));
  answer(7, opencodePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.deepEqual(made[3].options.slice(-2), ['--resume', 'printed-by-the-second']);
  assert.deepEqual(made[5].options.slice(-2), ['--resume', 'printed-by-the-fourth']);
});

test('a repeat without until runs all its rounds, and the run then ends', (testContext) => {
  const { write, agentrite, answer, calls } = project(testContext);
  write(
    'other.json',
    JSON.stringify({
      steps: [{ repeat: { name: 'review', times: 2, steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }] } }],
    }),
  );
  answer(1, opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] })));
  answer(2, opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] })));

  const result = agentrite('orchestrate', '0029', '--definition=other.json');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 2);
  assert.ok(result.stdout.includes('\nThe run ran every item of the definition to its end.\n'));
});

test('stopWhen stops a run outside a repeat, and inside it on the review, exiting 3', (testContext) => {
  for (const definition of [
    {
      steps: [
        { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' },
        { role: 'planner', harness: 'claude', model: 'm' },
      ],
    },
    {
      steps: [
        {
          repeat: {
            name: 'review',
            times: 3,
            until: 'no-blocking-findings',
            steps: [{ role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' }],
          },
        },
      ],
    },
  ]) {
    const { write, agentrite, answer, calls } = project(testContext);
    write('stop.json', JSON.stringify(definition));
    answer(1, opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] })));

    const result = agentrite('orchestrate', '0029', '--definition', 'stop.json');

    assert.equal(result.status, 3, result.stderr);
    assert.equal(calls().length, 1);
    assert.ok(
      result.stdout.includes(
        'Step 0 stopped the run: it holds stopWhen "blocking-findings", and a finding of its outcome blocks.\n' +
          'Summary: Did it.\nBlocking findings still open:\n  S1: R1 is not met\n',
      ),
      result.stdout,
    );
  }
});

// Unit 0088, R1 to R5, R7: a step whose final response holds no block marked json is asked again for its outcome.

const ASK_AGAIN_LINE = 'Your last response held no block marked json';
const NO_BLOCK = 'I did the work, and give no block.';

test('a step without a block is asked again in its session, and the run goes on by the answer', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answer(1, claudePrinted(responseOf({ ...DONE, summary: 'Planned.' })));
  answer(2, claudePrinted(NO_BLOCK, 'implementer-session'));
  answer(3, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  answer(4, opencodePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.equal(made.length, 4);
  const asked = made[2];
  assert.equal(asked.harness, 'claude');
  assert.deepEqual(asked.options.slice(-2), ['--resume', 'implementer-session']);
  assert.ok(asked.options.includes('--effort=medium'), asked.options.join(' '));
  assert.ok(made[1].options.includes('--effort=medium'), made[1].options.join(' '));
  assert.equal(asked.prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 })}`);
  assert.ok(asked.prompt.includes(`\n\n${ASK_AGAIN_LINE}`));
  assert.ok(!asked.prompt.includes(IMPLEMENTER_PROMPT));
  assert.equal(made[3].harness, 'opencode');

  const lines = stepLines(result.stdout);
  assert.equal(lines.length, 8);
  const implementer = 'implementer, claude, claude-sonnet-5-5, effort medium';
  assert.match(lines[3], new RegExp(`^step 1, round 1 of 3, ${implementer}: no outcome after `));
  const head = `step 2, round 1 of 3, ${implementer}, asked again for its outcome`;
  assert.equal(lines[4], `${head}: started`);
  assert.match(lines[5], new RegExp(`^${head}: done after 0m 0\\ds$`));
  assert.equal(lines[6], 'step 3, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high: started');
  const rows = result.stdout.split('\n').filter((line) => /^\d  /.test(line));
  assert.equal(rows.length, 4);
  assert.match(rows[2], /^2  implementer  claude {4}claude-sonnet-5-5, effort medium {2}0m 0\ds {2}asked again$/);
  for (const row of [rows[0], rows[1], rows[3]]) assert.ok(!row.endsWith(' ') && !row.includes('asked'), row);

  const run = runDirectoryOf(base);
  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-planner.followed.jsonl',
    '00-planner.outcome.json',
    '01-implementer.followed.jsonl',
    '01-implementer.response.md',
    '02-implementer.followed.jsonl',
    '02-implementer.outcome.json',
    '03-reviewer.followed.jsonl',
    '03-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  assert.equal(read(`${run.name}/01-implementer.response.md`), NO_BLOCK);
  assert.deepEqual(JSON.parse(read(`${run.name}/02-implementer.outcome.json`)), { ...DONE, summary: 'Built.' });
  assert.deepEqual(JSON.parse(read(`${run.name}/state.json`)).at, {
    number: 3,
    item: 1,
    round: { at: 1, of: 3 },
    index: 1,
    place: null,
    asked: false,
  });
});

test('an ask again without a block stops the run, and both responses are kept', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(NO_BLOCK, 'implementer-session'));
  answer(3, claudePrinted('I still give no block.'));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(calls().length, 3);
  const run = runDirectoryOf(base);
  const report = result.stdout.split('\n');
  const at = report.indexOf('Step 2 stopped the run: its final response holds no block marked json.');
  assert.notEqual(at, -1, result.stdout);
  assert.equal(report[at + 1], `The final response of step 2 is at ${run.name}/02-implementer.response.md.`);
  assert.equal(read(`${run.name}/01-implementer.response.md`), NO_BLOCK);
  assert.equal(read(`${run.name}/02-implementer.response.md`), 'I still give no block.');
});

// Unit 0152, R1, R2, R7, R10: a step whose block is not of the form is asked again with its fault.


test('a step with a block not of the form is asked again with its fault in a run, and it goes on', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answer(1, claudePrinted(responseOf({ ...DONE, summary: 'Planned.' })));
  answer(2, claudePrinted(LABEL_FOR_FINDING, 'implementer-session'));
  answer(3, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  answer(4, opencodePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.equal(made.length, 4);
  const asked = made[2];
  assert.deepEqual(asked.options.slice(-2), ['--resume', 'implementer-session']);
  assert.equal(asked.prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 }, LABEL_FAULT)}`);
  assert.ok(asked.prompt.includes(`${LABEL_FAULT}.`));
  assert.ok(!asked.prompt.includes(IMPLEMENTER_PROMPT));

  const lines = stepLines(result.stdout);
  const implementer = 'implementer, claude, claude-sonnet-5-5, effort medium';
  const form = new RegExp(`^step 1, round 1 of 3, ${implementer}: an outcome not of the form asked for after `);
  assert.match(lines[3], form);
  const head = `step 2, round 1 of 3, ${implementer}, asked again for its outcome`;
  assert.equal(lines[4], `${head}: started`);
  assert.match(lines[5], new RegExp(`^${head}: done after 0m 0\\ds$`));
  const rows = result.stdout.split('\n').filter((line) => /^\d  /.test(line));
  assert.match(rows[2], /^2  implementer  claude {4}claude-sonnet-5-5, effort medium {2}0m 0\ds {2}asked again$/);

  const run = runDirectoryOf(base);
  assert.equal(read(`${run.name}/01-implementer.response.md`), LABEL_FOR_FINDING);
  assert.deepEqual(JSON.parse(read(`${run.name}/02-implementer.outcome.json`)), { ...DONE, summary: 'Built.' });
});

test('a step whose block is not JSON is asked again with the parse fault in the prompt', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(NOT_JSON, 'implementer-session'));
  answer(3, claudePrinted(responseOf(DONE)));
  answer(4, opencodePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const fault = readOutcome(NOT_JSON).fault;
  assert.match(fault, /\S/);
  const asked = calls()[2];
  assert.equal(asked.prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 }, fault)}`);
  assert.ok(asked.prompt.includes(`${fault}.`));
});

test('an ask again whose block is again not of the form ends the run, and both responses are kept', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  const again = responseOf({ ...DONE, declines: [{ reason: 'No key.' }] });
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(LABEL_FOR_FINDING, 'implementer-session'));
  answer(3, claudePrinted(again));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(calls().length, 3);
  const run = runDirectoryOf(base);
  const fault = readOutcome(again).fault;
  const report = result.stdout.split('\n');
  const at = report.indexOf(`Step 2 stopped the run: its outcome is not of the form asked for. ${fault}.`);
  assert.notEqual(at, -1, result.stdout);
  assert.equal(report[at + 1], `The final response of step 2 is at ${run.name}/02-implementer.response.md.`);
  assert.equal(read(`${run.name}/01-implementer.response.md`), LABEL_FOR_FINDING);
  assert.equal(read(`${run.name}/02-implementer.response.md`), again);
  assert.equal(JSON.parse(read(`${run.name}/state.json`)).at.asked, true);
});

test('a step of OpenCode without a block is asked again in its session', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(responseOf(DONE)));
  answer(3, opencodePrinted('No block.'));
  answer(4, opencodePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.equal(made.length, 4);
  assert.equal(made[3].harness, 'opencode');
  assert.deepEqual(made[3].options.slice(-2), ['--session', 'ses_test']);
  assert.equal(made[3].prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 })}`);
});

test('each stop of a step exits 3, starts nothing after the step and says what the human needs', (testContext) => {
  for (const [printed, status, lines, file] of [
    [
      claudePrinted(responseOf({ ...DONE, outcome: 'needs-human', questions: ['Which branch?'] })),
      undefined,
      ['Step 1 stopped the run: its outcome is needs-human.', 'Summary: Did it.', 'Questions:', '  - Which branch?'],
      'outcome.json',
    ],
    [
      claudePrinted(responseOf({ ...DONE, questions: ['Which branch?'] })),
      undefined,
      [
        'Step 1 stopped the run: its outcome is done, but holds questions, which the human answers.',
        'Summary: Did it.',
        'Questions:',
        '  - Which branch?',
      ],
      'outcome.json',
    ],
    [
      claudePrinted(responseOf({ ...DONE, declines: [{ finding: 'S1', reason: 'It holds.' }] })),
      undefined,
      [
        'Step 1 stopped the run: it proposes declines of findings, which the human decides.',
        'Summary: Did it.',
        'Proposed declines:',
        '  S1: It holds.',
      ],
      'outcome.json',
    ],
    [
      claudePrinted(`${responseOf(DONE)}\n${responseOf(DONE)}`),
      undefined,
      ['Step 1 stopped the run: its final response holds 2 blocks marked json, not one.'],
      'response.md',
    ],
    [
      '',
      1,
      [
        'Step 1 stopped the run: its harness exited with 1.',
        'The harness reported no error on its standard output.',
        'Once the cause of the failure has been dealt with or has passed, resume the run: npx agentrite orchestrate',
        'The harness gave step 1 no final response.',
      ],
      null,
    ],
  ]) {
    const { base, agentrite, answer, calls, read } = project(testContext);
    answer(1, claudePrinted(responseOf(DONE)));
    answer(2, printed, status);

    const result = agentrite('orchestrate', '0029');

    assert.equal(result.status, 3, `${lines[0]}: ${result.stderr}`);
    assert.equal(calls().length, 2, lines[0]);
    assert.equal(stepLines(result.stdout).length, 4, lines[0]);
    const report = result.stdout.split('\n');
    const at = report.indexOf(lines[0]);
    assert.notEqual(at, -1, result.stdout);
    for (const [offset, line] of lines.entries()) assert.ok(report[at + offset].startsWith(line), report[at + offset]);
    const run = runDirectoryOf(base);
    const names = readdirSync(run.path).filter((name) => !name.endsWith('.followed.jsonl'));
    if (file === null) {
      assert.ok(!names.some((name) => name.startsWith('01-')), names.join(', '));
    } else {
      assert.ok(names.includes(`01-implementer.${file}`), names.join(', '));
    }
    if (file === 'response.md') {
      const path = `${run.name}/01-implementer.response.md`;
      assert.ok(result.stdout.includes(`The final response of step 1 is at ${path}.`));
      assert.ok(read(path).length > 0);
    }
    assert.equal(JSON.parse(read(`${run.name}/state.json`)).ended.status, 3);
  }
});

// Unit 0090, R1 to R6: the tool calls the harness refused for lack of permission, in the end report of the command.

const PLAN_DENIAL = { tool_name: 'Write', tool_use_id: 'toolu_1', tool_input: { file_path: 'plan.md', content: 'x' } };
const NEEDS_HUMAN = responseOf({ ...DONE, outcome: 'needs-human', summary: 'The write was refused.' });
const RESUME_LINES = (unit) => [
  'The run was started without --skip-permissions, so a headless step had nobody to ask.',
  `In the sandbox, resume the run with the option: npx agentrite orchestrate ${unit} --resume --skip-permissions`,
  "On the host, allow the refused calls in the harness's settings instead.",
];

// The end report from the line that says how the run ended, without the line of the run's directory, whose name is
// the instant the run started.
function reportFromEnd(stdout) {
  const lines = stdout.split('\n');
  const at = lines.findIndex((line) => /^(Step \d+ stopped the run|The run ran every item)/.test(line));
  assert.notEqual(at, -1, stdout);
  return lines.slice(at).filter((line) => !line.startsWith("The run's directory: "));
}

test('a stop with a call Claude Code refused names it and how to resume, and changes nothing else', (testContext) => {
  const refusing = project(testContext);
  refusing.answer(1, claudePrinted(responseOf(DONE)));
  refusing.answer(2, claudeRefusing(NEEDS_HUMAN, [PLAN_DENIAL]));
  const plain = project(testContext);
  plain.answer(1, claudePrinted(responseOf(DONE)));
  plain.answer(2, claudePrinted(NEEDS_HUMAN));

  const result = refusing.agentrite('orchestrate', '0029');
  const without = plain.agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(without.status, 3, without.stderr);
  assert.deepEqual(reportFromEnd(result.stdout).slice(0, 7), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'The harness refused 1 tool call for lack of permission:',
    '  Write plan.md',
    ...RESUME_LINES(UNIT),
    'Summary: The write was refused.',
  ]);
  assert.deepEqual(reportFromEnd(without.stdout).slice(0, 2), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'Summary: The write was refused.',
  ]);
  const [run, other] = [runDirectoryOf(refusing.base), runDirectoryOf(plain.base)];
  const state = (context, directory) => JSON.parse(context.read(`${directory.name}/state.json`));
  assert.deepEqual(state(refusing, run).ended, state(plain, other).ended);
  assert.deepEqual(readdirSync(run.path).sort(), readdirSync(other.path).sort());
});

test('a stop with a refused call of a run with --skip-permissions names it, without how to resume', (testContext) => {
  const { agentrite, answer } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudeRefusing(NEEDS_HUMAN, [PLAN_DENIAL]));

  const result = agentrite('orchestrate', '0029', '--skip-permissions');

  assert.equal(result.status, 3, result.stderr);
  assert.deepEqual(reportFromEnd(result.stdout).slice(0, 4), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'The harness refused 1 tool call for lack of permission:',
    '  Write plan.md',
    'Summary: The write was refused.',
  ]);
});

test('a stopping ask again of OpenCode names the call refused before it, then its own', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answerDefault(answer, [{}, {}]);
  const start = { type: 'step_start', sessionID: 'ses_test', part: { messageID: 'msg_1', id: 'prt_0' } };
  answer(3, `${JSON.stringify(start)}\n${opencodeRefused('edit', { path: 'review.md' })}`);
  answer(4, `${opencodeRefused('shell', { command: 'npm test' })}${opencodePrinted(NEEDS_HUMAN)}`);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(calls().length, 4);
  assert.deepEqual(reportFromEnd(result.stdout).slice(0, 4), [
    'Step 3 stopped the run: its outcome is needs-human.',
    'The harness refused 2 tool calls for lack of permission:',
    '  edit review.md',
    '  shell npm test',
  ]);
});

test('a call refused of a step that went on is not named in the report of a run that ends', (testContext) => {
  const outcomes = [{ summary: 'Planned.' }, { summary: 'Built.' }, { summary: 'Reviewed.' }];
  const refusing = project(testContext);
  answerDefault(refusing.answer, outcomes);
  refusing.answer(1, claudeRefusing(responseOf({ ...DONE, summary: 'Planned.' }), [PLAN_DENIAL]));
  const plain = project(testContext);
  answerDefault(plain.answer, outcomes);

  const result = refusing.agentrite('orchestrate', '0029');
  const without = plain.agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(without.status, 0, without.stderr);
  assert.deepEqual(reportFromEnd(result.stdout), reportFromEnd(without.stdout));
  assert.ok(!result.stdout.includes('refused'), result.stdout);
});

test('--skip-permissions gives every call the flag of its harness', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answerDefault(answer, [{}, {}, {}]);

  const result = agentrite('orchestrate', '--skip-permissions', '0029');

  assert.equal(result.status, 0, result.stderr);
  const [planner, implementer, reviewer] = calls();
  assert.ok(planner.options.includes('--dangerously-skip-permissions'));
  assert.ok(implementer.options.includes('--dangerously-skip-permissions'));
  assert.ok(reviewer.options.includes('--auto'));
});

test(
  'a definition given with --definition, relative or absolute, is run and copied into the run directory',
  (testContext) => {
    for (const absolute of [false, true]) {
      const { base, write, read, agentrite, answer, calls } = project(testContext);
      const definition = { steps: [{ role: 'reviewer', harness: 'opencode', model: 'theirs' }] };
      const text = `${JSON.stringify(definition, null, 2)}\n`;
      write('trial/one.json', text);
      answer(1, opencodePrinted(responseOf(DONE)));
      const given = absolute ? join(base, 'trial/one.json') : 'trial/one.json';

      const result = agentrite('orchestrate', '0029', '--definition', given);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(calls().length, 1);
      assert.equal(calls()[0].options[4], '--model=theirs');
      const run = runDirectoryOf(base);
      assert.equal(read(`${run.name}/definition.json`), text);
      assert.equal(JSON.parse(read(`${run.name}/state.json`)).definition, given);
      assert.match(read('agentrite.json'), /"orchestrator": "node_modules\/agentrite\/orchestrator\.json"/);
    }
  },
);

// R11

function refused(testContext, prepare, args, message) {
  const { base, agentrite, calls, write } = project(testContext);
  prepare({ base, write });

  const result = agentrite('orchestrate', ...args);

  assert.equal(result.status, 1, `${message}: ${result.stdout}`);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, `agentrite: ${message}\n`);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')), message);
}

const OPTED_OUT =
  'the project opted out of the orchestrator: orchestrator in agentrite.json is false. ' +
  'To use it, set orchestrator to the path of a definition, as node_modules/agentrite/orchestrator.json';

// The refusal of a unit that is draft: the message of every status, and what a checkout from before the approval needs.
const DRAFT_REFUSAL = [
  `the unit changes/${UNIT}/ is draft, and a run starts the work of an approved unit.`,
  'The record read in this checkout is draft. A unit not yet approved is approved on the default branch, with ' +
    `npx agentrite approve ${UNIT}.`,
  'When the unit is approved on the default branch already, this checkout holds the record from before the ' +
    'approval: merge the default branch into the branch the run is on, on the host, and run again.',
  'A clone the sandbox kept is resumed as it is, so bring its work back to the host first.',
].join('\n');

test('the refusals of requirement 11 exit 1, start nothing and make no .orchestrator', (testContext) => {
  const settings = JSON.parse(SETTINGS);
  const optOut = ({ write }) => write('agentrite.json', JSON.stringify({ ...settings, orchestrator: false }));
  const status = (record) => ({ write }) => write(`changes/${UNIT}/record.md`, record);
  for (const [prepare, args, message] of [
    [
      ({ base }) => rmSync(join(base, 'agentrite.json')),
      ['0029'],
      'the project has no agentrite.json. Run: npx agentrite config, which writes one',
    ],
    [
      ({ write }) => write('agentrite.json', JSON.stringify({ ...settings, orchestrator: true })),
      ['0029'],
      'agentrite.json: orchestrator is true. It must hold false, for a project that does not use the orchestrator, ' +
        'or the path of a file, relative to the project root, that does not lead outside the project',
    ],
    [optOut, ['0029'], OPTED_OUT],
    [optOut, ['0029', '--definition', 'node_modules/agentrite/orchestrator.json'], OPTED_OUT],
    [() => {}, ['0029', '--definition', 'missing.json'], '--definition names missing.json, and there is no file at it'],
    [
      ({ write }) => write('dir.json/x', ''),
      ['0029', '--definition=dir.json'],
      '--definition names dir.json, and there is no file at it',
    ],
    [
      ({ write }) => {
        const step = { role: 'reviewer', harness: 'opencode', model: '' };
        write('bad.json', JSON.stringify({ steps: [{ repeat: { name: 'review', times: 2, steps: [step] } }] }));
      },
      ['0029', '--definition', 'bad.json'],
      'bad.json: steps[0].repeat.steps[0].model is "". It must hold the harness\'s own id of a model, as a string ' +
        'that is not empty',
    ],
    [
      ({ write }) => {
        const step = { role: 'reviewer', harness: 'opencode', model: 'm' };
        write('unnamed.json', JSON.stringify({ steps: [step, { repeat: { times: 2, steps: [step] } }] }));
      },
      ['0029', '--definition', 'unnamed.json'],
      'unnamed.json: steps[1].repeat.name is missing. It must hold a name of one or more words of the lowercase ' +
        'letters a to z and the digits 0 to 9, joined by single hyphens',
    ],
    [
      ({ write }) => {
        const steps = [
          { role: 'reviewer', harness: 'opencode', model: 'm' },
          { role: 'implementer', harness: 'claude', model: 'm' },
        ];
        write('group.json', JSON.stringify({ steps: [{ parallel: { steps } }] }));
      },
      ['0029', '--definition', 'group.json'],
      'group.json: steps[0].parallel.steps[1].role is "implementer". It must hold a role that runs beside other ' +
        'steps, since this step is in a group. The front matter of node_modules/agentrite/roles/implementer.md, the ' +
        'file of the role implementer, holds no parallelizable: true',
    ],
    [() => {}, ['0042'], 'changes/ holds no directory for the unit 0042'],
    [
      ({ write }) => write('changes/0029-another/record.md', APPROVED),
      ['0029'],
      'the digits 0029 open more than one directory of changes/, so give the unit by its name:\n' +
        `- changes/0029-another\n- changes/${UNIT}`,
    ],
    [status(APPROVED.replace('approved', 'draft')), ['0029'], DRAFT_REFUSAL],
    ...['in-progress', 'implemented', 'cancelled'].map((name) => [
      status(APPROVED.replace('approved', name)),
      ['0029'],
      `the unit changes/${UNIT}/ is ${name}, and a run starts the work of an approved unit`,
    ]),
    [status('# 0029\n'), ['0029'], `changes/${UNIT}/record.md is missing a status field`],
    [
      ({ base }) => rmSync(join(base, 'changes', UNIT, 'record.md')),
      ['0029'],
      `changes/${UNIT}/record.md is missing a status field`,
    ],
  ]) {
    refused(testContext, prepare, args, message);
  }
});

// A git of the test, with an identity, in `base`.
function gitIdentity(base) {
  return (...args) => {
    const identity = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
    const result = spawnSync('git', [...identity, ...args], { cwd: base, encoding: 'utf-8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
}

test('the refusal of a draft unit is the same on a branch, on a detached HEAD and outside git', (testContext) => {
  const draft = ({ write }) => write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'draft'));
  const onTryBranch = (context) => {
    draft(context);
    onBranch(context.base, TRY_BRANCH);
  };
  const detached = (context) => {
    draft(context);
    const git = gitIdentity(context.base);
    git('init', '--quiet');
    git('add', 'changes');
    git('commit', '--quiet', '--message', 'the draft');
    git('checkout', '--quiet', '--detach', git('rev-parse', 'HEAD'));
  };
  refused(testContext, onTryBranch, ['0029'], DRAFT_REFUSAL);
  refused(testContext, detached, ['0029'], DRAFT_REFUSAL);
  refused(testContext, draft, ['0029'], DRAFT_REFUSAL);
});

test('a branch cut before the approval, behind master, is refused with the draft refusal', (testContext) => {
  const { base, write, agentrite, calls } = project(testContext);
  const git = gitIdentity(base);
  git('init', '--quiet', '--initial-branch=master');
  write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'draft'));
  git('add', 'changes');
  git('commit', '--quiet', '--message', 'the draft');
  git('branch', TRY_BRANCH);
  write(`changes/${UNIT}/record.md`, APPROVED);
  git('add', 'changes');
  git('commit', '--quiet', '--message', 'the approval');
  git('checkout', '--quiet', TRY_BRANCH);
  const refs = git('for-each-ref');
  const head = git('rev-parse', 'HEAD');

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr, `agentrite: ${DRAFT_REFUSAL}\n`);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')));
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal(git('for-each-ref'), refs);
});

// R25: the branch and the variant of a run

test('agentrite runs lists a run the orchestrator wrote, with its end, step and followed file', (testContext) => {
  const { base, write, agentrite, answer } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  assert.equal(agentrite('orchestrate', '0029', '--definition', 'one.json').status, 0);

  const result = agentrite('runs', '--json');

  assert.equal(result.status, 0, result.stderr);
  const { runs, total } = JSON.parse(result.stdout);
  const run = runDirectoryOf(base);
  assert.equal(total, 1);
  assert.equal(runs[0].state, 'ended');
  assert.equal(runs[0].branch, null);
  assert.equal(runs[0].directory, run.name);
  assert.equal(runs[0].step.number, 0);
  assert.equal(runs[0].step.role, 'implementer');
  assert.equal(runs[0].followed, `${run.name}/00-implementer.followed.jsonl`);
  assert.equal(runs[0].ended.status, 0);
  // Unit 0142, R8
  assert.equal(runs[0].steps.length, 1);
  assert.equal(runs[0].steps[0].followed, runs[0].followed);
  assert.equal(runs[0].steps[0].outcome.summary, 'Built.');
});

const TRY_BRANCH = 'feature-0029-try-the-orchestrator';
const STARTED_AT = '2026-10-21T10:00:00Z';

function implemented() {
  return claudePrinted(responseOf({ ...DONE, summary: 'Built.' }));
}

test('three runs in one second, on two variants and the unit branch, each run and keep their branch', (testContext) => {
  const { base, write, agentriteAt, answer, read } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  const branches = [`${TRY_BRANCH}--opus`, `${TRY_BRANCH}--gpt-6-1`, TRY_BRANCH];
  branches.forEach((_branch, index) => answer(index + 1, implemented()));

  const directories = branches.map((branch) => {
    onBranch(base, branch);
    const result = agentriteAt(Date.parse(STARTED_AT), 'orchestrate', '0029', '--definition', 'one.json');
    assert.equal(result.status, 0, result.stderr);
    return branch;
  });

  for (const [own, branch] of [
    [`${UNIT}--opus`, directories[0]],
    [`${UNIT}--gpt-6-1`, directories[1]],
    [UNIT, directories[2]],
  ]) {
    assert.deepEqual(readdirSync(join(base, '.orchestrator', own)), [STARTED_AT], own);
    assert.equal(JSON.parse(read(`.orchestrator/${own}/${STARTED_AT}/state.json`)).branch, branch);
  }
});

test('a run on a detached HEAD writes no branch, and its directory is named by the instant alone', (testContext) => {
  const { base, write, agentriteAt, answer, read } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, implemented());
  onBranch(base, TRY_BRANCH);
  const identity = ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false'];
  const commit = [...identity, 'commit', '--quiet', '--allow-empty', '-m', 'x'];
  const commands = [commit, ['checkout', '--quiet', '--detach']];
  for (const args of commands) {
    assert.equal(spawnSync('git', args, { cwd: base, encoding: 'utf-8' }).status, 0);
  }

  const result = agentriteAt(Date.parse(STARTED_AT), 'orchestrate', '0029', '--definition', 'one.json');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(join(base, '.orchestrator', UNIT)), [STARTED_AT]);
  assert.equal(JSON.parse(read(`.orchestrator/${UNIT}/${STARTED_AT}/state.json`)).branch, null);
});

test('a run keeps the branch it started on when another is checked out while it runs', async (testContext) => {
  const { base, write, started, answer, waits, read } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, implemented());
  waits(1, 2);
  onBranch(base, `${TRY_BRANCH}--opus`);
  const { ended } = started('orchestrate', '0029', '--definition', 'one.json');
  const ownDirectory = join(base, '.orchestrator', `${UNIT}--opus`);
  const made = () => existsSync(ownDirectory) && readdirSync(ownDirectory).length > 0;
  for (let tries = 0; tries < 250 && !made(); tries += 1) await delay(20);
  const [name] = readdirSync(ownDirectory);

  onBranch(base, 'other');
  const result = await ended;

  assert.equal(result.status, 0, result.stderr);
  const state = JSON.parse(read(`.orchestrator/${UNIT}--opus/${name}/state.json`));
  assert.equal(state.branch, `${TRY_BRANCH}--opus`);
  assert.notEqual(state.ended, null);
});

test('a run on a branch whose variant is not of the form is refused, writing nothing', (testContext) => {
  const branch = `${TRY_BRANCH}--Opus`;
  refused(
    testContext,
    ({ base }) => onBranch(base, branch),
    ['0029'],
    `the branch ${branch} gives the variant "Opus", and a variant is one or more words of the lowercase letters a to ` +
      'z and the digits 0 to 9, joined by single hyphens',
  );
});

const ORCHESTRATE_USAGE_FORM = USAGE_FORM;

test(
  'no argument, or one it does not take, prints the usage on standard error and exits 2, starting nothing',
  (testContext) => {
    for (const [args, first] of [
      [[], ORCHESTRATE_USAGE_FORM],
      [['0029', '--model', 'x'], 'unknown option: --model'],
    ]) {
      const { base, agentrite, calls } = project(testContext);

      const result = agentrite('orchestrate', ...args);

      assert.equal(result.status, 2);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr.split('\n')[0], first);
      assert.ok(result.stderr.includes(`${ORCHESTRATE_USAGE_FORM}\n\n  <unit>`), result.stderr);
      assert.equal(calls().length, 0);
      assert.ok(!existsSync(join(base, '.orchestrator')));
    }
  },
);

// R24

test(
  '.orchestrator/.gitignore is written when missing or holding anything else, and left when it holds *',
  (testContext) => {
    for (const [before, kept] of [
      [undefined, false],
      ['node_modules\n', false],
      ['*', false],
      ['*\n', true],
    ]) {
      const { base, write, agentrite, answer } = project(testContext);
      const path = join(base, '.orchestrator', '.gitignore');
      if (before !== undefined) {
        write('.orchestrator/.gitignore', before);
        utimesSync(path, new Date(2020, 0, 1), new Date(2020, 0, 1));
      }
      answerDefault(answer, [{}, {}, {}]);

      assert.equal(agentrite('orchestrate', '0029').status, 0);

      assert.equal(readFileSync(path, 'utf-8'), '*\n');
      assert.equal(statSync(path).mtime.getFullYear() === 2020, kept, JSON.stringify(before));
    }
  },
);

// R22

test('a run writes nothing outside .orchestrator, and leaves the record as it was', (testContext) => {
  const { base, agentrite, answer } = project(testContext);
  answerDefault(answer, [{}, { findings: [BLOCKING] }, { findings: [BLOCKING] }, {}, {}]);
  const before = snapshot(base);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(snapshot(base), before);
});

// Every file of the project with its content, but those under .orchestrator and the fakes' own.
function snapshot(base, relative = '') {
  return readdirSync(join(base, relative), { withFileTypes: true })
    .filter((entry) => !['.orchestrator', 'fakes'].includes(join(relative, entry.name)))
    .flatMap((entry) => {
      const path = join(relative, entry.name);
      if (entry.isDirectory()) return [[path, null], ...snapshot(base, path)];
      return [[path, readFileSync(join(base, path), 'utf-8')]];
    });
}

// R9, R12 of unit 0069: a step in a process group of its own, and the signals the command passes on to it.

// True once the process `pid` is gone: there is none, or on Linux it is a zombie not yet reaped by whatever adopted
// it. Polls for up to 5 seconds, since the reaping is not instant.
async function gone(pid) {
  for (let tries = 0; tries < 250; tries += 1) {
    try {
      process.kill(pid, 0);
      if (process.platform === 'linux' && zombie(pid)) return true;
    } catch (error) {
      if (error.code === 'ESRCH') return true;
      throw error;
    }
    await delay(20);
  }
  return false;
}

// True when /proc gives the process `pid` the state Z, or no longer has it, as when it went after the look before.
function zombie(pid) {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf-8');
    return stat.slice(stat.lastIndexOf(')') + 2).startsWith('Z');
  } catch (error) {
    if (error.code === 'ENOENT') return true;
    throw error;
  }
}

const ONE_STEP = { steps: [{ role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' }] };

test(
  'a signal to the command alone while a step runs ends the step, and the command by that signal',
  async (testContext) => {
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
      const { write, started, waits, pidOf } = project(testContext);
      write('one.json', JSON.stringify(ONE_STEP));
      waits(1, 60);
      const { child, exited } = started('orchestrate', '0029', '--definition', 'one.json');
      const harness = await pidOf(1);

      process.kill(child.pid, signal);

      const result = await exited;
      assert.equal(result.signal, signal, `${signal}: ${result.stderr}`);
      assert.ok(await gone(harness), `${signal}: the harness ${harness} is left`);
    }
  },
);

// R3 to R8 and R12 of unit 0069: a step that runs past its time limit.

// A definition of a step of the implementer with `timeoutMinutes`, and a review after it.
function limitedTo(timeoutMinutes) {
  return {
    steps: [
      { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', timeoutMinutes },
      { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.1-sol' },
    ],
  };
}

const LIMIT_LINE = 'Step 0 stopped the run: it ran past its time limit of 0.02 minutes.';

test(
  'a step past its limit is ended by SIGTERM, and the run stops by the case, its response kept',
  async (testContext) => {
    const { base, write, read, started, answer, waits, pidOf, calls } = project(testContext);
    write('limited.json', JSON.stringify(limitedTo(0.02)));
    answer(1, claudePrinted(responseOf({ ...DONE, summary: 'Not finished.' })));
    waits(1, 60);

    const { ended } = started('orchestrate', '0029', '--definition', 'limited.json');
    const harness = await pidOf(1);
    const result = await ended;

    assert.equal(result.status, 3, result.stderr);
    assert.equal(calls().length, 1);
    const lines = stepLines(result.stdout);
    assert.equal(lines.length, 2);
    assert.match(lines[1], /^step 0, implementer, claude, claude-sonnet-5-5: ran out of time after 0m 0[12]s$/);
    const run = runDirectoryOf(base);
    const path = `${run.name}/00-implementer.response.md`;
    assert.ok(
      result.stdout.includes(`\n${LIMIT_LINE}\nThe final response of step 0 is at ${path}.\n\n`),
      result.stdout,
    );
    assert.ok(!result.stdout.includes('Not finished.'), result.stdout);
    assert.ok(read(path).includes('"summary": "Not finished."'));
    assert.deepEqual(readdirSync(run.path).sort(), [
      '00-implementer.followed.jsonl',
      '00-implementer.response.md',
      'definition.json',
      'heartbeat',
      'state.json',
    ]);
    const state = JSON.parse(read(`${run.name}/state.json`));
    assert.deepEqual(state.sessions, [
      { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: calls()[0].options[8] },
    ]);
    assert.match(state.sessions[0].session, UUID);
    assert.deepEqual(state.ended, { status: 3, line: LIMIT_LINE, error: null, ranOut: false });
    const [kept, ...rest] = read(`${run.name}/00-implementer.followed.jsonl`).split('\n');
    assert.deepEqual(rest, ['']);
    const { time, ...item } = JSON.parse(kept);
    assert.match(time, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    assert.deepEqual(item, { kind: 'text', text: responseOf({ ...DONE, summary: 'Not finished.' }) });
    assert.ok(await gone(harness), `the harness ${harness} is left`);
  },
);

test('a step that ignores SIGTERM past its limit is ended by SIGKILL 10 seconds later', async (testContext) => {
  const { write, started, answer, waits, pidOf, calls } = project(testContext);
  write('limited.json', JSON.stringify(limitedTo(0.02)));
  answer(1, claudePrinted(responseOf(DONE)));
  waits(1, 60, true);

  const began = performance.now();
  const { ended } = started('orchestrate', '0029', '--definition', 'limited.json');
  const harness = await pidOf(1);
  const result = await ended;
  const seconds = (performance.now() - began) / 1000;

  assert.equal(result.status, 3, result.stderr);
  assert.ok(seconds >= 0.02 * 60 + 10, `the run ended after ${seconds} seconds`);
  assert.ok(seconds < 30, `the run ended after ${seconds} seconds`);
  assert.equal(calls().length, 1);
  // The step's time ends with its agentrite run, which SIGTERM ends at once, and not with the harness.
  assert.match(stepLines(result.stdout)[1], /: ran out of time after 0m 0[12]s$/);
  assert.ok(result.stdout.includes(`\n${LIMIT_LINE}\n`), result.stdout);
  assert.ok(await gone(harness), `the harness ${harness} is left`);
});

test('a step with a limit that ends in time ends as it would without the limit', (testContext) => {
  const { write, agentrite, answer, calls } = project(testContext);
  write('limited.json', JSON.stringify(limitedTo(1)));
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, opencodePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'limited.json');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 2);
  // A step of a definition that gives no effort is given none.
  for (const { options } of calls()) {
    assert.ok(!options.some((option) => option.startsWith('--effort') || option.includes('#')), options);
  }
  assert.match(stepLines(result.stdout)[1], /^step 0, implementer, claude, claude-sonnet-5-5: done after 0m 0\ds$/);
  assert.ok(result.stdout.includes('\nThe run ran every item of the definition to its end.\n'), result.stdout);
});

// The review's finding S1: the limit ends with the step's agentrite run, and not with its output.
test(
  'a step that ends in time and leaves a process holding its output past the limit keeps its outcome',
  (testContext) => {
    const { write, agentrite, answer, lingers, calls } = project(testContext);
    write('limited.json', JSON.stringify(limitedTo(0.02)));
    answer(1, claudePrinted(responseOf(DONE)));
    lingers(1, 3);
    answer(2, opencodePrinted(responseOf(DONE)));

    const result = agentrite('orchestrate', '0029', '--definition', 'limited.json');

    assert.equal(result.status, 0, result.stdout);
    assert.equal(calls().length, 2);
    assert.match(stepLines(result.stdout)[1], /^step 0, implementer, claude, claude-sonnet-5-5: done after 0m 0\ds$/);
  },
);

// Unit 0075, R3, R4, R9 to R11, R15: a run followed with --follow, and one without it, of a step in each harness.

const FOLLOWED = {
  steps: [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' },
    { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.1-sol' },
  ],
};
const IMPLEMENTER_HEAD = 'step 0, implementer, claude, claude-sonnet-5-5';
const REVIEWER_HEAD = 'step 1, reviewer, opencode, openai/gpt-6.1-sol';
const HIDDEN = ['TOOL RESULT', 'REASONING'];

// What Claude Code prints with `stream-json` for a step that says what it will do, makes a call with a label and one
// with none, thinks, is given a tool's result, and answers with `response`.
function claudeFollowed(response) {
  const assistant = (second, content) => ({
    type: 'assistant',
    message: { content },
    parent_tool_use_id: null,
    session_id: 'claude-session',
    timestamp: `2026-10-22T14:03:${second}.500Z`,
  });
  return [
    { type: 'system', subtype: 'init', session_id: 'claude-session' },
    assistant(27, [
      { type: 'thinking', thinking: 'REASONING', signature: 'x' },
      { type: 'text', text: 'I will run the tests.' },
    ]),
    assistant(28, [
      { type: 'tool_use', id: 'toolu_1', name: 'Bash', input: { command: 'npm test', description: 'Run the tests' } },
    ]),
    {
      type: 'user',
      message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'TOOL RESULT' }] },
      parent_tool_use_id: null,
    },
    assistant(29, [{ type: 'tool_use', id: 'toolu_2', name: 'TodoWrite', input: { todos: [] } }]),
    assistant(30, [{ type: 'text', text: response }]),
    { type: 'result', subtype: 'success', is_error: false, result: response, session_id: 'claude-session' },
  ]
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

// What OpenCode prints for the same step, in two messages, the second of them its final response.
function opencodeFollowed(response) {
  const event = (type, second, message, part) => ({
    type,
    timestamp: Date.UTC(2026, 9, 22, 15, 0, second),
    sessionID: 'ses_follow',
    part: { id: `prt_${second}`, messageID: message, sessionID: 'ses_follow', ...part },
  });
  const call = (tool, input) => ({ type: 'tool', tool, state: { status: 'completed', input, output: 'TOOL RESULT' } });
  return [
    event('step_start', 1, 'msg_1', { type: 'step-start' }),
    event('reasoning', 2, 'msg_1', { type: 'reasoning', text: 'REASONING' }),
    event('text', 3, 'msg_1', { type: 'text', text: 'I will read the diff.' }),
    event('tool_use', 4, 'msg_1', call('shell', { command: 'git diff', description: 'Show the diff' })),
    event('tool_use', 5, 'msg_1', call('todowrite', { todos: [] })),
    event('step_finish', 6, 'msg_1', { type: 'step-finish', reason: 'tool-calls' }),
    event('step_start', 7, 'msg_2', { type: 'step-start' }),
    event('text', 8, 'msg_2', { type: 'text', text: response }),
    event('step_finish', 9, 'msg_2', { type: 'step-finish', reason: 'stop' }),
  ]
    .map((line) => `${JSON.stringify(line)}\n`)
    .join('');
}

const IMPLEMENTED = responseOf({ ...DONE, summary: 'Implemented.' });
const REVIEWED = responseOf({ ...DONE, summary: 'Reviewed.' });

// What was printed between the closing rule after the line before the step of `head` and the opening rule before the
// line after it.
function between(stdout, head) {
  const start = stdout.indexOf(`${head}: started\n${CLOSING_RULE}\n`) + `${head}: started\n${CLOSING_RULE}\n`.length;
  return stdout.slice(start, stdout.indexOf(`${OPENING_RULE}\n${head}: `, start));
}

// A run of `FOLLOWED`, each step answered as its harness prints it and with a line on standard error.
async function followedRun(testContext, ...options) {
  const { base, write, read, started, answer, complains } = project(testContext);
  write('followed.json', JSON.stringify(FOLLOWED));
  answer(1, claudeFollowed(IMPLEMENTED));
  complains(1, 'claude complains\n');
  answer(2, opencodeFollowed(REVIEWED));
  complains(2, 'opencode complains\n');
  const result = await started('orchestrate', '0029', '--definition', 'followed.json', ...options).ended;
  const run = runDirectoryOf(base);
  const files = readdirSync(run.path).sort();
  return { result, run, files, contents: files.map((name) => read(`${run.name}/${name}`)) };
}

test(
  'a run with --follow prints the messages and calls of each step between its lines, the report last',
  async (testContext) => {
    const { result } = await followedRun(testContext, '--follow');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      between(result.stdout, IMPLEMENTER_HEAD),
      [
        '',
        '14:03:27 I will run the tests.',
        '',
        dim('14:03:28 → Bash Run the tests'),
        dim('14:03:29 → TodoWrite'),
        '',
        `14:03:30 ${IMPLEMENTED.replace(/\n+$/, '')}`,
        '',
        '',
      ].join('\n'),
    );
    assert.equal(
      between(result.stdout, REVIEWER_HEAD),
      [
        '',
        '15:00:03 I will read the diff.',
        '',
        dim('15:00:04 → shell Show the diff'),
        dim('15:00:05 → todowrite'),
        '',
        `15:00:08 ${REVIEWED.replace(/\n+$/, '')}`,
        '',
        '',
      ].join('\n'),
    );
    for (const hidden of HIDDEN) assert.ok(!result.stdout.includes(hidden), result.stdout);
    assert.match(stepLines(result.stdout).at(-1), /^step 1, reviewer, opencode, openai\/gpt-6\.1-sol: done after /);
    const report = endReportOf(result.stdout);
    assert.ok(report.startsWith('0  implementer'), result.stdout);
    assert.ok(report.includes('\nThe run ran every item of the definition to its end.\n'), result.stdout);
    assert.ok(!report.includes('→') && !report.includes('I will'), result.stdout);
    assert.ok(result.stderr.includes('claude complains\n'), result.stderr);
    assert.ok(result.stderr.includes('opencode complains\n'), result.stderr);
  },
);

test('a run with --follow frames its step lines and the end report, items between', async (testContext) => {
  const { result, run } = await followedRun(testContext, '--follow');

  const fixed = result.stdout.replace(/ after [^\n]*/g, ' after TIME').replaceAll(run.name, 'RUN');
  const report = endReportOf(result.stdout).replaceAll(run.name, 'RUN');
  assert.ok(fixed.startsWith(`${OPENING_RULE}\n${IMPLEMENTER_HEAD}: started\n${CLOSING_RULE}\n\n14:03:27 `), fixed);
  const frames = fixed.split(`${OPENING_RULE}\n`).slice(1);
  assert.equal(frames.length, 3, fixed);
  assert.equal(
    frames[1],
    `${IMPLEMENTER_HEAD}: done after TIME\n${REVIEWER_HEAD}: started\n${CLOSING_RULE}\n` +
      between(fixed, REVIEWER_HEAD),
  );
  assert.equal(frames[2], `${REVIEWER_HEAD}: done after TIME\n\n${report}${CLOSING_RULE}\n`);
  assert.ok(result.stdout.endsWith(`${CLOSING_RULE}\n`), result.stdout);
});

// What the command printed after the line after the last step and the blank line below it: the end report.
function endReportOf(stdout) {
  const last = stepLines(stdout).at(-1);
  return stdout.slice(stdout.lastIndexOf(`${last}\n`) + `${last}\n\n`.length).replace(`${CLOSING_RULE}\n`, '');
}

test(
  'a run without --follow prints the lines of its steps and the end report, and nothing of the steps',
  async (testContext) => {
    const { result } = await followedRun(testContext);

    assert.equal(result.status, 0, result.stderr);
    const lines = result.stdout.split('\n');
    const report = endReportOf(result.stdout).split('\n');
    assert.deepEqual(lines.slice(0, 4).map((line) => line.replace(/ after .*$/, '')), [
      `${IMPLEMENTER_HEAD}: started`,
      `${IMPLEMENTER_HEAD}: done`,
      `${REVIEWER_HEAD}: started`,
      `${REVIEWER_HEAD}: done`,
    ]);
    assert.deepEqual(lines.slice(4), ['', ...report]);
    assert.ok(!lines.includes(OPENING_RULE) && !lines.includes(CLOSING_RULE), result.stdout);
    assert.ok(report[0].startsWith('0  implementer'), result.stdout);
    for (const shown of ['I will run the tests.', 'I will read the diff.', '→', ...HIDDEN]) {
      assert.ok(!result.stdout.includes(shown), result.stdout);
    }
    assert.ok(result.stderr.includes('claude complains\n'), result.stderr);
    assert.ok(result.stderr.includes('opencode complains\n'), result.stderr);
  },
);

test('a run with --follow ends, writes its directory and exits as the same run without it', async (testContext) => {
  const followed = await followedRun(testContext, '--follow');
  const plain = await followedRun(testContext);

  assert.equal(followed.result.status, plain.result.status);
  const steps = (stdout) => stepLines(stdout).map((line) => line.replace(/ after .*$/, ''));
  assert.deepEqual(steps(followed.result.stdout), steps(plain.result.stdout));
  assert.equal(
    endReportOf(followed.result.stdout).replaceAll(followed.run.name, 'RUN'),
    endReportOf(plain.result.stdout).replaceAll(plain.run.name, 'RUN'),
  );
  assert.deepEqual(followed.files, plain.files);
  assert.deepEqual(followed.files, [
    '00-implementer.followed.jsonl',
    '00-implementer.outcome.json',
    '01-reviewer.followed.jsonl',
    '01-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  const heartbeatAt = followed.files.indexOf('heartbeat');
  for (const run of [followed, plain]) assert.match(run.contents[heartbeatAt], HEARTBEAT_FORM);
  const withoutHeartbeat = (run) => run.contents.filter((content, index) => index !== heartbeatAt);
  assert.deepEqual(withoutHeartbeat(followed), withoutHeartbeat(plain));
  assert.deepEqual(JSON.parse(followed.contents.at(-1)).sessions, [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: 'claude-session' },
    { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.1-sol', session: 'ses_follow' },
  ]);
});

test('with --follow a message of a step is printed while the step still runs', async (testContext) => {
  const { write, started, answer, waits, pidOf } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudeFollowed(IMPLEMENTED).split('\n').slice(0, 2).join('\n'));
  waits(1, 60);
  const { child, exited, output } = started('orchestrate', '0029', '--definition', 'one.json', '--follow');
  const harness = await pidOf(1);

  for (let tries = 0; tries < 250 && !output().includes('I will run the tests.'); tries += 1) await delay(20);
  assert.ok(output().includes('\n14:03:27 I will run the tests.\n'), output());
  assert.doesNotThrow(() => process.kill(harness, 0), 'the harness ended before the message was printed');

  process.kill(child.pid, 'SIGTERM');
  assert.equal((await exited).signal, 'SIGTERM');
  assert.ok(await gone(harness), `the harness ${harness} is left`);
});

// Unit 0141, R2.
test('a line a step prints on standard error reaches that of the command while the step runs', async (testContext) => {
  const { write, started, complains, waits, pidOf } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  complains(1, 'the harness warns\n');
  waits(1, 60);
  const { child, exited, errorOutput } = started('orchestrate', '0029', '--definition', 'one.json');
  const harness = await pidOf(1);

  for (let tries = 0; tries < 250 && !errorOutput().includes('the harness warns'); tries += 1) await delay(20);
  assert.ok(errorOutput().includes('the harness warns\n'), errorOutput());
  assert.doesNotThrow(() => process.kill(harness, 0), 'the harness ended before the line arrived');

  process.kill(child.pid, 'SIGTERM');
  assert.equal((await exited).signal, 'SIGTERM');
  assert.ok(await gone(harness), `the harness ${harness} is left`);
});

// Unit 0141, R2 and R4: only the sleep holds the standard error of the step, and not its standard output.
test('a step ends though a process it left holds its standard error alone', async (testContext) => {
  const { base, write, started, answer, before } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudePrinted(responseOf(DONE)));
  before(1, `printf 'last words' >&2\nsleep 60 >/dev/null &\nprintf '%s\\n' "$!" > "$FAKE_DIR/holder"\n`);
  const { ended, exited } = started('orchestrate', '0029', '--definition', 'one.json');

  const { status, stderr } = await exited;
  const holder = Number(readFileSync(join(base, 'fakes', 'holder'), 'utf-8'));
  testContext.after(() => {
    try {
      process.kill(holder, 'SIGKILL');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  });
  assert.equal(status, 0, stderr);
  assert.doesNotThrow(() => process.kill(holder, 0), 'the command waited for the process left behind');

  process.kill(holder, 'SIGKILL');
  assert.ok((await ended).stderr.includes('last words'), (await ended).stderr);
});

// Unit 0141: a step that prints `lines` lines of 1000 bytes on standard error, while the reader of that of the command
// takes nothing for two seconds.
async function readLate(testContext, lines, step = {}) {
  const { write, started, answer, before } = project(testContext);
  write('one.json', JSON.stringify({ steps: [{ ...ONE_STEP.steps[0], ...step }] }));
  answer(1, claudePrinted(responseOf(DONE)));
  const loop = `printed=0\nwhile [ $printed -lt ${lines} ]; do echo ${'x'.repeat(999)} >&2; printed=$((printed + 1))`;
  before(1, `${loop}; done\n`);
  const { child, ended } = started('orchestrate', '0029', '--definition', 'one.json');

  child.stderr.pause();
  await delay(2000);
  child.stderr.resume();

  return ended;
}

// R2. 300 lines fit in what stands between, so that the step exits before the reader reads, and 1000 do not.
for (const lines of [300, 1000]) {
  test(`all ${lines} lines of a step on standard error reach a reader that reads late`, async (testContext) => {
    const { status, stderr } = await readLate(testContext, lines);

    assert.equal(status, 0);
    assert.equal(stderr.length, lines * 1000);
  });
}

// R4: the step cannot print what it has to print within its limit, as with the standard error of the command itself.
test('a step whose standard error is not read is ended at its time limit', async (testContext) => {
  const { status, stdout } = await readLate(testContext, 5000, { timeoutMinutes: 0.02 });

  assert.equal(status, 3);
  assert.match(stdout, /ran past its time limit/);
});

// Unit 0141, R2.
test('a step outside a group has text without a line break written while it runs', async (testContext) => {
  const { write, started, before, waits, pidOf } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  before(1, `printf 'progress\\r' >&2\n`);
  waits(1, 60);
  const { child, exited, errorOutput } = started('orchestrate', '0029', '--definition', 'one.json');
  const harness = await pidOf(1);

  for (let tries = 0; tries < 250 && !errorOutput().includes('progress'); tries += 1) await delay(20);
  const arrived = errorOutput();

  process.kill(child.pid, 'SIGTERM');
  assert.equal((await exited).signal, 'SIGTERM');
  assert.ok(await gone(harness), `the harness ${harness} is left`);
  assert.equal(arrived, 'progress\r');
});

// Unit 0141, R2.
test('what a step prints on standard error reaches that of the command byte for byte', (testContext) => {
  const { base, write, agentriteErrorToFile, answer, before } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudePrinted(responseOf(DONE)));
  before(1, `printf 'caf\\351 \\303\\251\\r\\nno break' >&2\n`);

  const result = agentriteErrorToFile('orchestrate', '0029', '--definition', 'one.json');

  assert.equal(result.status, 0, result.stderr);
  const printed = Buffer.from('caf\xe9 \xc3\xa9\r\nno break', 'latin1');
  const reached = readFileSync(join(base, 'fakes', 'orchestrator.err'));
  assert.ok(reached.includes(printed), reached.toString('latin1'));
});

// The lines of a followed file of the run, parsed, after the run ended; each file ends in a line break.
function followedLinesOf(name, read) {
  const text = read(name);
  assert.ok(text.endsWith('\n'), name);
  return text
    .slice(0, -1)
    .split('\n')
    .map((line) => JSON.parse(line));
}

test('the followed file of each step holds its messages and calls, with --follow and without', async (testContext) => {
  const implementer = [
    { time: '2026-10-22T14:03:27Z', kind: 'text', text: 'I will run the tests.' },
    { time: '2026-10-22T14:03:28Z', kind: 'call', tool: 'Bash', label: 'Run the tests' },
    { time: '2026-10-22T14:03:29Z', kind: 'call', tool: 'TodoWrite', label: null },
    { time: '2026-10-22T14:03:30Z', kind: 'text', text: IMPLEMENTED },
  ];
  const reviewer = [
    { time: '2026-10-22T15:00:03Z', kind: 'text', text: 'I will read the diff.' },
    { time: '2026-10-22T15:00:04Z', kind: 'call', tool: 'shell', label: 'Show the diff' },
    { time: '2026-10-22T15:00:05Z', kind: 'call', tool: 'todowrite', label: null },
    { time: '2026-10-22T15:00:08Z', kind: 'text', text: REVIEWED },
  ];
  const kept = [];
  for (const options of [['--follow'], []]) {
    const { result, run, contents, files } = await followedRun(testContext, ...options);
    assert.equal(result.status, 0, result.stderr);
    const read = (path) => contents[files.indexOf(path)];
    assert.deepEqual(followedLinesOf('00-implementer.followed.jsonl', read), implementer);
    assert.deepEqual(followedLinesOf('01-reviewer.followed.jsonl', read), reviewer);
    for (const content of contents) {
      for (const hidden of HIDDEN) assert.ok(!content.includes(hidden), content);
    }
    kept.push([read('00-implementer.followed.jsonl'), read('01-reviewer.followed.jsonl')]);
  }
  assert.deepEqual(kept[0], kept[1]);
});

test('without --follow the file is made empty first and holds a message while the step runs', async (testContext) => {
  const { base, write, read, started, answer, waits, sees, pidOf } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudeFollowed(IMPLEMENTED).split('\n').slice(0, 2).join('\n'));
  sees(1);
  waits(1, 60);
  const { child, ended, exited, output } = started('orchestrate', '0029', '--definition', 'one.json');
  const harness = await pidOf(1);
  assert.equal(read('fakes/seen-1.out'), '00-implementer.followed.jsonl empty\n');

  const path = join(runDirectoryOf(base).path, '00-implementer.followed.jsonl');
  for (let tries = 0; tries < 250 && !readFileSync(path, 'utf-8').includes('\n'); tries += 1) await delay(20);
  assert.equal(
    readFileSync(path, 'utf-8'),
    `${JSON.stringify({ time: '2026-10-22T14:03:27Z', kind: 'text', text: 'I will run the tests.' })}\n`,
  );
  assert.doesNotThrow(() => process.kill(harness, 0), 'the harness ended before the message was added');
  assert.ok(!output().includes('I will run the tests.'), output());

  process.kill(child.pid, 'SIGTERM');
  assert.equal((await exited).signal, 'SIGTERM');
  await ended;
  assert.equal(readFileSync(path, 'utf-8').split('\n').length, 2);
  assert.ok(await gone(harness), `the harness ${harness} is left`);
});

test('instantOf gives an instant in UTC to the second', () => {
  assert.equal(instantOf(Date.UTC(2026, 9, 23, 10, 0, 5, 900)), '2026-10-23T10:00:05Z');
  assert.equal(instantOf(Date.UTC(2026, 0, 2, 3, 4, 5)), '2026-01-02T03:04:05Z');
});

const REAL_FILES = { openSync, writeFileSync, closeSync, renameSync, rmSync };

// R5, R16 of unit 0103: every file under `.orchestrator` is created anew, and a link at its name is replaced.

test('createFile creates a file that is not there, open to write', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const path = join(directory, 'state.json');

  const descriptor = createFile(path, REAL_FILES);
  writeSync(descriptor, 'made');
  closeSync(descriptor);

  assert.equal(readFileSync(path, 'utf-8'), 'made');
});

test('createFile removes a link at the name and leaves the file it named as it was', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const elsewhere = temporaryDirectory(testContext, 'agentrite-elsewhere-');
  writeFileSync(join(elsewhere, 'target'), 'kept');
  const path = join(directory, 'state.json');
  symlinkSync(join(elsewhere, 'target'), path);

  closeSync(createFile(path, REAL_FILES));

  assert.ok(lstatSync(path).isFile());
  assert.equal(readFileSync(path, 'utf-8'), '');
  assert.equal(readFileSync(join(elsewhere, 'target'), 'utf-8'), 'kept');
});

test('createFile removes a file or a directory at the name, and creates the file', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const file = join(directory, 'file');
  writeFileSync(file, 'old');
  const held = join(directory, 'held');
  mkdirSync(held);
  writeFileSync(join(held, 'inside'), 'x');

  closeSync(createFile(file, REAL_FILES));
  closeSync(createFile(held, REAL_FILES));

  assert.equal(readFileSync(file, 'utf-8'), '');
  assert.ok(lstatSync(held).isFile());
});

test('createFile throws when the second creation fails too', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const path = join(directory, 'state.json');
  writeFileSync(path, 'old');
  const opens = [];
  const failing = (...args) => {
    opens.push(args[0]);
    const error = new Error('exists');
    error.code = 'EEXIST';
    throw error;
  };

  assert.throws(() => createFile(path, { ...REAL_FILES, openSync: failing }), /exists/);
  assert.deepEqual(opens, [path, path]);
});

test('writeWhole creates its temporary file, writes it, renames it over the file, removing nothing', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  const calls = [];
  const recording = (name) => (...args) => {
    calls.push([name, ...args.filter((argument) => typeof argument === 'string')]);
    return REAL_FILES[name](...args);
  };

  writeWhole(join(directory, 'state.json'), '{}', {
    openSync: recording('openSync'),
    writeFileSync: recording('writeFileSync'),
    closeSync: recording('closeSync'),
    renameSync: recording('renameSync'),
    rmSync: recording('rmSync'),
  });

  assert.deepEqual(calls, [
    ['openSync', join(directory, '.state.json')],
    ['writeFileSync', '{}'],
    ['closeSync'],
    ['renameSync', join(directory, '.state.json'), join(directory, 'state.json')],
  ]);
  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), '{}');
});

test('writeWhole replaces a file and leaves the file alone in its directory', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  writeFileSync(join(directory, 'state.json'), 'first');

  writeWhole(join(directory, 'state.json'), 'second', REAL_FILES);

  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), 'second');
  assert.deepEqual(readdirSync(directory), ['state.json']);
});

test('writeWhole writes in place of a link at its temporary name and at its name, leaving what each named', (t) => {
  const directory = temporaryDirectory(t, 'agentrite-whole-');
  const elsewhere = temporaryDirectory(t, 'agentrite-elsewhere-');
  writeFileSync(join(elsewhere, 'first'), 'kept');
  writeFileSync(join(elsewhere, 'second'), 'kept too');
  symlinkSync(join(elsewhere, 'first'), join(directory, '.state.json'));
  symlinkSync(join(elsewhere, 'second'), join(directory, 'state.json'));

  writeWhole(join(directory, 'state.json'), 'written', REAL_FILES);

  assert.ok(lstatSync(join(directory, 'state.json')).isFile());
  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), 'written');
  assert.deepEqual(readdirSync(directory), ['state.json']);
  assert.equal(readFileSync(join(elsewhere, 'first'), 'utf-8'), 'kept');
  assert.equal(readFileSync(join(elsewhere, 'second'), 'utf-8'), 'kept too');
});

test('writeWhole replaces a directory at its name', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  mkdirSync(join(directory, 'heartbeat'));
  writeFileSync(join(directory, 'heartbeat', 'held'), 'x');

  writeWhole(join(directory, 'heartbeat'), 'text', REAL_FILES);

  assert.equal(readFileSync(join(directory, 'heartbeat'), 'utf-8'), 'text');
  assert.deepEqual(readdirSync(directory), ['heartbeat']);
});

test('writeWhole that fails while writing throws the error and leaves the file as it was', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  writeFileSync(join(directory, 'state.json'), 'first');
  const failure = new Error('disk full');
  const failing = (descriptor) => {
    writeFileSync(descriptor, 'par');
    throw failure;
  };

  assert.throws(
    () => writeWhole(join(directory, 'state.json'), 'second', { ...REAL_FILES, writeFileSync: failing }),
    failure,
  );

  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), 'first');
  assert.deepEqual(readdirSync(directory), ['state.json']);
});

test('writeWhole that fails while renaming throws and leaves no temporary file', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  const failing = () => {
    throw new Error('read-only');
  };

  assert.throws(() => writeWhole(join(directory, 'heartbeat'), 'text', { ...REAL_FILES, renameSync: failing }));

  assert.deepEqual(readdirSync(directory), []);
});

test('heartbeatText is one instant followed by a line break, and nothing else', () => {
  const text = heartbeatText(Date.UTC(2026, 9, 23, 10, 0, 5, 900));

  assert.equal(text, '2026-10-23T10:00:05Z\n');
  assert.match(text, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\n$/);
});

test('startHeartbeat writes at once and then every 10 seconds', (testContext) => {
  testContext.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.UTC(2026, 9, 23, 10, 0, 5) });
  const written = [];

  const stop = startHeartbeat((text) => written.push(text));
  testContext.after(stop);

  assert.deepEqual(written, ['2026-10-23T10:00:05Z\n']);
  testContext.mock.timers.tick(9_999);
  assert.equal(written.length, 1);
  testContext.mock.timers.tick(1);
  assert.deepEqual(written.slice(1), ['2026-10-23T10:00:15Z\n']);
  testContext.mock.timers.tick(10_000);
  assert.deepEqual(written.slice(2), ['2026-10-23T10:00:25Z\n']);
});

test('the function startHeartbeat returns stops the writes, and can be called again', (testContext) => {
  testContext.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.UTC(2026, 9, 23, 10, 0, 5) });
  const written = [];
  const stop = startHeartbeat((text) => written.push(text));

  stop();
  testContext.mock.timers.tick(60_000);

  assert.equal(written.length, 1);
  assert.doesNotThrow(stop);
});

test('a write of the heartbeat that fails does not stop it, and the next is made at its time', (testContext) => {
  testContext.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.UTC(2026, 9, 23, 10, 0, 5) });
  const written = [];
  let calls = 0;
  const write = (text) => {
    calls += 1;
    if (calls <= 2) throw new Error('disk full');
    written.push(text);
  };

  let stop;
  assert.doesNotThrow(() => {
    stop = startHeartbeat(write);
  });
  testContext.after(() => stop());
  assert.doesNotThrow(() => testContext.mock.timers.tick(10_000));
  testContext.mock.timers.tick(10_000);

  assert.deepEqual(written, ['2026-10-23T10:00:25Z\n']);
});

test('a run keeps a heartbeat that moves on while a step runs and is left at its last instant', async (testContext) => {
  const { base, write, read, started, answer, waits, pidOf } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudePrinted(responseOf(DONE)));
  waits(1, 12);
  const { ended } = started('orchestrate', '0029', '--definition', 'one.json');
  const harness = await pidOf(1);

  const run = runDirectoryOf(base);
  const first = read(`${run.name}/heartbeat`);
  assert.match(first, HEARTBEAT_FORM);
  assert.ok(Math.abs(Date.now() - Date.parse(first.trim())) <= 5_000, first);
  assert.equal(JSON.parse(read(`${run.name}/state.json`)).ended, null);
  let moved = first;
  for (let tries = 0; tries < 150 && moved === first; tries += 1) {
    await delay(100);
    moved = read(`${run.name}/heartbeat`);
  }
  assert.ok(moved > first, `${first} then ${moved}`);
  assert.doesNotThrow(() => process.kill(harness, 0), 'the harness ended before the heartbeat moved on');

  const result = await ended;
  assert.equal(result.status, 0, result.stderr);
  assert.ok(read(`${run.name}/heartbeat`) >= moved);
  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-implementer.followed.jsonl',
    '00-implementer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  assert.equal(JSON.parse(read(`${run.name}/state.json`)).ended.status, 0);
});

const FOLLOWED_FILES = { openSync, writeSync, ftruncateSync, closeSync, rmSync };

// The functions of `files` that are given a path, which a followed file calls only while it is made.
const byPath = (files, calls) =>
  Object.fromEntries(
    Object.entries(files).map(([name, call]) => [
      name,
      (...args) => {
        if (typeof args[0] === 'string') calls.push(name);
        return call(...args);
      },
    ]),
  );

test('followedFile makes the file empty and adds each line whole, in order, leaving no other file', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, '00-implementer.followed.jsonl');
  const calls = [];

  const { add, close } = followedFile(path, byPath(FOLLOWED_FILES, calls));
  assert.equal(readFileSync(path, 'utf-8'), '');
  const made = calls.length;
  add('{"a":1}\n');
  add('{"é":2}\n');
  close();

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"é":2}\n');
  assert.deepEqual(readdirSync(directory), ['00-implementer.followed.jsonl']);
  assert.equal(calls.length, made, `calls by path after the file was made: ${calls.slice(made).join(', ')}`);
});

test('followedFile replaces a link at its name and leaves what the link named as it was', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const elsewhere = temporaryDirectory(testContext, 'agentrite-elsewhere-');
  writeFileSync(join(elsewhere, 'target'), 'kept');
  const path = join(directory, 'followed.jsonl');
  symlinkSync(join(elsewhere, 'target'), path);

  const { add, close } = followedFile(path, FOLLOWED_FILES);
  add('{"a":1}\n');
  close();

  assert.ok(lstatSync(path).isFile());
  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n');
  assert.equal(readFileSync(join(elsewhere, 'target'), 'utf-8'), 'kept');
});

test('followedFile whose making throws does not throw, and adds no line after it', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  const failing = () => {
    throw new Error('read-only');
  };

  const { add, close } = followedFile(path, { ...FOLLOWED_FILES, openSync: failing });
  assert.doesNotThrow(() => add('{"a":1}\n'));
  assert.doesNotThrow(close);

  assert.ok(!existsSync(path));
});

test('followedFile whose write wrote part of a line cuts the file back, and the next line is whole', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  let failNext = false;
  const partial = (descriptor, line, position) => {
    if (!failNext) return writeSync(descriptor, line, position);
    failNext = false;
    writeSync(descriptor, line.slice(0, 3), position);
    throw new Error('disk full');
  };

  const { add } = followedFile(path, { ...FOLLOWED_FILES, writeSync: partial });
  add('{"a":1}\n');
  failNext = true;
  assert.doesNotThrow(() => add('{"é":2}\n'));
  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n');
  add('{"c":3}\n');

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"c":3}\n');
});

test('followedFile whose write returns fewer bytes than the line cuts it back', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  let short = false;
  const shortened = (descriptor, line, position) =>
    short ? writeSync(descriptor, line.slice(0, 3), position) : writeSync(descriptor, line, position);

  const { add } = followedFile(path, { ...FOLLOWED_FILES, writeSync: shortened });
  add('{"a":1}\n');
  short = true;
  add('{"b":2}\n');
  short = false;
  add('{"c":3}\n');

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"c":3}\n');
});

test('followedFile whose write and cut back fail does not throw, and adds no line behind a part', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  let broken = false;
  const failing = () => {
    throw new Error('gone');
  };
  const partial = (descriptor, line, position) => {
    if (!broken) return writeSync(descriptor, line, position);
    writeSync(descriptor, line.slice(0, 3), position);
    return failing();
  };

  const { add } = followedFile(path, {
    ...FOLLOWED_FILES,
    writeSync: partial,
    ftruncateSync: (descriptor, length) => (broken ? failing() : ftruncateSync(descriptor, length)),
  });
  add('{"a":1}\n');
  broken = true;
  assert.doesNotThrow(() => add('{"b":2}\n'));
  assert.doesNotThrow(() => add('{"c":3}\n'));
  broken = false;
  add('{"d":4}\n');

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"d":4}\n');
});

test('closing a followed file closes its descriptor', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const closed = [];

  const { close } = followedFile(join(directory, 'followed.jsonl'), {
    ...FOLLOWED_FILES,
    closeSync: (descriptor) => {
      closed.push(descriptor);
      closeSync(descriptor);
    },
  });
  close();

  assert.equal(closed.length, 1);
  assert.equal(typeof closed[0], 'number');
});

// Unit 0089: `agentrite orchestrate --resume`, of runs the command wrote, on the unit's branch unless a test checks out
// another. Each command runs at an instant of its own, minutes after the first run, so that no two of one variant make
// the same directory.

const FIRST_RUN = Date.parse(STARTED_AT);
const minutesLater = (minutes) => FIRST_RUN + minutes * 60_000;
const VARIANT_BRANCH = `${TRY_BRANCH}--opus`;

// The run that started `minutes` after the first, on `variant`: its directory's name and its path from the root.
function runOf(minutes, variant = null) {
  const name = instantOf(minutesLater(minutes));
  return { name, directory: `.orchestrator/${ownDirectoryName(UNIT, variant)}/${name}` };
}

// A project on `branch` with `files` written, and a run of `args` that stopped, its calls answered from 1 with what
// `printed` lists: what the fake prints, or that and the status it exits with.
function stoppedRun(testContext, printed, { args = [], branch = TRY_BRANCH, files = {} } = {}) {
  const context = project(testContext);
  for (const [path, content] of Object.entries(files)) context.write(path, content);
  onBranch(context.base, branch);
  printed.forEach((entry, index) =>
    typeof entry === 'string' ? context.answer(index + 1, entry) : context.answer(index + 1, ...entry),
  );
  const result = context.agentriteAt(minutesLater(0), 'orchestrate', '0029', ...args);
  assert.equal(result.status, 3, `${result.stdout}${result.stderr}`);
  return { ...context, stopped: runOf(0, variantOf(branch)) };
}

// The resume of the project's latest run, `minutes` after the first run.
function resume(context, minutes, ...args) {
  return context.agentriteAt(minutesLater(minutes), 'orchestrate', '0029', '--resume', ...args);
}

const stateOf = (context, run) => JSON.parse(context.read(`${run.directory}/state.json`));
const filesOf = (context, run) => readdirSync(join(context.base, run.directory)).sort();
const firstLine = (stdout) => stdout.split('\n')[0];
const startedLines = (stdout) => stepLines(stdout).filter((line) => line.endsWith(': started'));

// A run stopped at the ask again of its implementer, which gave no outcome either.
const NO_OUTCOME = () => [
  claudePrinted(responseOf({ ...DONE, summary: 'Planned.' })),
  claudePrinted(NO_BLOCK, 'implementer-session'),
  claudePrinted('I still give no block.'),
];
const IMPLEMENTER_ROUND_1 = 'step 1, round 1 of 3, implementer, claude, claude-sonnet-5-5, effort medium';
const REVIEWER_ROUND_1 = 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high';
const rerunPrompt = (...parts) => [`The unit is changes/${UNIT}/.`, ...parts].join('\n\n');

// R6

test('a run writes resumes as null, and at with asked, true at an ask again', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const state = stateOf(context, context.stopped);
  assert.deepEqual(Object.keys(state), [
    'unit',
    'definition',
    'rounds',
    'branch',
    'resumes',
    'at',
    'running',
    'steps',
    'warnings',
    'group',
    'sessions',
    'ended',
  ]);
  assert.deepEqual(state.running, []);
  assert.deepEqual(
    state.steps.map(({ number, role, asked }) => [number, role, asked]),
    [
      [0, 'planner', false],
      [1, 'implementer', false],
      [2, 'implementer', true],
    ],
  );
  assert.equal(state.resumes, null);
  assert.deepEqual(state.at, { number: 2, item: 1, round: { at: 1, of: 3 }, index: 0, place: null, asked: true });
});

// Unit 0142, R8: the steps of a run, its resume and a faulty run, in `runs`.

const listedRuns = (context) => {
  const result = context.agentrite('runs', '--json');
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).runs;
};

test('runs --json gives every step of a stopped run and of its resume, with what each left', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const { stopped } = context;
  const fileOf = (run, name) => `${run.directory}/${name}`;
  const planner = { role: 'planner', harness: 'claude', model: 'claude-opus-5-5', effort: 'medium' };
  const implementer = { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', effort: 'medium' };
  const reviewer = { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.2-sol', effort: 'high' };
  const entry = (run, number, round, step, asked, left) => ({
    number,
    round,
    rounds: round === null ? null : 3,
    ...step,
    asked,
    followed: fileOf(run, `0${number}-${step.role}.followed.jsonl`),
    outcome: null,
    response: null,
    error: null,
    ...left,
  });
  const outcome = (summary) => ({ outcome: { ...DONE, summary } });
  const response = (number) => ({ response: fileOf(stopped, `0${number}-implementer.response.md`) });

  const [before] = listedRuns(context);

  assert.deepEqual([before.resumes, before.fault], [null, null]);
  assert.deepEqual(before.steps, [
    entry(stopped, 0, null, planner, false, outcome('Planned.')),
    entry(stopped, 1, 1, implementer, false, response(1)),
    entry(stopped, 2, 1, implementer, true, response(2)),
  ]);

  context.answer(4, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  context.answer(5, opencodePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));
  assert.equal(resume(context, 1).status, 0);
  const [after, resumedRun] = listedRuns(context);
  const resumed = runOf(1);

  assert.equal(resumedRun.directory, stopped.directory);
  assert.equal(after.directory, resumed.directory);
  assert.equal(after.resumes, resumedRun.directory);
  assert.deepEqual(after.steps, [
    entry(resumed, 1, 1, implementer, false, outcome('Built.')),
    entry(resumed, 2, 1, reviewer, false, outcome('Reviewed.')),
  ]);
});

test('runs lists a faulty run and a sound run of a project, and exits 0', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const faulty = runOf(1);
  context.write(`${faulty.directory}/state.json`, 'not json');
  context.write(`${faulty.directory}/definition.json`, context.read(`${context.stopped.directory}/definition.json`));

  const text = context.agentrite('runs');
  const [first, second] = listedRuns(context);

  assert.equal(text.status, 0, text.stderr);
  assert.deepEqual([first.directory, first.state], [faulty.directory, 'faulty']);
  assert.ok(first.fault.startsWith(`${faulty.directory}/state.json is not JSON: `), first.fault);
  assert.deepEqual([second.directory, second.state, second.fault], [context.stopped.directory, 'ended', null]);
  const lines = text.stdout.trimEnd().split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].endsWith(`faulty  ${first.fault}`), lines[0]);
  assert.match(lines[1], /  ended   /);
});

// R2, R3, R6, R10, R11: a missing outcome.

test('a resume after an ask again reruns the step asked, numbered as it, in its session', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const { answer, calls, stopped } = context;
  answer(4, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  answer(5, opencodePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(firstLine(result.stdout), `Resuming the run ${stopped.directory}/ at ${IMPLEMENTER_ROUND_1}`);
  assert.deepEqual(startedLines(result.stdout), [`${IMPLEMENTER_ROUND_1}: started`, `${REVIEWER_ROUND_1}: started`]);
  assert.equal(calls().length, 5);
  const [rerun, reviewer] = calls().slice(3);
  assert.deepEqual(rerun.options.slice(-2), ['--resume', 'implementer-session']);
  assert.equal(rerun.prompt, rerunPrompt(IMPLEMENTER_PROMPT, RESUMED, outcomeRequest({ at: 1, of: 3 })));
  assert.equal(reviewer.harness, 'opencode');
  assert.ok(!reviewer.options.includes('--session'), reviewer.options.join(' '));
  assert.ok(result.stdout.includes('\nThe run ran every item of the definition to its end.\nSummary: Reviewed.\n'));

  const resumed = runOf(1);
  assert.deepEqual(filesOf(context, resumed), [
    '01-implementer.followed.jsonl',
    '01-implementer.outcome.json',
    '02-reviewer.followed.jsonl',
    '02-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  const [before, after] = [stateOf(context, stopped), stateOf(context, resumed)];
  assert.equal(after.resumes, stopped.name);
  assert.deepEqual(after.at, { number: 2, item: 1, round: { at: 1, of: 3 }, index: 1, place: null, asked: false });
  const reviewerSession = { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.2-sol', session: 'ses_test' };
  assert.deepEqual(after.sessions, [...before.sessions, reviewerSession]);
  assert.deepEqual(after.ended, {
    status: 0,
    line: 'The run ran every item of the definition to its end.',
    error: null,
    ranOut: false,
  });
});

// Unit 0090, R4
test('a resume without --skip-permissions whose rerun is refused a call names how to resume', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  context.answer(4, claudeRefusing(NEEDS_HUMAN, [PLAN_DENIAL]));

  const result = resume(context, 1);

  assert.equal(result.status, 3, result.stderr);
  assert.deepEqual(reportFromEnd(result.stdout).slice(0, 7), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'The harness refused 1 tool call for lack of permission:',
    '  Write plan.md',
    ...RESUME_LINES(UNIT),
    'Summary: The write was refused.',
  ]);
});

// R2, R3, R4, R11: questions, with the human's words, and the rounds after the rerun.

test('a resume after questions gives the rerun the words of --prompt, and goes on by its rounds', (testContext) => {
  const context = stoppedRun(testContext, [
    claudePrinted(responseOf(DONE)),
    claudePrinted(responseOf({ ...DONE, questions: ['Which reading of R2?'] }), 'implementer-session'),
  ]);
  const { answer, calls } = context;
  answer(3, claudePrinted(responseOf(DONE), 'implementer-session'));
  answer(4, opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] })));
  answer(5, claudePrinted(responseOf(DONE), 'implementer-session'));
  answer(6, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1, '--prompt', 'Take the second reading of R2.');

  assert.equal(result.status, 0, result.stderr);
  const made = calls().slice(2);
  assert.equal(made.length, 4);
  assert.equal(
    made[0].prompt,
    rerunPrompt(IMPLEMENTER_PROMPT, 'Take the second reading of R2.', outcomeRequest({ at: 1, of: 3 })),
  );
  assert.deepEqual(made[0].options.slice(-2), ['--resume', 'implementer-session']);
  assert.ok(!made[1].options.includes('--session'));
  assert.equal(made[2].prompt, rerunPrompt(IMPLEMENTER_PROMPT, outcomeRequest({ at: 2, of: 3 })));
  assert.deepEqual(made[2].options.slice(-2), ['--resume', 'implementer-session']);
  assert.deepEqual(made[3].options.slice(-2), ['--session', 'ses_test']);
  assert.deepEqual(startedLines(result.stdout), [
    `${IMPLEMENTER_ROUND_1}: started`,
    `${REVIEWER_ROUND_1}: started`,
    'step 3, round 2 of 3, implementer, claude, claude-sonnet-5-5, effort medium: started',
    'step 4, round 2 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high: started',
  ]);
});

// R2, R3, R5, R11: a blocking finding of stopWhen, the words of the human on two lines, and the stopped run's
// definition.

const STOP_WHEN = {
  steps: [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' },
    { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.1-sol', stopWhen: 'blocking-findings' },
    { role: 'planner', harness: 'claude', model: 'claude-opus-5-5' },
  ],
};

test('a resume after stopWhen reruns the review in its session, and goes on when it is clean', (testContext) => {
  const files = { 'stop.json': JSON.stringify(STOP_WHEN) };
  const context = stoppedRun(
    testContext,
    [claudePrinted(responseOf(DONE)), opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] }))],
    { args: ['--definition', 'stop.json'], files },
  );
  const { answer, calls, stopped, read } = context;
  answer(3, opencodePrinted(responseOf({ ...DONE, findings: [MINOR] })));
  answer(4, claudePrinted(responseOf(DONE)));

  const result = resume(context, 1, '--prompt', 'Fixed S1.\nLook again.');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    firstLine(result.stdout),
    `Resuming the run ${stopped.directory}/ at step 1, reviewer, opencode, openai/gpt-6.1-sol`,
  );
  const [review, planner] = calls().slice(2);
  assert.equal(calls().length, 4);
  assert.deepEqual(review.options.slice(-2), ['--session', 'ses_test']);
  assert.equal(review.prompt, rerunPrompt('Fixed S1.\nLook again.', outcomeRequest(undefined)));
  assert.equal(planner.options[7], '--session-id');
  const resumed = runOf(1);
  assert.equal(read(`${resumed.directory}/definition.json`), files['stop.json']);
  assert.equal(stateOf(context, resumed).definition, 'stop.json');
});

test('a resume runs the definition of the run it resumes, and not the one agentrite.json names now', (testContext) => {
  const context = stoppedRun(testContext, [
    claudePrinted(responseOf(DONE)),
    claudePrinted(responseOf({ ...DONE, questions: ['Which?'] })),
  ]);
  const { answer, calls, read, write } = context;
  write('other.json', JSON.stringify(ONE_STEP));
  write('agentrite.json', JSON.stringify({ ...JSON.parse(SETTINGS), orchestrator: 'other.json' }));
  answer(3, claudePrinted(responseOf(DONE)));
  answer(4, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    calls().slice(2).map(({ harness }) => harness),
    ['claude', 'opencode'],
  );
  // The rerun takes its efforts from the definition the run kept, and the one agentrite.json names now gives none.
  const [rerunPlanner, rerunReviewer] = calls().slice(2);
  assert.ok(rerunPlanner.options.includes('--effort=medium'), rerunPlanner.options.join(' '));
  assert.ok(rerunReviewer.options.includes('--model=openai/gpt-6.2-sol#high'), rerunReviewer.options.join(' '));
  const resumed = runOf(1);
  assert.equal(read(`${resumed.directory}/definition.json`), read('node_modules/agentrite/orchestrator.json'));
  assert.equal(stateOf(context, resumed).definition, 'node_modules/agentrite/orchestrator.json');
});

// R2, R4, R7, R11: a repeat that ran out, and a resume resumed.

test('a resume of a repeat that ran out gets no round more, and is resumed in turn', (testContext) => {
  const block = opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] }));
  const built = claudePrinted(responseOf(DONE));
  const context = stoppedRun(testContext, [claudePrinted(responseOf(DONE)), built, block, built, block, built, block]);
  const { answer, calls, stopped, write } = context;
  // A step of the stopped run may have set the unit in progress.
  write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'in-progress'));
  answer(8, block);

  const again = resume(context, 1);

  assert.equal(again.status, 3, again.stderr);
  assert.equal(calls().length, 8);
  assert.ok(
    again.stdout.includes(
      'Step 6 stopped the run: the repeat ran its 3 rounds, and its until did not hold after the last.\n',
    ),
    again.stdout,
  );
  const first = runOf(1);
  assert.deepEqual(filesOf(context, first), [
    '06-reviewer.followed.jsonl',
    '06-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);

  answer(9, opencodePrinted(responseOf(DONE)));
  const last = resume(context, 2);

  assert.equal(last.status, 0, last.stderr);
  assert.equal(calls().length, 9);
  assert.equal(
    firstLine(last.stdout),
    `Resuming the run ${first.directory}/ at step 6, round 3 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high`,
  );
  assert.deepEqual(calls()[8].options.slice(-2), ['--session', 'ses_test']);
  const [initial, middle, final] = [stopped, first, runOf(2)].map((run) => stateOf(context, run));
  assert.equal(middle.resumes, stopped.name);
  assert.equal(final.resumes, first.name);
  assert.deepEqual(final.sessions, initial.sessions);
  assert.equal(final.sessions.length, 3);
});

// R2, R11: a rerun with no session to continue.

test('a rerun whose role and harness the stopped run holds no session for starts a new one', (testContext) => {
  const files = {
    'review.json': JSON.stringify({ steps: [{ role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.1-sol' }] }),
  };
  const context = stoppedRun(testContext, [['', 1]], { args: ['--definition', 'review.json'], files });
  assert.deepEqual(stateOf(context, context.stopped).sessions, []);
  context.answer(2, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(context.calls()[1].options, [
    'run',
    '--standalone',
    '--agent',
    'reviewer',
    '--model=openai/gpt-6.1-sol',
    '--format',
    'json',
  ]);
});

// R6: the directory of a resume, on a variant, and an ask again after the rerun.

// Every file under `directory` of the project, with its content.
function filesUnder(base, directory) {
  return readdirSync(join(base, directory), { recursive: true })
    .sort()
    .map((path) => [path, readFileSync(join(base, directory, path), 'utf-8')]);
}

test('a resume runs in a directory of its own, numbering on, and leaves the stopped run be', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME(), { branch: VARIANT_BRANCH });
  const { answer, base, stopped } = context;
  assert.equal(stopped.directory, `.orchestrator/${UNIT}--opus/${STARTED_AT}`);
  const before = filesUnder(base, stopped.directory);
  answer(4, claudePrinted('No block again.'));
  answer(5, claudePrinted(responseOf(DONE)));
  answer(6, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  const resumed = runOf(1, 'opus');
  assert.deepEqual(readdirSync(join(base, '.orchestrator', `${UNIT}--opus`)).sort(), [stopped.name, resumed.name]);
  assert.deepEqual(filesOf(context, resumed), [
    '01-implementer.followed.jsonl',
    '01-implementer.response.md',
    '02-implementer.followed.jsonl',
    '02-implementer.outcome.json',
    '03-reviewer.followed.jsonl',
    '03-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  const state = stateOf(context, resumed);
  assert.equal(state.branch, VARIANT_BRANCH);
  assert.equal(state.resumes, stopped.name);
  assert.deepEqual(filesUnder(base, stopped.directory), before);
});

// R1: the run chosen.

test('a resume resumes the latest run of the unit on the variant of the branch checked out', (testContext) => {
  const context = project(testContext);
  const { base, write, agentriteAt, answer } = context;
  write('one.json', JSON.stringify(ONE_STEP));
  const gpt = `${TRY_BRANCH}--gpt-6-1`;
  let call = 0;
  for (const [minutes, branch] of [
    [-5, VARIANT_BRANCH],
    [0, VARIANT_BRANCH],
    [0, gpt],
    [-5, TRY_BRANCH],
    [0, TRY_BRANCH],
    // Later than every run of a variant, whose resume does not take it.
    [1, TRY_BRANCH],
  ]) {
    call += 1;
    answer(call, claudePrinted(responseOf({ ...DONE, outcome: 'needs-human', questions: ['Which?'] })));
    onBranch(base, branch);
    assert.equal(agentriteAt(minutesLater(minutes), 'orchestrate', '0029', '--definition', 'one.json').status, 3);
  }

  for (const [branch, variant, minutes] of [
    [TRY_BRANCH, null, 1],
    [VARIANT_BRANCH, 'opus', 0],
    [gpt, 'gpt-6-1', 0],
  ]) {
    call += 1;
    answer(call, implemented());
    onBranch(base, branch);

    const result = resume(context, 2);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      firstLine(result.stdout),
      `Resuming the run ${runOf(minutes, variant).directory}/ at step 0, implementer, claude, claude-sonnet-5-5`,
    );
  }
});

test('a resume takes a variant whose runs are only of the form of before the change as one with no run', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME(), { branch: VARIANT_BRANCH });
  const { base, stopped } = context;
  mkdirSync(join(base, '.orchestrator', UNIT));
  renameSync(join(base, stopped.directory), join(base, '.orchestrator', UNIT, `${stopped.name}--opus`));

  const result = resume(context, 1);

  assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
  assert.equal(result.stderr, `agentrite: the unit ${UNIT} has no run on the variant opus\n`);
});

// A directory of changes/ that opens with no number is resolved by its name, and names no unit's number.
test('a resume of a directory that is not named as a unit is, with no run, says that it has none', (testContext) => {
  const { write, agentrite } = project(testContext);
  const directory = 'history-0030-role-instructions';
  write(`changes/${directory}/record.md`, '---\nkind: task\nstatus: approved\n---\n\n# History\n');

  const result = agentrite('orchestrate', directory, '--resume');

  assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
  assert.equal(result.stderr, `agentrite: the unit ${directory} has no run without a variant\n`);
});

test('a run on a variant refuses a link at its own directory of .orchestrator, naming it', (testContext) => {
  const { base, write, agentrite } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  write('.orchestrator/.gitignore', '*\n');
  onBranch(base, VARIANT_BRANCH);
  const path = `.orchestrator/${UNIT}--opus`;
  symlinkSync(temporaryDirectory(testContext, 'agentrite-outside-'), join(base, path));

  const result = agentrite('orchestrate', '0029', '--definition', 'one.json');

  assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
  assert.equal(result.stderr, NOT_MADE(path, 'a symbolic link', 'directory'));
});

// R10

test('a resume with --follow opens its first frame with its opening line, and keeps its files', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const { answer, read, stopped } = context;
  answer(4, claudePrinted(responseOf(DONE)));
  answer(5, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1, '--follow');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(
    result.stdout.startsWith(
      `${OPENING_RULE}\nResuming the run ${stopped.directory}/ at ${IMPLEMENTER_ROUND_1}\n` +
        `${IMPLEMENTER_ROUND_1}: started\n${CLOSING_RULE}\n`,
    ),
    result.stdout,
  );
  const resumed = runOf(1);
  assert.match(read(`${resumed.directory}/heartbeat`), HEARTBEAT_FORM);
  assert.ok(filesOf(context, resumed).includes('01-implementer.followed.jsonl'));
});

// Review finding S1: a run written by unit 0088, before asked, as it leaves its state.json.

function withoutAsked(context, run) {
  const state = stateOf(context, run);
  delete state.at.asked;
  const text = `${JSON.stringify(state, null, 2)}\n`;
  context.write(`${run.directory}/state.json`, text);
  // The run stands for one the command wrote without asked, so its record is of the text written.
  writeRecord(context.state, join(context.base, run.directory), context.read(`${run.directory}/definition.json`), text);
}

test('a run without asked that stopped at an ask again is resumed at the step asked, numbered as it', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const { answer, calls, stopped } = context;
  withoutAsked(context, stopped);
  answer(4, claudePrinted(responseOf(DONE)));
  answer(5, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(firstLine(result.stdout), `Resuming the run ${stopped.directory}/ at ${IMPLEMENTER_ROUND_1}`);
  assert.deepEqual(startedLines(result.stdout), [`${IMPLEMENTER_ROUND_1}: started`, `${REVIEWER_ROUND_1}: started`]);
  assert.deepEqual(calls()[3].options.slice(-2), ['--resume', 'implementer-session']);
  assert.ok(filesOf(context, runOf(1)).includes('01-implementer.outcome.json'));
});

test('a run without asked that stopped at a step that is no ask again is resumed at that step', (testContext) => {
  const context = stoppedRun(testContext, [
    claudePrinted(responseOf(DONE)),
    claudePrinted(responseOf({ ...DONE, questions: ['Which?'] }), 'implementer-session'),
  ]);
  const { answer, stopped } = context;
  withoutAsked(context, stopped);
  answer(3, claudePrinted(responseOf(DONE)));
  answer(4, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(firstLine(result.stdout), `Resuming the run ${stopped.directory}/ at ${IMPLEMENTER_ROUND_1}`);
  assert.deepEqual(startedLines(result.stdout), [`${IMPLEMENTER_ROUND_1}: started`, `${REVIEWER_ROUND_1}: started`]);
});

// R8, R9: the refusals of a resume.

const STOPPED_END = { status: 3, line: 'Step 2 stopped the run: its outcome is needs-human.' };
const REVIEWER_AT = { number: 2, item: 1, round: { at: 1, of: 3 }, index: 1, asked: false };

// Writes the run that started `minutes` after the first, as the orchestrator leaves one that stopped at the review
// of round 1 on the unit's branch, with the keys of `state` replaced, or removed when `undefined`, and with the text
// of a file given in `texts` in the place of the orchestrator's.
function writeRun({ base, state: stateHome, write, read }, minutes, { state = {}, texts = {}, variant = null } = {}) {
  const run = runOf(minutes, variant);
  const full = {
    unit: UNIT,
    definition: 'node_modules/agentrite/orchestrator.json',
    branch: TRY_BRANCH,
    resumes: null,
    at: REVIEWER_AT,
    sessions: [],
    ended: STOPPED_END,
    ...state,
  };
  for (const [key, value] of Object.entries(state)) if (value === undefined) delete full[key];
  const stateText = texts.state ?? `${JSON.stringify(full, null, 2)}\n`;
  const definitionText = texts.definition ?? read('node_modules/agentrite/orchestrator.json');
  write(`${run.directory}/state.json`, stateText);
  write(`${run.directory}/definition.json`, definitionText);
  if (texts.heartbeat !== undefined) write(`${run.directory}/heartbeat`, texts.heartbeat);
  writeRecord(stateHome, join(base, run.directory), definitionText, stateText);
  return run;
}

// Writes the record of the run at `runPath` in the state directory `stateHome`, as the command would have written it
// with the texts given.
function writeRecord(stateHome, runPath, definitionText, stateText) {
  const records = recordDirectory({ XDG_STATE_HOME: stateHome }, '');
  mkdirSync(records, { recursive: true });
  writeFileSync(
    join(records, recordName(runPath)),
    recordText(Buffer.from(definitionText), Buffer.from(stateText)),
  );
}

function resumeRefused(testContext, prepare, args, message, branch = TRY_BRANCH) {
  const context = project(testContext);
  onBranch(context.base, branch);
  prepare(context);
  const orchestrator = () =>
    existsSync(join(context.base, '.orchestrator')) ? snapshot(context.base, '.orchestrator') : null;
  const before = orchestrator();

  const result = resume(context, 1, ...args);

  assert.equal(result.status, 1, `${message}: ${result.stdout}${result.stderr}`);
  assert.equal(result.stdout, '');
  if (message instanceof RegExp) assert.match(result.stderr, message);
  else assert.equal(result.stderr, `agentrite: ${message}\n`);
  assert.equal(context.calls().length, 0);
  assert.deepEqual(orchestrator(), before);
}

const STARTED_RUN = `.orchestrator/${UNIT}/${STARTED_AT}`;
const RESUME_TAKES = 'A resume takes a run that ended with the status 3, which a run does when it stops for the human';
const notStopped = (state, detail) => `the latest run, ${STARTED_RUN}/, is ${state}: ${detail}\n${RESUME_TAKES}`;
const otherBranch = (ran, checked) =>
  `the latest run, ${STARTED_RUN}/, ${ran}, and the branch checked out is ${checked}. ` +
  'A resume runs on the branch of the run it resumes';

test('a resume refuses a unit with no run on the variant, and a latest run that did not stop', (testContext) => {
  for (const [prepare, message, branch] of [
    [() => {}, `the unit ${UNIT} has no run without a variant`],
    [(context) => writeRun(context, 0, { variant: 'opus' }), `the unit ${UNIT} has no run without a variant`],
    [(context) => writeRun(context, 0), `the unit ${UNIT} has no run on the variant opus`, VARIANT_BRANCH],
    [
      (context) => {
        writeRun(context, -5);
        writeRun(context, 0, { state: { ended: null }, texts: { heartbeat: heartbeatText(minutesLater(1)) } });
      },
      notStopped('running', REVIEWER_ROUND_1),
    ],
    [
      (context) =>
        writeRun(context, 0, { state: { ended: null }, texts: { heartbeat: heartbeatText(minutesLater(-3)) } }),
      notStopped('stale', `no sign of life since 2026-10-21T09:57:00Z, at ${REVIEWER_ROUND_1}`),
    ],
    [
      (context) => writeRun(context, 0, { state: { ended: { status: 0, line: 'The run ran every item.' } } }),
      notStopped('ended', 'The run ran every item.'),
    ],
    [
      (context) => writeRun(context, 0, { state: { ended: { status: 1, line: 'It failed.' } } }),
      notStopped('ended', 'It failed.'),
    ],
  ]) {
    resumeRefused(testContext, prepare, [], message, branch);
  }
});

test('a resume refuses a latest run of no branch or another, and files not of the form', (testContext) => {
  const STATE = `${STARTED_RUN}/state.json`;
  const DEFINITION = `${STARTED_RUN}/definition.json`;
  for (const [prepare, message] of [
    [(context) => writeRun(context, 0, { state: { branch: undefined } }), otherBranch('holds no branch', TRY_BRANCH)],
    [(context) => writeRun(context, 0, { state: { branch: null } }), otherBranch('holds no branch', TRY_BRANCH)],
    [
      (context) => writeRun(context, 0, { state: { branch: 'feature-0029-another' } }),
      otherBranch('ran on the branch feature-0029-another', TRY_BRANCH),
    ],
    [(context) => writeRun(context, 0, { texts: { state: '{' } }), new RegExp(`^agentrite: ${STATE} is not JSON: `)],
    [
      (context) => writeRun(context, 0, { state: { extra: 1 } }),
      `${STATE}: extra is no key of state.json. state.json holds unit, definition, rounds, branch, resumes, at, ` +
        'running, steps, warnings, group, sessions and ended',
    ],
    [
      (context) => writeRun(context, 0, { state: { at: null } }),
      `${STATE}: at is null. It must hold the step the run was at, in a run that ended`,
    ],
    [
      (context) => writeRun(context, 0, { texts: { definition: '{' } }),
      new RegExp(`^agentrite: ${DEFINITION} is not JSON: `),
    ],
    [
      (context) => writeRun(context, 0, { texts: { definition: '{}' } }),
      `${DEFINITION}: steps is missing. It must hold a list of one or more items, each a step, a group or a repeat`,
    ],
  ]) {
    resumeRefused(testContext, prepare, [], message);
  }
});

test('a resume refuses a unit not approved or in progress, --definition, and an opted out project', (testContext) => {
  const status = (name) => (context) => {
    writeRun(context, 0);
    context.write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', name));
  };
  for (const [prepare, args, message] of [
    ...['implemented', 'cancelled', 'draft'].map((name) => [
      status(name),
      [],
      `the unit changes/${UNIT}/ is ${name}, and a resume takes a unit that is approved or in progress`,
    ]),
    [
      (context) => writeRun(context, 0),
      ['--definition', 'node_modules/agentrite/orchestrator.json'],
      '--definition is not taken with --resume, since a resume runs the definition of the run it resumes',
    ],
    [
      (context) => {
        writeRun(context, 0);
        context.write('agentrite.json', JSON.stringify({ ...JSON.parse(SETTINGS), orchestrator: false }));
      },
      [],
      OPTED_OUT,
    ],
  ]) {
    resumeRefused(testContext, prepare, args, message);
  }
});

test('--prompt without --resume exits 2 with the usage, and starts nothing', (testContext) => {
  const { base, agentrite, calls } = project(testContext);

  const result = agentrite('orchestrate', '0029', '--prompt', 'Go on.');

  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr.split('\n')[0], '--prompt is taken only with --resume');
  assert.ok(result.stderr.includes(`${USAGE_FORM}\n\n  <unit>`), result.stderr);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')));
});

// Unit 0100, R2, R7, R8: a step of Codex, which is told its role in its prompt and resumes its thread.

test('a step of Codex starts in its role, is followed by its messages, and is asked again in its thread', (context) => {
  const { base, agentrite, answer, calls, write, read } = project(context);
  write('bin/codex', FAKE_HARNESS);
  chmodSync(join(base, 'bin', 'codex'), 0o755);
  write('agentrite.json', SETTINGS.replace('["claude", "opencode"]', '["claude", "opencode", "codex"]'));
  assert.equal(agentrite('refresh').status, 0);
  write('codex.json', JSON.stringify({ steps: [{ role: 'reviewer', harness: 'codex', model: 'gpt-6.1-sol' }] }));
  answer(1, codexPrinted('No block.'));
  answer(2, codexPrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029', '--definition', 'codex.json', '--follow');

  assert.equal(result.status, 0, result.stderr);
  const opening =
    'You act as the reviewer. Read `node_modules/agentrite/roles/reviewer.md` in the project root and follow it: ' +
    'it is the instruction of your role.';
  const [first, again] = calls();
  assert.equal(calls().length, 2);
  assert.equal(first.harness, 'codex');
  assert.deepEqual(first.options, ['exec', '--model=gpt-6.1-sol', '--json']);
  assert.ok(first.prompt.startsWith(`${opening}\n\nThe unit is changes/${UNIT}/.\n\n${REQUEST_LINE}`), first.prompt);
  assert.deepEqual(again.options, ['exec', '--model=gpt-6.1-sol', '--json', 'resume', CODEX_THREAD]);
  assert.equal(again.prompt, `${opening}\n\nThe unit is changes/${UNIT}/.\n\n${askAgainRequest(undefined)}`);
  assert.ok(result.stdout.includes('I read the unit.'), result.stdout);
  assert.ok(result.stdout.includes('No block.'), result.stdout);
  assert.ok(result.stdout.includes('Summary: Reviewed.'), result.stdout);
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(state.sessions, [
    { role: 'reviewer', harness: 'codex', model: 'gpt-6.1-sol', session: CODEX_THREAD },
  ]);
});

// 0112 R2, R6, R15: a step of Codex with an effort gives its harness `-c` and the key.

test('a step of Codex with an effort is given -c and model_reasoning_effort after its model', (context) => {
  const { base, agentrite, answer, calls, write } = project(context);
  write('bin/codex', FAKE_HARNESS);
  chmodSync(join(base, 'bin', 'codex'), 0o755);
  write('agentrite.json', SETTINGS.replace('["claude", "opencode"]', '["claude", "opencode", "codex"]'));
  assert.equal(agentrite('refresh').status, 0);
  const step = { role: 'reviewer', harness: 'codex', model: 'gpt-6.1-sol', effort: 'high' };
  write('codex.json', JSON.stringify({ steps: [step] }));
  answer(1, codexPrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029', '--definition', 'codex.json');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(calls()[0].options, ['exec', '--model=gpt-6.1-sol', '-c', 'model_reasoning_effort=high', '--json']);
  assert.ok(stepLines(result.stdout)[0].startsWith('step 0, reviewer, codex, gpt-6.1-sol, effort high: started'));
});

// Unit 0141: the lines of a stream that arrives in chunks.
test('lineSplitter gives each complete line once and whole, and end returns the rest after the last break', () => {
  const lines = [];
  const splitter = lineSplitter((text) => lines.push(text));

  splitter.add('one li');
  assert.deepEqual(lines, []);
  splitter.add('ne\ntwo\n\nthr');
  assert.deepEqual(lines, ['one line', 'two', '']);
  assert.equal(splitter.end(), 'thr');
  splitter.add('four\n');
  assert.deepEqual(lines, ['one line', 'two', '', 'four']);
  assert.equal(splitter.end(), '');
});

// Unit 0141: a stream that stands for the standard error of a step, relayed with the timers of the test. `taken` says
// whether `write` keeps up and calls back at once, as a standard error that is read does.
function relayed(testContext, { wholeLines = false, taken = true } = {}) {
  testContext.mock.timers.enable({ apis: ['setTimeout'] });
  const stream = Object.assign(new PassThrough(), { unref: testContext.mock.fn() });
  const writes = [];
  const waiting = [];
  const write = (bytes, written) => {
    if (bytes.length > 0) writes.push(bytes.toString('latin1'));
    if (written !== undefined) {
      if (taken) written();
      else waiting.push(written);
    }
    return taken;
  };
  const drained = relayStandardError(stream, write, wholeLines);
  const state = { settled: false };
  const exited = () => drained().then(() => (state.settled = true));
  const turn = () => new Promise((resolve) => setImmediate(resolve));
  return { stream, writes, waiting, exited, state, turn };
}

test('relayStandardError writes the bytes as they arrive, a line break or not', async (testContext) => {
  const { stream, writes, turn } = relayed(testContext);

  stream.write(Buffer.from('progress\r'));
  stream.write(Buffer.from([0xe9]));
  await turn();

  assert.deepEqual(writes, ['progress\r', '\xe9']);
});

test('relayStandardError with whole lines holds a line until it is whole, and writes the rest', async (testContext) => {
  const { stream, writes, turn } = relayed(testContext, { wholeLines: true });

  stream.write('first ');
  await turn();
  assert.deepEqual(writes, []);
  stream.end('half\nrest');
  await turn();

  assert.deepEqual(writes, ['first half\n', 'rest']);
});

test('relayStandardError settles when the stream closes, and then no longer waits the time', async (testContext) => {
  const { stream, exited, state, turn } = relayed(testContext);
  exited();

  stream.end();
  await turn();
  assert.equal(state.settled, true);

  testContext.mock.timers.tick(60_000);
  assert.equal(stream.unref.mock.callCount(), 0);
});

test('relayStandardError settles after the time for a stream held open, and relays it on', async (testContext) => {
  const { stream, writes, exited, state, turn } = relayed(testContext, { wholeLines: true });
  stream.write('unfinished');
  await turn();
  exited();

  await turn();
  assert.equal(state.settled, false);
  testContext.mock.timers.tick(500);
  await turn();
  assert.equal(state.settled, true);
  assert.equal(stream.unref.mock.callCount(), 1);
  stream.write('later\n');
  await turn();

  assert.deepEqual(writes, ['unfinished', 'later\n']);
});

test('relayStandardError settles only once what it wrote has been taken', async (testContext) => {
  const { stream, waiting, exited, state, turn } = relayed(testContext, { taken: false });
  exited();

  stream.end('last');
  await turn();
  assert.equal(state.settled, false);
  for (const written of waiting) written();
  await turn();

  assert.equal(state.settled, true);
});

test('relayStandardError reads no more until what it wrote has been taken', async (testContext) => {
  const { stream, writes, waiting, turn } = relayed(testContext, { taken: false });

  stream.write('one');
  await turn();
  stream.write('two');
  await turn();
  assert.deepEqual(writes, ['one']);
  assert.equal(stream.isPaused(), true);
  waiting.shift()();
  await turn();

  assert.deepEqual(writes, ['one', 'two']);
});

test('relayStandardError does not give up on a stream it holds back', async (testContext) => {
  const { stream, waiting, exited, state, turn } = relayed(testContext, { taken: false });
  stream.write('one');
  await turn();
  exited();

  testContext.mock.timers.tick(500);
  testContext.mock.timers.tick(500);
  await turn();
  assert.equal(stream.unref.mock.callCount(), 0);
  waiting.shift()();
  testContext.mock.timers.tick(500);
  testContext.mock.timers.tick(500);
  for (const written of waiting) written();
  await turn();

  assert.equal(stream.unref.mock.callCount(), 1);
  assert.equal(state.settled, true);
});

// Unit 0129: a step of Junie, which is given its role by `--agent` and resumes its session by id.

function junieProject(context) {
  const made = project(context);
  made.write('bin/junie', FAKE_HARNESS);
  chmodSync(join(made.base, 'bin', 'junie'), 0o755);
  made.write('agentrite.json', SETTINGS.replace('["claude", "opencode"]', '["claude", "opencode", "junie"]'));
  assert.equal(made.agentrite('refresh').status, 0);
  made.write('junie.json', JSON.stringify({ steps: [{ role: 'reviewer', harness: 'junie', model: 'some-model' }] }));
  return made;
}

// Unit 0141, R1, R3 and R5: the fake stands for Junie, which keeps its lines off standard output when its standard
// error is the orchestrator's terminal.
test('a step of Junie is read when the standard error of the command is not handed to the harness', (context) => {
  const { base, agentriteErrorToFile, answer, complains, printsOnOwnError, calls, read } = junieProject(context);
  answer(1, juniePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));
  printsOnOwnError(1);
  complains(1, 'junie complains\n');

  const result = agentriteErrorToFile('orchestrate', '0029', '--definition', 'junie.json', '--follow');

  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(calls().length, 1);
  assert.ok(result.stdout.includes('I read the unit.'), result.stdout);
  assert.ok(result.stdout.includes('Summary: Reviewed.'), result.stdout);
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(state.sessions, [
    { role: 'reviewer', harness: 'junie', model: 'some-model', session: JUNIE_SESSION },
  ]);
  assert.ok(result.stderr.includes('junie complains\n'), result.stderr);
});

test('a step of Junie starts in its role, is followed by its steps, and is asked again in its session', (context) => {
  const { base, agentrite, answer, calls, read } = junieProject(context);
  answer(1, juniePrinted('No block.'));
  answer(2, juniePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029', '--definition', 'junie.json', '--follow');

  assert.equal(result.status, 0, result.stderr);
  const [first, again] = calls();
  assert.equal(calls().length, 2);
  assert.equal(first.harness, 'junie');
  assert.deepEqual(first.options.slice(0, 4), [
    '--share-anonymous-statistics=false',
    '--agent',
    'reviewer',
    '--model=some-model',
  ]);
  assert.ok(first.options.includes('--output-format'), first.options.join(' '));
  assert.ok(!first.options.includes('--resume'));
  assert.ok(again.options.includes('--resume'), again.options.join(' '));
  assert.equal(again.options[again.options.indexOf('--session-id') + 1], JUNIE_SESSION);
  assert.ok(result.stdout.includes('I read the unit.'), result.stdout);
  assert.ok(result.stdout.includes('Summary: Reviewed.'), result.stdout);
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(state.sessions, [
    { role: 'reviewer', harness: 'junie', model: 'some-model', session: JUNIE_SESSION },
  ]);
});

// Unit 0158, R1, R2: a step that continues the session reads the tasks of the session from the home of Junie, and its
// followed file holds the events of its own task alone, each at the instant Junie gave.
test('the followed file of a step of Junie holds its own task alone, at the instants of Junie', (context) => {
  const { base, home, agentrite, answer, read } = junieProject(context);
  mkdirSync(join(home, '.junie', 'sessions', JUNIE_SESSION), { recursive: true });
  writeFileSync(join(home, '.junie', 'sessions', JUNIE_SESSION, 'tasks.json'), '[{"id":"task-1"}]');
  // The followed file writes each instant as a UTC time to the second.
  const at = (second) => Date.UTC(2026, 11, 11, 12, 0, second);
  const printed = (events) => `${events.map((event) => JSON.stringify(event)).join('\n')}\n`;
  const session = (timestamp) => ({ type: 'session', sessionId: JUNIE_SESSION, timestamp });
  const reading = { type: 'step', name: 'Read', output: 'I read the unit.' };
  const taskEnd = { type: 'step', name: 'TASK RESULT' };
  answer(
    1,
    printed([
      session(at(10)),
      { ...reading, timestamp: at(11) },
      { ...taskEnd, timestamp: at(12) },
      { type: 'result', result: 'No block.', timestamp: at(13) },
    ]),
  );
  answer(
    2,
    printed([
      session(at(50)),
      { ...reading, timestamp: at(51) },
      { ...taskEnd, timestamp: at(52) },
      { type: 'step', name: 'Check', output: 'I checked the outcome.', timestamp: at(61) },
      { ...taskEnd, timestamp: at(62) },
      { type: 'result', result: responseOf({ ...DONE, summary: 'Reviewed.' }), timestamp: at(63) },
    ]),
  );

  const result = agentrite('orchestrate', '0029', '--definition', 'junie.json', '--follow');

  assert.equal(result.status, 0, result.stderr);
  const files = readdirSync(runDirectoryOf(base).path).filter((name) => name.endsWith('.followed.jsonl'));
  const followedEvents = (name) =>
    read(`${runDirectoryOf(base).name}/${name}`)
      .split('\n')
      .filter((line) => line !== '')
      .map((line) => JSON.parse(line));
  assert.equal(files.length, 2, files.join(' '));
  const [first, again] = files.sort().map(followedEvents);
  const reads = (events) => events.filter((event) => event.tool === 'Read' || event.text === 'I read the unit.');
  const iso = (second) => new Date(at(second)).toISOString().replace('.000Z', 'Z');
  assert.deepEqual(
    reads(first).map((event) => event.time),
    [iso(11), iso(11)],
  );
  assert.deepEqual(reads(again), []);
  assert.deepEqual(
    again.filter((event) => event.tool === 'Check' || event.text === 'I checked the outcome.').map(({ time }) => time),
    [iso(61), iso(61)],
  );
  assert.equal(result.stdout.split('I read the unit.').length - 1, 1, result.stdout);
});

test('a step of Junie that exits 0 with an error line fails with the message Junie gave', (context) => {
  const { agentrite, answer } = junieProject(context);
  answer(1, juniePrinted('', ['Not logged in.']));

  const result = agentrite('orchestrate', '0029', '--definition', 'junie.json');

  assert.notEqual(result.status, 0);
  assert.ok(`${result.stdout}${result.stderr}`.includes('Not logged in.'), result.stdout + result.stderr);
});

// Unit 0130: a step of Antigravity CLI, which starts in its role by the opening words, resumes its conversation by id
// and is read from the stream of its `--output-format stream-json`.

const AGY_NOT_LOGGED_IN = `${JSON.stringify({
  event: 'result',
  result: { status: 'ERROR', response: '', error: 'authentication failed or timed out' },
})}\n`;

function agyProject(context) {
  const made = project(context);
  made.write('bin/agy', FAKE_HARNESS);
  chmodSync(join(made.base, 'bin', 'agy'), 0o755);
  made.write('agentrite.json', SETTINGS.replace('["claude", "opencode"]', '["claude", "opencode", "agy"]'));
  assert.equal(made.agentrite('refresh').status, 0);
  made.write('agy.json', JSON.stringify({ steps: [{ role: 'reviewer', harness: 'agy', model: 'gemini-4-hydrogen' }] }));
  return made;
}

const AGY_OPENING =
  'You act as the reviewer. Read `node_modules/agentrite/roles/reviewer.md` in the project root and follow it: ' +
  'it is the instruction of your role.';

test('a step of agy starts in its role, shows its tools, and is asked again in its conversation', (context) => {
  const { base, agentrite, answer, calls, read } = agyProject(context);
  answer(1, agyPrinted('No block.'));
  answer(2, agyPrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029', '--definition', 'agy.json', '--follow');

  assert.equal(result.status, 0, result.stderr);
  const [first, again] = calls();
  assert.equal(calls().length, 2);
  assert.equal(first.harness, 'agy');
  // The prompt is the last argument, joined to --print, and the fake harness records it a line to an argument.
  assert.deepEqual(first.options.slice(0, 3), ['--model=gemini-4-hydrogen', '--output-format', 'stream-json']);
  assert.ok(first.options.slice(3).join('\n').startsWith(`--print=${AGY_OPENING}\n\nThe unit is changes/${UNIT}/.`));
  assert.deepEqual(again.options.slice(0, 5), [
    '--model=gemini-4-hydrogen',
    '--output-format',
    'stream-json',
    '--conversation',
    AGY_CONVERSATION,
  ]);
  assert.ok(again.options.slice(5).join('\n').startsWith(`--print=${AGY_OPENING}`));
  assert.ok(result.stdout.includes('read_file'), result.stdout);
  assert.ok(result.stdout.includes('No block.'), result.stdout);
  assert.ok(result.stdout.includes('Summary: Reviewed.'), result.stdout);
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(state.sessions, [
    { role: 'reviewer', harness: 'agy', model: 'gemini-4-hydrogen', session: AGY_CONVERSATION },
  ]);
});

test('a resumed step of agy that prints no init line keeps the conversation it resumed', (context) => {
  const { base, agentrite, answer, calls, read } = agyProject(context);
  answer(1, agyPrinted('No block.'));
  answer(2, agyPrinted(responseOf({ ...DONE, summary: 'Reviewed.' }), { init: false }));

  const result = agentrite('orchestrate', '0029', '--definition', 'agy.json');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 2);
  assert.equal(calls()[1].options[4], AGY_CONVERSATION);
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.equal(state.sessions[0].session, AGY_CONVERSATION);
});

test('a step of agy that is not logged in fails with the message that says how to log in', (context) => {
  const { agentrite, answer } = agyProject(context);
  answer(1, AGY_NOT_LOGGED_IN);

  const result = agentrite('orchestrate', '0029', '--definition', 'agy.json');

  assert.notEqual(result.status, 0);
  assert.ok(
    `${result.stdout}${result.stderr}`.includes('Antigravity CLI is not logged in. Log it in from a session of agy'),
    result.stdout + result.stderr,
  );
});

test('a step of agy that exits 2 with nothing on standard output is judged by its exit status', (context) => {
  const { agentrite, answer } = agyProject(context);
  answer(1, '', 2);

  const result = agentrite('orchestrate', '0029', '--definition', 'agy.json');

  assert.notEqual(result.status, 0);
  assert.ok(`${result.stdout}${result.stderr}`.includes('the harness exited with 2'), result.stdout + result.stderr);
});

// Unit 0103, R3, R4, R7, R16: what `agentrite orchestrate` writes under `.orchestrator`, and where.

// What stands at each path under `relative` of `base`, by `lstat`: a link by its target, a file by its text, and a
// directory by null and then what it holds.
function entriesOf(base, relative) {
  const path = join(base, relative);
  if (!existsSync(path) && !isLink(path)) return [];
  const stats = lstatSync(path);
  if (stats.isSymbolicLink()) return [[relative, `-> ${readlinkSync(path)}`]];
  if (!stats.isDirectory()) return [[relative, readFileSync(path, 'utf-8')]];
  return [[relative, null], ...readdirSync(path).flatMap((name) => entriesOf(base, join(relative, name)))];
}

function isLink(path) {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
}

const NOT_MADE = (path, found, kind) =>
  `agentrite: ${path} is ${found}, which is not what the command makes there: a ${kind}. ` +
  'Remove it, and run the command again\n';

test('a run and a resume refuse an entry under .orchestrator that the command does not make, writing nothing', (t) => {
  const unitPath = `.orchestrator/${UNIT}`;
  const cases = [
    [
      ({ base }, outside) => symlinkSync(outside, join(base, '.orchestrator')),
      NOT_MADE('.orchestrator', 'a symbolic link', 'directory'),
    ],
    [
      ({ base, write }, outside) => {
        write('.orchestrator/kept', 'x');
        writeFileSync(join(outside, 'ignore'), '!*\n');
        symlinkSync(join(outside, 'ignore'), join(base, '.orchestrator', '.gitignore'));
      },
      NOT_MADE('.orchestrator/.gitignore', 'a symbolic link', 'file'),
    ],
    [
      ({ base, write }, outside) => {
        write('.orchestrator/.gitignore', '*\n');
        symlinkSync(outside, join(base, unitPath));
      },
      NOT_MADE(unitPath, 'a symbolic link', 'directory'),
    ],
    [({ write }) => write('.orchestrator', 'x'), NOT_MADE('.orchestrator', 'a file', 'directory')],
    [({ write }) => write(unitPath, 'x'), NOT_MADE(unitPath, 'a file', 'directory')],
    [
      ({ write }) => write('.orchestrator/.gitignore/held', 'x'),
      NOT_MADE('.orchestrator/.gitignore', 'a directory', 'file'),
    ],
  ];
  for (const [index, [prepare, message]] of cases.entries()) {
    for (const args of [['--definition', 'one.json'], ['--resume']]) {
      const context = project(t);
      const outside = temporaryDirectory(t, 'agentrite-outside-');
      writeFileSync(join(outside, 'held'), 'kept');
      context.write('one.json', JSON.stringify(ONE_STEP));
      context.answer(1, claudePrinted(responseOf(DONE)));
      prepare(context, outside);
      const before = [entriesOf(context.base, '.orchestrator'), entriesOf(outside, '')];

      const result = context.agentrite('orchestrate', '0029', ...args);

      const label = `case ${index} ${args[0]}`;
      assert.equal(result.status, 1, `${label}: ${result.stdout}${result.stderr}`);
      assert.equal(result.stderr, message, label);
      assert.equal(result.stdout, '', label);
      assert.equal(context.calls().length, 0, label);
      assert.deepEqual([entriesOf(context.base, '.orchestrator'), entriesOf(outside, '')], before, label);
    }
  }
});

test('a .orchestrator/.gitignore of * alone is not written, and one holding anything else is', (testContext) => {
  const { base, write, agentriteAt, answer } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  write('.orchestrator/.gitignore', '*\n');
  const ignore = join(base, '.orchestrator', '.gitignore');
  utimesSync(ignore, new Date(Date.UTC(2020, 0, 1)), new Date(Date.UTC(2020, 0, 1)));
  const { ino, mtimeMs } = statSync(ignore);
  // Each run at a minute of its own, so that no two make the same directory.
  const runAt = (minutes) => agentriteAt(minutesLater(minutes), 'orchestrate', '0029', '--definition', 'one.json');
  answer(1, claudePrinted(responseOf(DONE)));

  assert.equal(runAt(0).status, 0);
  assert.deepEqual([statSync(ignore).ino, statSync(ignore).mtimeMs], [ino, mtimeMs]);

  for (const [index, held] of ['*', '*\n!x\n'].entries()) {
    write('.orchestrator/.gitignore', held);
    answer(index + 2, claudePrinted(responseOf(DONE)));
    const result = runAt(index + 1);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(ignore, 'utf-8'), '*\n', JSON.stringify(held));
  }
});

const TWO_STEPS = {
  steps: [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' },
    { role: 'reviewer', harness: 'claude', model: 'claude-sonnet-5-5' },
  ],
};

test('a run whose directory is replaced by a link while a step runs ends the step and exits 1', async (t) => {
  const { base, write, started, answer, waits, before, pidOf, calls } = project(t);
  const outside = temporaryDirectory(t, 'agentrite-outside-');
  write('two.json', JSON.stringify(TWO_STEPS));
  before(
    1,
    `for run in .orchestrator/*/*; do "${MV}" "$run" "$FAKE_DIR/away"; "${LN}" -s '${outside}' "$run"; done\n`,
  );
  answer(1, claudePrinted(responseOf(DONE)));
  waits(1, 30);
  answer(2, claudePrinted(responseOf(DONE)));
  const { ended } = started('orchestrate', '0029', '--definition', 'two.json');
  const harness = await pidOf(1);

  const result = await ended;

  assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
  const [name] = readdirSync(join(base, '.orchestrator', UNIT));
  const meant = join(base, '.orchestrator', UNIT, name);
  assert.equal(
    result.stderr,
    `agentrite: found ${outside} where the run's directory, ${meant}, should be. ` +
      'The run is stopped, and writes nothing more\n',
  );
  assert.ok(await gone(harness), `the harness ${harness} is left`);
  assert.equal(calls().length, 1);
  assert.deepEqual(readdirSync(outside), []);
});

// S1 of the review of unit 0103: the step is ended within the grace, also when what it runs ignores SIGTERM.
for (const [what, prepare, pidFile] of [
  ['whose harness ignores SIGTERM', ({ waits }) => waits(1, 60, true), 'pid-1'],
  [
    'whose harness left a process that ignores SIGTERM and holds its output',
    ({ lingers }) => lingers(1, 60, true),
    'linger-pid-1',
  ],
]) {
  test(`a run whose directory is replaced by a link while a step ${what} runs ends it and exits 1`, async (t) => {
    const context = project(t);
    const { base, write, started, answer, before, calls } = context;
    const outside = temporaryDirectory(t, 'agentrite-outside-');
    write('two.json', JSON.stringify(TWO_STEPS));
    before(
      1,
      `for run in .orchestrator/*/*; do "${MV}" "$run" "$FAKE_DIR/away"; "${LN}" -s '${outside}' "$run"; done\n`,
    );
    answer(1, claudePrinted(responseOf(DONE)));
    prepare(context);
    const began = Date.now();
    const { ended } = started('orchestrate', '0029', '--definition', 'two.json');

    const result = await ended;

    assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
    assert.ok(Date.now() - began < 30_000, `the run took ${Date.now() - began} ms`);
    assert.match(result.stderr, /where the run's directory, .*, should be\. The run is stopped/);
    const left = Number(readFileSync(join(base, 'fakes', pidFile), 'utf-8'));
    assert.ok(await gone(left), `the process ${left} is left`);
    assert.equal(calls().length, 1);
    assert.deepEqual(readdirSync(outside), []);
  });
}


// Unit 0103, R8, R9, R10, R16: the record of each run, outside `.orchestrator`, and what a resume takes by it.

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const recordOf = (context, runPath) =>
  JSON.parse(
    readFileSync(
      join(context.state, 'agentrite', '.orchestrator-runs', `${sha256(realpathSync(runPath))}.json`),
      'utf-8',
    ),
  );

test('a run and a resume each write the record of their run, with the digests of its two files', (testContext) => {
  const context = stoppedRun(testContext, [
    claudePrinted(responseOf(DONE)),
    claudePrinted(responseOf({ ...DONE, questions: ['Which?'] }), 'implementer-session'),
  ]);
  const { answer, base, stopped } = context;
  const digests = (run) => ({
    definition: sha256(readFileSync(join(base, run.directory, 'definition.json'))),
    state: sha256(readFileSync(join(base, run.directory, 'state.json'))),
  });

  assert.deepEqual(readdirSync(join(context.state, 'agentrite', '.orchestrator-runs')).length, 1);
  assert.deepEqual(recordOf(context, join(base, stopped.directory)), digests(stopped));

  answer(3, claudePrinted(responseOf(DONE)));
  answer(4, opencodePrinted(responseOf(DONE)));
  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(recordOf(context, join(base, runOf(1).directory)), digests(runOf(1)));
  assert.deepEqual(recordOf(context, join(base, stopped.directory)), digests(stopped));
});

const unvouched = (clause) =>
  `the latest run, ${STARTED_RUN}/, ${clause}. A resume takes a run made where it is resumed whose files are as that ` +
  'run left them. npx agentrite orchestrate 0029 starts a new run';

test('a resume refuses a run with no record, and one whose definition.json or state.json changed since', (t) => {
  const records = (context) => join(context.state, 'agentrite', '.orchestrator-runs');
  for (const [prepare, message] of [
    [
      (context) => {
        writeRun(context, 0);
        rmSync(records(context), { recursive: true });
      },
      unvouched('has no record where it is resumed'),
    ],
    [
      (context) => {
        const run = writeRun(context, 0);
        context.write(`${run.directory}/definition.json`, `${context.read(`${run.directory}/definition.json`)} `);
      },
      unvouched('has a definition.json that is not as the run left it'),
    ],
    [
      (context) => {
        const run = writeRun(context, 0);
        context.write(`${run.directory}/state.json`, context.read(`${run.directory}/state.json`).replace('3', '3 '));
      },
      unvouched('has a state.json that is not as the run left it'),
    ],
    [
      (context) => {
        writeRun(context, 0);
        const [name] = readdirSync(records(context));
        writeFileSync(join(records(context), name), '{}\n');
      },
      unvouched('has a record that is not of the form the command writes'),
    ],
    [
      (context) => {
        const run = writeRun(context, 0);
        const outside = temporaryDirectory(t, 'agentrite-outside-');
        const state = join(context.base, run.directory, 'state.json');
        writeFileSync(join(outside, 'state.json'), readFileSync(state));
        rmSync(state);
        symlinkSync(join(outside, 'state.json'), state);
      },
      new RegExp(`^agentrite: ${STARTED_RUN}/state.json cannot be read: ELOOP`),
    ],
  ]) {
    resumeRefused(t, prepare, [], message);
  }
});

test('a resume refuses a definition that names a role the project does not have, as a run refuses it', (t) => {
  const definition = `${JSON.stringify({ steps: [{ role: 'tester', harness: 'claude', model: 'm' }] }, null, 2)}\n`;
  const ran = project(t);
  ran.write('tester.json', definition);
  const refused = ran.agentrite('orchestrate', '0029', '--definition', 'tester.json');
  assert.equal(refused.status, 1, refused.stderr);
  assert.match(refused.stderr, /^agentrite: tester\.json: /);
  const at = { number: 0, item: 0, round: null, index: null, asked: false };

  resumeRefused(
    t,
    (context) => writeRun(context, 0, { state: { at }, texts: { definition } }),
    [],
    refused.stderr.replace('agentrite: tester.json', `${STARTED_RUN}/definition.json`).slice(0, -1),
  );
});

// Unit 0103, R11, R16: the form of a session passed to a harness.

test('isSession takes the ids of the three harnesses, and none empty, opening with - or _, or too long', () => {
  for (const session of [
    '5faf91c6-bb1c-420a-9a99-a3ddf7e6741b',
    'ses_fe651eea9ffetznsUtnsTg1uyn',
    '01a1bb93-215e-74f0-b069-911b68314f9a',
    'a'.repeat(128),
  ]) {
    assert.ok(isSession(session), session);
  }
  for (const session of ['', '-x', '--resume', '_x', 'a'.repeat(129), 'a b', 'a/b', 'a\n', 'a\nb', 'é']) {
    assert.ok(!isSession(session), JSON.stringify(session));
  }
});

test('a resume refuses a state.json that holds a session not of the form, naming its role and harness', (t) => {
  const sessions = [
    { role: 'planner', harness: 'claude', session: 'planner-session' },
    { role: 'reviewer', harness: 'opencode', session: '--dangerously-skip-permissions' },
  ];

  resumeRefused(
    t,
    (context) => writeRun(context, 0, { state: { sessions } }),
    [],
    `${STARTED_RUN}/state.json holds a session of the role reviewer on the harness opencode that is not of the form ` +
      'of a session: a letter or a digit, followed by up to 127 letters, digits, - and _. ' +
      'npx agentrite orchestrate 0029 starts a new run',
  );
});

test('a session a step gives that is not of the form is not kept, and the next step starts one of its own', (t) => {
  const { base, write, read, agentrite, answer, calls } = project(t);
  const twice = { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' };
  write('twice.json', JSON.stringify({ steps: [twice, twice] }));
  answer(1, claudePrinted(responseOf(DONE), '-bad'));
  answer(2, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'twice.json');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(
    result.stderr.includes(
      'agentrite: the harness claude gave step 0 a session that is not of the form of a session, a letter or a ' +
        'digit, followed by up to 127 letters, digits, - and _. It is not kept, and the next step of the role ' +
        'implementer on claude and the model claude-sonnet-5-5 starts a session of its own\n',
    ),
    result.stderr,
  );
  const [first, second] = calls();
  assert.equal(first.options[7], '--session-id');
  assert.equal(second.options[7], '--session-id');
  assert.ok(!second.options.includes('--resume'), second.options.join(' '));
  assert.notEqual(second.options[8], first.options[8]);
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(state.sessions, [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: second.options[8] },
  ]);
});

test('a session not of the form puts aside the one an earlier step of its role and harness gave', (t) => {
  const { base, read, write, agentrite, answer, calls } = project(t);
  const thrice = { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' };
  write('thrice.json', JSON.stringify({ steps: [thrice, thrice, thrice] }));
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(responseOf(DONE), '-bad'));
  answer(3, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'thrice.json');

  assert.equal(result.status, 0, result.stderr);
  const [first, second, third] = calls();
  assert.deepEqual(second.options.slice(7, 9), ['--resume', first.options[8]]);
  assert.equal(third.options[7], '--session-id');
  assert.ok(![first.options[8], second.options[8]].includes(third.options[8]), third.options.join(' '));
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(state.sessions, [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: third.options[8] },
  ]);
});

test('orchestrate forgets the session of a role and harness when a step gives null for it', async () => {
  const step = { role: 'implementer', harness: 'claude', model: 'm' };
  const definition = parseDefinition(JSON.stringify({ steps: [step, step, step] }), { path: 'd.json' });
  const given = ['first', null, undefined];
  const planned = [];
  await orchestrate(definition, {
    started: () => {},
    run: async (entry) => {
      planned.push(entry.session);
      const ended = { status: 0, signal: null, milliseconds: 1, timedOut: false, refused: [], errors: [] };
      return { ...done(), ...ended, session: given.shift() };
    },
    ended: () => {},
  });

  assert.deepEqual(planned, [undefined, 'first', undefined]);
});

// Unit 0110, R3, R5, R6, R8, R10: a step whose harness ended it with an error, by the command.

const CLAUDE_ERROR_TEXT =
  'API Error: 500 stub: Internal server error. This is a server-side issue, usually temporary — try again in a ' +
  'moment. If it persists, check your inference gateway (127.0.0.1:18500).';
const CLAUDE_FAILED = [
  { type: 'system', subtype: 'init', session_id: 'a3e1b8e1-1542-4c0f-bf7c-d0ab4dae15cd' },
  { type: 'system', subtype: 'api_retry', attempt: 1, max_retries: 10, error_status: 500 },
  { type: 'result', subtype: 'success', is_error: true, api_error_status: 500, result: CLAUDE_ERROR_TEXT },
]
  .map((event) => `${JSON.stringify(event)}\n`)
  .join('');
const OPENCODE_FAILED = [
  { type: 'error', error: { type: 'provider.no-route', message: 'stub: Internal server error' } },
  { type: 'error', error: { type: 'provider.rate-limit', message: 'stub: usage limit reached' } },
]
  .map((event) => `${JSON.stringify(event)}\n`)
  .join('');
const PLANNED = claudePrinted(responseOf({ ...DONE, summary: 'Planned.' }));

test('a step whose harness exits 1 with an error stops the run, keeps the error and the resume', (testContext) => {
  const { base, read, agentrite, answer } = project(testContext);
  answer(1, PLANNED);
  answer(2, CLAUDE_FAILED, 1);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  const run = runDirectoryOf(base);
  assert.equal(read(`${run.name}/01-implementer.error.txt`), `${CLAUDE_ERROR_TEXT}\n`);
  const report = result.stdout.split('\n');
  const at = report.indexOf('Step 1 stopped the run: its harness exited with 1.');
  assert.notEqual(at, -1, result.stdout);
  assert.equal(report[at + 1], 'The harness reported this error:');
  assert.equal(report[at + 2], `  ${CLAUDE_ERROR_TEXT}`);
  assert.equal(
    report[at + 3],
    'Once the cause of the failure has been dealt with or has passed, resume the run: ' +
      `npx agentrite orchestrate ${UNIT} --resume`,
  );
  assert.deepEqual(JSON.parse(read(`${run.name}/state.json`)).ended, {
    status: 3,
    line: 'Step 1 stopped the run: its harness exited with 1.',
    error: Array.from(CLAUDE_ERROR_TEXT).slice(0, 100).join(''),
    ranOut: false,
  });
});

test('a step whose harness exits 0 with two errors stops the run, and the file holds both in order', (testContext) => {
  const { base, read, agentrite, answer } = project(testContext);
  answer(1, PLANNED);
  answer(2, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  answer(3, OPENCODE_FAILED);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.ok(result.stdout.includes('\nStep 2 stopped the run: its harness reported an error.\n'), result.stdout);
  assert.ok(result.stdout.includes(`${REVIEWER_ROUND_1}: the harness reported an error after `), result.stdout);
  const run = runDirectoryOf(base);
  assert.equal(read(`${run.name}/02-reviewer.error.txt`), 'stub: Internal server error\nstub: usage limit reached\n');
  assert.equal(JSON.parse(read(`${run.name}/state.json`)).ended.error, 'stub: Internal server error');
});

test('a step whose harness prints no error has no error file, says so, and holds null', (testContext) => {
  const failed = project(testContext);
  failed.answer(1, PLANNED);
  failed.answer(2, '', 1);
  const result = failed.agentrite('orchestrate', '0029');
  assert.equal(result.status, 3, result.stderr);
  const run = runDirectoryOf(failed.base);
  assert.ok(!readdirSync(join(failed.base, run.name)).some((name) => name.endsWith('.error.txt')));
  assert.ok(result.stdout.includes('\nThe harness reported no error on its standard output.'), result.stdout);
  assert.equal(JSON.parse(failed.read(`${run.name}/state.json`)).ended.error, null);
});

test('a resume of a run that a failure of its harness stopped reruns the step, numbered as it', (testContext) => {
  const context = stoppedRun(testContext, [PLANNED, [CLAUDE_FAILED, 1]]);
  context.answer(3, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  context.answer(4, opencodePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = resume(context, 1);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(startedLines(result.stdout), [`${IMPLEMENTER_ROUND_1}: started`, `${REVIEWER_ROUND_1}: started`]);
  assert.equal(stateOf(context, runOf(1)).ended.error, null);
});

// 0140: the status of a run, reported to its terminal by OSC 7501, and no control character of an agent printed.

test('the state of an end is done, error for a stop outside the step judgement, and blocked otherwise', async () => {
  const stopsAtReview = { steps: [{ ...ONE_STEP.steps[0], stopWhen: 'blocking-findings' }] };
  const limited = { steps: [{ ...ONE_STEP.steps[0], timeoutMinutes: 30 }] };
  const twice = `${responseOf(DONE)}${responseOf(DONE)}`;
  const decline = { finding: 'S1', reason: 'No.' };
  for (const [by, result, state, definition = ONE_STEP] of [
    ['timeout', TIMED_OUT, 'error', limited],
    ['harness', { status: 1 }, 'error'],
    ['none', { response: 'No block.' }, 'error'],
    ['several', { response: twice }, 'error'],
    ['malformed', { response: responseOf({ outcome: 'done' }) }, 'error'],
    ['needs-human', done({ outcome: 'needs-human' }), 'blocked'],
    ['failed', done({ outcome: 'failed' }), 'blocked'],
    ['questions', done({ questions: ['Which?'] }), 'blocked'],
    ['declines', done({ declines: [decline] }), 'blocked'],
    ['stopWhen', blocked(), 'blocked', stopsAtReview],
  ]) {
    const { end } = await runWith(definition, [result]);

    assert.equal(end.by, by);
    assert.equal(endState(end), state, by);
  }
  const complete = await runWith(ONE_STEP, [done()]);
  assert.equal(endState(complete.end), 'done');
  const ranOut = await runWith(DEFAULT, [done(), done(), blocked(), done(), blocked(), done(), blocked()]);
  assert.equal(ranOut.end.kind, 'ran-out');
  assert.equal(endState(ranOut.end), 'blocked');
});

test('the message of a step that starts is the line before it without ": started"', () => {
  const effort = { ...reviewer, step: { ...reviewer.step, effort: 'high' } };
  const asked = { ...effort, asked: true };
  const head = 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high';

  assert.equal(startedMessage(effort), head);
  assert.equal(startedMessage(asked), `${head}, asked again for its outcome`);
  for (const planned of [effort, asked]) assert.equal(stepLine(planned), `${startedMessage(planned)}: started`);
});

test('the title of a report is the unit directory, followed by -- and the variant of a run with one', () => {
  assert.equal(ownDirectoryName('0081-export', 'opus'), '0081-export--opus');
  assert.equal(ownDirectoryName('0081-export', null), '0081-export');
});

test('the title of the terminal is the title of a report, followed by · and the role of the step', () => {
  assert.equal(terminalTitle(ownDirectoryName('0081-export', 'opus'), 'reviewer'), '0081-export--opus · reviewer');
  assert.equal(terminalTitle(ownDirectoryName('0081-export', null), 'planner'), '0081-export · planner');
});

test('a followed message and call are printed with their control characters written out, and kept in the file', () => {
  const message = { kind: 'text', time: undefined, text: 'Red \x1b[31m and \x07\n' };
  const made = call({ tool: 'Ba\x1bsh', description: 'Do\x1b it' }, undefined);

  assert.equal(followedText(message, '14:03:31'), '14:03:31 Red \\x1b[31m and \\x07');
  assert.equal(followedText(made, '14:03:31'), dim('14:03:31 → Ba\\x1bsh Do\\x1b it'));
  assert.equal(JSON.parse(followedLine(message, 'now')).text, message.text);
  assert.deepEqual(JSON.parse(followedLine(made, 'now')), {
    time: 'now',
    kind: 'call',
    tool: 'Ba\x1bsh',
    label: 'Do\x1b it',
  });
});

const UNSEEN = /[\x00-\x09\x0b-\x1f\x7f-\x9f]/;

test('the report writes out the control characters of every part of an outcome', async () => {
  const bad = (word) => `${word}\x1b\u009b`;
  const written = (word) => `${word}\\x1b\\x9b`;
  const outcome = done({
    outcome: 'needs-human',
    summary: bad('summary'),
    findings: [{ id: bad('id'), blocking: false, summary: bad('finding') }],
    questions: [bad('question')],
    declines: [{ finding: bad('declined'), reason: bad('reason') }],
    afterwards: [bad('after')],
  });
  const run = await runWith(ONE_STEP, [outcome]);

  const report = endReport(run.ran, run.end, [run.ran[0]], WHERE);

  for (const line of [
    `Summary: ${written('summary')}`,
    `  ${written('id')}: ${written('finding')}`,
    `  - ${written('question')}`,
    `  ${written('declined')}: ${written('reason')}`,
    `    - ${written('after')}`,
  ]) {
    assert.ok(report.split('\n').includes(line), `${line}\n${report}`);
  }
  assert.doesNotMatch(report, UNSEEN);
});

test('the report writes out the control characters of a harness error and of the refused calls', async () => {
  const refused = [call({ tool: 'Wr\x1bite', path: '/a\x1bb' }, undefined)];
  const lines = await reportOf([done(), { status: 1, errors: ['Bad\x1b and\rmore'], refused }]);

  assert.ok(lines.includes('  Bad\\x1b and\\x0dmore'), lines.join('\n'));
  assert.ok(lines.includes('  Wr\\x1bite /a\\x1bb'), lines.join('\n'));
  assert.doesNotMatch(lines.join('\n'), UNSEEN);
});

test('the report writes out the fault of an outcome, which the line state.json holds keeps', async () => {
  const run = await runWith(ONE_STEP, [{ response: responseOf({ ...DONE, 'key\u009b': 1 }) }]);

  const report = endReport(run.ran, run.end, run.unfixed, WHERE);

  assert.ok(report.includes('key\\x9b'), report);
  assert.doesNotMatch(report, UNSEEN);
  assert.ok(endLine(run.end).includes('key\u009b'), endLine(run.end));
});

const REPORT = /\x1b\]7501;state=([a-z]+):app=([^:]*):title=([A-Za-z0-9+/=]*):msg=([A-Za-z0-9+/=]*)\x1b\\/g;

// The reports in what a terminal got, in their order, each with where it stood.
function reportsIn(output) {
  const text = (encoded) => Buffer.from(encoded, 'base64').toString('utf-8');
  return [...output.matchAll(REPORT)].map(({ 1: state, 2: app, 3: title, 4: msg, index }) => ({
    state,
    app,
    title: text(title),
    msg: text(msg),
    index,
  }));
}

const TITLE = /\x1b\]2;([^\x1b]*)\x1b\\/g;

// The titles in what a terminal got, in their order, each with where it stood and where it ended.
const titlesIn = (output) =>
  [...output.matchAll(TITLE)].map(({ 0: sequence, 1: text, index }) => ({ text, index, end: index + sequence.length }));

// For each report of working, the title that ends where the report starts, or null.
const titledWorking = (output) => {
  const titles = titlesIn(output);
  return reportsIn(output)
    .filter(({ state }) => state === 'working')
    .map(({ index }) => titles.find(({ end }) => end === index)?.text ?? null);
};

const statesAndMessages = (output) => reportsIn(output).map(({ state, msg }) => [state, msg]);
const lastReport = (output) => statesAndMessages(output).at(-1);
const endedLineOf = (base, name) => JSON.parse(readFileSync(join(base, name, 'state.json'), 'utf-8')).ended.line;

// A project with the definition `definition` in `run.json`, and the command that runs it.
function reportingProject(testContext, definition) {
  const context = project(testContext);
  context.write('run.json', JSON.stringify(definition));
  return { ...context, args: ['orchestrate', '0029', '--definition', 'run.json'] };
}

const COMPLETE_LINE = 'The run ran every item of the definition to its end.';
const IMPLEMENTER_MESSAGE = 'step 0, implementer, claude, claude-sonnet-5-5';

test(
  'a run on a terminal reports working at each step and done before its report',
  { skip: TERMINAL_SKIP },
  async (testContext) => {
    const { inTerminal, answer, args } = reportingProject(testContext, TWO_STEPS);
    answer(1, claudePrinted(responseOf(DONE)));
    answer(2, claudePrinted(responseOf(DONE)));

    const { status, output } = await inTerminal(...args).ended;

    assert.equal(status, 0, output);
    assert.deepEqual(statesAndMessages(output), [
      ['working', IMPLEMENTER_MESSAGE],
      ['working', 'step 1, reviewer, claude, claude-sonnet-5-5'],
      ['done', COMPLETE_LINE],
    ]);
    for (const { app, title } of reportsIn(output)) assert.deepEqual([app, title], ['agentrite', UNIT]);
    assert.deepEqual(titledWorking(output), [`${UNIT} · implementer`, `${UNIT} · reviewer`]);
    assert.equal(titlesIn(output).length, 2, output);
    assert.ok(reportsIn(output).at(-1).index < output.indexOf('0  implementer'), output);
  },
);

test(
  'a stop reports blocked with the line of the end, and its resume working and then done',
  { skip: TERMINAL_SKIP },
  async (testContext) => {
    const { base, inTerminal, answer, args } = reportingProject(testContext, ONE_STEP);
    answer(1, claudePrinted(responseOf({ ...DONE, outcome: 'needs-human' })));
    answer(2, claudePrinted(responseOf(DONE)));
    // A resume runs on the branch of the run it resumes.
    onBranch(base, `feature-${UNIT}`);

    const stopped = await inTerminal(...args).ended;

    assert.equal(stopped.status, 3, stopped.output);
    const line = endedLineOf(base, runDirectoryOf(base).name);
    assert.deepEqual(statesAndMessages(stopped.output), [
      ['working', IMPLEMENTER_MESSAGE],
      ['blocked', line],
    ]);
    assert.deepEqual(titledWorking(stopped.output), [`${UNIT} · implementer`]);
    assert.equal(titlesIn(stopped.output).length, 1, stopped.output);
    assert.ok(reportsIn(stopped.output).at(-1).index < stopped.output.indexOf('0  implementer'), stopped.output);

    // The directory of a run is named by the second it starts in.
    await delay(1000);
    const resumed = await inTerminal('orchestrate', '0029', '--resume').ended;

    assert.equal(resumed.status, 0, resumed.output);
    const rerun = resumed.output.match(/(step [^\x1b\r\n]*): started\r\n/)[1];
    assert.deepEqual(statesAndMessages(resumed.output), [
      ['working', rerun],
      ['done', COMPLETE_LINE],
    ]);
    assert.deepEqual(titledWorking(resumed.output), [`${UNIT} · implementer`]);
    assert.equal(titlesIn(resumed.output).length, 1, resumed.output);
  },
);

test(
  'a run whose harness fails reports error with the line of the end',
  { skip: TERMINAL_SKIP },
  async (testContext) => {
    const { base, inTerminal, answer, args } = reportingProject(testContext, ONE_STEP);
    answer(1, claudePrinted(responseOf(DONE)), 1);

    const { status, output } = await inTerminal(...args).ended;

    assert.equal(status, 3, output);
    assert.deepEqual(lastReport(output), ['error', endedLineOf(base, runDirectoryOf(base).name)]);
  },
);

test(
  'a step without a block, also when asked again, reports working twice and error',
  { skip: TERMINAL_SKIP },
  async (testContext) => {
    const { base, inTerminal, answer, args } = reportingProject(testContext, ONE_STEP);
    answer(1, claudePrinted('No block.', 'session-1'));
    answer(2, claudePrinted('No block.', 'session-1'));

    const { status, output } = await inTerminal(...args).ended;

    assert.equal(status, 3, output);
    assert.deepEqual(statesAndMessages(output), [
      ['working', IMPLEMENTER_MESSAGE],
      ['working', 'step 1, implementer, claude, claude-sonnet-5-5, asked again for its outcome'],
      ['error', endedLineOf(base, runDirectoryOf(base).name)],
    ]);
    assert.deepEqual(titledWorking(output), [`${UNIT} · implementer`, `${UNIT} · implementer`]);
    assert.equal(titlesIn(output).length, 2, output);
  },
);

test('a run that ends by an error of the command reports error', { skip: TERMINAL_SKIP }, async (testContext) => {
  const { inTerminal, answer, waits, before, args } = reportingProject(testContext, TWO_STEPS);
  const outside = temporaryDirectory(testContext, 'agentrite-outside-');
  before(
    1,
    `for run in .orchestrator/*/*; do "${MV}" "$run" "$FAKE_DIR/away"; "${LN}" -s '${outside}' "$run"; done\n`,
  );
  answer(1, claudePrinted(responseOf(DONE)));
  waits(1, 30);

  const { status, output } = await inTerminal(...args).ended;

  assert.equal(status, 1, output);
  assert.deepEqual(lastReport(output), ['error', 'The orchestrator ended by an error of its own.']);
  assert.equal(titlesIn(output).length, reportsIn(output).filter(({ state }) => state === 'working').length, output);
});

test('a run that a signal ends reports clear and ends by the signal', { skip: TERMINAL_SKIP }, async (testContext) => {
  const { inTerminal, waits, pidOf, args } = reportingProject(testContext, ONE_STEP);
  waits(1, 60);
  const run = inTerminal(...args);
  const harness = await pidOf(1);

  process.kill(await run.pid(), 'SIGTERM');

  const { status, output } = await run.ended;
  // `script` gives a command that a signal ended the status 128 and the number of the signal.
  assert.equal(status, 128 + 15, output);
  assert.deepEqual(statesAndMessages(output), [
    ['working', IMPLEMENTER_MESSAGE],
    ['clear', 'The run was ended by SIGTERM.'],
  ]);
  assert.equal(titlesIn(output).length, reportsIn(output).filter(({ state }) => state === 'working').length, output);
  assert.ok(await gone(harness), `the harness ${harness} is left`);
});

test('a run the command refuses reports nothing', { skip: TERMINAL_SKIP }, async (testContext) => {
  const { write, inTerminal, args } = reportingProject(testContext, ONE_STEP);
  write(`changes/${UNIT}/record.md`, APPROVED.replace('status: approved', 'status: draft'));

  const { status, output } = await inTerminal(...args).ended;

  assert.equal(status, 1, output);
  assert.ok(!output.includes('\x1b]7501'), output);
  assert.ok(!output.includes('\x1b]2;'), output);
});

test('a run whose output is a pipe reports nothing, whether it ends or stops', (testContext) => {
  for (const [definition, outcome, status] of [
    [TWO_STEPS, 'done', 0],
    [ONE_STEP, 'needs-human', 3],
  ]) {
    const { agentrite, answer, args } = reportingProject(testContext, definition);
    definition.steps.forEach((_step, index) => answer(index + 1, claudePrinted(responseOf({ ...DONE, outcome }))));

    const result = agentrite(...args);

    assert.equal(result.status, status, result.stderr);
    assert.ok(!result.stdout.includes('\x1b]7501'), result.stdout);
    assert.ok(!result.stdout.includes('\x1b]2;'), result.stdout);
  }
});

test('a run with --follow on a pipe writes out the control characters and keeps them in its files', (testContext) => {
  const { base, read, agentrite, answer, args } = reportingProject(testContext, ONE_STEP);
  answer(1, claudePrinted(`Colour \x1b[32m\n\n${responseOf({ ...DONE, summary: 'Red \x1b[31m' })}`));

  const result = agentrite(...args, '--follow');

  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes('Colour \\x1b[32m'), result.stdout);
  assert.ok(result.stdout.includes('Summary: Red \\x1b[31m'), result.stdout);
  assert.ok(!result.stdout.includes('\x1b'), result.stdout);
  const run = runDirectoryOf(base).name;
  assert.equal(JSON.parse(read(`${run}/00-implementer.outcome.json`)).summary, 'Red \x1b[31m');
  assert.ok(JSON.parse(read(`${run}/00-implementer.followed.jsonl`).split('\n')[0]).text.includes('\x1b[32m'));
});

test('a carriage return is printed as \\x0d, and the label of the followed file writes it as \\r', () => {
  const made = call({ pattern: 'first\r\nsecond' }, undefined);

  assert.equal(callText(made), 'Bash first\\x0d\\nsecond');
  assert.equal(callLabel(made), 'first\\r\\nsecond');
  const message = { kind: 'text', time: undefined, text: 'Done.\r' };
  assert.equal(followedText(message, '14:03:31'), '14:03:31 Done.\\x0d');
  const broken = { ...message, text: 'Done.\r\n\n' };
  assert.equal(followedText(broken, '14:03:31'), '14:03:31 Done.\\x0d');
});

test('the report gives every carriage return of an error, and the end of the run none that ends a line', async () => {
  const errors = ['Overloaded\r', 'first\r\nlast\r\n'];
  const run = await runWith(DEFAULT, [done(), { status: 1, errors }]);

  const lines = endReport(run.ran, run.end, run.unfixed, WHERE).split('\n');

  const given = lines.indexOf('The harness reported this error:');
  assert.deepEqual(lines.slice(given + 1, given + 4), ['  Overloaded\\x0d', '  first\\x0d', '  last\\x0d']);
  assert.equal(endError(run.end), 'Overloaded');
});

test(
  'a run that a callback of the command ends by an error reports error',
  { skip: TERMINAL_SKIP },
  async (testContext) => {
    const definition = { steps: [{ role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.1-sol' }] };
    const { inTerminal, answer, args } = reportingProject(testContext, definition);
    // No date holds this time, so writing the item out throws while the output of the harness is read.
    const part = { id: 'prt_1', messageID: 'msg_1', type: 'text', text: 'Hello.' };
    answer(1, `${JSON.stringify({ type: 'text', timestamp: 1e20, sessionID: 'ses_test', part })}\n`);

    const { status, output } = await inTerminal(...args, '--follow').ended;

    assert.equal(status, 1, output);
    assert.deepEqual(lastReport(output), ['error', 'The orchestrator ended by an error of its own.']);
  },
);

test('an error of the command writes out the control characters of a path it names', (testContext) => {
  const { agentrite, answer, before, args } = reportingProject(testContext, ONE_STEP);
  const outside = join(temporaryDirectory(testContext, 'agentrite-outside-'), 'red\x1b[31m');
  mkdirSync(outside);
  before(
    1,
    `for run in .orchestrator/*/*; do "${MV}" "$run" "$FAKE_DIR/away"; "${LN}" -s '${outside}' "$run"; done\n`,
  );
  answer(1, claudePrinted(responseOf(DONE)));

  const result = agentrite(...args);

  assert.equal(result.status, 1, result.stderr);
  assert.ok(result.stderr.includes('red\\x1b[31m'), result.stderr);
  assert.ok(!result.stderr.includes('\x1b'), result.stderr);
});

// Unit 0149, R12: a run kept from before repeats had names.

const UNNAMED_DEFINITION = (context) => {
  const definition = JSON.parse(context.read('node_modules/agentrite/orchestrator.json'));
  for (const item of definition.steps) if (item.repeat !== undefined) delete item.repeat.name;
  return `${JSON.stringify(definition, null, 2)}\n`;
};

test('a run kept from before repeats had names is listed by its state and resumed as it is', (testContext) => {
  const context = project(testContext);
  onBranch(context.base, TRY_BRANCH);
  const run = writeRun(context, 0, { texts: { definition: UNNAMED_DEFINITION(context) } });
  assert.ok(!Object.hasOwn(JSON.parse(context.read(`${run.directory}/definition.json`)).steps[1].repeat, 'name'));

  const listed = context.agentrite('runs', '--json');
  assert.equal(listed.status, 0, listed.stderr);
  const [listedRun] = JSON.parse(listed.stdout).runs;
  assert.notEqual(listedRun.state, 'faulty', listed.stdout);
  assert.equal(listedRun.state, 'ended');

  context.answer(1, claudePrinted(responseOf(DONE), 'session'));
  context.answer(2, opencodePrinted(responseOf({ ...DONE, findings: [MINOR] })));
  const result = resume(context, 1);
  assert.match(firstLine(result.stdout), /^Resuming the run .* at step 2, round 1 of 3, reviewer,/, result.stdout);
});

// Unit 0149: --rounds, with a new run and with a resume.

const BLOCK_PRINTED = () => opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] }));
const BUILT_PRINTED = () => claudePrinted(responseOf(DONE));
const roundsOfRepeat = (rounds) => [
  claudePrinted(responseOf(DONE)),
  ...Array.from({ length: rounds }, () => [BUILT_PRINTED(), BLOCK_PRINTED()]).flat(),
];
const DEFINITION_PATH = 'node_modules/agentrite/orchestrator.json';
const RAISED_IMPLEMENTER = 'implementer, claude, claude-sonnet-5-5, effort medium';
const RAISED_REVIEWER = 'reviewer, opencode, openai/gpt-6.2-sol, effort high';
const BAD_ROUNDS = ['review', 'review=', '=5', 'Review=5', 'a_b=5', 'review=0', 'review=-1', 'review=1.5', 'review=5x'];

test('a new run with --rounds runs the raised rounds, and says them in lines, prompts and state', (testContext) => {
  const context = project(testContext);
  onBranch(context.base, TRY_BRANCH);
  roundsOfRepeat(4).forEach((printed, index) => context.answer(index + 1, printed));

  const result = context.agentriteAt(minutesLater(0), 'orchestrate', '0029', '--rounds', 'review=4');

  assert.equal(result.status, 3, `${result.stdout}${result.stderr}`);
  const state = stateOf(context, runOf(0));
  assert.deepEqual(state.rounds, { review: 4 });
  assert.deepEqual(
    state.steps.map(({ round, rounds }) => [round, rounds]),
    [[null, null], ...Array.from({ length: 8 }, (_, index) => [Math.floor(index / 2) + 1, 4])],
  );
  assert.deepEqual(state.ended, {
    status: 3,
    line: 'Step 8 stopped the run: the repeat ran its 4 rounds, and its until did not hold after the last.',
    error: null,
    ranOut: true,
  });
  assert.equal(context.calls().length, 9);
  assert.ok(context.calls()[7].prompt.includes('in round 4 of a repeat of at most 4 rounds'));
  const lines = stepLines(result.stdout);
  const implementer = 'step 7, round 4 of 4, implementer, claude, claude-sonnet-5-5, effort medium';
  assert.ok(lines.includes(`${implementer}: started`), result.stdout);
  const reviewed = lines.filter((line) => line.startsWith('step 8, round 4 of 4, reviewer,'));
  assert.ok(reviewed.some((line) => line.includes(': done')), result.stdout);
  assert.ok(result.stdout.includes('the repeat ran its 4 rounds'));
});

test('a new run without --rounds writes rounds as an empty object', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  assert.deepEqual(stateOf(context, context.stopped).rounds, {});
});

test('--rounds is refused for a name no repeat holds, and for a count no greater than the limit', (testContext) => {
  const known = `the definition ${DEFINITION_PATH} holds the repeats review`;
  for (const [args, message] of [
    [['--rounds', 'other=5'], `--rounds names the repeat other, and ${known}`],
    [['--rounds', 'review=3'], '--rounds gives the repeat review 3 rounds, and its limit is 3. It must be greater'],
    [['--rounds', 'review=2'], '--rounds gives the repeat review 2 rounds, and its limit is 3. It must be greater'],
    [['--rounds=other=2', '--rounds', 'review=4'], `--rounds names the repeat other, and ${known}`],
  ]) {
    refused(testContext, () => {}, ['0029', ...args], message);
  }
});

test('--rounds takes a name and a count, once for each repeat, and others exit 2 with the usage', (testContext) => {
  const { agentrite, calls } = project(testContext);
  for (const value of BAD_ROUNDS) {
    const result = agentrite('orchestrate', '0029', '--rounds', value);
    assert.equal(result.status, 2, `${value}: ${result.stdout}${result.stderr}`);
    assert.ok(result.stderr.startsWith('--rounds takes <name>=<count>, a name of one or more words'), result.stderr);
    assert.ok(result.stderr.includes('usage: agentrite orchestrate'), result.stderr);
  }
  const twice = agentrite('orchestrate', '0029', '--rounds', 'review=4', '--rounds', 'review=5');
  assert.equal(twice.status, 2);
  assert.ok(twice.stderr.startsWith('--rounds is given twice for the repeat review\n'), twice.stderr);
  const none = agentrite('orchestrate', '0029', '--rounds');
  assert.equal(none.status, 2);
  assert.ok(none.stderr.startsWith('--rounds takes a name and a count, and none was given\n'), none.stderr);
  assert.equal(calls().length, 0);
});

// A run of the default definition that ran out at its third round, at step 6, with the unit in progress.
function ranOut(testContext) {
  const context = stoppedRun(testContext, roundsOfRepeat(3));
  context.write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'in-progress'));
  return context;
}

test('a resume with --rounds for a repeat that ran out goes on with its next round, no rerun', (testContext) => {
  const context = ranOut(testContext);
  const { answer, calls, stopped } = context;
  answer(8, BUILT_PRINTED());
  answer(9, BLOCK_PRINTED());

  const result = resume(context, 1, '--rounds', 'review=4', '--prompt', 'Look at S1 again.');

  assert.equal(result.status, 3, `${result.stdout}${result.stderr}`);
  const first = runOf(1);
  assert.equal(
    firstLine(result.stdout),
    `Resuming the run ${stopped.directory}/ at step 7, round 4 of 4, ${RAISED_IMPLEMENTER}`,
  );
  const made = calls().slice(7);
  assert.equal(made.length, 2);
  assert.equal(
    made[0].prompt,
    rerunPrompt(IMPLEMENTER_PROMPT, 'Look at S1 again.', outcomeRequest({ at: 4, of: 4 })),
  );
  assert.equal(made[1].prompt.includes('Look at S1 again.'), false);
  assert.equal(made[0].options.at(-2), '--resume');
  assert.deepEqual(made[1].options.slice(-2), ['--session', 'ses_test']);
  assert.deepEqual(
    filesOf(context, first).filter((name) => name.endsWith('.followed.jsonl')),
    ['07-implementer.followed.jsonl', '08-reviewer.followed.jsonl'],
  );
  const state = stateOf(context, first);
  assert.deepEqual(state.rounds, { review: 4 });
  assert.equal(state.resumes, stopped.name);
  assert.equal(state.ended.ranOut, true);
  assert.deepEqual(state.at, { number: 8, item: 1, round: { at: 4, of: 4 }, index: 1, place: null, asked: false });
});

test('a resume with --rounds and no --prompt gives the new round no sentence of a resume', (testContext) => {
  const context = ranOut(testContext);
  context.answer(8, BUILT_PRINTED());
  context.answer(9, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1, '--rounds', 'review=4');

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.equal(context.calls()[7].prompt, rerunPrompt(IMPLEMENTER_PROMPT, outcomeRequest({ at: 4, of: 4 })));
});

test('a resume of a resume keeps the first limit, reruns the step that ran out, and a raise goes on', (testContext) => {
  const context = ranOut(testContext);
  const { answer, calls, stopped } = context;
  answer(8, BUILT_PRINTED());
  answer(9, BLOCK_PRINTED());
  assert.equal(resume(context, 1, '--rounds', 'review=4').status, 3);
  answer(10, BLOCK_PRINTED());

  const again = resume(context, 2);

  assert.equal(again.status, 3, `${again.stdout}${again.stderr}`);
  assert.equal(
    firstLine(again.stdout),
    `Resuming the run ${runOf(1).directory}/ at step 8, round 4 of 4, ${RAISED_REVIEWER}`,
  );
  assert.equal(calls().length, 10);
  assert.deepEqual(stateOf(context, runOf(2)).rounds, { review: 4 });
  answer(11, BUILT_PRINTED());
  answer(12, opencodePrinted(responseOf(DONE)));

  const last = resume(context, 3, '--rounds', 'review=6');

  assert.equal(last.status, 0, `${last.stdout}${last.stderr}`);
  assert.equal(
    firstLine(last.stdout),
    `Resuming the run ${runOf(2).directory}/ at step 9, round 5 of 6, ${RAISED_IMPLEMENTER}`,
  );
  assert.deepEqual(stateOf(context, runOf(3)).rounds, { review: 6 });
  assert.equal(stateOf(context, runOf(3)).resumes, runOf(2).name);
  assert.ok(stopped.name !== runOf(3).name);
});

test('a resume after another stop, given --rounds, reruns the stopped step with the new count', (testContext) => {
  const context = stoppedRun(testContext, [
    claudePrinted(responseOf(DONE)),
    claudePrinted(responseOf({ ...DONE, questions: ['Which reading of R2?'] }), 'implementer-session'),
  ]);
  const { answer, calls } = context;
  answer(3, claudePrinted(responseOf(DONE), 'implementer-session'));
  for (const round of [1, 2, 3, 4]) {
    answer(2 * round + 2, BLOCK_PRINTED());
    answer(2 * round + 3, claudePrinted(responseOf(DONE), 'implementer-session'));
  }
  answer(12, opencodePrinted(responseOf(DONE)));

  const result = resume(context, 1, '--rounds', 'review=5');

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.equal(
    firstLine(result.stdout),
    `Resuming the run ${context.stopped.directory}/ at step 1, round 1 of 5, implementer, claude, claude-sonnet-5-5, ` +
      'effort medium',
  );
  assert.equal(calls().length, 12);
  assert.equal(startedLines(result.stdout).at(-1), `step 10, round 5 of 5, ${RAISED_REVIEWER}: started`);
});

test('a resume refuses --rounds for a name the run holds none of, and a count not above its limit', (testContext) => {
  const kept = { review: 5 };
  const at = { ...REVIEWER_AT, round: { at: 1, of: 5 } };
  const prepare = (state) => (context) => writeRun(context, 0, { state });
  resumeRefused(
    testContext,
    prepare({ rounds: kept, at }),
    ['--rounds', 'review=4'],
    '--rounds gives the repeat review 4 rounds, and its limit is 5. It must be greater',
  );
  resumeRefused(
    testContext,
    prepare({ rounds: kept, at }),
    ['--rounds', 'review=5'],
    '--rounds gives the repeat review 5 rounds, and its limit is 5. It must be greater',
  );
  resumeRefused(
    testContext,
    prepare({ rounds: kept, at }),
    ['--rounds', 'other=7'],
    `--rounds names the repeat other, and the definition ${DEFINITION_PATH} holds the repeats review`,
  );
  resumeRefused(
    testContext,
    prepare({}),
    ['--rounds', 'review=3'],
    '--rounds gives the repeat review 3 rounds, and its limit is 3. It must be greater',
  );
});

test('a resume of a run kept from before names refuses --rounds, as the definition names no repeat', (testContext) => {
  resumeRefused(
    testContext,
    (context) => writeRun(context, 0, { texts: { definition: UNNAMED_DEFINITION(context) } }),
    ['--rounds', 'review=4'],
    `--rounds names the repeat review, and the definition ${DEFINITION_PATH} holds no repeat with a name`,
  );
});

// Unit 0149: the functions behind --rounds.

const NAMED = { name: 'review', times: 3, steps: [] };

test('roundLimit gives the count of rounds for a named repeat it holds, and else times', () => {
  assert.equal(roundLimit(NAMED, {}), 3);
  assert.equal(roundLimit(NAMED, { other: 9 }), 3);
  assert.equal(roundLimit(NAMED, { review: 5 }), 5);
  assert.equal(roundLimit({ times: 3, steps: [] }, { review: 5 }), 3);
  assert.equal(roundLimit({ ...NAMED, name: 'constructor' }, {}), 3);
  assert.equal(roundLimit({ ...NAMED, name: 'constructor' }, { constructor: 7 }), 7);
});

test('orchestrate with a limit runs a repeat that many rounds, each step told of it, and runs out at it', async () => {
  const run = await runWith(
    DEFAULT,
    [done(), ...Array.from({ length: 5 }, () => [done(), blocked()]).flat()],
    undefined,
    { review: 5 },
  );
  assert.equal(run.planned.length, 11);
  assert.deepEqual(summary(run.planned).slice(-2), [
    [9, 'implementer', '5/5'],
    [10, 'reviewer', '5/5'],
  ]);
  assert.equal(run.end.kind, 'ran-out');
  assert.equal(run.end.rounds, 5);
});

test('orchestrate with a limit runs a repeat without until for that many rounds', async () => {
  const definition = {
    steps: [{ repeat: { name: 'review', times: 2, steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }] } }],
  };
  const run = await runWith(definition, [blocked(), blocked(), blocked(), blocked()], undefined, { review: 4 });
  assert.deepEqual(summary(run.planned), [0, 1, 2, 3].map((number) => [number, 'reviewer', `${number + 1}/4`]));
  assert.deepEqual(run.end, { kind: 'complete' });
});

test('the names of step files take the digits of the raised limits, whatever repeat is raised', () => {
  const definition = { steps: [{ repeat: { name: 'review', times: 1, steps: [DEFAULT.steps[0], DEFAULT.steps[0]] } }] };
  assert.equal(stepFileName(definition, {}, 0, 'planner', 'outcome.json'), '00-planner.outcome.json');
  assert.equal(stepFileName(definition, { review: 50 }, 0, 'planner', 'outcome.json'), '000-planner.outcome.json');
  assert.equal(stepFileName(definition, { other: 50 }, 0, 'planner', 'outcome.json'), '00-planner.outcome.json');
});

const RAN_OUT_AT = { number: 6, item: 1, round: { at: 3, of: 3 }, index: 1 };

test('nextRoundPosition opens the round after the one at is in, at index 0, with the next number', () => {
  const sessions = [{ role: 'implementer', harness: 'claude', model: 'm', session: 'a' }];
  const position = nextRoundPosition(RAN_OUT_AT, sessions, undefined, 5);
  assert.deepEqual(
    { ...position, sessions: [...position.sessions] },
    {
      item: 1,
      round: { at: 4, of: 5 },
      index: 0,
      number: 7,
      sessions: [[sessionKey('implementer', 'claude', 'm'), 'a']],
      opens: true,
    },
  );
  const group = { numbers: [4, 5], kept: new Map() };
  assert.equal(nextRoundPosition({ ...RAN_OUT_AT, number: 3 }, [], group, 5).number, 6);
});

test('a position that opens runs the next round from its first item, rerunning no step', async () => {
  const from = nextRoundPosition(RAN_OUT_AT, [], undefined, 4);
  const run = await runWith(DEFAULT, [done(), blocked()], from, { review: 4 });
  assert.deepEqual(
    run.planned.map(({ number, step, round, index, rerun, opens, asked }) => [
      number,
      step.role,
      round,
      index,
      rerun,
      opens,
      asked,
    ]),
    [
      [7, 'implementer', { at: 4, of: 4 }, 0, false, true],
      [8, 'reviewer', { at: 4, of: 4 }, 1, false, false],
    ].map(([number, role, round, index, rerun, opens]) => [number, role, round, index, rerun, opens, false]),
  );
  assert.equal(run.end.kind, 'ran-out');
  assert.equal(run.end.rounds, 4);
});

test('a step that opens and gives no outcome is asked again, and the ask again does not open', async () => {
  const from = nextRoundPosition(RAN_OUT_AT, [], undefined, 4);
  const run = await runWith(DEFAULT, [{ response: undefined, session: 'abc' }, done(), done()], from, { review: 4 });
  assert.deepEqual(
    run.planned.map(({ number, step, index, asked, opens }) => [number, step.role, index, asked, opens]),
    [
      [7, 'implementer', 0, false, true],
      [8, 'implementer', 0, true, false],
      [9, 'reviewer', 1, false, false],
    ],
  );
});

test('a position that opens at a group starts every step of the group as opening, under later numbers', async () => {
  const [first, second] = [REVIEWER_STEP, OTHER_REVIEWER_STEP];
  const definition = {
    steps: [
      {
        repeat: {
          name: 'review',
          times: 1,
          until: 'no-findings',
          steps: [{ parallel: { steps: [first, second] } }, MERGER_STEP],
        },
      },
    ],
  };
  const from = nextRoundPosition({ number: 2, item: 0, round: { at: 1, of: 1 }, index: 1 }, [], undefined, 2);
  const run = await runWith(definition, [clean(), clean(), clean()], from, { review: 2 });
  const opened = run.planned.map(({ number, step, rerun, opens }) => [number, step.role, rerun, opens]);
  assert.deepEqual(opened, [
    [3, 'reviewer', false, true],
    [4, 'reviewer', false, true],
    [5, 'review-merger', false, false],
  ]);
});

test('parseOrchestrateArgs gives rounds by name, from --rounds in both forms, with and without --resume', () => {
  assert.deepEqual(parseOrchestrateArgs(['0029']).rounds, {});
  assert.deepEqual(parseOrchestrateArgs(['0029', '--rounds', 'review=5']).rounds, { review: 5 });
  assert.deepEqual(parseOrchestrateArgs(['0029', '--rounds=review=5', '--resume']).rounds, { review: 5 });
  assert.deepEqual(
    parseOrchestrateArgs(['--rounds', 'second-pass=10', '0029', '--resume', '--rounds=review=007']).rounds,
    { 'second-pass': 10, review: 7 },
  );
});

test('parseOrchestrateArgs throws the usage after a line that names the fault of a --rounds', () => {
  const faults = (args) => {
    try {
      parseOrchestrateArgs(['0029', ...args]);
    } catch (error) {
      return error.message.split('\n');
    }
    return assert.fail(`no throw for ${args}`);
  };
  for (const value of BAD_ROUNDS) {
    const lines = faults(['--rounds', value]);
    assert.ok(lines[0].startsWith('--rounds takes <name>=<count>'), lines[0]);
    assert.ok(lines[0].endsWith(`was given ${value}`), lines[0]);
    assert.equal(lines[1], USAGE_FORM);
  }
  assert.deepEqual(faults(['--rounds', 'review=4', '--rounds=review=5']).slice(0, 2), [
    '--rounds is given twice for the repeat review',
    USAGE_FORM,
  ]);
  assert.deepEqual(faults(['--rounds']).slice(0, 2), [
    '--rounds takes a name and a count, and none was given',
    USAGE_FORM,
  ]);
});

// Unit 0160: a step of Copilot CLI, which is given its role and its session as options.

function copilotProject(context) {
  const made = project(context);
  made.write('bin/copilot', FAKE_HARNESS);
  chmodSync(join(made.base, 'bin', 'copilot'), 0o755);
  made.write('agentrite.json', SETTINGS.replace('["claude", "opencode"]', '["claude", "opencode", "copilot"]'));
  assert.equal(made.agentrite('refresh').status, 0);
  const step = { role: 'reviewer', harness: 'copilot', model: 'some-model' };
  made.write('copilot.json', JSON.stringify({ steps: [step] }));
  return made;
}

test('a step of copilot starts in its role, is followed, and is asked again in its session', (context) => {
  const { agentrite, answer, calls } = copilotProject(context);
  answer(1, copilotPrinted('No block.'));
  answer(2, copilotPrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029', '--definition', 'copilot.json', '--follow');

  assert.equal(result.status, 0, result.stderr);
  const [first, again] = calls();
  assert.equal(calls().length, 2);
  assert.equal(first.harness, 'copilot');
  assert.deepEqual(first.options.slice(0, 2), ['--agent=reviewer', '--model=some-model']);
  assert.equal(first.options[first.options.indexOf('--output-format') + 1], 'json');
  const session = first.options.find((option) => option.startsWith('--session-id='))?.slice('--session-id='.length);
  assert.match(session ?? '', /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.ok(again.options.includes(`--resume=${session}`), again.options.join(' '));
  for (const shown of ['I read the unit.', 'No block.', 'npm test', 'explore', 'Summary: Reviewed.']) {
    assert.ok(result.stdout.includes(shown), `${shown} in ${result.stdout}`);
  }
  assert.ok(result.stdout.indexOf('I read the unit.') < result.stdout.indexOf('npm test'), result.stdout);
});

test('a step of copilot that exits 1 is judged by its exit status, with a result line or with nothing', (context) => {
  for (const printed of [`${JSON.stringify({ type: 'result', exitCode: 1 })}\n`, '']) {
    const { agentrite, answer } = copilotProject(context);
    answer(1, printed, 1);

    const result = agentrite('orchestrate', '0029', '--definition', 'copilot.json');

    assert.notEqual(result.status, 0);
    assert.ok(result.stdout.includes('its harness exited with 1.'), result.stdout + result.stderr);
  }
});

// 0165 R12: a step is a start of `run`, which takes the sessions of the other harnesses out

test('each step of a run started inside two sessions gets the variable of its own harness alone', (context) => {
  const { base, state, home, answer, before } = project(context);
  answerDefault(answer, [{}, {}]);
  for (const call of [1, 2, 3]) {
    const seen = `$FAKE_DIR/sessions-${call}`;
    before(call, `printf '%s,%s' "\${CLAUDE_CODE_SESSION_ID-none}" "\${OPENCODE_SESSION_ID-none}" > "${seen}"\n`);
  }
  const env = {
    PATH: join(base, 'bin'),
    FAKE_DIR: join(base, 'fakes'),
    XDG_STATE_HOME: state,
    HOME: home,
    CLAUDE_CODE_SESSION_ID: 'a1',
    OPENCODE_SESSION_ID: 'ses_1',
  };

  spawnSync(process.execPath, [script, 'orchestrate', '0029'], { cwd: base, env, encoding: 'utf-8' });

  const sessions = [1, 2, 3].map((call) => readFileSync(join(base, 'fakes', `sessions-${call}`), 'utf-8'));
  assert.deepEqual(sessions, ['a1,none', 'a1,none', 'none,ses_1']);
});
