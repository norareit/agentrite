// `--resume` and its refusals.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CLOSING_RULE, OPENING_RULE } from '../scripts/agentrite-orchestrate.mjs';
import { heartbeatText } from '../scripts/agentrite.mjs';
import { outcomeRequest, RESUMED } from '../scripts/agentrite-outcome.mjs';
import {
  APPROVED,
  BLOCKING,
  DONE,
  MINOR,
  SETTINGS,
  UNIT,
  claudePrinted,
  onBranch,
  opencodePrinted,
  project,
  responseOf,
} from './orchestrate-project.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import {
  HEARTBEAT_FORM,
  USAGE_FORM,
  claudeRefusing,
  IMPLEMENTER_PROMPT,
  PLAN_DENIAL,
  NEEDS_HUMAN,
  RESUME_LINES,
  reportFromEnd,
  OPTED_OUT,
  TRY_BRANCH,
  STARTED_AT,
  implemented,
  ONE_STEP,
  minutesLater,
  runOf,
  stoppedRun,
  resume,
  stateOf,
  filesOf,
  firstLine,
  startedLines,
  NO_OUTCOME,
  IMPLEMENTER_ROUND_1,
  REVIEWER_ROUND_1,
  rerunPrompt,
  writeRun,
  writeRecord,
  resumeRefused,
  STARTED_RUN,
  NOT_MADE,
} from './orchestrate-helpers.mjs';

// Unit 0089: `agentrite orchestrate --resume`, of runs the command wrote, on the unit's branch unless a test checks out
// another. Each command runs at an instant of its own, minutes after the first run, so that no two of one variant make
// the same directory.

const VARIANT_BRANCH = `${TRY_BRANCH}--opus`;

// R6

test('a run writes resumes as null, and at with asked, true at an ask again', (testContext) => {
  const context = stoppedRun(testContext, NO_OUTCOME());
  const state = stateOf(context, context.stopped);
  assert.deepEqual(Object.keys(state), [
    'unit',
    'definition',
    'rounds',
    'overrides',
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

test('a resume takes a variant with runs only of the form of before the change as one with no run', (testContext) => {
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
      `${notStopped('stale', `no sign of life since 2026-10-21T09:57:00Z, at ${REVIEWER_ROUND_1}`)}\n` +
        `npx agentrite orchestrate ${UNIT} --resume --stale resumes it, once you have made sure that neither the ` +
        'command of that run nor the harness of a step of it still runs',
    ],
    [
      (context) =>
        writeRun(context, 0, {
          state: { ended: null, at: null },
          texts: { heartbeat: heartbeatText(minutesLater(-3)) },
        }),
      `the latest run, ${STARTED_RUN}/, is stale: no sign of life since 2026-10-21T09:57:00Z, before its first ` +
        'step\nIt was at no step yet, so there is nothing of it to resume. Once its directory is removed, the run ' +
        `before it, when there is one, is the latest of the unit ${UNIT} without a variant`,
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
      `${STATE}: extra is no key of state.json. state.json holds unit, definition, rounds, overrides, ` +
        'branch, resumes, at, running, steps, warnings, group, sessions and ended',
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

test('--stale without --resume exits 2 with the usage, and starts nothing', (testContext) => {
  const { base, agentrite, calls } = project(testContext);

  const result = agentrite('orchestrate', '0029', '--stale');

  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr.split('\n')[0], '--stale is taken only with --resume');
  assert.ok(result.stderr.includes(`${USAGE_FORM}\n\n  <unit>`), result.stderr);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')));
});
