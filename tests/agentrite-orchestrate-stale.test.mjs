// `--resume --stale`, the resume of a run that ended without writing its end.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { heartbeatText } from '../scripts/agentrite.mjs';
import { GROUP_REQUEST, outcomeRequest, RESUMED } from '../scripts/agentrite-outcome.mjs';
import {
  APPROVED,
  BLOCKING,
  DONE,
  SETTINGS,
  UNIT,
  claudePrinted,
  onBranch,
  opencodePrinted,
  project,
  responseOf,
} from './orchestrate-project.mjs';
import {
  IMPLEMENTER_PROMPT,
  IMPLEMENTER_ROUND_1,
  NO_OUTCOME,
  ONE_STEP,
  OPTED_OUT,
  STARTED_AT,
  STARTED_RUN,
  TRY_BRANCH,
  filesOf,
  firstLine,
  minutesLater,
  rerunPrompt,
  resume,
  resumeRefused,
  runOf,
  snapshot,
  startedLines,
  stateOf,
  stoppedRun,
  turnStale,
  writeRun,
} from './orchestrate-helpers.mjs';
import { groupRepository } from './orchestrate-group-project.mjs';

// The sentences of a stale resume, as the unit states them.
const STALE_RESUMED =
  "The human resumed the run of AgentRite's orchestrator after the run ended without an end of its own, at this " +
  'step or at a step of the same group. What the run did until then may stand in the tree.';

// Each run a command writes here has a heartbeat of its minute, so a resume of it once stale runs 2 minutes later.

const resumeStale = (context, minutes, ...args) => resume(context, minutes, '--stale', ...args);

const printed = (response = DONE, session = undefined) => claudePrinted(responseOf(response), session);
const reviewed = (response = DONE) => opencodePrinted(responseOf(response));
const QUESTIONS = { ...DONE, questions: ['Which?'] };
const FINDINGS = { ...DONE, findings: [BLOCKING] };

const PLANNER = 'step 0, planner, claude, claude-opus-5-6, effort medium';
const IMPLEMENTER_ROUND_2 = 'step 3, round 2 of 3, implementer, claude, claude-sonnet-5-6, effort medium';
const resuming = (run, head) => `Resuming the run ${run.directory}/ at ${head}`;

// R1, R2, R6: a run killed.

test('the run a killed command leaves is stale, and --resume --stale reruns its step', async (testContext) => {
  const context = project(testContext);
  const { base, write, started, agentriteAt, answer, waits, pidOf, calls } = context;
  write('one.json', JSON.stringify(ONE_STEP));
  onBranch(base, TRY_BRANCH);
  waits(1, 60);
  const { child, exited } = started('orchestrate', '0029', '--definition', 'one.json');
  const harness = await pidOf(1);
  process.kill(child.pid, 'SIGKILL');
  await exited;
  process.kill(harness, 'SIGKILL');
  const [name] = readdirSync(join(base, '.orchestrator', UNIT));
  const killed = { name, directory: `.orchestrator/${UNIT}/${name}` };
  const filesUnder = () => filesOf(context, killed).map((file) => [file, context.read(`${killed.directory}/${file}`)]);
  const before = filesUnder();
  const later = Date.now() + 120_000;

  const [listed] = JSON.parse(agentriteAt(later, 'runs', '--json').stdout).runs;
  assert.deepEqual([listed.state, listed.ended], ['stale', null]);
  answer(2, printed());

  const result = agentriteAt(later, 'orchestrate', '0029', '--resume', '--stale');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(firstLine(result.stdout), resuming(killed, 'step 0, implementer, claude, claude-sonnet-5-6'));
  assert.equal(calls().length, 2);
  assert.deepEqual(filesUnder(), before);
});

// R1, R2, R4, R6: a stale run at a step outside a group.

