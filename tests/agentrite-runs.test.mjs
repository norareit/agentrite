import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs, { chmodSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { parseDefinition } from '../scripts/agentrite-definition.mjs';
import { readOutcomeText } from '../scripts/agentrite-outcome.mjs';
import {
  detailOf,
  faultyRun,
  isAskAgain,
  isRunDirectory,
  listedSteps,
  RunFault,
  parseRun,
  parseRunsArgs,
  runFrom,
  runsJson,
  runsListing,
  RUNS_FORM,
  runStateOf,
  selectRuns,
} from '../scripts/agentrite-runs.mjs';
import { runOfDirectory } from '../scripts/agentrite-orchestrate.mjs';
import { readRuns } from '../scripts/agentrite.mjs';
import { outputInFileAndThroughSlowPipe } from './slow-pipe.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const KIT_DEFAULT = readFileSync(new URL('../orchestrator.json', import.meta.url), 'utf-8');
// The default definition without its efforts, which the tests of a step with no effort read.
const withoutEffort = ({ effort, ...step }) => step;
const DEFAULT = JSON.stringify({
  steps: JSON.parse(KIT_DEFAULT).steps.map((item) =>
    item.repeat === undefined
      ? withoutEffort(item)
      : { repeat: { ...item.repeat, steps: item.repeat.steps.map(withoutEffort) } },
  ),
});
const INSTANT = '2026-10-21T10:00:00Z';
// The unit and the variant of the runs in the directory of `.orchestrator` named `own`.
const identityOf = (own) => runOfDirectory(own);
const NOW = Date.parse('2026-10-21T12:00:00Z');

// R6, R19: the arguments

test('no argument gives the default limit, no number and text', () => {
  assert.deepEqual(parseRunsArgs([]), { number: undefined, limit: 50, json: false });
});

test('a number, a limit and --json are read, the options at any place among the arguments', () => {
  assert.deepEqual(parseRunsArgs(['0029']), { number: '0029', limit: 50, json: false });
  assert.equal(parseRunsArgs(['--limit', '5']).limit, 5);
  assert.equal(parseRunsArgs(['--limit=5']).limit, 5);
  assert.equal(parseRunsArgs(['--limit', '0']).limit, 0);
  assert.equal(parseRunsArgs(['--json']).json, true);
  for (const args of [
    ['--json', '--limit', '3', '0029'],
    ['--limit', '3', '0029', '--json'],
    ['0029', '--json', '--limit', '3'],
  ]) {
    assert.deepEqual(parseRunsArgs(args), { number: '0029', limit: 3, json: true });
  }
});

test('each wrong argument throws the line that names it, then the form', () => {
  for (const [args, line] of [
    [['29'], '<number> is exactly four digits, not 29'],
    [['00290'], '<number> is exactly four digits, not 00290'],
    [['0029', '0030'], 'unexpected argument: 0030'],
    [['--limit'], '--limit takes a count, and none was given'],
    [['--limit', '--json'], '--limit takes a count, and none was given'],
    [['--limit', '1', '--limit', '2'], '--limit was given twice'],
    [['--limit', '-1'], '--limit takes a count, and none was given'],
    [['--limit=-1'], '--limit takes a whole number of zero or more, not -1'],
    [['--limit', '1.5'], '--limit takes a whole number of zero or more, not 1.5'],
    [['--limit', 'x'], '--limit takes a whole number of zero or more, not x'],
    [['--json=yes'], '--json takes no value'],
    [['--status', 'draft'], 'unknown option: --status'],
  ]) {
    assert.throws(() => parseRunsArgs(args), { message: `${line}\n${RUNS_FORM}` }, args.join(' '));
  }
});

// R7: which directories are runs

test('the directory of a run is an instant alone', () => {
  assert.ok(isRunDirectory(INSTANT));
  for (const name of [
    `${INSTANT}--opus`,
    `${INSTANT}--gpt-6-1`,
    `${INSTANT}--`,
    `${INSTANT}--Opus`,
    `${INSTANT}-opus`,
    '2026-10-21T10:00Z',
    '2026-10-21 10:00:00Z',
    `.${INSTANT}`,
    'latest',
  ]) {
    assert.ok(!isRunDirectory(name), name);
  }
});

// The files of a run, as the orchestrator writes them.

const STEP_AT = { number: 2, item: 1, round: { at: 1, of: 3 }, index: 1 };
const FIRST_AT = { number: 0, item: 0, round: null, index: null };

function stateText(overrides = {}) {
  const state = {
    unit: '0029-x',
    definition: 'node_modules/agentrite/orchestrator.json',
    branch: null,
    at: STEP_AT,
    sessions: [{ role: 'planner', harness: 'claude', session: 'abc' }],
    ended: null,
    ...overrides,
  };
  for (const key of Object.keys(overrides)) if (overrides[key] === undefined) delete state[key];
  return `${JSON.stringify(state, null, 2)}\n`;
}

const ONE_HUNDRED_AND_ONE = JSON.stringify({
  steps: [{ repeat: { times: 101, steps: [{ role: 'implementer', harness: 'claude', model: 'm' }] } }],
});

function read(overrides = {}, { own = '0029-x', definition = DEFAULT, ...given } = {}) {
  const heartbeat = 'heartbeat' in given ? given.heartbeat : '2026-10-21T10:00:30Z\n';
  return runFrom(identityOf(own), INSTANT, { state: stateText(overrides), definition, heartbeat });
}

test('a run at a step in a repeat gives its step, its head and the name of its followed file', () => {
  const run = read();
  assert.deepEqual(run.step, {
    number: 2,
    round: 1,
    rounds: 3,
    role: 'reviewer',
    harness: 'opencode',
    model: 'openai/gpt-6.2-sol',
    effort: null,
  });
  assert.equal(run.head, 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol');
  assert.equal(run.followedName, '02-reviewer.followed.jsonl');
  assert.equal(run.directory, `.orchestrator/0029-x/${INSTANT}`);
  assert.equal(run.number, '0029');
  assert.equal(run.run, INSTANT);
});

test('a run at a step with an effort gives it in its step and in its head', () => {
  const run = read({}, { definition: KIT_DEFAULT });
  assert.deepEqual(run.step, {
    number: 2,
    round: 1,
    rounds: 3,
    role: 'reviewer',
    harness: 'opencode',
    model: 'openai/gpt-6.2-sol',
    effort: 'high',
  });
  assert.equal(run.head, 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high');
  assert.equal(read({ at: FIRST_AT }, { definition: KIT_DEFAULT }).step.effort, 'medium');
});

test('a run at a step outside a repeat has no round and no rounds, and one before its first step has no step', () => {
  const first = read({ at: FIRST_AT });
  assert.deepEqual(first.step, {
    number: 0,
    round: null,
    rounds: null,
    role: 'planner',
    harness: 'claude',
    model: 'claude-opus-5-5',
    effort: null,
  });
  assert.equal(first.head, 'step 0, planner, claude, claude-opus-5-5');
  assert.equal(first.followedName, '00-planner.followed.jsonl');

  const before = read({ at: null });
  assert.equal(before.step, null);
  assert.equal(before.head, null);
  assert.equal(before.followedName, null);
});

test('a followed file of a definition of 101 steps is numbered with three digits', () => {
  const at = { number: 100, item: 0, round: { at: 101, of: 101 }, index: 0 };
  assert.equal(read({ at }, { definition: ONE_HUNDRED_AND_ONE }).followedName, '100-implementer.followed.jsonl');
});

test('the branch is the one state.json holds, and null for a state.json without one', () => {
  assert.equal(read({ branch: 'feature-0029-x--opus' }).branch, 'feature-0029-x--opus');
  assert.equal(read({ branch: undefined }).branch, null);
});

test('the unit and the variant are what the directory of the unit gives, the variant null without one', () => {
  for (const [own, variant] of [
    ['0029-x--opus', 'opus'],
    ['0029-x--gpt-6-1', 'gpt-6-1'],
    ['0029-x', null],
  ]) {
    const run = read({}, { own });
    assert.deepEqual(
      [run.number, run.unit, run.variant, run.run, run.directory],
      ['0029', '0029-x', variant, INSTANT, `.orchestrator/${own}/${INSTANT}`],
    );
  }
});

test('an end is kept, and a run with an end is ended whatever its heartbeat holds', () => {
  const run = read({ ended: { status: 0, line: 'The run ran every item of the definition to its end.' } });
  assert.deepEqual(run.ended, { status: 0, line: 'The run ran every item of the definition to its end.', error: null });
  assert.equal(runStateOf(run, Date.parse('2026-10-21T10:00:30Z')), 'ended');
  assert.equal(read().ended, null);
});

test('a run without an end is running up to 60 seconds after its heartbeat, and stale after', () => {
  const run = read();
  const beat = Date.parse('2026-10-21T10:00:30Z');
  assert.equal(runStateOf(run, beat), 'running');
  assert.equal(runStateOf(run, beat + 60_000), 'running');
  assert.equal(runStateOf(run, beat + 60_001), 'stale');
});

test('a heartbeat that is missing or not of the form is null, and the run is stale', () => {
  for (const heartbeat of [undefined, '', '2026-10-21T10:00:30Z', '2026-10-21T10:00:30Z\nmore\n']) {
    const run = read({}, { heartbeat });
    assert.equal(run.heartbeat, null, String(heartbeat));
    assert.equal(runStateOf(run, Date.parse('2026-10-21T10:00:31Z')), 'stale');
  }
});

test('a heartbeat of the form that no instant reads is kept, and the run is stale', () => {
  const run = read({}, { heartbeat: '2026-99-99T99:99:99Z\n' });
  assert.equal(run.heartbeat, '2026-99-99T99:99:99Z');
  assert.equal(runStateOf(run, NOW), 'stale');
});

// R13: the refusals

const STATE_FILE = `.orchestrator/0029-x/${INSTANT}/state.json`;
const DEFINITION_FILE = `.orchestrator/0029-x/${INSTANT}/definition.json`;

function refusesRun(texts, message) {
  assert.throws(() => runFrom(identityOf('0029-x'), INSTANT, texts), { message });
}

test('a state.json that is not of the form the orchestrator writes is refused, naming the file and the fault', () => {
  const definition = DEFAULT;
  const refuses = (state, message) => refusesRun({ state, definition, heartbeat: undefined }, message);
  const withKey = (key, value) => JSON.parse(stateText({ [key]: value }));

  assert.throws(() => runFrom(identityOf('0029-x'), INSTANT, { state: 'x', definition, heartbeat: undefined }), {
    message: new RegExp(`^${STATE_FILE.replaceAll('.', '\\.')} is not JSON: `),
  });
  refuses('[]', `${STATE_FILE} holds [], which is no JSON object`);
  refuses(
    JSON.stringify({ ...withKey('extra', 1) }),
    `${STATE_FILE}: extra is no key of state.json. state.json holds unit, definition, rounds, overrides, ` +
      'branch, resumes, at, running, steps, warnings, group, sessions and ended',
  );
  const { unit, ...withoutUnit } = withKey('at', null);
  refuses(JSON.stringify(withoutUnit), `${STATE_FILE}: unit is missing. It must hold a string that is not empty`);
  refuses(
    JSON.stringify(withKey('branch', '')),
    `${STATE_FILE}: branch is "". It must hold a string that is not empty`,
  );
  refuses(
    JSON.stringify(withKey('at', { ...STEP_AT, number: -1 })),
    `${STATE_FILE}: at.number is -1. It must hold a whole number of 0 or more`,
  );
  refuses(
    JSON.stringify(withKey('at', { ...STEP_AT, round: { at: 4, of: 3 } })),
    `${STATE_FILE}: at.round is {"at":4,"of":3}. It must hold an at of at most of`,
  );
  refuses(
    JSON.stringify(withKey('sessions', [{ role: 'planner', harness: 'claude' }])),
    `${STATE_FILE}: sessions[0].session is missing. It must hold a string that is not empty`,
  );
  refuses(
    JSON.stringify(withKey('ended', { status: '0', line: 'x' })),
    `${STATE_FILE}: ended.status is "0". It must hold a whole number`,
  );
});

// 0125 R20: the model of a session

test('a session of state.json may hold a model, and one from before it holds none', () => {
  const withModel = { role: 'planner', harness: 'claude', model: 'claude-opus-5-5', session: 'abc' };
  assert.doesNotThrow(() => read({ sessions: [withModel] }));
  const without = { role: 'planner', harness: 'claude', session: 'abc' };
  assert.doesNotThrow(() => read({ sessions: [without] }));
});

test('a model of a session that is not a string that is not empty is refused at its place', () => {
  for (const model of ['', 3, null]) {
    const sessions = [{ role: 'planner', harness: 'claude', model, session: 'abc' }];
    refusesRun(
      { state: stateText({ sessions }), definition: DEFAULT },
      `${STATE_FILE}: sessions[0].model is ${JSON.stringify(model)}. It must hold a string that is not empty`,
    );
  }
});

// 0127 R21: the warnings of a run

test('the warnings of state.json are accepted as written, and a state.json without them is read as it was', () => {
  const warning = { steps: [0, 1], commits: ['abc1234 Edit x'], paths: ['x'], more: 0 };
  assert.doesNotThrow(() => read({ warnings: [warning] }));
  assert.doesNotThrow(() => read({ warnings: [] }));
  assert.doesNotThrow(() => read({}));
});

test('warnings that are not of the form are refused at their place', () => {
  const refused = (warnings, message) =>
    refusesRun({ state: stateText({ warnings }), definition: DEFAULT }, `${STATE_FILE}: ${message}`);
  refused('x', 'warnings is "x". It must hold a list of the warnings of the run');
  refused(
    [{ steps: [0], commits: [], paths: [] }],
    'warnings[0].more is missing. It must hold a whole number of 0 or more',
  );
  refused(
    [{ steps: [-1], commits: [], paths: [], more: 0 }],
    'warnings[0].steps[0] is -1. It must hold a whole number of 0 or more',
  );
  refused(
    [{ steps: [0], commits: [''], paths: [], more: 0 }],
    'warnings[0].commits[0] is "". It must hold a string that is not empty',
  );
});

// 0127 R24: the last group a run ran

const GROUP_STATE = {
  item: 0,
  round: null,
  index: null,
  commit: 'a'.repeat(40),
  steps: [
    { number: 0, ran: true, stop: 'questions', until: null, outcome: '{}' },
    { number: 1, ran: false, stop: null, until: false, outcome: null },
  ],
};

test('the group of state.json is accepted as written, as null, and as missing in a run from before it', () => {
  assert.doesNotThrow(() => read({ group: GROUP_STATE }));
  assert.doesNotThrow(() => read({ group: { ...GROUP_STATE, commit: null, round: { at: 1, of: 2 }, index: 0 } }));
  assert.doesNotThrow(() => read({ group: null }));
  assert.doesNotThrow(() => read({}));
});

test('a group that is not of the form is refused at its place', () => {
  const refused = (group, message) =>
    refusesRun({ state: stateText({ group }), definition: DEFAULT }, `${STATE_FILE}: ${message}`);
  refused('x', 'group is "x". It must hold an object of item, round, index, commit, steps');
  refused({ ...GROUP_STATE, commit: '' }, 'group.commit is "". It must hold a string that is not empty');
  refused(
    { ...GROUP_STATE, steps: [{ ...GROUP_STATE.steps[0], ran: 'yes' }] },
    'group.steps[0].ran is "yes". It must hold true or false',
  );
  refused({ ...GROUP_STATE, steps: 'x' }, 'group.steps is "x". It must hold a list of the steps of the group');
});

// Unit 0110, R8, R9: the error of an end

const HARNESS_END = { status: 3, line: 'Step 1 stopped the run: its harness exited with 1.' };

test('an end with an error that is a string or null is kept as given, and one with none is read as null', () => {
  const error = 'API Error: 500 stub: Internal server error.';
  assert.deepEqual(read({ ended: { ...HARNESS_END, error } }).ended, { ...HARNESS_END, error });
  assert.deepEqual(read({ ended: { ...HARNESS_END, error: null } }).ended, { ...HARNESS_END, error: null });
  assert.deepEqual(read({ ended: HARNESS_END }).ended, { ...HARNESS_END, error: null });
});

test('an end whose error is no string or null, or that holds another key, is refused', () => {
  const refused = (ended, message) => {
    const start = `^${STATE_FILE.replaceAll('.', '\\.')}: `;
    assert.throws(() => read({ ended }), { message: new RegExp(`${start}.*${message}$`) });
  };
  refused({ ...HARNESS_END, error: 1 }, 'ended\\.error is 1\\. It must hold a string or null');
  refused({ ...HARNESS_END, error: null, other: 1 }, 'ended holds status, line, error and ranOut');
});

test('the line of an ended run with an error adds The harness reported: and the error, apart by a space', () => {
  const error = 'API Error: 500';
  const withError = listed('0029-x', INSTANT, { ended: { ...HARNESS_END, error } });
  const without = listed('0030-y', INSTANT, { ended: { ...HARNESS_END, error: null } });
  const before = read({ ended: HARNESS_END });
  const earlier = { ...before, state: runStateOf(before, NOW), followed: null };
  assert.equal(detailOf(withError), `${HARNESS_END.line} The harness reported: ${error}`);
  assert.equal(detailOf(without), HARNESS_END.line);
  assert.equal(detailOf(earlier), HARNESS_END.line);
});

test('the JSON of a run holds the error of its end, null for an end with none and for one from before it', () => {
  const withError = listed('0029-x', INSTANT, { ended: { ...HARNESS_END, error: 'API Error: 500' } });
  const without = listed('0030-y', INSTANT, { ended: { ...HARNESS_END, error: null } });
  const before = read({ ended: HARNESS_END });
  const earlier = { ...before, state: runStateOf(before, NOW), followed: null };
  const parsed = JSON.parse(runsJson({ runs: [withError, without, earlier], total: 3 }));
  assert.deepEqual(
    parsed.runs.map((run) => run.ended.error),
    ['API Error: 500', null, null],
  );
});

// Unit 0089, R6, R8: resumes, and asked in at.

test('resumes is accepted as the name of a run directory, as null and missing, and refused otherwise', () => {
  const texts = (overrides) => ({ state: stateText(overrides), definition: DEFAULT, heartbeat: undefined });
  for (const resumes of [INSTANT, null, undefined]) {
    assert.equal(parseRun(identityOf('0029-x'), INSTANT, texts({ resumes })).state.resumes, resumes, String(resumes));
  }
  for (const resumes of ['', 'latest', `../${INSTANT}`, `${INSTANT}--opus`, 1, false]) {
    refusesRun(
      texts({ resumes }),
      `${STATE_FILE}: resumes is ${JSON.stringify(resumes)}. It must hold null or the name of the directory of a run`,
    );
  }
});

// Unit 0142, R2, R4: the form of steps

const ENTRY = {
  number: 0,
  round: null,
  rounds: null,
  role: 'planner',
  harness: 'claude',
  model: 'claude-opus-5-5',
  effort: null,
  asked: false,
};

test('steps is accepted as an empty list, as entries of the form and as missing in a run from before it', () => {
  const inRepeat = { ...ENTRY, number: 1, round: 3, rounds: 3, effort: 'high', asked: true };
  for (const steps of [[], [ENTRY, inRepeat], undefined]) {
    const { state } = parseRun(identityOf('0029-x'), INSTANT, { state: stateText({ steps }), definition: DEFAULT });
    assert.deepEqual(state.steps, steps);
  }
});

test('steps that are not of the form are refused at their place', () => {
  const refused = (steps, message) =>
    refusesRun({ state: stateText({ steps }), definition: DEFAULT }, `${STATE_FILE}: ${message}`);
  const entry = (overrides, message) => refused([{ ...ENTRY, ...overrides }], message);
  const keys = 'number, round, rounds, role, harness, model, effort, asked';
  refused('x', 'steps is "x". It must hold a list of the steps that started');
  refused(null, 'steps is null. It must hold a list of the steps that started');
  refused(['x'], `steps[0] is "x". It must hold an object of ${keys}`);
  entry(
    { extra: 1 },
    'steps[0].extra is no key of a step of steps. ' +
      'A step of steps holds number, round, rounds, role, harness, model, effort and asked',
  );
  const count = (least) => `It must hold a whole number of ${least} or more`;
  const filled = 'It must hold a string that is not empty';
  const missing = {
    number: count(0),
    round: count(1),
    rounds: count(1),
    role: filled,
    harness: filled,
    model: filled,
    effort: filled,
    asked: 'It must hold true or false',
  };
  for (const [key, must] of Object.entries(missing)) entry({ [key]: undefined }, `steps[0].${key} is missing. ${must}`);
  entry({ number: -1 }, `steps[0].number is -1. ${count(0)}`);
  entry({ number: 1.5 }, `steps[0].number is 1.5. ${count(0)}`);
  entry({ round: 0, rounds: 3 }, `steps[0].round is 0. ${count(1)}`);
  const pair = 'It must hold a round and rounds that are both null, or a round of at most rounds';
  for (const rounds of [
    { round: 1, rounds: null },
    { round: null, rounds: 1 },
    { round: 3, rounds: 2 },
  ]) {
    entry(rounds, `steps[0] is ${JSON.stringify({ ...ENTRY, ...rounds })}. ${pair}`);
  }
  for (const key of ['role', 'harness', 'model', 'effort']) entry({ [key]: '' }, `steps[0].${key} is "". ${filled}`);
  entry({ effort: 1 }, `steps[0].effort is 1. ${filled}`);
  entry({ asked: 'yes' }, 'steps[0].asked is "yes". It must hold true or false');
});

// Unit 0142, R2 to R5: the steps, the resumed run and the fault of a run

test('a run gives the run it resumes as the path of a directory of its unit, and null for none', () => {
  assert.equal(read({ resumes: INSTANT }, { own: '0029-x--opus' }).resumes, `.orchestrator/0029-x--opus/${INSTANT}`);
  assert.equal(read({ resumes: null }).resumes, null);
  assert.equal(read({ resumes: undefined }).resumes, null);
});

test('a run from before steps has none, and one that started no step has an empty list', () => {
  assert.equal(read({ steps: undefined }).steps, null);
  assert.deepEqual(read({ steps: [] }).steps, []);
});

const DIRECTORY = `.orchestrator/0029-x/${INSTANT}`;
const OUTCOME = { outcome: 'done', summary: 'Built.', questions: [], afterwards: [], findings: [], declines: [] };

function stepsOfTwo() {
  // The keys in another order than the one they are given in.
  const { number, ...rest } = ENTRY;
  return read({ steps: [{ ...rest, number }, { ...ENTRY, number: 1, role: 'implementer' }] }).steps;
}

test('listedSteps gives each step its keys, then a path for each file found and null for each not', () => {
  const found = new Map([
    ['00-planner.followed.jsonl', ''],
    ['00-planner.outcome.json', `${JSON.stringify(OUTCOME)}\n`],
    ['01-implementer.response.md', ''],
    ['01-implementer.error.txt', ''],
  ]);

  const [planner, implementer] = listedSteps(DIRECTORY, stepsOfTwo(), found);

  assert.deepEqual(Object.keys(planner), [...Object.keys(ENTRY), 'followed', 'outcome', 'response', 'error']);
  assert.deepEqual(planner, {
    ...ENTRY,
    followed: `${DIRECTORY}/00-planner.followed.jsonl`,
    outcome: OUTCOME,
    response: null,
    error: null,
  });
  assert.deepEqual(implementer, {
    ...ENTRY,
    number: 1,
    role: 'implementer',
    followed: null,
    outcome: null,
    response: `${DIRECTORY}/01-implementer.response.md`,
    error: `${DIRECTORY}/01-implementer.error.txt`,
  });
});

test('listedSteps throws the fault of an outcome file in the words of the check of an outcome', () => {
  for (const text of ['not json', '{"outcome": "done"}']) {
    const found = new Map([['00-planner.outcome.json', text]]);
    const { fault } = readOutcomeText(text);
    assert.throws(() => listedSteps(DIRECTORY, stepsOfTwo(), found), (error) => {
      assert.ok(error instanceof RunFault);
      assert.equal(error.message, `${DIRECTORY}/00-planner.outcome.json: ${fault}`);
      return true;
    });
  }
});

test('faultyRun gives what the directory name gives, faulty, its fault on one line and every other key null', () => {
  assert.deepEqual(faultyRun(identityOf('0029-x--opus'), INSTANT, 'a\nb\r\nc'), {
    number: '0029',
    unit: '0029-x',
    variant: 'opus',
    branch: null,
    run: INSTANT,
    directory: `.orchestrator/0029-x--opus/${INSTANT}`,
    state: 'faulty',
    heartbeat: null,
    step: null,
    followed: null,
    ended: null,
    resumes: null,
    steps: null,
    fault: 'a\\nb\\r\\nc',
  });
});

test('a faulty run has its instant, unit, state and fault on its line, the columns lined up', () => {
  const faulty = faultyRun(identityOf('0030-y--opus'), INSTANT, 'x is not JSON: y');
  const runs = [listed('0029-x', INSTANT, { at: null }), faulty];

  assert.equal(
    runsListing({ runs, total: 2 }, undefined),
    `${INSTANT}  0029        running  before its first step\n` +
      `${INSTANT}  0030--opus  faulty   x is not JSON: y\n`,
  );
});

test('asked of at is accepted as true, false and missing, and refused otherwise', () => {
  const texts = (at) => ({ state: stateText({ at }), definition: DEFAULT, heartbeat: undefined });
  for (const asked of [true, false, undefined]) {
    assert.equal(runFrom(identityOf('0029-x'), INSTANT, texts({ ...STEP_AT, asked })).step?.number, 2, String(asked));
  }
  for (const [asked, shown] of [
    ['yes', '"yes"'],
    [null, 'null'],
    [1, '1'],
  ]) {
    refusesRun(texts({ ...STEP_AT, asked }), `${STATE_FILE}: at.asked is ${shown}. It must hold true or false`);
  }
  refusesRun(
    texts({ ...STEP_AT, extra: 1 }),
    `${STATE_FILE}: at.extra is no key of at. at holds number, item, round, index, place and asked`,
  );
});

test('parseRun gives the state, the definition and the step at names, or null before the first step', () => {
  const state = stateText({ resumes: INSTANT, at: { ...STEP_AT, asked: true } });
  const parsed = parseRun(identityOf('0029-x'), INSTANT, { state, definition: DEFAULT });
  assert.deepEqual(parsed.state, JSON.parse(state));
  assert.deepEqual(parsed.definition.steps.length, 2);
  assert.equal(parsed.step?.role, 'reviewer');
  const unstarted = { state: stateText({ at: null }), definition: DEFAULT };
  assert.equal(parseRun(identityOf('0029-x'), INSTANT, unstarted).step, null);
  const elsewhere = stateText({ at: { ...STEP_AT, item: 2 } });
  assert.throws(() => parseRun(identityOf('0029-x'), INSTANT, { state: elsewhere, definition: DEFAULT }), {
    message: `${STATE_FILE}: at names a step that ${DEFINITION_FILE} does not have`,
  });
});

test('parseRun finds a step of a group by the place in at, and refuses a place that names no step', () => {
  const steps = [
    { role: 'reviewer', harness: 'opencode', model: 'a' },
    { role: 'reviewer', harness: 'claude', model: 'b' },
  ];
  const merger = { role: 'review-merger', harness: 'claude', model: 'c' };
  const definition = JSON.stringify({ steps: [{ parallel: { steps } }, merger] });
  const at = { number: 1, item: 0, round: null, index: null, asked: false };
  const parsedAt = (position) =>
    parseRun(identityOf('0029-x'), INSTANT, { state: stateText({ at: { ...at, ...position } }), definition });
  const stepAt = (place) => parsedAt({ place });
  assert.equal(stepAt(1).step?.model, 'b');
  assert.equal(stepAt(0).step?.model, 'a');
  for (const place of [2, null]) {
    const message = `${STATE_FILE}: at names a step that ${DEFINITION_FILE} does not have`;
    assert.throws(() => stepAt(place), { message });
  }
  assert.equal(parsedAt({ item: 1, place: null }).step?.model, 'c');
  assert.throws(() => parsedAt({ item: 1, place: 0 }));
});

// Unit 0089, review finding S1: whether the step of a run written without asked is an ask again, by its files.

test('isAskAgain takes asked as it is, and without it reads the files of the step numbered one lower', () => {
  const definition = parseDefinition(DEFAULT, { path: 'definition.json' });
  const at = { number: 2, item: 1, round: { at: 1, of: 3 }, index: 0 };
  const asked = (given, names) => isAskAgain(definition, {}, given, 'implementer', names);
  const followed = '01-implementer.followed.jsonl';
  assert.equal(asked({ ...at, asked: true }, []), true);
  assert.equal(asked({ ...at, asked: false }, [followed]), false);
  assert.equal(asked(at, [followed]), true);
  assert.equal(asked(at, [followed, '01-implementer.response.md', '02-implementer.followed.jsonl']), true);
  assert.equal(asked(at, [followed, '01-implementer.outcome.json']), false);
  assert.equal(asked(at, ['01-planner.followed.jsonl']), false);
  assert.equal(asked(at, []), false);
  assert.equal(asked({ ...at, number: 0 }, ['00-implementer.followed.jsonl']), false);
});

test('a definition.json that is not of the form is refused, naming the file', () => {
  const state = stateText();
  assert.throws(() => runFrom(identityOf('0029-x'), INSTANT, { state, definition: 'x', heartbeat: undefined }), {
    message: new RegExp(`^${DEFINITION_FILE.replaceAll('.', '\\.')} is not JSON: `),
  });
  assert.throws(() => runFrom(identityOf('0029-x'), INSTANT, { state, definition: '{}', heartbeat: undefined }), {
    message:
      `${DEFINITION_FILE}: steps is missing. ` +
      'It must hold a list of one or more items, each a step, a group or a repeat',
  });
});

test('an at that names a step the definition does not have is refused', () => {
  const message = `${STATE_FILE}: at names a step that ${DEFINITION_FILE} does not have`;
  for (const at of [
    { ...STEP_AT, item: 2 },
    { ...STEP_AT, index: 2 },
    { ...STEP_AT, round: null },
    { ...STEP_AT, round: { at: 1, of: 2 } },
    { ...FIRST_AT, index: 0 },
    { ...FIRST_AT, round: { at: 1, of: 1 } },
  ]) {
    refusesRun({ state: stateText({ at }), definition: DEFAULT, heartbeat: undefined }, message);
  }
});

// R9, R15

function listed(unit, name, overrides = {}) {
  const run = runFrom(identityOf(unit), name, {
    state: stateText({ unit, ...overrides }),
    definition: DEFAULT,
    heartbeat: '2026-10-21T11:59:30Z\n',
  });
  return { ...run, state: runStateOf(run, NOW), followed: null, steps: null, fault: null };
}

test('runs come the latest first, runs of one instant by their unit, and a unit by its variant', () => {
  const runs = [
    listed('0030-y', '2026-10-21T09:00:00Z'),
    listed('0029-x--opus', INSTANT),
    listed('0030-y', INSTANT),
    listed('0029-x', INSTANT),
    listed('0029-x--gpt-6-1', INSTANT),
    listed('0029-x', '2026-10-22T09:00:00Z'),
  ];
  const copy = [...runs];

  const { runs: ordered, total } = selectRuns(runs, 0);

  assert.deepEqual(
    ordered.map(({ directory }) => directory.slice('.orchestrator/'.length)),
    [
      '0029-x/2026-10-22T09:00:00Z',
      `0029-x/${INSTANT}`,
      `0029-x--gpt-6-1/${INSTANT}`,
      `0029-x--opus/${INSTANT}`,
      `0030-y/${INSTANT}`,
      '0030-y/2026-10-21T09:00:00Z',
    ],
  );
  assert.equal(total, 6);
  assert.deepEqual(runs, copy);
});

test('60 runs are cut to 50 with a total of 60, to a limit given, and not at all with 0', () => {
  const runs = Array.from({ length: 60 }, (_, index) =>
    listed('0029-x', `2026-10-21T10:${String(index).padStart(2, '0')}:00Z`),
  );
  assert.equal(selectRuns(runs, 50).runs.length, 50);
  assert.equal(selectRuns(runs, 50).total, 60);
  assert.equal(selectRuns(runs, 5).runs.length, 5);
  assert.equal(selectRuns(runs, 0).runs.length, 60);
  assert.equal(selectRuns(runs, 50).runs[0].run, '2026-10-21T10:59:00Z');
});

// R12, R16, R17: the text

const ENDED = { status: 3, line: 'The run stopped at step 2: the reviewer found blocking findings.', error: null };

test('each state gives its line, the columns lined up, with and without a variant', () => {
  const runs = [
    listed('0029-x--opus', INSTANT),
    listed('0030-y', '2026-10-21T09:00:00Z', { heartbeat: undefined }),
    listed('0031-z', '2026-10-21T08:00:00Z', { ended: ENDED }),
  ];
  const stale = runFrom(identityOf('0030-y'), '2026-10-21T09:00:00Z', {
    state: stateText({ unit: '0030-y' }),
    definition: DEFAULT,
    heartbeat: '2026-10-21T09:00:30Z\n',
  });
  runs[1] = { ...stale, state: runStateOf(stale, NOW), followed: null };

  assert.equal(
    runsListing({ runs, total: 3 }, undefined),
    '2026-10-21T10:00:00Z  0029--opus  running  step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol\n' +
      '2026-10-21T09:00:00Z  0030        stale    no sign of life since 2026-10-21T09:00:30Z, ' +
      'at step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol\n' +
      `2026-10-21T08:00:00Z  0031        ended    ${ENDED.line}\n`,
  );
});

test('a run before its first step, running and stale with no heartbeat, says so', () => {
  const running = listed('0029-x', INSTANT, { at: null });
  const state = stateText({ at: null });
  const bare = runFrom(identityOf('0029-x'), INSTANT, { state, definition: DEFAULT, heartbeat: undefined });
  const stale = { ...bare, state: runStateOf(bare, NOW), followed: null };

  assert.equal(
    runsListing({ runs: [running], total: 1 }, undefined),
    `${INSTANT}  0029  running  before its first step\n`,
  );
  assert.equal(
    runsListing({ runs: [stale], total: 1 }, undefined),
    `${INSTANT}  0029  stale  no sign of life, before its first step\n`,
  );
});

test('a run with no heartbeat at a step says no sign of life, then where it was', () => {
  const texts = { state: stateText(), definition: DEFAULT, heartbeat: undefined };
  const bare = runFrom(identityOf('0029-x'), INSTANT, texts);
  const stale = { ...bare, state: runStateOf(bare, NOW), followed: null };

  assert.equal(
    runsListing({ runs: [stale], total: 1 }, undefined),
    `${INSTANT}  0029  stale  no sign of life, at step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol\n`,
  );
});

test('a line has no space at its end, also for an ended run whose line is empty', () => {
  const run = listed('0029-x', INSTANT, { ended: { status: 0, line: '' } });
  assert.equal(runsListing({ runs: [run], total: 1 }, undefined), `${INSTANT}  0029  ended\n`);
});

test('the closing line is printed only when runs were left out', () => {
  const run = listed('0029-x', INSTANT, { at: null });
  assert.ok(!runsListing({ runs: [run], total: 1 }, undefined).includes('showing'));
  assert.ok(
    runsListing({ runs: [run], total: 3 }, undefined).endsWith('\nshowing 1 of 3 runs, --limit 0 shows them all\n'),
  );
});

test('with nothing to show the listing is one line, naming the number when one was given', () => {
  assert.equal(runsListing({ runs: [], total: 0 }, undefined), 'no runs\n');
  assert.equal(runsListing({ runs: [], total: 0 }, '0029'), 'no runs of 0029\n');
});

// R18: the JSON document

test('the document holds the keys of a run and of its step in order, each as a value and as null', () => {
  const withEverything = {
    ...listed('0029-x--opus', INSTANT, { branch: 'feature-0029-x--opus', ended: ENDED }),
    followed: `.orchestrator/0029-x--opus/${INSTANT}/02-reviewer.followed.jsonl`,
  };
  const withNothing = listed('0030-y', '2026-10-21T09:00:00Z', { at: null });
  const parsed = JSON.parse(runsJson({ runs: [withEverything, { ...withNothing, heartbeat: null }], total: 7 }));

  assert.equal(parsed.total, 7);
  assert.deepEqual(Object.keys(parsed.runs[0]), [
    'number',
    'unit',
    'variant',
    'branch',
    'run',
    'directory',
    'state',
    'heartbeat',
    'step',
    'followed',
    'ended',
    'resumes',
    'steps',
    'fault',
  ]);
  assert.deepEqual(Object.keys(parsed.runs[0].step), [
    ...['number', 'round', 'rounds', 'role', 'harness', 'model', 'effort'],
  ]);
  assert.deepEqual(parsed.runs[0], {
    number: '0029',
    unit: '0029-x',
    variant: 'opus',
    branch: 'feature-0029-x--opus',
    run: INSTANT,
    directory: `.orchestrator/0029-x--opus/${INSTANT}`,
    state: 'ended',
    heartbeat: '2026-10-21T11:59:30Z',
    step: {
      number: 2,
      round: 1,
      rounds: 3,
      role: 'reviewer',
      harness: 'opencode',
      model: 'openai/gpt-6.2-sol',
      effort: null,
    },
    followed: `.orchestrator/0029-x--opus/${INSTANT}/02-reviewer.followed.jsonl`,
    ended: ENDED,
    resumes: null,
    steps: null,
    fault: null,
  });
  assert.equal(parsed.runs[1].variant, null);
  assert.equal(parsed.runs[1].branch, null);
  assert.equal(parsed.runs[1].heartbeat, null);
  assert.equal(parsed.runs[1].step, null);
  assert.equal(parsed.runs[1].followed, null);
  assert.equal(parsed.runs[1].ended, null);
});

test('with nothing to show the document holds an empty list and a total of 0', () => {
  assert.equal(runsJson({ runs: [], total: 0 }), '{\n  "runs": [],\n  "total": 0\n}\n');
});

// readRuns, on a directory

function writeRun(root, unit, name, { state = stateText({ unit }), definition = DEFAULT, heartbeat, files = [] } = {}) {
  const directory = join(root, '.orchestrator', unit, name);
  const put = (file, text) => {
    mkdirSync(dirname(join(directory, file)), { recursive: true });
    writeFileSync(join(directory, file), text);
  };
  put('state.json', state);
  put('definition.json', definition);
  if (heartbeat !== undefined) put('heartbeat', heartbeat);
  for (const file of files) put(file, '');
}

test('readRuns of a directory without .orchestrator gives no run', (testContext) => {
  assert.deepEqual(readRuns(temporaryDirectory(testContext, 'agentrite-runs-'), undefined, NOW), []);
});

test('readRuns reads only the directories that are runs, and a run without state.json is left out', (testContext) => {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  writeRun(root, '0029-x', INSTANT, { heartbeat: '2026-10-21T11:59:30Z\n' });
  const bad = { state: 'not json' };
  writeRun(root, 'history-0001-old', INSTANT, bad);
  writeRun(root, '0029-x', 'latest', bad);
  writeRun(root, '0029-x--Opus', INSTANT, bad);
  writeRun(root, 'export', INSTANT, bad);
  // A variant's run in the directory of before the change.
  writeRun(root, '0029-x', `${INSTANT}--opus`, bad);
  mkdirSync(join(root, '.orchestrator', '0030-y', INSTANT), { recursive: true });
  writeFileSync(join(root, '.orchestrator', '.gitignore'), '*\n');
  writeFileSync(join(root, '.orchestrator', '0031-z'), '');
  writeFileSync(join(root, '.orchestrator', '0029-x', '2026-10-21T09:00:00Z'), 'a file');

  const runs = readRuns(root, undefined, NOW);

  assert.deepEqual(
    runs.map(({ directory, state }) => [directory, state]),
    [[`.orchestrator/0029-x/${INSTANT}`, 'running']],
  );
});

test('readRuns of a number reads the runs of that unit, of every variant, and of no other', (testContext) => {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  writeRun(root, '0029-x', INSTANT);
  writeRun(root, '0029-x--opus', INSTANT);
  writeRun(root, '0290-y', INSTANT, { state: 'not json' });
  writeRun(root, '0290-y--opus', INSTANT, { state: 'not json' });

  const runs = readRuns(root, '0029', NOW);

  assert.deepEqual(runs.map(({ directory }) => directory).sort(), [
    `.orchestrator/0029-x--opus/${INSTANT}`,
    `.orchestrator/0029-x/${INSTANT}`,
  ]);
});

test('readRuns gives a variant run its unit, its variant and paths under its own directory', (testContext) => {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  const state = stateText({ resumes: '2026-10-21T09:00:00Z' });
  writeRun(root, '0029-x--opus', INSTANT, { state, files: ['02-reviewer.followed.jsonl'] });

  const [run] = readRuns(root, undefined, NOW);

  assert.deepEqual([run.unit, run.variant, run.run], ['0029-x', 'opus', INSTANT]);
  assert.equal(run.directory, `.orchestrator/0029-x--opus/${INSTANT}`);
  assert.equal(run.resumes, '.orchestrator/0029-x--opus/2026-10-21T09:00:00Z');
  assert.equal(run.followed, `.orchestrator/0029-x--opus/${INSTANT}/02-reviewer.followed.jsonl`);
});

test('followed is the path of the followed file of the step when it is a file, and null otherwise', (testContext) => {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  writeRun(root, '0029-x', '2026-10-21T10:00:00Z', { files: ['02-reviewer.followed.jsonl'] });
  writeRun(root, '0029-x', '2026-10-21T10:00:01Z');
  writeRun(root, '0029-x', '2026-10-21T10:00:02Z', { state: stateText({ at: null }) });
  writeRun(root, '0029-x', '2026-10-21T10:00:03Z', {
    state: stateText({ at: { number: 100, item: 0, round: { at: 101, of: 101 }, index: 0 } }),
    definition: ONE_HUNDRED_AND_ONE,
    files: ['100-implementer.followed.jsonl'],
  });

  const followed = Object.fromEntries(readRuns(root, undefined, NOW).map((run) => [run.run, run.followed]));

  assert.deepEqual(followed, {
    '2026-10-21T10:00:00Z': '.orchestrator/0029-x/2026-10-21T10:00:00Z/02-reviewer.followed.jsonl',
    '2026-10-21T10:00:01Z': null,
    '2026-10-21T10:00:02Z': null,
    '2026-10-21T10:00:03Z': '.orchestrator/0029-x/2026-10-21T10:00:03Z/100-implementer.followed.jsonl',
  });
});

// Unit 0142, R4: a faulty run beside a sound run

const SOUND = '2026-10-21T09:00:00Z';
const CANNOT_TAKE_PERMISSION = process.getuid?.() === 0 ? 'root reads a file without permission' : false;

// A project with a sound run, and a later run written with `options` and then broken by `breakRun`, which takes the
// path of a file of it. Gives the two runs, the faulty one first as the latest, and the path of its directory.
function besideASoundRun(testContext, options = {}, breakRun = () => {}, reader = readRuns) {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  writeRun(root, '0029-x', SOUND);
  writeRun(root, '0029-x', INSTANT, options);
  breakRun((file) => join(root, DIRECTORY, file));
  const [faulty, sound] = selectRuns(reader(root, undefined, NOW), 0).runs;
  assert.deepEqual([sound.run, sound.state, sound.fault], [SOUND, 'stale', null]);
  return faulty;
}

function assertFaulty(run, file, said) {
  assert.equal(run.state, 'faulty');
  assert.equal(run.directory, DIRECTORY);
  assert.ok(run.fault.startsWith(`${DIRECTORY}/${file}${said}`), run.fault);
}

const stepsState = (overrides = {}) => stateText({ steps: [ENTRY], ...overrides });

for (const [what, options, file, said] of [
  ['a state.json that is not JSON', { state: 'not json' }, 'state.json', ' is not JSON: '],
  ['a state.json not of the form', { state: '{"unit": 1}' }, 'state.json', ': unit is 1.'],
  ['steps not of the form', { state: stateText({ steps: 'x' }) }, 'state.json', ': steps is "x".'],
  ['resumes not of the form', { state: stateText({ resumes: 'latest' }) }, 'state.json', ': resumes is "latest".'],
  ['a definition.json that is not JSON', { definition: 'not json' }, 'definition.json', ' is not JSON: '],
  ['a definition.json not of the form', { definition: '{}' }, 'definition.json', ': steps is missing.'],
  [
    'an at that names no step',
    { state: stateText({ at: { ...STEP_AT, item: 2 } }) },
    'state.json',
    ': at names a step that ',
  ],
]) {
  test(`readRuns lists a run with ${what} as faulty, beside a sound run`, (testContext) => {
    assertFaulty(besideASoundRun(testContext, options), file, said);
  });
}

test('readRuns lists a run with a state.json that is a directory or links to itself as faulty', (testContext) => {
  const directory = besideASoundRun(testContext, {}, (path) => {
    rmSync(path('state.json'));
    mkdirSync(path('state.json'));
  });
  assertFaulty(directory, 'state.json', NO_REGULAR_FILE);

  const looped = besideASoundRun(testContext, {}, (path) => {
    rmSync(path('state.json'));
    symlinkSync('state.json', path('state.json'));
  });
  assertFaulty(looped, 'state.json', NO_REGULAR_FILE);
});

test('readRuns lists a run without a definition.json as faulty', (testContext) => {
  const run = besideASoundRun(testContext, {}, (path) => rmSync(path('definition.json')));
  assertFaulty(run, 'definition.json', ' cannot be read: ');
});

for (const file of ['heartbeat', '00-planner.outcome.json']) {
  test(`readRuns lists a run whose ${file} cannot be read as faulty`, { skip: CANNOT_TAKE_PERMISSION }, (context) => {
    const run = besideASoundRun(context, { state: stepsState() }, (path) => {
      writeFileSync(path(file), '');
      chmodSync(path(file), 0o000);
    });
    assertFaulty(run, file, ' cannot be read: ');
  });
}

for (const text of ['not json', '{"outcome": "done"}']) {
  test(`readRuns lists a run whose outcome file holds ${text} as faulty`, (testContext) => {
    const run = besideASoundRun(testContext, { state: stepsState() }, (path) =>
      writeFileSync(path('00-planner.outcome.json'), text),
    );
    assertFaulty(run, '00-planner.outcome.json', `: ${readOutcomeText(text).fault.split('\n')[0]}`);
  });
}

// Deeper than `JSON.stringify` of Node 22 follows, which `JSON.parse` reads.
const NESTED = `${'['.repeat(100_000)}${']'.repeat(100_000)}`;

for (const [what, options, file, said] of [
  ['state.json that is a nested list', { state: NESTED }, 'state.json', ' holds '],
  ['state.json with a nested value', { state: `{"unit": ${NESTED}}` }, 'state.json', ': unit is '],
  ['definition.json that is a nested list', { definition: NESTED }, 'definition.json', ' holds '],
]) {
  test(`readRuns lists a run with a ${what} as faulty, naming the file`, (testContext) => {
    assertFaulty(besideASoundRun(testContext, options), file, said);
  });
}

test('readRuns lists a run with an outcome file that is a nested list as faulty, naming the file', (testContext) => {
  const run = besideASoundRun(testContext, { state: stepsState() }, (path) =>
    writeFileSync(path('00-planner.outcome.json'), NESTED),
  );
  assertFaulty(run, '00-planner.outcome.json', ': the block holds ');
});

// Unit 0142, review finding S1
test('readRuns gives a step none of the files that its role names outside the directory of the run', (testContext) => {
  const roles = ['a/../../shared', 'sub/shared'];
  const steps = roles.map((role, number) => ({ ...ENTRY, number, role }));
  const run = besideASoundRun(testContext, { state: stateText({ steps }) }, (path) => {
    for (const directory of ['..', '00-a', '01-sub']) mkdirSync(path(directory), { recursive: true });
    for (const kind of ['followed.jsonl', 'outcome.json', 'response.md', 'error.txt']) {
      writeFileSync(path(`../shared.${kind}`), JSON.stringify(OUTCOME));
      writeFileSync(path(`01-sub/shared.${kind}`), JSON.stringify(OUTCOME));
    }
  });

  assert.equal(run.fault, null);
  const none = { followed: null, outcome: null, response: null, error: null };
  assert.deepEqual(
    run.steps,
    steps.map((step) => ({ ...step, ...none })),
  );
});

test('readRuns takes a missing heartbeat and missing files of a step as no fault', (testContext) => {
  const run = besideASoundRun(testContext, { state: stepsState() });

  assert.equal(run.fault, null);
  assert.deepEqual(run.steps, [{ ...ENTRY, followed: null, outcome: null, response: null, error: null }]);
});

test('readRuns takes a directory at the name of a file of a step as no file', (testContext) => {
  const run = besideASoundRun(testContext, { state: stepsState() }, (path) => {
    for (const file of ['followed.jsonl', 'outcome.json', 'response.md', 'error.txt']) {
      mkdirSync(path(`00-planner.${file}`));
    }
  });

  assert.equal(run.fault, null);
  assert.deepEqual(run.steps, [{ ...ENTRY, followed: null, outcome: null, response: null, error: null }]);
});

test('readRuns gives the files of each step that the directory of the run holds', (testContext) => {
  const run = besideASoundRun(testContext, { state: stepsState() }, (path) => {
    writeFileSync(path('00-planner.outcome.json'), `${JSON.stringify(OUTCOME)}\n`);
    writeFileSync(path('00-planner.followed.jsonl'), '');
    writeFileSync(path('00-planner.error.txt'), 'x');
  });

  assert.deepEqual(run.steps, [
    {
      ...ENTRY,
      followed: `${DIRECTORY}/00-planner.followed.jsonl`,
      outcome: OUTCOME,
      response: null,
      error: `${DIRECTORY}/00-planner.error.txt`,
    },
  ]);
});

// Unit 0143: a symbolic link, or anything else but a regular file, at the name of a file of a run

const NO_REGULAR_FILE = ' cannot be read: it is no regular file';
const STEP_FILES = ['followed.jsonl', 'outcome.json', 'response.md', 'error.txt'];

// Replaces what is at `path` by a symbolic link to a regular file that holds `text`, outside `.orchestrator/`, and
// gives the path of that file.
function linkOutside(testContext, path, text) {
  const target = join(temporaryDirectory(testContext, 'agentrite-outside-'), 'target');
  writeFileSync(target, text);
  rmSync(path, { force: true });
  symlinkSync(target, path);
  return target;
}

function makePipe(path) {
  rmSync(path, { force: true });
  assert.equal(spawnSync('mkfifo', [path]).status, 0);
}

// How long a read of a run may take before a test takes it to be waiting for a named pipe.
const DEADLINE = 30_000;

// `readRuns` in a process of its own: a read that waits for a pipe blocks the process that makes it, which no timeout
// of a test can end.
function readRunsApart(root, number, now) {
  const program = `
    import { readRuns } from ${JSON.stringify(pathToFileURL(script).href)};
    const [root, now] = process.argv.slice(1);
    process.stdout.write(JSON.stringify(readRuns(root, undefined, Number(now))));
  `;
  assert.equal(number, undefined);
  const result = spawnSync(process.execPath, ['--input-type=module', '--eval', program, root, String(now)], {
    encoding: 'utf-8',
    timeout: DEADLINE,
  });
  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  return JSON.parse(result.stdout);
}

// Gives the path of a socket, to be renamed to where a test wants one: the path a socket is bound at has a low limit
// of length, which that of a file of a run may pass.
async function socketToMove(testContext) {
  const path = join(temporaryDirectory(testContext, 's-'), 's');
  const server = createServer();
  testContext.after(() => server.close());
  await new Promise((listening) => server.listen(path, listening));
  return path;
}

for (const [file, text] of [
  ['state.json', stateText()],
  ['definition.json', DEFAULT],
]) {
  test(`readRuns lists a run whose ${file} is a symbolic link as faulty, reading nothing of it`, (testContext) => {
    const run = besideASoundRun(testContext, {}, (path) => linkOutside(testContext, path(file), text));

    assert.equal(run.fault, `${DIRECTORY}/${file}${NO_REGULAR_FILE}`);
    assert.deepEqual([run.state, run.step, run.branch], ['faulty', null, null]);
  });
}

test('readRuns quotes nothing of the file that a symbolic link at state.json names', (testContext) => {
  const run = besideASoundRun(testContext, {}, (path) =>
    linkOutside(testContext, path('state.json'), 'secret-token=abc123'),
  );

  assert.equal(run.fault, `${DIRECTORY}/state.json${NO_REGULAR_FILE}`);
});

test('readRuns lists a run whose state.json is a dangling symbolic link as faulty', (testContext) => {
  const run = besideASoundRun(testContext, {}, (path) => {
    rmSync(path('state.json'));
    symlinkSync(path('nothing'), path('state.json'));
  });

  assert.equal(run.fault, `${DIRECTORY}/state.json${NO_REGULAR_FILE}`);
});

test('readRuns lists a run whose state.json is a named pipe as faulty, without waiting for it', (testContext) => {
  const run = besideASoundRun(testContext, {}, (path) => makePipe(path('state.json')), readRunsApart);

  assert.equal(run.fault, `${DIRECTORY}/state.json${NO_REGULAR_FILE}`);
});

test('readRuns lists a run whose state.json is a socket as faulty', async (testContext) => {
  const socket = await socketToMove(testContext);

  const run = besideASoundRun(testContext, {}, (path) => renameSync(socket, path('state.json')));

  assert.equal(run.fault, `${DIRECTORY}/state.json${NO_REGULAR_FILE}`);
});

function assertNoHeartbeat(run) {
  assert.deepEqual([run.fault, run.heartbeat, run.state], [null, null, 'stale']);
}

test('readRuns reads a symbolic link at heartbeat as no heartbeat', (testContext) => {
  const beat = `${new Date(NOW).toISOString().replace('.000', '')}\n`;

  assertNoHeartbeat(besideASoundRun(testContext, {}, (path) => linkOutside(testContext, path('heartbeat'), beat)));
});

test('readRuns reads a named pipe at heartbeat as no heartbeat', (testContext) => {
  assertNoHeartbeat(besideASoundRun(testContext, {}, (path) => makePipe(path('heartbeat')), readRunsApart));
});

test('readRuns reads a socket at heartbeat as no heartbeat', async (testContext) => {
  const socket = await socketToMove(testContext);

  assertNoHeartbeat(besideASoundRun(testContext, {}, (path) => renameSync(socket, path('heartbeat'))));
});

test('readRuns reads a symbolic link at the followed file of the step as no followed file', (testContext) => {
  const run = besideASoundRun(testContext, {}, (path) =>
    linkOutside(testContext, path('02-reviewer.followed.jsonl'), ''),
  );

  assert.deepEqual([run.fault, run.followed], [null, null]);
});

test('readRuns reads a symbolic link at each file of a step of steps as no such file', (testContext) => {
  const run = besideASoundRun(testContext, { state: stepsState() }, (path) => {
    for (const file of STEP_FILES) {
      linkOutside(testContext, path(`00-planner.${file}`), JSON.stringify(OUTCOME));
    }
  });

  assert.equal(run.fault, null);
  assert.deepEqual(run.steps, [{ ...ENTRY, followed: null, outcome: null, response: null, error: null }]);
});

test('readRuns leaves no file of a run open when the check of what it opened fails', (testContext) => {
  const opened = [];
  const failing = testContext.mock.method(fs, 'fstatSync', (descriptor) => {
    opened.push(descriptor);
    throw new Error('no status');
  });
  const restore = () => {
    failing.mock.restore();
    syncBuiltinESMExports();
  };
  testContext.after(restore);
  syncBuiltinESMExports();
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  writeRun(root, '0029-x', INSTANT);

  const [run] = readRuns(root, undefined, NOW);
  restore();

  assert.equal(run.state, 'faulty');
  assert.notEqual(opened.length, 0);
  for (const descriptor of opened) assert.throws(() => fs.fstatSync(descriptor), { code: 'EBADF' });
});

// The role of the only step of a definition, and where from the run's directory the followed file it names is.
const ROLES_OUTSIDE = [
  ['sub/shared', '00-sub/shared.followed.jsonl'],
  ['a/../../shared', '../shared.followed.jsonl'],
];
const definitionOfRole = (role) => JSON.stringify({ steps: [{ role, harness: 'claude', model: 'm' }] });

for (const [role, followed] of ROLES_OUTSIDE) {
  test(`followed is null for the role ${role}, which names a file outside the run's directory`, (testContext) => {
    const options = { state: stateText({ at: FIRST_AT }), definition: definitionOfRole(role) };

    const run = besideASoundRun(testContext, options, (path) => {
      mkdirSync(dirname(path(followed)), { recursive: true });
      writeFileSync(path(followed), '');
    });

    assert.deepEqual([run.fault, run.step.role, run.followed], [null, role, null]);
  });
}

// R26: the command, run in a directory with no agentrite.json, no changes/ and no git repository

function runsCommand(root, ...args) {
  return spawnSync(process.execPath, [script, 'runs', ...args], { cwd: root, encoding: 'utf-8', timeout: DEADLINE });
}

function projectOfRuns(testContext) {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  const now = Date.now();
  const instant = (offset) => new Date(Math.floor((now + offset) / 1000) * 1000).toISOString().replace('.000', '');
  const beat = (offset) => `${instant(offset)}\n`;
  // 50 runs of 0029-x over two variants, in the minutes before the others
  for (let index = 0; index < 50; index += 1) {
    const own = index % 2 === 0 ? '0029-x' : '0029-x--opus';
    writeRun(root, own, instant(-3_600_000 - index * 1000), {
      state: stateText({ ended: { status: 0, line: `ended ${index}` } }),
    });
  }
  writeRun(root, '0030-y', instant(-1000), { state: stateText({ unit: '0030-y' }), heartbeat: beat(-1000) });
  writeRun(root, '0030-y', instant(-5000), { state: stateText({ unit: '0030-y' }), heartbeat: beat(-600_000) });
  writeRun(root, '0031-z', instant(-2000), {
    state: stateText({ unit: '0031-z', at: null, ended: { status: 4, line: 'done' } }),
  });
  return { root, instant };
}

test('the command lists 50 runs, the latest first, and the closing line, and exits 0', (testContext) => {
  const { root } = projectOfRuns(testContext);

  const result = runsCommand(root);

  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.trimEnd().split('\n');
  assert.equal(lines.length, 51);
  assert.match(lines[0], /^\S+  0030\s+running  step 2, round 1 of 3, reviewer/);
  assert.match(lines[1], /^\S+  0031\s+ended    done$/);
  assert.match(lines[2], /^\S+  0030\s+stale    no sign of life since \S+, at step 2/);
  assert.equal(lines[50], 'showing 50 of 53 runs, --limit 0 shows them all');
});

test('a number lists the runs of that unit only, of every variant', (testContext) => {
  const { root } = projectOfRuns(testContext);

  const result = runsCommand(root, '0029', '--limit', '0');

  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.trimEnd().split('\n');
  assert.equal(lines.length, 50);
  assert.ok(lines.every((line) => /^\S+  0029(--opus)?\s+ended  ended \d+$/.test(line)), result.stdout);
  assert.ok(lines.some((line) => line.includes('0029--opus')));
});

test('--json prints the document with the total and the runs listed', (testContext) => {
  const { root } = projectOfRuns(testContext);

  const result = runsCommand(root, '--json');

  assert.equal(result.status, 0, result.stderr);
  const document = JSON.parse(result.stdout);
  assert.equal(document.total, 53);
  assert.equal(document.runs.length, 50);
  assert.deepEqual(
    document.runs.slice(0, 3).map(({ state }) => state),
    ['running', 'ended', 'stale'],
  );
});

test('a number of no run says so, and a directory without .orchestrator lists nothing, exiting 0', (testContext) => {
  const { root } = projectOfRuns(testContext);
  const empty = temporaryDirectory(testContext, 'agentrite-runs-');

  assert.equal(runsCommand(root, '0099').stdout, 'no runs of 0099\n');
  assert.equal(runsCommand(root, '0099').status, 0);
  assert.equal(runsCommand(empty).stdout, 'no runs\n');
  assert.equal(runsCommand(empty, '--json').stdout, '{\n  "runs": [],\n  "total": 0\n}\n');
  assert.equal(runsCommand(empty, '--json').status, 0);
});

test('a malformed state.json is listed as faulty in the text and in --json, and the command exits 0', (context) => {
  const { root } = projectOfRuns(context);
  writeRun(root, '0032-w', INSTANT, { state: '{"unit": 1}' });
  const fault = `.orchestrator/0032-w/${INSTANT}/state.json: unit is 1. It must hold a string that is not empty`;

  const text = runsCommand(root, '0032');
  const json = runsCommand(root, '0032', '--json');

  assert.equal(text.status, 0, text.stderr);
  assert.equal(text.stdout, `${INSTANT}  0032  faulty  ${fault}\n`);
  assert.equal(json.status, 0, json.stderr);
  const [run] = JSON.parse(json.stdout).runs;
  assert.deepEqual([run.state, run.fault, run.steps], ['faulty', fault, null]);
});

test('a wrong argument exits 2, printing the line and the usage on standard error', (testContext) => {
  const { root } = projectOfRuns(testContext);

  const result = runsCommand(root, '--limit', 'x');

  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, `--limit takes a whole number of zero or more, not x\n${RUNS_FORM}\n`);
});

// Unit 0143: the command on a run whose files are not regular files

// A project with one run without an end, at the step of the default definition that STEP_AT names.
function projectOfOneRun(testContext, options = {}) {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  writeRun(root, '0029-x', INSTANT, options);
  return { root, path: (file) => join(root, DIRECTORY, file) };
}

const currentBeat = () => `${new Date().toISOString().replace(/\.\d+/, '')}\n`;

test('the command lists a run of symbolic links as faulty, quoting nothing of the files they name', (testContext) => {
  const { root, path } = projectOfOneRun(testContext);
  const state = linkOutside(testContext, path('state.json'), stateText({ at: null }));
  linkOutside(testContext, path('definition.json'), KIT_DEFAULT);
  linkOutside(testContext, path('heartbeat'), currentBeat());
  const line = `${INSTANT}  0029  faulty  ${DIRECTORY}/state.json${NO_REGULAR_FILE}\n`;

  const sound = runsCommand(root);
  writeFileSync(state, 'secret-token=abc123');
  const secret = runsCommand(root);

  for (const result of [sound, secret]) {
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, line);
  }
  assert.doesNotMatch(`${secret.stdout}${secret.stderr}`, /secret-tok/);
});

test('the command lists a run whose definition.json alone is a symbolic link as faulty', (testContext) => {
  const { root, path } = projectOfOneRun(testContext);
  linkOutside(testContext, path('definition.json'), DEFAULT);

  const result = runsCommand(root);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, `${INSTANT}  0029  faulty  ${DIRECTORY}/definition.json${NO_REGULAR_FILE}\n`);
});

