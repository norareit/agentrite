// What is printed of a step, refused calls, harness errors, the lines of a resume, the usage and the parsing of the
// arguments.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  callLabel,
  callText,
  clockTime,
  endError,
  endLine,
  exitStatus,
  followedLine,
  followedText,
  CLOSING_RULE,
  framedOutput,
  followPrinter,
  OPENING_RULE,
  plainOutput,
  oneLine,
  openingLine,
  orchestrateUsage,
  parseOrchestrateArgs,
  stepLine,
  timedItems,
} from '../scripts/agentrite-orchestrate.mjs';
import { instantOf } from '../scripts/agentrite.mjs';
import { harnessNamed } from '../scripts/agentrite-harness.mjs';
import { junie as junieHarness } from '../scripts/harnesses/junie.mjs';
import { opencode as opencodeHarness } from '../scripts/harnesses/opencode.mjs';
import {
  DEFAULT,
  done,
  blocked,
  runWith,
  reviewer,
  ended,
  WHERE,
  WHERE_LINES,
  reportOf,
  TIMED_OUT,
  dim,
  NO_LABEL,
  call,
  NO_ERROR_LINE,
  resumeLine,
  USAGE_FORM,
} from './orchestrate-helpers.mjs';

// Unit 0075, R5 to R7: what is printed of a step that is followed.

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

const PARSED = {
  definition: undefined,
  skipPermissions: false,
  follow: false,
  resume: false,
  stale: false,
  prompt: undefined,
  overrides: {},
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

// Unit 0199, R1, R9
test('parseOrchestrateArgs takes --stale with --resume alone, and orchestrateUsage says what it does', () => {
  assert.deepEqual(parseOrchestrateArgs(['0029', '--resume', '--stale']), {
    unit: '0029',
    ...PARSED,
    resume: true,
    stale: true,
  });
  assert.deepEqual(parseOrchestrateArgs(['--stale', '0029', '--prompt=Go.', '--rounds', 'review=5', '--resume']), {
    unit: '0029',
    ...PARSED,
    resume: true,
    stale: true,
    prompt: 'Go.',
    rounds: { review: 5 },
  });
  for (const [args, line] of [
    [['0029', '--stale'], '--stale is taken only with --resume'],
    [['0029', '--resume', '--stale=yes'], '--stale takes no value'],
  ]) {
    assert.throws(
      () => parseOrchestrateArgs(args),
      (error) => error.message.startsWith(`${line}\n${USAGE_FORM}`),
      args.join(' '),
    );
  }
  assert.ok(
    orchestrateUsage()
      .split('\n')
      .some((usage) => usage.startsWith('  --stale              with --resume, ')),
    orchestrateUsage(),
  );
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
