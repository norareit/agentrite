// The status of a run by OSC 7501.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import {
  callLabel,
  callText,
  endError,
  endLine,
  endReport,
  endState,
  followedLine,
  followedText,
  startedMessage,
  ownDirectoryName,
  terminalTitle,
  stepLine,
} from '../scripts/agentrite-orchestrate.mjs';
import { APPROVED, DONE, LN, MV, UNIT, claudePrinted, onBranch, project, responseOf } from './orchestrate-project.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { TERMINAL_SKIP } from './terminal-skip.mjs';
import {
  DEFAULT,
  done,
  blocked,
  runWith,
  reviewer,
  WHERE,
  reportOf,
  TIMED_OUT,
  dim,
  call,
  runDirectoryOf,
  gone,
  ONE_STEP,
  TWO_STEPS,
} from './orchestrate-helpers.mjs';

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