test('the command reads links and a named pipe at files a run may lack as missing', (testContext) => {
  const { root, path } = projectOfOneRun(testContext, { state: stepsState() });
  linkOutside(testContext, path('heartbeat'), currentBeat());
  linkOutside(testContext, path('02-reviewer.followed.jsonl'), '');
  for (const file of STEP_FILES) linkOutside(testContext, path(`00-planner.${file}`), JSON.stringify(OUTCOME));
  const assertAllMissing = () => {
    const result = runsCommand(root, '--json');
    assert.equal(result.status, 0, result.stderr);
    const [run] = JSON.parse(result.stdout).runs;
    assert.deepEqual([run.state, run.heartbeat, run.followed], ['stale', null, null]);
    assert.deepEqual(run.steps, [{ ...ENTRY, followed: null, outcome: null, response: null, error: null }]);
  };

  assertAllMissing();
  makePipe(path('heartbeat'));
  assertAllMissing();
});

test('the command lists a run whose state.json is a named pipe as faulty, without waiting for it', (testContext) => {
  const { root, path } = projectOfOneRun(testContext);
  makePipe(path('state.json'));

  const result = runsCommand(root);

  assert.equal(result.status, 0, result.error?.message ?? result.stderr);
  assert.equal(result.stdout, `${INSTANT}  0029  faulty  ${DIRECTORY}/state.json${NO_REGULAR_FILE}\n`);
});

