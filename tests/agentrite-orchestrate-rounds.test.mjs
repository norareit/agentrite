// `--rounds`, and a run kept from before repeats had names.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  nextRoundPosition,
  roundLimit,
  parseOrchestrateArgs,
  stepFileName,
} from '../scripts/agentrite-orchestrate.mjs';
import { outcomeRequest } from '../scripts/agentrite-outcome.mjs';
import {
  DONE,
  MINOR,
  claudePrinted,
  onBranch,
  opencodePrinted,
  project,
  responseOf,
  UNIT,
  BLOCKING,
  APPROVED,
} from './orchestrate-project.mjs';
import {
  DEFAULT,
  done,
  blocked,
  clean,
  runWith,
  summary,
  REVIEWER_STEP,
  OTHER_REVIEWER_STEP,
  MERGER_STEP,
  sessionKey,
  USAGE_FORM,
  stepLines,
  IMPLEMENTER_PROMPT,
  refused,
  TRY_BRANCH,
  minutesLater,
  runOf,
  stoppedRun,
  resume,
  stateOf,
  filesOf,
  firstLine,
  startedLines,
  NO_OUTCOME,
  rerunPrompt,
  REVIEWER_AT,
  writeRun,
  resumeRefused,
} from './orchestrate-helpers.mjs';

const BUILT_PRINTED = () => claudePrinted(responseOf(DONE));

const BLOCK_PRINTED = () => opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] }));

const roundsOfRepeat = (rounds) => [
  claudePrinted(responseOf(DONE)),
  ...Array.from({ length: rounds }, () => [BUILT_PRINTED(), BLOCK_PRINTED()]).flat(),
];

// A run of the default definition that ran out at its third round, at step 6, with the unit in progress.
function ranOut(testContext) {
  const context = stoppedRun(testContext, roundsOfRepeat(3));
  context.write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'in-progress'));
  return context;
}

// Unit 0149, R12: a run kept from before repeats had names.

const UNNAMED_DEFINITION = (context) => {
  const definition = JSON.parse(context.read('node_modules/agentrite/orchestrator.json'));
  for (const item of definition.steps) if (item.repeat !== undefined) delete item.repeat.name;
  return `${JSON.stringify(definition, null, 2)}\n`;
};

// Unit 0149: --rounds, with a new run and with a resume.

const DEFINITION_PATH = 'node_modules/agentrite/orchestrator.json';
const RAISED_IMPLEMENTER = 'implementer, claude, claude-sonnet-5-5, effort medium';
const RAISED_REVIEWER = 'reviewer, opencode, openai/gpt-6.2-sol, effort high';
const BAD_ROUNDS = ['review', 'review=', '=5', 'Review=5', 'a_b=5', 'review=0', 'review=-1', 'review=1.5', 'review=5x'];

// Unit 0149: the functions behind --rounds.

const NAMED = { name: 'review', times: 3, steps: [] };

const RAN_OUT_AT = { number: 6, item: 1, round: { at: 3, of: 3 }, index: 1 };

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
