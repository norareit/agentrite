import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import {
  CLOSING_RULE,
  endReport,
  followedText,
  framedOutput,
  groupResume,
  groupState,
  OPENING_RULE,
  orchestrate,
  plainOutput,
  ranTable,
  timedItems,
} from '../scripts/agentrite-orchestrate.mjs';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BLOCKING,
  claudePrinted,
  DONE,
  MINOR,
  opencodePrinted,
  project,
  responseOf,
  UNIT,
  APPROVED,
} from './orchestrate-project.mjs';
import { GROUP_REQUEST } from '../scripts/agentrite-outcome.mjs';

// 0127 R13 to R17: the steps of a group, with effects whose `run` settles when the test says.

const reviewer = (model, overrides = {}) => ({ role: 'reviewer', harness: 'opencode', model, ...overrides });
const merger = () => ({ role: 'review-merger', harness: 'claude', model: 'm' });
const group = (...steps) => ({ parallel: { steps } });

const result = (overrides = {}) => ({
  status: 0,
  signal: null,
  response: undefined,
  session: undefined,
  milliseconds: 1000,
  timedOut: false,
  refused: [],
  errors: [],
  ...overrides,
});
const done = (overrides = {}) => result({ response: responseOf({ ...DONE, ...overrides }) });
const withFindings = (...findings) => done({ findings });

// Effects that note what happens and let a test settle each step by its number, whenever it likes.
function controlled() {
  const events = [];
  const waiting = new Map();
  const effects = {
    started: ({ number, asked }) => events.push(`started ${number}${asked ? ' again' : ''}`),
    run: ({ number }) => new Promise((settle) => waiting.set(number, settle)),
    ended: ({ planned }) => events.push(`ended ${planned.number}`),
    groupEnded: (ran) => events.push(`group ended ${ran.map(({ planned }) => planned.number).join(',')}`),
  };
  const settle = async (number, value) => {
    waiting.get(number)(value);
    await delay(5);
  };
  return { events, effects, settle, isWaiting: (number) => waiting.has(number) };
}

async function started(definition) {
  const control = controlled();
  const finished = orchestrate(definition, control.effects);
  await delay(5);
  return { ...control, finished };
}

test('the steps of a group start before any of them ends, numbered in the order of the group', async () => {
  const run = await started({ steps: [group(reviewer('a'), reviewer('b')), merger()] });
  assert.deepEqual(run.events, ['started 0', 'started 1']);
  assert.equal(run.isWaiting(2), false);
  await run.settle(1, done());
  assert.deepEqual(run.events.slice(2), ['ended 1']);
  assert.equal(run.isWaiting(2), false, 'the item after the group waits for every step of it');
  await run.settle(0, done());
  assert.deepEqual(run.events.slice(3), ['ended 0', 'group ended 0,1', 'started 2']);
  await run.settle(2, done());
  const { ran, end } = await run.finished;
  assert.deepEqual(end, { kind: 'complete' });
  assert.deepEqual(
    ran.map(({ planned }) => planned.number),
    [0, 1, 2],
    'the steps are listed in the order of their numbers',
  );
});

test('groupStarted is given the steps of a group before any starts, and none for a step outside a group', async () => {
  const events = [];
  const effects = {
    groupStarted: (planned) => events.push(`group started ${planned.map(({ number }) => number).join(',')}`),
    started: ({ number }) => events.push(`started ${number}`),
    run: async () => done(),
    ended: () => {},
  };
  await orchestrate({ steps: [merger(), group(reviewer('a'), reviewer('b')), merger()] }, effects);
  assert.deepEqual(events, ['started 0', 'group started 1,2', 'started 1', 'started 2', 'started 3']);
});

test('a step of a group is marked as in a group with its place, and a merged reviewer as merged', async () => {
  const run = await started({ steps: [group(reviewer('a'), reviewer('b')), merger()] });
  await run.settle(0, done());
  await run.settle(1, done());
  await run.settle(2, done());
  const { ran } = await run.finished;
  assert.deepEqual(
    ran.map(({ planned }) => [planned.number, planned.grouped, planned.place, planned.merged]),
    [
      [0, true, 0, true],
      [1, true, 1, true],
      [2, false, undefined, false],
    ],
  );
});

test('the ask again of a step of a group runs once every step has ended, in the order of the group', async () => {
  const noBlock = result({ response: 'No block.', session: 'session-a' });
  const noBlockToo = result({ response: 'No block either.', session: 'session-b' });
  const run = await started({ steps: [group(reviewer('a'), reviewer('b', { harness: 'claude' }))] });
  await run.settle(1, noBlockToo);
  assert.deepEqual(run.events, ['started 0', 'started 1', 'ended 1']);
  await run.settle(0, noBlock);
  assert.deepEqual(run.events.slice(3), ['ended 0', 'group ended 0,1', 'started 2 again']);
  await run.settle(2, done());
  assert.deepEqual(run.events.slice(-2), ['ended 2', 'started 3 again']);
  await run.settle(3, done());
  const { ran, end } = await run.finished;
  assert.deepEqual(end, { kind: 'complete' });
  assert.deepEqual(
    ran.map(({ planned }) => [planned.number, planned.asked, planned.place]),
    [
      [0, false, 0],
      [1, false, 1],
      [2, true, 0],
      [3, true, 1],
    ],
  );
});

// Unit 0152, R1, R5, R7: a step of a group with a block not of the form is asked again too.

const NOT_OF_THE_FORM = '```json\n{"outcome": "done"}\n```';
const FAULT = 'summary is missing. It must hold a string';

test('steps of a group with a block not of the form are asked again with faults, in group order', async () => {
  const wrong = (session) => result({ response: NOT_OF_THE_FORM, session });
  const run = await started({ steps: [group(reviewer('a'), reviewer('b'), reviewer('c'))] });
  await run.settle(2, done());
  await run.settle(1, wrong('session-b'));
  assert.equal(run.isWaiting(3), false, 'no ask again starts before every step of the group has ended');
  await run.settle(0, wrong('session-a'));
  assert.deepEqual(run.events.slice(-3), ['ended 0', 'group ended 0,1,2', 'started 3 again']);
  await run.settle(3, done());
  assert.deepEqual(run.events.slice(-2), ['ended 3', 'started 4 again']);
  await run.settle(4, done());
  const { ran, end } = await run.finished;
  assert.deepEqual(end, { kind: 'complete' });
  assert.deepEqual(
    ran.map(({ planned }) => [planned.number, planned.asked, planned.place, planned.fault]),
    [
      [0, false, 0, undefined],
      [1, false, 1, undefined],
      [2, false, 2, undefined],
      [3, true, 0, FAULT],
      [4, true, 1, FAULT],
    ],
  );
});