for (const [role, followed] of ROLES_OUTSIDE) {
  test(`the command gives followed null for the role ${role}, whatever is at the name it makes`, (testContext) => {
    const options = { state: stateText({ at: FIRST_AT }), definition: definitionOfRole(role) };
    const { root, path } = projectOfOneRun(testContext, options);
    mkdirSync(dirname(path(followed)), { recursive: true });
    writeFileSync(path(followed), '');

    const result = runsCommand(root, '--json');

    assert.equal(result.status, 0, result.stderr);
    const [run] = JSON.parse(result.stdout).runs;
    assert.deepEqual([run.step.role, run.followed], [role, null]);
  });
}

// The command's output is the same through a pipe whose reader starts late as in a file

test('runs --limit 0 --json gives through a slow pipe what it writes to a file, and exits 0', (testContext) => {
  const root = temporaryDirectory(testContext, 'agentrite-runs-');
  for (let index = 0; index < 200; index += 1) {
    const [minute, second] = [Math.floor(index / 60), index % 60].map((part) => String(part).padStart(2, '0'));
    const instant = `2026-10-21T10:${minute}:${second}Z`;
    writeRun(root, '0029-x', instant, {
      state: stateText({ ended: { status: 0, line: `ended ${'x'.repeat(1000)}` } }),
    });
  }
  const command = `node ${JSON.stringify(script)} runs --limit 0 --json`;

  const { inFile, piped } = outputInFileAndThroughSlowPipe(root, command, DEADLINE);

  assert.equal(piped.status, 0, piped.stderr);
  assert.equal(piped.stdout, inFile);
});