test('a stale run at a step with no session held starts a new one, told the words of a stale resume', (testContext) => {
  const context = stoppedRun(testContext, [printed(QUESTIONS)]);
  const { answer, calls, stopped } = context;
  turnStale(context, stopped, { sessions: [] });
  answer(2, printed());
  answer(3, printed());
  answer(4, reviewed());

  const result = resumeStale(context, 2);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(firstLine(result.stdout), resuming(stopped, PLANNER));
  const [, rerun, implementer] = calls();
  assert.ok(rerun.options.includes('--session-id'), rerun.options.join(' '));
  assert.ok(!rerun.options.includes('--resume'), rerun.options.join(' '));
  assert.equal(rerun.prompt, rerunPrompt(STALE_RESUMED, outcomeRequest(undefined)));
  assert.equal(implementer.prompt, rerunPrompt(IMPLEMENTER_PROMPT, outcomeRequest({ at: 1, of: 3 })));
  assert.ok(filesOf(context, runOf(2)).includes('00-planner.outcome.json'));
});

test('a stale run in a round is rerun in its round and session, with the words of --prompt', (testContext) => {
  const context = stoppedRun(testContext, [
    printed(),
    printed(DONE, 'implementer-session'),
    reviewed(FINDINGS),
    printed(QUESTIONS, 'implementer-session'),
  ]);
  const { answer, calls, stopped } = context;
  turnStale(context, stopped);
  answer(5, printed(DONE, 'implementer-session'));
  answer(6, reviewed());

  const result = resumeStale(context, 2, '--prompt', 'Go on.');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(firstLine(result.stdout), resuming(stopped, IMPLEMENTER_ROUND_2));
  const [rerun, reviewer] = calls().slice(4);
  assert.deepEqual(rerun.options.slice(-2), ['--resume', 'implementer-session']);
  assert.equal(rerun.prompt, rerunPrompt(IMPLEMENTER_PROMPT, 'Go on.', outcomeRequest({ at: 2, of: 3 })));
  assert.ok(!reviewer.prompt.includes('Go on.') && !reviewer.prompt.includes(STALE_RESUMED), reviewer.prompt);
  assert.ok(filesOf(context, runOf(2)).includes('03-implementer.outcome.json'));
});

test('a stale run at an ask again is resumed at the step asked, numbered as it, as a rerun', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const { answer, calls, stopped } = context;
  turnStale(context, stopped);
  answer(4, printed());
  answer(5, reviewed());

  const result = resumeStale(context, 2);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(firstLine(result.stdout), resuming(stopped, IMPLEMENTER_ROUND_1));
  const [, , , rerun] = calls();
  assert.deepEqual(rerun.options.slice(-2), ['--resume', 'implementer-session']);
  assert.equal(rerun.prompt, rerunPrompt(IMPLEMENTER_PROMPT, STALE_RESUMED, outcomeRequest({ at: 1, of: 3 })));
  assert.ok(filesOf(context, runOf(2)).includes('01-implementer.outcome.json'));
});

test('a stale run at a step that had ended reruns it in its session', (testContext) => {
  const context = project(testContext);
  const { base, write, agentriteAt, answer, calls } = context;
  write('one.json', JSON.stringify(ONE_STEP));
  onBranch(base, TRY_BRANCH);
  answer(1, printed(DONE, 'implementer-session'));
  assert.equal(agentriteAt(minutesLater(0), 'orchestrate', '0029', '--definition', 'one.json').status, 0);
  turnStale(context, runOf(0));
  answer(2, printed({ ...DONE, summary: 'Again.' }, 'implementer-session'));

  const result = resumeStale(context, 2);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(calls()[1].options.slice(-2), ['--resume', 'implementer-session']);
  assert.ok(result.stdout.includes('\nSummary: Again.\n'), result.stdout);
});

// R3, R4: a stale run at a group.

const GROUP_HEADS = 'step 0, reviewer, claude, opus; step 1, reviewer, opencode, gpt';

// The group's repository on the unit's branch.
function staleGroupProject(testContext) {
  const context = groupRepository(testContext);
  context.git('checkout', '--quiet', '-b', TRY_BRANCH);
  const answers = ({ claude = DONE, opencode = DONE } = {}) => {
    context.answer('a', printed(claude));
    context.answer('b', reviewed(opencode));
  };
  const run = () =>
    context.agentriteAt(minutesLater(0), 'orchestrate', '0029', '--definition', 'definitions/group.json');
  return { ...context, answers, run };
}

