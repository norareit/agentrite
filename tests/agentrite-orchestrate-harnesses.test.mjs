// Codex, the relayed stream, Junie, Antigravity CLI, Copilot CLI and the sessions of other harnesses.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { lineSplitter, relayStandardError } from '../scripts/agentrite.mjs';
import { askAgainRequest } from '../scripts/agentrite-outcome.mjs';
import {
  DONE,
  FAKE_HARNESS,
  SETTINGS,
  UNIT,
  AGY_CONVERSATION,
  agyPrinted,
  CODEX_THREAD,
  codexPrinted,
  project,
  responseOf,
  JUNIE_SESSION,
  juniePrinted,
  copilotPrinted,
} from './orchestrate-project.mjs';
import { answerDefault, runDirectoryOf, stepLines, REQUEST_LINE } from './orchestrate-helpers.mjs';

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');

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