// Unit 0149: the round limits a run holds, and whether its repeat ran out.

test('rounds of state.json is read as given, and as no limit when it is missing', () => {
  const at = { number: 2, item: 1, round: { at: 1, of: 5 }, index: 1 };
  assert.equal(read({ rounds: { review: 5 }, at }).step?.rounds, 5);
  assert.equal(read({ rounds: {} }).step?.rounds, 3);
  assert.equal(read({ rounds: undefined }).step?.rounds, 3);
  const state = stateText({ rounds: { review: 5 }, at });
  const raised = parseRun(identityOf('0029-x'), INSTANT, { state, definition: DEFAULT });
  assert.deepEqual(raised.rounds, { review: 5 });
  assert.deepEqual(parseRun(identityOf('0029-x'), INSTANT, { state: stateText(), definition: DEFAULT }).rounds, {});
});

test('rounds that are not of the form are refused at their place', () => {
  const fault = (rounds) => {
    try {
      read({ rounds });
    } catch (error) {
      return error.message;
    }
    return undefined;
  };
  assert.equal(
    fault(5),
    `${STATE_FILE}: rounds is 5. It must hold an object from the name of a repeat to its rounds`,
  );
  assert.equal(
    fault([]),
    `${STATE_FILE}: rounds is []. It must hold an object from the name of a repeat to its rounds`,
  );
  assert.match(fault({ Review: 4 }), /^.*: rounds\.Review is 4\. It must hold a key of one or more words/);
  for (const count of [0, -1, 1.5, '4', null]) {
    assert.equal(
      fault({ review: count }),
      `${STATE_FILE}: rounds.review is ${JSON.stringify(count)}. It must hold a whole number of 1 or more`,
    );
  }
});

