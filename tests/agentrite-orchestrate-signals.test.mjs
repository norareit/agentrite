// The process group of a step, the signals passed on and the time limit.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { DONE, UUID, claudePrinted, opencodePrinted, project, responseOf } from './orchestrate-project.mjs';
import { runDirectoryOf, stepLines, gone, ONE_STEP } from './orchestrate-helpers.mjs';

// R9, R12 of unit 0069: a step in a process group of its own, and the signals the command passes on to it.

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