// The resume at the group reran both steps under their numbers, told the words, and kept nothing.
function assertBothRerun(context, result, resumed, callsBefore) {
  assert.equal(result.status, 0, result.stderr);
  const [opening] = result.stdout.split('\n');
  assert.ok(opening.endsWith(`/ at ${GROUP_HEADS}`), opening);
  const reruns = context.calls().slice(callsBefore, callsBefore + 2);
  for (const slot of ['a', 'b']) {
    const rerun = reruns.find(({ prompt }) => prompt.includes(`slot=${slot}.`));
    assert.ok(rerun?.prompt.includes(`\n\n${STALE_RESUMED}\n\n`), rerun?.prompt);
    assert.ok(rerun.prompt.includes(GROUP_REQUEST), rerun.prompt);
  }
  assert.ok(!result.stdout.includes('kept'), result.stdout);
  const files = filesOf(context, resumed);
  for (const name of ['00-reviewer', '01-reviewer', '02-review-merger']) {
    assert.ok(files.includes(`${name}.followed.jsonl`), files.join(' '));
  }
}

const continued = (context, callsBefore) =>
  context
    .calls()
    .slice(callsBefore, callsBefore + 2)
    .map(({ options }) => options.some((option) => option === '--resume' || option === '--session'))
    .sort();

test('a stale run at a group of which one step had ended reruns both', (testContext) => {
  const context = staleGroupProject(testContext);
  context.answers({ opencode: QUESTIONS });
  assert.equal(context.run().status, 3);
  const run = runOf(0);
  turnStale(context, run, { sessions: stateOf(context, run).sessions.filter(({ harness }) => harness === 'claude') });
  rmSync(join(context.base, run.directory, '01-reviewer.outcome.json'));
  context.answers();

  const result = resumeStale(context, 2);

  assertBothRerun(context, result, runOf(2), 2);
  // The one that had ended continues its session, and the other starts a new one.
  assert.deepEqual(continued(context, 2), [false, true]);
});

test('a stale run at a group of which both had ended reruns both in their sessions', (testContext) => {
  const context = staleGroupProject(testContext);
  context.answers({ opencode: QUESTIONS });
  assert.equal(context.run().status, 3);
  turnStale(context, runOf(0));
  context.answers();

  const result = resumeStale(context, 2);

  assertBothRerun(context, result, runOf(2), 2);
  assert.deepEqual(continued(context, 2), [true, true]);
});

test('the steps of the group of a stale resume run at the same time', async (testContext) => {
  const context = staleGroupProject(testContext);
  context.answers({ opencode: QUESTIONS });
  assert.equal(context.run().status, 3);
  turnStale(context, runOf(0));
  // A command started here runs by the machine's clock, so the heartbeat is one no clock takes for recent.
  context.write(`${runOf(0).directory}/heartbeat`, heartbeatText(0));
  context.answers();
  // Longer than `pidOf` waits, so that both ids are there only when neither step waited for the other.
  context.waits('a', 60);
  context.waits('b', 60);

  const { child, exited } = context.started('orchestrate', '0029', '--resume', '--stale');
  await Promise.all([context.pidOf('a'), context.pidOf('b')]);
  process.kill(child.pid, 'SIGTERM');

  assert.equal((await exited).signal, 'SIGTERM');
});

test('a stale run at the ask again of a step of a group reruns both under the numbers they had', (testContext) => {
  const context = staleGroupProject(testContext);
  const noBlock = opencodePrinted('I give no block.');
  context.answer('b', noBlock);
  context.answer(3, noBlock);
  assert.equal(context.run().status, 3);
  assert.deepEqual(
    [stateOf(context, runOf(0)).at.asked, stateOf(context, runOf(0)).at.place],
    [true, 1],
    'the run stopped at the ask again of the second step',
  );
  turnStale(context, runOf(0));
  context.answers();

  const result = resumeStale(context, 2);

  assertBothRerun(context, result, runOf(2), 3);
});