test('an at in a round of a raised limit names its step, and one of another limit names none', () => {
  const at = { number: 8, item: 1, round: { at: 4, of: 4 }, index: 0 };
  assert.equal(read({ rounds: { review: 4 }, at }).step?.role, 'implementer');
  const message = `${STATE_FILE}: at names a step that ${DEFINITION_FILE} does not have`;
  assert.throws(() => read({ at }), { message });
});

test('the files of a run whose limit is raised are named with the digits of the raised count', () => {
  const state = {
    rounds: { review: 50 },
    at: { number: 5, item: 1, round: { at: 2, of: 50 }, index: 0 },
    steps: [
      {
        number: 5,
        round: 2,
        rounds: 50,
        role: 'implementer',
        harness: 'claude',
        model: 'm',
        effort: null,
        asked: false,
      },
    ],
  };
  const run = read(state);
  assert.equal(run.followedName, '005-implementer.followed.jsonl');
  assert.equal(run.steps[0].names.outcome, '005-implementer.outcome.json');
});

test('ranOut of ended is read as true or false and as missing, and refused otherwise', () => {
  for (const ranOut of [true, false, undefined]) {
    assert.deepEqual(read({ ended: { ...HARNESS_END, error: null, ranOut } }).ended, { ...HARNESS_END, error: null });
  }
  assert.throws(() => read({ ended: { ...HARNESS_END, ranOut: 'yes' } }), {
    message: `${STATE_FILE}: ended.ranOut is "yes". It must hold true or false`,
  });
});

