// Where `.orchestrator` is written, a step that ignores SIGTERM, the records of runs, the form of a session and a
// harness's error by the command.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseDefinition } from '../scripts/agentrite-definition.mjs';
import { isSession, orchestrate } from '../scripts/agentrite-orchestrate.mjs';
import { DONE, LN, MV, UNIT, claudePrinted, opencodePrinted, project, responseOf } from './orchestrate-project.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import {
  done,
  runDirectoryOf,
  gone,
  ONE_STEP,
  minutesLater,
  runOf,
  stoppedRun,
  resume,
  stateOf,
  startedLines,
  IMPLEMENTER_ROUND_1,
  REVIEWER_ROUND_1,
  writeRun,
  resumeRefused,
  STARTED_RUN,
  NOT_MADE,
  TWO_STEPS,
} from './orchestrate-helpers.mjs';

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