test('a stale resume that had kept a step of the group reruns both', (testContext) => {
  const context = staleGroupProject(testContext);
  context.answers({ opencode: QUESTIONS });
  assert.equal(context.run().status, 3);
  assert.equal(resume(context, 1).status, 3);
  assert.equal(context.calls().length, 3, 'the resume kept the first step');
  turnStale(context, runOf(1));
  context.answers();

  const result = resumeStale(context, 3);

  assertBothRerun(context, result, runOf(3), 3);
});

// R5: --rounds.

test('--rounds with --resume --stale reruns the step in its round, and later resumes keep it', (testContext) => {
  const context = stoppedRun(testContext, [
    printed(),
    printed(),
    reviewed(FINDINGS),
    printed(QUESTIONS, 'implementer-session'),
  ]);
  const { answer, stopped } = context;
  turnStale(context, stopped);
  answer(5, printed(QUESTIONS, 'implementer-session'));
  const head = IMPLEMENTER_ROUND_2.replace('of 3', 'of 5');

  const result = resumeStale(context, 2, '--rounds', 'review=5');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(firstLine(result.stdout), resuming(stopped, head));
  assert.deepEqual(stateOf(context, runOf(2)).rounds, { review: 5 });
  answer(6, printed(QUESTIONS, 'implementer-session'));
  const again = resume(context, 3);
  assert.equal(firstLine(again.stdout), resuming(runOf(2), head));
  assert.deepEqual(stateOf(context, runOf(3)).rounds, { review: 5 });
});

test('a stale run in the last round is rerun with --rounds, and a further round follows', (testContext) => {
  const block = reviewed(FINDINGS);
  const context = stoppedRun(testContext, [printed(), printed(), block, printed(), block, printed(), block]);
  const { answer, calls, stopped } = context;
  turnStale(context, stopped);
  answer(8, block);
  answer(9, printed());
  answer(10, reviewed());

  const result = resumeStale(context, 2, '--rounds', 'review=4');

  assert.equal(result.status, 0, result.stderr);
  assert.match(firstLine(result.stdout), / at step 6, round 3 of 4, reviewer, /);
  assert.equal(calls().length, 10);
  assert.match(startedLines(result.stdout).at(-1), /^step 8, round 4 of 4, reviewer, /);
});

// R6, R7: the run made, and resumed in turn.

test('a stale resume runs in a directory of its own with what the stale run held, which is left', (testContext) => {
  const context = stoppedRun(testContext, [printed(), printed(QUESTIONS, 'implementer-session')], {
    args: ['--role', 'implementer=claude/claude-opus-5-6'],
  });
  const { answer, agentriteAt, read, stopped } = context;
  turnStale(context, stopped);
  const filesUnder = () => filesOf(context, stopped).map((file) => [file, read(`${stopped.directory}/${file}`)]);
  const before = filesUnder();
  answer(3, printed(DONE, 'implementer-session'));
  answer(4, reviewed());

  const result = resumeStale(context, 2);

  assert.equal(result.status, 0, result.stderr);
  const [old, made] = [stateOf(context, stopped), stateOf(context, runOf(2))];
  assert.equal(made.resumes, stopped.name);
  assert.equal(made.definition, old.definition);
  assert.deepEqual(made.overrides, old.overrides);
  assert.deepEqual(made.sessions.slice(0, old.sessions.length), old.sessions);
  assert.deepEqual(filesUnder(), before);
  const { runs } = JSON.parse(agentriteAt(minutesLater(3), 'runs', '--json').stdout);
  assert.deepEqual(
    runs.map(({ directory, state }) => [directory, state]),
    [
      [runOf(2).directory, 'ended'],
      [stopped.directory, 'stale'],
    ],
  );
});