test('runs --json gives ended with status, line and error alone, whatever else ended holds', () => {
  const run = read({ ended: { ...HARNESS_END, error: null, ranOut: true } });
  assert.deepEqual(Object.keys(run.ended), ['status', 'line', 'error']);
});

test('a run whose definition.json names no repeat is read, listed by its state and not as faulty', () => {
  const step = { role: 'implementer', harness: 'claude', model: 'm' };
  const bare = JSON.stringify({ steps: [{ repeat: { times: 3, steps: [step] } }] });
  const at = { number: 0, item: 0, round: { at: 1, of: 3 }, index: 0 };
  assert.equal(read({ at }, { definition: bare }).step?.role, 'implementer');
  assert.throws(
    () => read({ at }, { definition: bare.replace('"times"', '"name":"Bad","times"') }),
    { message: /repeat\.name is "Bad"\. It must hold a name of one or more words/ },
  );
});

// Unit 0198, R7: the overrides a run holds.

const OVERRIDE = { harness: 'opencode', model: 'llamacpp/qwen4-35b', effort: null };
const NAMED_REVIEWER = 'reviewer';

test('overrides of state.json are read as given, and as none when they are missing', () => {
  for (const overrides of [{}, { [NAMED_REVIEWER]: OVERRIDE }, { [NAMED_REVIEWER]: { ...OVERRIDE, effort: 'low' } }]) {
    const state = stateText({ overrides });
    assert.deepEqual(parseRun(identityOf('0029-x'), INSTANT, { state, definition: KIT_DEFAULT }).overrides, overrides);
  }
  const missing = { state: stateText(), definition: DEFAULT };
  assert.deepEqual(parseRun(identityOf('0029-x'), INSTANT, missing).overrides, {});
});