test('an ask again of a group whose block is again not of the form stops the run with the other stoppers', async () => {
  const run = await started({ steps: [group(reviewer('a'), reviewer('b'), reviewer('c'))] });
  await run.settle(0, done());
  await run.settle(1, result({ response: NOT_OF_THE_FORM, session: 'session-b' }));
  await run.settle(2, done({ outcome: 'failed', summary: 'Could not.' }));
  await run.settle(3, result({ response: NOT_OF_THE_FORM }));
  const { ran, end } = await run.finished;
  assert.equal(end.kind, 'stopped');
  assert.equal(end.by, 'malformed');
  assert.equal(end.ran.planned.number, 3);
  assert.deepEqual(
    end.stoppers.map(({ planned, stop }) => [planned.number, stop]),
    [
      [3, 'malformed'],
      [2, 'failed'],
    ],
  );
  const state = groupState(ran, end, 'f'.repeat(40));
  assert.deepEqual(
    state.steps.map(({ number, stop }) => [number, stop]),
    [
      [0, null],
      [1, 'malformed'],
      [2, 'failed'],
    ],
  );
});

test('a step that stops the run lets the others end and be asked again, and nothing after the group runs', async () => {
  const run = await started({ steps: [group(reviewer('a'), reviewer('b'), reviewer('c')), merger()] });
  await run.settle(0, done({ outcome: 'failed', summary: 'Could not.' }));
  assert.equal(run.isWaiting(3), false);
  await run.settle(1, result({ response: 'No block.', session: 'session-b' }));
  await run.settle(2, done());
  assert.ok(run.isWaiting(3), 'the ask again of step 1 runs after every step of the group ended');
  await run.settle(3, done({ outcome: 'needs-human', summary: 'Asks.' }));
  const { ran, end } = await run.finished;
  assert.equal(end.kind, 'stopped');
  assert.equal(end.by, 'failed');
  assert.deepEqual(
    end.stoppers.map(({ planned }) => planned.number),
    [0, 3],
  );
  assert.equal(end.ran.planned.number, 0, 'the first step of the group that stops the run is the one that stopped it');
  assert.equal(ran.length, 4);
  assert.equal(
    ran.some(({ planned }) => planned.role === 'review-merger'),
    false,
  );
});

test('the steps are judged in the order of the group, and the first that stops the run stopped it', async () => {
  const run = await started({ steps: [group(reviewer('a'), reviewer('b')), merger()] });
  await run.settle(1, done({ outcome: 'failed', summary: 'Second.' }));
  await run.settle(0, done({ questions: ['Which?'] }));
  const { end } = await run.finished;
  assert.equal(end.by, 'questions');
  assert.equal(end.ran.planned.number, 0);
  assert.deepEqual(
    end.stoppers.map(({ stop }) => stop),
    ['questions', 'failed'],
  );
});

test('stopWhen of a step of a group whose review is not merged stops the run', async () => {
  const stopping = reviewer('a', { stopWhen: 'blocking-findings' });
  const run = await started({ steps: [group(stopping, { role: 'qa', harness: 'claude', model: 'q' })] });
  await run.settle(0, withFindings(BLOCKING));
  await run.settle(1, done());
  const { end } = await run.finished;
  assert.equal(end.kind, 'stopped');
  assert.equal(end.by, 'stopWhen');
  assert.deepEqual(
    end.stoppers.map(({ planned }) => planned.number),
    [0],
  );
});

test('until after a group as the last item of a round holds only when it holds for every step of it', async () => {
  const steps = [group(reviewer('a'), reviewer('b'))];
  const lastGroup = { steps: [{ repeat: { times: 2, until: 'no-findings', steps } }] };
  const run = await started(lastGroup);
  await run.settle(0, done());
  await run.settle(1, withFindings(MINOR));
  assert.ok(run.isWaiting(2), 'a step of the group that holds a finding keeps until from holding, so round 2 runs');
  await run.settle(2, done());
  await run.settle(3, done());
  const { ran, end } = await run.finished;
  assert.deepEqual(end, { kind: 'complete' });
  assert.equal(ran.length, 4);
});

test('a repeat that runs out after a group names every step whose outcome kept until from holding', async () => {
  const lastGroup = {
    steps: [{ repeat: { times: 1, until: 'no-blocking-findings', steps: [group(reviewer('a'), reviewer('b'))] } }],
  };
  const run = await started(lastGroup);
  await run.settle(0, withFindings(BLOCKING));
  await run.settle(1, withFindings({ ...BLOCKING, id: 'S2' }));
  const { end } = await run.finished;
  assert.equal(end.kind, 'ran-out');
  assert.deepEqual(
    end.unheld.map(({ planned }) => planned.number),
    [0, 1],
  );
  assert.equal(end.ran.planned.number, 0);
});

test('a repeat that runs out with only non-blocking findings after a group goes on, leaving them open', async () => {
  const lastGroup = {
    steps: [{ repeat: { times: 1, until: 'no-findings', steps: [group(reviewer('a'), reviewer('b'))] } }],
  };
  const run = await started(lastGroup);
  await run.settle(0, withFindings(MINOR));
  await run.settle(1, done());
  const { end, unfixed } = await run.finished;
  assert.deepEqual(end, { kind: 'complete' });
  assert.deepEqual(
    unfixed.map(({ planned }) => planned.number),
    [0],
  );
});

// 0127 R22: what a group shows while it runs.

const NOW = () => Date.UTC(2026, 9, 22, 9, 0, 0);
const text = (words) => ({ kind: 'text', time: undefined, text: words });
const call = (command) => ({ kind: 'call', time: undefined, tool: 'Bash', command });