test('a run made with --resume --stale that turns stale is resumed with --resume --stale', (testContext) => {
  const context = stoppedRun(testContext, [printed(QUESTIONS, 'planner-session')]);
  const { answer, calls, stopped } = context;
  turnStale(context, stopped);
  answer(2, printed(QUESTIONS, 'planner-session'));
  assert.equal(resumeStale(context, 2).status, 3);
  turnStale(context, runOf(2));
  const plain = resume(context, 4);
  assert.equal(plain.status, 1, plain.stdout);
  answer(3, printed(QUESTIONS, 'planner-session'));

  const result = resumeStale(context, 4);

  assert.equal(result.status, 3, result.stderr);
  assert.equal(firstLine(result.stdout), resuming(runOf(2), PLANNER));
  assert.equal(stateOf(context, runOf(4)).resumes, runOf(2).name);
  assert.equal(calls().length, 3);
});

test('a run made with --resume --stale is resumed with --resume once stopped, or --stale once stale', (testContext) => {
  const context = stoppedRun(testContext, [printed(QUESTIONS, 'planner-session')]);
  const { answer, calls, stopped } = context;
  turnStale(context, stopped);
  answer(2, printed(QUESTIONS, 'planner-session'));
  assert.equal(resumeStale(context, 2).status, 3);

  answer(3, printed(QUESTIONS, 'planner-session'));
  const plain = resume(context, 3);

  assert.equal(plain.status, 3, plain.stderr);
  assert.equal(firstLine(plain.stdout), resuming(runOf(2), PLANNER));
  assert.equal(calls()[2].prompt, rerunPrompt(RESUMED, outcomeRequest(undefined)));

  turnStale(context, runOf(3));
  const refused = resume(context, 5);
  assert.equal(refused.status, 1, refused.stdout);
  answer(4, printed(QUESTIONS, 'planner-session'));
  const stale = resumeStale(context, 5);

  assert.equal(stale.status, 3, stale.stderr);
  assert.equal(firstLine(stale.stdout), resuming(runOf(3), PLANNER));
  assert.equal(calls().length, 4);
});

// R8: the refusals.

const staleRun = (context, options = {}) =>
  writeRun(context, 0, { texts: { heartbeat: heartbeatText(minutesLater(0)) }, ...options, state: { ended: null } });

test('--resume --stale refuses what --resume refuses of all but the state of the latest run', (testContext) => {
  const status = (name) => (context) => {
    staleRun(context);
    context.write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', name));
  };
  const withState = (state) => (context) =>
    writeRun(context, 0, {
      state: { ended: null, ...state },
      texts: { heartbeat: heartbeatText(minutesLater(0)) },
    });
  const changed = (context) => {
    const run = staleRun(context);
    context.write(`${run.directory}/state.json`, `${context.read(`${run.directory}/state.json`)}\n`);
  };
  const noRecord = (context) => {
    staleRun(context);
    rmSync(join(context.state, 'agentrite'), { recursive: true });
  };
  for (const [prepare, args, message] of [
    [() => {}, [], `the unit ${UNIT} has no run without a variant`],
    [(context) => staleRun(context, { variant: 'opus' }), [], `the unit ${UNIT} has no run without a variant`],
    ...['implemented', 'cancelled', 'draft'].map((name) => [
      status(name),
      [],
      `the unit changes/${UNIT}/ is ${name}, and a resume takes a unit that is approved or in progress`,
    ]),
    [
      staleRun,
      ['--definition', 'node_modules/agentrite/orchestrator.json'],
      '--definition is not taken with --resume, since a resume runs the definition of the run it resumes',
    ],
    [
      staleRun,
      ['--role', 'implementer=claude/opus'],
      '--role is not taken with --resume, since a resume runs the steps as the run it resumes ran them',
    ],
    [
      (context) => {
        staleRun(context);
        context.write('agentrite.json', JSON.stringify({ ...JSON.parse(SETTINGS), orchestrator: false }));
      },
      [],
      OPTED_OUT,
    ],
    [
      withState({ branch: 'feature-0029-another' }),
      [],
      `the latest run, ${STARTED_RUN}/, ran on the branch feature-0029-another, and the branch checked out is ` +
        `${TRY_BRANCH}. A resume runs on the branch of the run it resumes`,
    ],
    [noRecord, [], new RegExp(`^agentrite: the latest run, ${STARTED_RUN}/, .*record`)],
    [changed, [], new RegExp(`^agentrite: the latest run, ${STARTED_RUN}/, has a state.json that is not as`)],
    [
      (context) => staleRun(context, { texts: { state: '{' } }),
      [],
      new RegExp(`^agentrite: ${STARTED_RUN}/state.json is not JSON: `),
    ],
    [
      withState({ sessions: [{ role: 'reviewer', harness: 'claude', session: '-x' }] }),
      [],
      new RegExp(`^agentrite: ${STARTED_RUN}/state.json holds a session of the role reviewer`),
    ],
    [
      staleRun,
      ['--rounds', 'review=3'],
      '--rounds gives the repeat review 3 rounds, and its limit is 3. It must be greater',
    ],
  ]) {
    resumeRefused(testContext, prepare, ['--stale', ...args], message, TRY_BRANCH, 2);
  }
});

