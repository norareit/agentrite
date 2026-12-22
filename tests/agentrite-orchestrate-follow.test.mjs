// `--follow`, and the standard error of a step.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { CLOSING_RULE, OPENING_RULE } from '../scripts/agentrite-orchestrate.mjs';
import { instantOf } from '../scripts/agentrite.mjs';
import { DONE, claudePrinted, project, responseOf } from './orchestrate-project.mjs';
import { HEARTBEAT_FORM, dim, runDirectoryOf, stepLines, gone, ONE_STEP } from './orchestrate-helpers.mjs';

// Unit 0075, R3, R4, R9 to R11, R15: a run followed with --follow, and one without it, of a step in each harness.

const FOLLOWED = {
  steps: [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-6' },
    { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.1-sol' },
  ],
};
const IMPLEMENTER_HEAD = 'step 0, implementer, claude, claude-sonnet-5-6';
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
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-6', session: 'claude-session' },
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