test('followedText names the step of a group before the time, and a step outside a group as it did', () => {
  assert.equal(followedText(text('Done.\n'), '14:03:27', 2), 'step 2 14:03:27 Done.');
  assert.equal(followedText(call('ls'), '14:03:31', 2), '\x1b[2mstep 2 14:03:31 → Bash ls\x1b[22m');
  assert.equal(followedText(text('Done.\n'), '14:03:27'), '14:03:27 Done.');
  assert.equal(followedText(call('ls'), '14:03:31'), '\x1b[2m14:03:31 → Bash ls\x1b[22m');
});

test('framedOutput puts the line each step of a group starts and ends with in a frame of its own', () => {
  const written = [];
  const output = framedOutput((chunk) => written.push(chunk));
  output.started('step 0: started', true);
  output.started('step 1: started', true);
  output.items(timedItems([text('First.')], NOW), 0);
  output.items(timedItems([call('ls'), text('Second.')], NOW), 1);
  output.ended('step 1: done', true);
  output.ended('step 0: done', true);
  output.report('The report.\n');
  const frame = (line) => `${OPENING_RULE}\n${line}\n${CLOSING_RULE}\n\n`;
  assert.equal(
    written.join(''),
    frame('step 0: started') +
      frame('step 1: started') +
      'step 0 09:00:00 First.\n\n' +
      '\x1b[2mstep 1 09:00:00 → Bash ls\x1b[22m\n' +
      '\nstep 1 09:00:00 Second.\n\n' +
      frame('step 1: done') +
      frame('step 0: done') +
      `${OPENING_RULE}\n\nThe report.\n${CLOSING_RULE}\n`,
  );
});

test('plainOutput writes the lines of the steps of a group as it does those of any step, and no item', () => {
  const written = [];
  const output = plainOutput((chunk) => written.push(chunk));
  output.started('step 0: started', true);
  output.items(timedItems([text('First.')], NOW), 0);
  output.ended('step 0: done', true);
  assert.equal(written.join(''), 'step 0: started\nstep 0: done\n');
});

// 0127 R23: what the end report gives of a group.

const WHERE = {
  runDirectory: '.orchestrator/0029-x/2026-10-21T10:00:00Z',
  unitDirectory: '0029-x',
  ownDirectory: '0029-x',
  responsePath: undefined,
  skipPermissions: false,
};

async function reportOf(definition, results) {
  const run = await started(definition);
  for (const [number, value] of results.entries()) await run.settle(number, value);
  const { ran, end, unfixed } = await run.finished;
  return { ran, end, report: endReport(ran, end, unfixed, WHERE).split('\n') };
}

test('the end report lists every step of a group in the order of its numbers', async () => {
  const { report } = await reportOf({ steps: [group(reviewer('a'), reviewer('b', { harness: 'claude' }))] }, [
    done(),
    done(),
  ]);
  assert.deepEqual(report.slice(0, 2), ['0  reviewer  opencode  a  0m 01s', '1  reviewer  claude    b  0m 01s']);
});

test('a stop by a step of a group gives the details of every step that stops the run, each by its number', async () => {
  const { end, report } = await reportOf({ steps: [group(reviewer('a'), reviewer('b'), reviewer('c')), merger()] }, [
    done({ summary: 'First.', questions: ['Which one?'] }),
    done({ summary: 'Second fine.' }),
    done({
      summary: 'Third.',
      declines: [{ finding: 'C2', reason: 'Its steps change together.' }],
    }),
  ]);
  assert.equal(end.by, 'questions');
  const line = 'Step 0 stopped the run: its outcome is done, but holds questions, which the human answers.';
  assert.ok(report.includes(line));
  assert.deepEqual(report.slice(report.indexOf('Step 0:')), [
    'Step 0:',
    'Summary: First.',
    'Questions:',
    '  - Which one?',
    'Step 2:',
    'Summary: Third.',
    'Proposed declines:',
    '  C2: Its steps change together.',
    '',
    "The run's directory: .orchestrator/0029-x/2026-10-21T10:00:00Z/",
    "The reviewer's findings are under .reviews/0029-x/.",
    '',
  ]);
});

test('a stop by stopWhen of a step of a group gives its blocking findings, another step its summary', async () => {
  const stopping = reviewer('a', { stopWhen: 'blocking-findings' });
  const { report } = await reportOf({ steps: [group(stopping, reviewer('b', { harness: 'claude' }))] }, [
    withFindings(BLOCKING, MINOR),
    done({ outcome: 'failed', summary: 'Broke.' }),
  ]);
  assert.deepEqual(report.slice(report.indexOf('Step 0:'), report.indexOf('Step 1:') + 2), [
    'Step 0:',
    'Summary: Did it.',
    'Blocking findings still open:',
    '  S1: R1 is not met',
    'Step 1:',
    'Summary: Broke.',
  ]);
});

test('a repeat that ran out after a group gives the blocking findings of each step that kept until', async () => {
  const steps = [group(reviewer('a'), reviewer('b', { harness: 'claude' }), reviewer('c', { harness: 'x' }))];
  const { end, report } = await reportOf({ steps: [{ repeat: { times: 1, until: 'no-blocking-findings', steps } }] }, [
    withFindings(BLOCKING),
    done(),
    withFindings({ ...BLOCKING, id: 'S2', summary: 'R2 is not met' }),
  ]);
  assert.equal(end.kind, 'ran-out');
  const line = 'Step 0 stopped the run: the repeat ran its 1 rounds, and its until did not hold after the last.';
  assert.ok(report.includes(line));
  assert.deepEqual(report.slice(report.indexOf('Step 0:')), [
    'Step 0:',
    'Blocking findings still open:',
    '  S1: R1 is not met',
    'Step 2:',
    'Blocking findings still open:',
    '  S2: R2 is not met',
    '',
    "The run's directory: .orchestrator/0029-x/2026-10-21T10:00:00Z/",
    "The reviewer's findings are under .reviews/0029-x/.",
    '',
  ]);
});

// 0127 R13 to R17 end to end: a group of two reviewers run by the command, each fake told its own slot, because the
// order in which concurrent steps start is not fixed.

const GROUP_DEFINITION = {
  steps: [
    {
      parallel: {
        steps: [
          { role: 'reviewer', harness: 'claude', model: 'opus', prompt: 'Review it, slot=a.' },
          { role: 'reviewer', harness: 'opencode', model: 'gpt', prompt: 'Review it, slot=b.' },
        ],
      },
    },
    { role: 'review-merger', harness: 'claude', model: 'opus', prompt: 'Merge them, slot=m.' },
  ],
};