test('overrides that are not of the form are refused at their place', () => {
  const refuses = (overrides, message) =>
    assert.throws(() => read({ overrides }, { definition: KIT_DEFAULT }), { message: `${STATE_FILE}: ${message}` });
  const object = 'It must hold an object from the name of a step to its harness, model and effort';
  refuses(5, `overrides is 5. ${object}`);
  refuses([], `overrides is []. ${object}`);
  const filled = 'It must hold a string that is not empty';
  refuses({ reviewer: { ...OVERRIDE, harness: '' } }, `overrides.reviewer.harness is "". ${filled}`);
  refuses({ reviewer: { harness: 'claude', effort: null } }, `overrides.reviewer.model is missing. ${filled}`);
  refuses({ reviewer: { ...OVERRIDE, effort: '' } }, `overrides.reviewer.effort is "". ${filled}`);
  refuses({ reviewer: { ...OVERRIDE, effort: 3 } }, `overrides.reviewer.effort is 3. ${filled}`);
  assert.throws(() => read({ overrides: { Bad: OVERRIDE } }), {
    message: /: overrides\.Bad is .*\. It must hold a key/,
  });
  assert.throws(() => read({ overrides: { reviewer: 4 } }), { message: /: overrides\.reviewer is 4\. It must hold/ });
  assert.throws(() => read({ overrides: { reviewer: { ...OVERRIDE, extra: 1 } } }), {
    message: /: overrides\.reviewer\.extra is no key of an override/,
  });
});

test('an override of a step that definition.json does not name is refused, naming both files', () => {
  assert.throws(() => read({ overrides: { other: OVERRIDE } }, { definition: KIT_DEFAULT }), {
    message: `${STATE_FILE}: overrides names the step other, which ${DEFINITION_FILE} does not have`,
  });
});

test('runs --json gives the step of a run with overrides as it ran, and no overrides key', () => {
  const run = read({ overrides: { reviewer: OVERRIDE } }, { definition: KIT_DEFAULT });
  assert.deepEqual([run.step?.harness, run.step?.model, run.step?.effort], ['opencode', OVERRIDE.model, null]);
  assert.ok(!Object.hasOwn(JSON.parse(runsJson({ runs: [run], total: 1 })).runs[0], 'overrides'));
});

test('a run whose definition.json names its steps is listed by its state, as one that names none is', () => {
  for (const definition of [KIT_DEFAULT, DEFAULT.replaceAll(/"name": ?"(planner|implementer|reviewer)",\s*/g, '')]) {
    assert.equal(read({}, { definition }).step?.role, 'reviewer');
  }
});