const STALE_TAKES =
  '--resume --stale takes a stale run, and a run is stale once it has had no sign of life for 60 seconds';
const ENDED_TAKES = '--resume --stale takes a stale run, and this one has ended';
const REVIEWER_HEAD = 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high';
const latest = (state, detail, ...lines) =>
  [`the latest run, ${STARTED_RUN}/, is ${state}: ${detail}`, ...lines].join('\n');

test('--resume --stale refuses a run that is running, one that ended and one at no step', (testContext) => {
  const endedWith = (status) => (context) => writeRun(context, 0, { state: { ended: { status, line: 'It ended.' } } });
  for (const [prepare, message] of [
    [
      (context) => staleRun(context, { texts: { heartbeat: heartbeatText(minutesLater(1)) } }),
      latest('running', REVIEWER_HEAD, STALE_TAKES),
    ],
    [endedWith(0), latest('ended', 'It ended.', ENDED_TAKES)],
    [endedWith(1), latest('ended', 'It ended.', ENDED_TAKES)],
    [
      endedWith(3),
      latest(
        'ended',
        'It ended.',
        ENDED_TAKES,
        `npx agentrite orchestrate ${UNIT} --resume, without --stale, resumes it`,
      ),
    ],
    [
      (context) =>
        writeRun(context, 0, {
          state: { ended: null, at: null },
          texts: { heartbeat: heartbeatText(minutesLater(0)) },
        }),
      latest(
        'stale',
        `no sign of life since ${STARTED_AT}, before its first step`,
        'It was at no step yet, so there is nothing of it to resume. Once its directory is removed, the run before ' +
          `it, when there is one, is the latest of the unit ${UNIT} without a variant`,
      ),
    ],
  ]) {
    resumeRefused(testContext, prepare, ['--stale'], message, TRY_BRANCH, 2);
  }
});

test('a stale run at a group that holds no steps is refused, and nothing is written', (testContext) => {
  const context = staleGroupProject(testContext);
  context.answers({ opencode: QUESTIONS });
  assert.equal(context.run().status, 3);
  turnStale(context, runOf(0), { steps: undefined });
  const before = snapshot(context.base, '.orchestrator');
  const refused =
    `agentrite: the latest run, ${runOf(0).directory}/, is stale: no sign of life since ${STARTED_AT}, at ` +
    'step 1, reviewer, opencode, gpt\nIt was made before the kit kept the steps of a run, so it is not resumed. ' +
    'Take over from where it was\n';

  for (const result of [resumeStale(context, 2), resume(context, 2)]) {
    assert.equal(result.status, 1, result.stdout);
    assert.equal(result.stderr, refused);
  }
  assert.equal(context.calls().length, 2, 'no step was started');
  assert.deepEqual(snapshot(context.base, '.orchestrator'), before);
});

test('a stale run that holds no steps at a step outside a group is resumed', (testContext) => {
  const context = project(testContext);
  onBranch(context.base, TRY_BRANCH);
  const stopped = staleRun(context, { state: { steps: undefined } });

  const result = resumeStale(context, 2);

  assert.equal(firstLine(result.stdout), resuming(stopped, REVIEWER_HEAD), result.stderr);
});