function groupProject(testContext) {
  const control = project(testContext);
  const settings = JSON.parse(control.read('agentrite.json'));
  settings.roles['review-merger'] ??= 'node_modules/agentrite/roles/review-merger.md';
  control.write('agentrite.json', JSON.stringify(settings, null, 2));
  assert.equal(control.agentrite('refresh').status, 0);
  control.write('definitions/group.json', JSON.stringify(GROUP_DEFINITION));
  return control;
}

async function untilIt(condition) {
  for (let tries = 0; tries < 500 && !condition(); tries += 1) await delay(20);
  assert.ok(condition(), 'the condition did not come true');
}

const runOf = (base) => {
  const directory = join(base, '.orchestrator', UNIT);
  return join(directory, readdirSync(directory).sort().at(-1));
};

test('both steps of a group start before either ends, and state.json lists them', async (testContext) => {
  const { base, started, answer, waits, pidOf } = groupProject(testContext);
  answer('a', claudePrinted(responseOf(DONE)));
  answer('b', opencodePrinted(responseOf(DONE)));
  answer('m', claudePrinted(responseOf(DONE)));
  waits('a', 2);
  waits('b', 2);

  const { ended } = started('orchestrate', '0029', '--definition', 'definitions/group.json');
  await Promise.all([pidOf('a'), pidOf('b')]);

  const run = runOf(base);
  const running = JSON.parse(readFileSync(join(run, 'state.json'), 'utf-8')).running;
  assert.deepEqual(running.map(({ number }) => number).sort(), [0, 1]);
  for (const name of ['00-reviewer.followed.jsonl', '01-reviewer.followed.jsonl']) {
    await untilIt(() => existsSync(join(run, name)));
  }

  const result = await ended;
  assert.equal(result.status, 0, result.stderr);
  const state = JSON.parse(readFileSync(join(run, 'state.json'), 'utf-8'));
  assert.deepEqual(state.running, []);
  assert.ok(existsSync(join(run, '02-review-merger.followed.jsonl')));
  assert.match(result.stdout, /step 0, reviewer, claude, opus/);
  assert.match(result.stdout, /step 1, reviewer, opencode, gpt/);
});

test('C25 of CONTRACTS.md: a step of a group is told to leave tracked files alone', async (testContext) => {
  const { started, answer, calls } = groupProject(testContext);
  answer('a', claudePrinted(responseOf(DONE)));
  answer('b', opencodePrinted(responseOf(DONE)));
  answer('m', claudePrinted(responseOf(DONE)));

  const result = await started('orchestrate', '0029', '--definition', 'definitions/group.json').ended;

  assert.equal(result.status, 0, result.stderr);
  const prompts = calls().map(({ prompt }) => prompt);
  for (const slot of ['a', 'b']) {
    const prompt = prompts.find((each) => each.includes(`slot=${slot}.`)) ?? '';
    assert.ok(
      prompt.includes(`slot=${slot}.\n\n${GROUP_REQUEST}`),
      `C25 of CONTRACTS.md: the step of slot ${slot} is given the request of a group in its prompt: ${prompt}`,
    );
  }
  const merging = prompts.find((each) => each.includes('slot=m.')) ?? '';
  assert.ok(
    !merging.includes(GROUP_REQUEST),
    `C25 of CONTRACTS.md: a step after the group is not given the request of a group: ${merging}`,
  );
});

// 0141 R2: B prints its line between the two halves of the line of A. Each waits for the other a bounded time, so
// that the test cannot hang.
const awaited = (name) =>
  `tries=0\nwhile [ ! -f "$FAKE_DIR/${name}" ] && [ $tries -lt 100 ]; do sleep 0.1; tries=$((tries + 1)); done\n`;

test('a line a step of a group prints on standard error is not cut by a line of another', async (testContext) => {
  const { started, answer, before } = groupProject(testContext);
  answer('a', claudePrinted(responseOf(DONE)));
  answer('b', opencodePrinted(responseOf(DONE)));
  answer('m', claudePrinted(responseOf(DONE)));
  before('a', `printf 'first half ' >&2\n: > "$FAKE_DIR/a-printed"\n${awaited('b-printed')}echo 'second half' >&2\n`);
  before('b', `${awaited('a-printed')}echo 'other step' >&2\n: > "$FAKE_DIR/b-printed"\n`);

  const result = await started('orchestrate', '0029', '--definition', 'definitions/group.json').ended;

  assert.equal(result.status, 0, result.stderr);
  const lines = result.stderr.split('\n');
  assert.ok(lines.includes('first half second half'), result.stderr);
  assert.ok(lines.includes('other step'), result.stderr);
});

test('a signal to the command ends both steps of a group', async (testContext) => {
  const { started, answer, waits, pidOf } = groupProject(testContext);
  answer('a', claudePrinted(responseOf(DONE)));
  answer('b', opencodePrinted(responseOf(DONE)));
  waits('a', 60);
  waits('b', 60);

  const { child, exited } = started('orchestrate', '0029', '--definition', 'definitions/group.json');
  const harnesses = await Promise.all([pidOf('a'), pidOf('b')]);
  process.kill(child.pid, 'SIGTERM');

  const result = await exited;
  assert.equal(result.signal, 'SIGTERM', result.stderr);
  await delay(300);
  for (const harness of harnesses) {
    assert.throws(() => process.kill(harness, 0), { code: 'ESRCH' }, `the harness ${harness} is left`);
  }
});

test('a step of a group past its time limit is ended while the other ends on its own', async (testContext) => {
  const { base, write, started, answer, waits, pidOf } = groupProject(testContext);
  const definition = structuredClone(GROUP_DEFINITION);
  definition.steps[0].parallel.steps[0].timeoutMinutes = 0.02;
  write('definitions/group.json', JSON.stringify(definition));
  answer('a', claudePrinted(responseOf(DONE)));
  answer('b', opencodePrinted(responseOf(DONE)));
  waits('a', 60);
  waits('b', 2);

  const { ended } = started('orchestrate', '0029', '--definition', 'definitions/group.json');
  const [slow] = await Promise.all([pidOf('a'), pidOf('b')]);
  const result = await ended;

  assert.equal(result.status, 3, result.stderr);
  assert.match(result.stdout, /Step 0 stopped the run: it ran past its time limit of 0.02 minutes\./);
  assert.match(result.stdout, /step 1, reviewer, opencode, gpt: /);
  assert.throws(() => process.kill(slow, 0), { code: 'ESRCH' });
  assert.ok(!existsSync(join(runOf(base), '02-review-merger.followed.jsonl')));
});

// 0127 R18 to R21: the warning when the working tree changed while a group ran, on a git repository.

const SCRIPT = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const RULE = '!'.repeat(80);
const FIRST_RUN = Date.parse('2026-10-21T10:00:00Z');
const OPENING = `!!!! agentrite warning ${'!'.repeat(80 - '!!!! agentrite warning '.length)}`;

function inRepository(testContext) {
  const control = groupProject(testContext);
  const git = (...args) => {
    // The project holds no checker for the hooks that `refresh` installs, and no hook matters to these tests.
    const result = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: control.base,
      encoding: 'utf-8',
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  control.write('.gitignore', '/fakes/\n/bin/\n/node_modules/\n/.orchestrator/\n/.reviews/\n');
  control.write(`changes/${UNIT}/record.md`, `${APPROVED}\n## Log\n`);
  control.write('tracked.txt', 'one\n');
  git('init', '--quiet');
  git('config', 'user.name', 'Tester');
  git('config', 'user.email', 'tester@example.com');
  git('add', '-A');
  git('commit', '--quiet', '--no-verify', '-m', 'Begin');
  for (const slot of ['a', 'b', 'm']) {
    control.answer(slot, slot === 'b' ? opencodePrinted(responseOf(DONE)) : claudePrinted(responseOf(DONE)));
  }
  const stateOf = () => JSON.parse(readFileSync(join(runOf(control.base), 'state.json'), 'utf-8'));
  const run = () => control.agentriteAt(FIRST_RUN, 'orchestrate', '0029', '--definition', 'definitions/group.json');
  // A resume that starts `minute` minutes after the first run, since runs of one second share a directory.
  const resume = (minute, ...words) =>
    control.agentriteAt(FIRST_RUN + minute * 60_000, 'orchestrate', '0029', '--resume', ...words);
  return { ...control, git, stateOf, run, resume };
}

const occurrences = (text, part) => text.split(part).length - 1;

test('a step that commits an entry of the record with log gives no warning', (testContext) => {
  const { base, before, run, stateOf, git } = inRepository(testContext);
  before(
    'a',
    `"${process.execPath}" "${SCRIPT}" log 0029 --author x --text "An entry." --message "Record it" ` +
      '>"$FAKE_DIR/log.out" 2>&1\n',
  );

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  assert.ok(!result.stdout.includes(RULE), result.stdout);
  assert.deepEqual(stateOf().warnings, []);
  const logged = readFileSync(join(base, 'fakes', 'log.out'), 'utf-8');
  assert.equal(git('log', '-1', '--format=%s').trim(), 'feature-0029 Record it', logged);
});

test('a step that edits a tracked file gives the warning at once and again after the report', (testContext) => {
  const { before, run, stateOf } = inRepository(testContext);
  before('a', 'echo two >> tracked.txt\n');

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  assert.equal(occurrences(result.stdout, OPENING), 2, result.stdout);
  assert.equal(occurrences(result.stdout, `${RULE}\n`), 2, result.stdout);
  assert.ok(!result.stdout.includes('\x1b[1;33m'), 'a pipe gets plain characters');
  const lines = result.stdout.split('\n');
  const first = lines.indexOf(OPENING);
  const last = lines.lastIndexOf(OPENING);
  const mergerDone = lines.findIndex((line) => line.startsWith('step 2, review-merger') && line.includes(': done'));
  assert.ok(first < mergerDone && mergerDone < last, 'once found, and again after the end report');
  assert.deepEqual(lines.slice(first + 1, first + 4), [
    'The working tree changed while steps 0 (reviewer), 1 (reviewer) ran at the same time, although their roles ' +
      'are parallelizable.',
    'Paths whose uncommitted change differs:',
    '  tracked.txt',
  ]);
  assert.deepEqual(stateOf().warnings, [{ steps: [0, 1], commits: [], paths: ['tracked.txt'], more: 0 }]);
});

test('a step that commits a file other than the record gives the warning naming the commit', (testContext) => {
  const { before, run, stateOf } = inRepository(testContext);
  before('b', 'echo x > other.txt && git add other.txt && git commit -q -m "Add other"\n');

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  const [warning] = stateOf().warnings;
  assert.deepEqual(warning.steps, [0, 1]);
  assert.match(warning.commits[0], /^[0-9a-f]{7} Add other$/);
  assert.deepEqual([warning.paths, warning.more], [[], 0]);
  assert.ok(result.stdout.includes(`Commits that change a file other than record.md:\n  ${warning.commits[0]}\n`));
});

test('a file written under .reviews, and a path changed before and left as it was, give no warning', (testContext) => {
  const { base, before, run, stateOf } = inRepository(testContext);
  writeFileSync(join(base, 'tracked.txt'), 'edited before the run\n');
  before('a', 'mkdir -p .reviews/0029 && echo finding > .reviews/0029/review.md\n');

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  assert.ok(!result.stdout.includes(RULE), result.stdout);
  assert.deepEqual(stateOf().warnings, []);
});

// 0127 R24: which steps of a group a resume reruns, and how it runs them.

const outcomeText = (overrides = {}) => JSON.stringify({ ...DONE, ...overrides }, null, 2);
const groupStep = (number, overrides = {}) => ({
  number,
  ran: true,
  stop: null,
  until: null,
  outcome: outcomeText(),
  ...overrides,
});

test('after a stop by a step the resume reruns the steps that stopped the run and keeps the others', () => {
  const steps = [groupStep(4, { outcome: 'kept 4' }), groupStep(5, { stop: 'questions' }), groupStep(6)];
  assert.deepEqual(groupResume(steps, false), {
    numbers: [4, 5, 6],
    kept: new Map([
      [0, 'kept 4'],
      [2, steps[2].outcome],
    ]),
  });
});

test('after a repeat ran out the resume reruns the steps whose outcome kept until from holding', () => {
  const steps = [
    groupStep(0, { until: true, outcome: 'zero' }),
    groupStep(1, { until: false }),
    groupStep(2, { until: true }),
  ];
  const { numbers, kept } = groupResume(steps, false);
  assert.deepEqual(numbers, [0, 1, 2]);
  assert.deepEqual([...kept.keys()], [0, 2]);
});

test('the resume keeps nothing when the code changed, and none when no step is one to rerun', () => {
  const stopped = [groupStep(0), groupStep(1, { stop: 'questions' })];
  assert.equal(groupResume(stopped, true).kept.size, 0);
  assert.equal(groupResume([groupStep(0), groupStep(1)], false).kept.size, 0);
});

test('a step with no outcome to keep is rerun', () => {
  const steps = [groupStep(0, { outcome: null }), groupStep(1, { stop: 'none', outcome: null })];
  assert.equal(groupResume(steps, false).kept.size, 0);
});

test('groupState gives the places of the last group with each its own number, stop, until and outcome', async () => {
  const noBlock = result({ response: 'No block.', session: 'session-a' });
  const run = await started({ steps: [group(reviewer('a'), reviewer('b')), merger()] });
  await run.settle(0, noBlock);
  await run.settle(1, withFindings(MINOR));
  await run.settle(2, done({ questions: ['Which?'] }));
  const { ran, end } = await run.finished;
  assert.equal(end.by, 'questions');
  const state = groupState(ran, end, 'f'.repeat(40));
  assert.equal(state.commit, 'f'.repeat(40));
  assert.deepEqual([state.item, state.round, state.index], [0, null, null]);
  assert.deepEqual(
    state.steps.map(({ number, ran: didRun, stop, until }) => [number, didRun, stop, until]),
    [
      [0, true, 'questions', null],
      [1, true, null, null],
    ],
  );
  assert.equal(JSON.parse(state.steps[1].outcome).findings.length, 1);
});

test('a resume reruns the steps of a group under their numbers and keeps the others, the group judged', async () => {
  const kept = outcomeText({ summary: 'Kept.' });
  const position = {
    item: 0,
    round: undefined,
    index: undefined,
    number: 2,
    sessions: new Map(),
    group: { numbers: [0, 1], kept: new Map([[0, kept]]) },
  };
  const control = controlled();
  const finished = orchestrate({ steps: [group(reviewer('a'), reviewer('b')), merger()] }, control.effects, position);
  await delay(5);
  assert.deepEqual(control.events, ['started 1']);
  await control.settle(1, done());
  await control.settle(2, done());
  const { ran, end } = await finished;
  assert.deepEqual(end, { kind: 'complete' });
  assert.deepEqual(
    ran.map(({ planned, kept: isKept }) => [planned.number, planned.rerun, isKept === true]),
    [
      [0, false, true],
      [1, true, false],
      [2, false, false],
    ],
  );
  assert.equal(ran[0].reading.outcome.summary, 'Kept.');
  assert.match(ranTable(ran), /^0 +reviewer +opencode +a +kept$/m);
  assert.deepEqual(control.events, ['started 1', 'ended 1', 'group ended 1', 'started 2', 'ended 2']);
});

test('a kept step stands with its outcome in the judging of the group and in until', async () => {
  const kept = outcomeText({ findings: [BLOCKING] });
  const position = {
    item: 0,
    round: { at: 1, of: 1 },
    index: 0,
    number: 2,
    sessions: new Map(),
    group: { numbers: [0, 1], kept: new Map([[0, kept]]) },
  };
  const control = controlled();
  const definition = {
    steps: [{ repeat: { times: 1, until: 'no-blocking-findings', steps: [group(reviewer('a'), reviewer('b'))] } }],
  };
  const finished = orchestrate(definition, control.effects, position);
  await delay(5);
  await control.settle(1, done());
  const { end } = await finished;
  assert.equal(end.kind, 'ran-out');
  assert.deepEqual(
    end.unheld.map(({ planned }) => planned.number),
    [0],
  );
});

test('the asks again of the rerun steps are numbered after the highest number of the group', async () => {
  const position = {
    item: 0,
    round: undefined,
    index: undefined,
    number: 3,
    sessions: new Map(),
    group: { numbers: [0, 1, 2], kept: new Map([[0, outcomeText()]]) },
  };
  const control = controlled();
  const finished = orchestrate(
    { steps: [group(reviewer('a'), reviewer('b'), reviewer('c'))] },
    control.effects,
    position,
  );
  await delay(5);
  await control.settle(1, result({ response: 'No block.', session: 'session-b' }));
  await control.settle(2, done());
  assert.deepEqual(control.events.slice(-2), ['group ended 1,2', 'started 3 again']);
  await control.settle(3, done());
  const { ran } = await finished;
  assert.deepEqual(
    ran.map(({ planned }) => [planned.number, planned.asked]),
    [
      [0, false],
      [1, false],
      [2, false],
      [3, true],
    ],
  );
});

// 0127 R24 end to end: a run stopped at a step of a group, resumed.

const QUESTIONS = { ...DONE, questions: ['Which one?'] };
const WORDS = 'Take the second reading.';

const answers = (answer, { a = DONE, b = DONE, m = DONE }) => {
  answer('a', claudePrinted(responseOf(a)));
  answer('b', opencodePrinted(responseOf(b)));
  answer('m', claudePrinted(responseOf(m)));
};

const callCount = (calls) => calls().length;

test('a resume reruns the step that stopped the run under its number and keeps the other', (testContext) => {
  const { base, answer, calls, stateOf, run, resume } = inRepository(testContext);
  answers(answer, { b: QUESTIONS });
  assert.equal(run().status, 3);
  const stopped = stateOf();
  assert.equal(stopped.group.steps[0].ran, true);
  assert.equal(stopped.group.steps[1].stop, 'questions');
  assert.match(stopped.group.commit, /^[0-9a-f]{40}$/);
  answers(answer, {});

  const result = resume(1, '--prompt', WORDS);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(callCount(calls), 4, 'step 1 and the merger ran, step 0 did not');
  const [, , rerun, merger] = calls();
  assert.ok(rerun.prompt.includes(`slot=b`) && rerun.prompt.includes(WORDS), rerun.prompt);
  assert.ok(merger.prompt.includes('slot=m') && !merger.prompt.includes(WORDS));
  const lines = result.stdout.split('\n');
  assert.match(lines[0], /^Resuming the run \.orchestrator\/.+\/ at step 1, reviewer, opencode, gpt$/);
  assert.ok(lines.includes('step 1, reviewer, opencode, gpt: started'), result.stdout);
  assert.ok(!lines.some((line) => line.startsWith('step 0, ')), 'a kept step prints no line of its own');
  assert.match(result.stdout, /^0 +reviewer +claude +opus +kept$/m);
  assert.match(result.stdout, /^2 +review-merger +claude +opus +\d+m \d\ds$/m);
  const { group, resumes, steps } = stateOf();
  assert.ok(resumes.startsWith('2'), 'the run names the one it resumes');
  // Unit 0142, R1: the kept step 0 is not among the steps the resume started.
  assert.deepEqual(
    steps.map(({ number, role }) => [number, role]),
    [
      [1, 'reviewer'],
      [2, 'review-merger'],
    ],
  );
  assert.deepEqual(
    group.steps.map(({ number, ran }) => [number, ran]),
    [
      [0, false],
      [1, true],
    ],
  );
  assert.ok(existsSync(join(runOf(base), '01-reviewer.outcome.json')));
  assert.ok(!existsSync(join(runOf(base), '00-reviewer.outcome.json')));
});

test('a commit outside the unit directory before the resume reruns every step of the group', (testContext) => {
  const { base, answer, calls, git, run, resume } = inRepository(testContext);
  answers(answer, { b: QUESTIONS });
  assert.equal(run().status, 3);
  writeFileSync(join(base, 'other.txt'), 'changed code\n');
  git('add', 'other.txt');
  git('commit', '--quiet', '--no-verify', '-m', 'Change the code');
  answers(answer, {});

  const result = resume(1, '--prompt', WORDS);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(callCount(calls), 5, 'both steps of the group and the merger ran again');
  const [, , first, second] = calls();
  assert.ok(first.prompt.includes(WORDS) && second.prompt.includes(WORDS));
  const [opening] = result.stdout.split('\n');
  assert.match(opening, / at step 0, reviewer, claude, opus; step 1, reviewer, opencode, gpt$/);
  assert.ok(!result.stdout.includes('kept'), result.stdout);
});

test('a resume that stops at the group again is resumed in turn with the same numbers', (testContext) => {
  const { base, answer, calls, stateOf, run, resume } = inRepository(testContext);
  answers(answer, { b: QUESTIONS });
  assert.equal(run().status, 3);
  const firstResume = resume(1);
  assert.equal(firstResume.status, 3, firstResume.stderr);
  assert.equal(callCount(calls), 3, 'only the step that stopped ran again');
  assert.deepEqual(
    stateOf().group.steps.map(({ number, ran }) => [number, ran]),
    [
      [0, false],
      [1, true],
    ],
  );
  answers(answer, {});

  const result = resume(2);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(callCount(calls), 5);
  assert.match(result.stdout.split('\n')[0], / at step 1, reviewer, opencode, gpt$/);
  assert.match(result.stdout, /^0 +reviewer +claude +opus +kept$/m);
  assert.ok(existsSync(join(runOf(base), '01-reviewer.outcome.json')));
  assert.ok(existsSync(join(runOf(base), '02-review-merger.outcome.json')));
});

test('a repeat that ran out after a group is resumed by rerunning the steps that kept until', (testContext) => {
  const { base, write, read, agentrite, answer, calls, stateOf, git, run, resume } = inRepository(testContext);
  const settings = JSON.parse(read('agentrite.json'));
  settings.roles.checker = 'rules/checker.md';
  write('agentrite.json', JSON.stringify(settings, null, 2));
  write('rules/checker.md', '---\ndescription: Checks one thing.\nparallelizable: true\n---\n\n# Checker\n');
  assert.equal(agentrite('refresh').status, 0);
  git('add', '-A');
  git('commit', '--quiet', '--no-verify', '-m', 'Add the checker');
  const checker = (harness, model, slot) => ({ role: 'checker', harness, model, prompt: `Check, slot=${slot}.` });
  const definition = {
    steps: [
      {
        repeat: {
          name: 'review',
          times: 1,
          until: 'no-blocking-findings',
          steps: [{ parallel: { steps: [checker('claude', 'opus', 'a'), checker('opencode', 'gpt', 'b')] } }],
        },
      },
    ],
  };
  write('definitions/group.json', JSON.stringify(definition));
  answers(answer, { b: { ...DONE, findings: [BLOCKING] } });

  const stopped = run();

  assert.equal(stopped.status, 3, stopped.stderr);
  assert.deepEqual(
    stateOf().group.steps.map(({ stop, until }) => [stop, until]),
    [
      [null, true],
      [null, false],
    ],
  );
  answers(answer, {});

  const result = resume(1, '--prompt', WORDS);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(callCount(calls), 3, 'only the step whose outcome kept until from holding ran again');
  assert.ok(calls()[2].prompt.includes('slot=b') && calls()[2].prompt.includes(WORDS));
  assert.match(result.stdout, /^0 +checker +claude +opus +kept$/m);
  assert.ok(existsSync(join(runOf(base), '01-checker.outcome.json')));
});

test('with --follow the warning is printed between the frames of the steps, apart by a blank line', (testContext) => {
  const { before, agentriteAt } = inRepository(testContext);
  before('a', 'echo two >> tracked.txt\n');

  const result = agentriteAt(FIRST_RUN, 'orchestrate', '0029', '--definition', 'definitions/group.json', '--follow');

  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.split('\n');
  const opening = lines.indexOf(OPENING);
  assert.ok(lines[opening - 1].startsWith('=====') || lines[opening - 1] === '', result.stdout);
  const closing = lines.indexOf(RULE, opening);
  assert.equal(lines[closing + 1], '', 'a blank line follows the closing rule');
  assert.ok(lines[closing + 2].startsWith('==== agentrite'), 'the frame of the next step follows');
});

test('a step that stages an edit made before the run gives no warning', (testContext) => {
  const { base, before, run, stateOf } = inRepository(testContext);
  writeFileSync(join(base, 'tracked.txt'), 'edited before the run\n');
  before('a', 'git add tracked.txt\n');

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  assert.ok(!result.stdout.includes(RULE), result.stdout);
  assert.deepEqual(stateOf().warnings, []);
});

// The end report of a stop by a step of a group.

test('a step of a group that stops for questions gives its blocking findings still open as well', async () => {
  const { report } = await reportOf({ steps: [group(reviewer('a'), reviewer('b')), merger()] }, [
    done({ summary: 'Asked.', questions: ['Which one?'], findings: [BLOCKING] }),
    done(),
  ]);
  const from = report.indexOf('Step 0:');
  assert.deepEqual(report.slice(from, from + 6), [
    'Step 0:',
    'Summary: Asked.',
    'Blocking findings still open:',
    '  S1: R1 is not met',
    'Questions:',
    '  - Which one?',
  ]);
});

test('the refused calls of an ask again are those of the group step it asked, not of its neighbor', async () => {
  const refusedBy = (command) => ({ kind: 'call', time: 0, tool: 'Bash', command });
  const noBlock = result({ response: 'No block.', session: 'session-a', refused: [refusedBy('npm run a')] });
  const neighbor = done();
  neighbor.refused = [refusedBy('npm run b')];
  const { report } = await reportOf({ steps: [group(reviewer('a'), reviewer('b', { harness: 'claude' }))] }, [
    noBlock,
    neighbor,
    done({ questions: ['Which one?'] }),
  ]);
  const text = report.join('\n');
  assert.ok(text.includes('npm run a'), text);
  assert.ok(!text.includes('npm run b'), text);
});

test('a step that makes a file executable that was dirty before the run gives the warning', (testContext) => {
  const { base, before, git, run, stateOf } = inRepository(testContext);
  writeFileSync(join(base, 'tracked.txt'), 'edited before the run\n');
  git('add', 'tracked.txt');
  const chmod = spawnSync('sh', ['-c', 'command -v chmod'], { encoding: 'utf-8' }).stdout.trim();
  symlinkSync(chmod, join(base, 'bin', 'chmod'));
  before('a', 'chmod +x tracked.txt\n');

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(stateOf().warnings.map(({ paths }) => paths), [['tracked.txt']]);
});

test('the executable bit is the owner bit, as git reads the mode, and no other', (testContext) => {
  const { base, before, git, run, stateOf } = inRepository(testContext);
  for (const name of ['owner.txt', 'group.txt']) writeFileSync(join(base, name), 'one\n');
  git('add', 'owner.txt', 'group.txt');
  git('commit', '--quiet', '--no-verify', '-m', 'Add two files');
  for (const name of ['owner.txt', 'group.txt']) writeFileSync(join(base, name), 'edited before the run\n');
  git('add', 'owner.txt', 'group.txt');
  chmodSync(join(base, 'owner.txt'), 0o654);
  const chmod = spawnSync('sh', ['-c', 'command -v chmod'], { encoding: 'utf-8' }).stdout.trim();
  symlinkSync(chmod, join(base, 'bin', 'chmod'));
  before('a', 'chmod 754 owner.txt\nchmod 654 group.txt\n');

  const result = run();

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(stateOf().warnings.map(({ paths }) => paths), [['owner.txt']]);
});

// Unit 0149: --rounds with a resume of a repeat that ran out at a group, and of one that opens with a group.

function withChecker(testContext, items) {
  const context = inRepository(testContext);
  const settings = JSON.parse(context.read('agentrite.json'));
  settings.roles.checker = 'rules/checker.md';
  context.write('agentrite.json', JSON.stringify(settings, null, 2));
  context.write('rules/checker.md', '---\ndescription: Checks one thing.\nparallelizable: true\n---\n\n# Checker\n');
  assert.equal(context.agentrite('refresh').status, 0);
  context.git('add', '-A');
  context.git('commit', '--quiet', '--no-verify', '-m', 'Add the checker');
  context.write('definitions/group.json', JSON.stringify({ steps: items }));
  return context;
}

const checker = (harness, model, slot) => ({ role: 'checker', harness, model, prompt: `Check, slot=${slot}.` });
const checkers = { parallel: { steps: [checker('claude', 'opus', 'a'), checker('opencode', 'gpt', 'b')] } };
const BLOCKED = { ...DONE, findings: [BLOCKING] };

test('a repeat that ran out in a group, given --rounds, starts the next round with the words', (testContext) => {
  const context = withChecker(testContext, [
    { repeat: { name: 'review', times: 1, until: 'no-blocking-findings', steps: [checkers] } },
  ]);
  const { answer, calls, run, resume, stateOf } = context;
  answers(answer, { a: BLOCKED, b: BLOCKED });
  assert.equal(run().status, 3);
  answers(answer, {});

  const result = resume(1, '--rounds', 'review=2', '--prompt', WORDS);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(callCount(calls), 4, 'no step of the group ran again as a rerun, and the next round ran both');
  const lines = result.stdout.split('\n');
  assert.match(
    lines[0],
    / at step 2, round 2 of 2, checker, claude, opus; step 3, round 2 of 2, checker, opencode, gpt$/,
  );
  for (const call of calls().slice(2)) assert.ok(call.prompt.includes(WORDS), call.prompt);
  assert.ok(calls()[2].prompt.includes('slot=a') || calls()[3].prompt.includes('slot=a'));
  assert.deepEqual(stateOf().rounds, { review: 2 });
  assert.deepEqual(
    stateOf().steps.map(({ number, round }) => [number, round]),
    [
      [2, 2],
      [3, 2],
    ],
  );
});

test('a repeat that ran out after a group and a merger, given --rounds, reruns no step of the group', (testContext) => {
  const context = inRepository(testContext);
  const { base, answer, calls, resume, stateOf } = context;
  context.write(
    'definitions/group.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 1,
            until: 'no-blocking-findings',
            steps: [GROUP_DEFINITION.steps[0], GROUP_DEFINITION.steps[1]],
          },
        },
      ],
    }),
  );
  answers(answer, { m: BLOCKED });
  assert.equal(context.run().status, 3);
  answers(answer, {});

  const result = resume(1, '--rounds', 'review=2');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(callCount(calls), 6);
  assert.match(
    result.stdout.split('\n')[0],
    / at step 3, round 2 of 2, reviewer, claude, opus; step 4, round 2 of 2, reviewer,/,
  );
  assert.deepEqual(
    stateOf().steps.map(({ number }) => number),
    [3, 4, 5],
  );
  assert.ok(existsSync(join(runOf(base), '03-reviewer.followed.jsonl')));
});
