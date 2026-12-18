// `--role`, which gives a step of a definition another harness, model and effort for one run.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseOrchestrateArgs } from '../scripts/agentrite-orchestrate.mjs';
import {
  APPROVED,
  BLOCKING,
  DONE,
  UNIT,
  claudePrinted,
  onBranch,
  opencodePrinted,
  project,
  responseOf,
} from './orchestrate-project.mjs';
import {
  MERGER_STEP,
  TRY_BRANCH,
  USAGE_FORM,
  minutesLater,
  refused,
  resume,
  resumeRefused,
  runOf,
  stateOf,
  stepLines,
  writeRun,
} from './orchestrate-helpers.mjs';

const DEFAULT_PATH = 'node_modules/agentrite/orchestrator.json';
const LOCAL = 'llamacpp/qwen4-35b';
const LOCAL_OVERRIDE = { harness: 'opencode', model: LOCAL, effort: null };
const DEFINITION_FILE = 'trial.json';

// R5

const overridesOf = (...args) => parseOrchestrateArgs(['0029', ...args]).overrides;

test('parseOrchestrateArgs gives overrides by name, from --role in both forms, split at = / and the last ,', () => {
  assert.deepEqual(overridesOf(), {});
  assert.deepEqual(overridesOf('--role', `implementer=opencode/${LOCAL}`), { implementer: LOCAL_OVERRIDE });
  assert.deepEqual(overridesOf(`--role=implementer=opencode/${LOCAL}`), { implementer: LOCAL_OVERRIDE });
  assert.deepEqual(overridesOf('--role', 'reviewer=claude/claude-opus-5-5,high'), {
    reviewer: { harness: 'claude', model: 'claude-opus-5-5', effort: 'high' },
  });
  assert.equal(overridesOf('--role', 'a=opencode/vertex/model:v1@2').a.model, 'vertex/model:v1@2');
  assert.deepEqual(overridesOf('--role', 'a=b/c,d,e'), { a: { harness: 'b', model: 'c,d', effort: 'e' } });
  const two = overridesOf('--role', 'z=h/m', '--resume', '--role', 'a=h/m');
  assert.deepEqual(Object.keys(two), ['z', 'a']);
});

const BAD_ROLES = [
  'implementer',
  'implementer=claude',
  'Impl=h/m',
  'a_b=h/m',
  'a-=h/m',
  '=h/m',
  'a=/m',
  'a=h/',
  'a=h/,high',
  'a=h/m,',
];

test('parseOrchestrateArgs throws the usage after a line that names the fault of a --role', () => {
  const faults = (args) => {
    try {
      parseOrchestrateArgs(['0029', ...args]);
    } catch (error) {
      return error.message.split('\n');
    }
    return assert.fail(`no throw for ${args}`);
  };
  for (const value of BAD_ROLES) {
    const lines = faults(['--role', value]);
    assert.ok(lines[0].startsWith('--role takes <name>=<harness>/<model>[,<effort>]'), lines[0]);
    assert.ok(lines[0].endsWith(`was given ${value}`), lines[0]);
    assert.equal(lines[1], USAGE_FORM);
  }
  assert.ok(faults(['--role=-a=h/m'])[0].endsWith('was given -a=h/m'));
  assert.deepEqual(faults(['--role', 'a=h/m', '--role=a=h/n']).slice(0, 2), [
    '--role is given twice for the step a',
    USAGE_FORM,
  ]);
  assert.deepEqual(faults(['--role']).slice(0, 2), [
    '--role takes a name, a harness and a model, and none was given',
    USAGE_FORM,
  ]);
});

test('the command refuses a --role of the wrong form with the usage, and exits 2', (testContext) => {
  const { agentrite, calls, base } = project(testContext);
  for (const value of ['implementer', 'implementer=claude', 'Impl=h/m', 'a=/m', 'a=h/', 'a=h/m,']) {
    const result = agentrite('orchestrate', '0029', '--role', value);
    assert.equal(result.status, 2, `${value}: ${result.stdout}${result.stderr}`);
    assert.ok(result.stderr.startsWith('--role takes <name>=<harness>/<model>[,<effort>]'), result.stderr);
    assert.ok(result.stderr.includes('usage: agentrite orchestrate'), result.stderr);
  }
  const twice = agentrite('orchestrate', '0029', '--role', 'a=h/m', '--role', 'a=h/n');
  assert.equal(twice.status, 2);
  assert.ok(twice.stderr.startsWith('--role is given twice for the step a\n'), twice.stderr);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')));
});

// R3, R4, R7

const PRINTED = { claude: claudePrinted, opencode: opencodePrinted };
const FINDING = { findings: [BLOCKING] };

// A project on a branch, its calls answered from 1 with what `answers` lists as the harness and what it gives beside
// a done outcome.
function answered(testContext, answers, files = {}) {
  const context = project(testContext);
  for (const [path, content] of Object.entries(files)) context.write(path, content);
  onBranch(context.base, TRY_BRANCH);
  answers.forEach(([harness, outcome], index) =>
    context.answer(index + 1, PRINTED[harness](responseOf({ ...DONE, ...outcome }))),
  );
  return context;
}

const orchestrate = (context, ...args) => context.agentriteAt(minutesLater(0), 'orchestrate', '0029', ...args);
const modelOf = ({ options }) => options.find((option) => option.startsWith('--model='))?.slice('--model='.length);
const stepKeysOf = ({ role, harness, model, effort }) => [role, harness, model, effort];

test('an overridden implementer runs as given in every round, and the other steps as before', (testContext) => {
  const context = answered(testContext, [
    ['claude', {}],
    ['opencode', {}],
    ['opencode', FINDING],
    ['opencode', {}],
    ['opencode', FINDING],
    ['opencode', {}],
    ['opencode', {}],
  ]);

  const result = orchestrate(context, '--role', `implementer=opencode/${LOCAL},low`);

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  const calls = context.calls();
  assert.deepEqual(
    calls.map(({ harness }) => harness),
    ['claude', 'opencode', 'opencode', 'opencode', 'opencode', 'opencode', 'opencode'],
  );
  for (const round of [1, 3, 5]) assert.equal(modelOf(calls[round]), `${LOCAL}#low`);
  for (const round of [2, 4, 6]) assert.equal(modelOf(calls[round]), 'openai/gpt-6.2-sol#high');
  assert.ok(!calls[1].options.includes('--session'), calls[1].options.join(' '));
  for (const round of [3, 5]) assert.ok(calls[round].options.includes('--session'), calls[round].options.join(' '));
  assert.ok(calls[0].options.includes('--model=claude-opus-5-5'), calls[0].options.join(' '));
  const lines = stepLines(result.stdout).filter((line) => line.includes('implementer'));
  assert.ok(lines.length >= 3);
  for (const line of lines) assert.ok(line.includes(`opencode, ${LOCAL}, effort low`), line);

  const run = runOf(0);
  const state = stateOf(context, run);
  assert.deepEqual(state.overrides, { implementer: { harness: 'opencode', model: LOCAL, effort: 'low' } });
  assert.deepEqual(state.steps.map(stepKeysOf).slice(0, 3), [
    ['planner', 'claude', 'claude-opus-5-5', 'medium'],
    ['implementer', 'opencode', LOCAL, 'low'],
    ['reviewer', 'opencode', 'openai/gpt-6.2-sol', 'high'],
  ]);
  assert.ok(state.sessions.some((held) => held.harness === 'opencode' && held.model === LOCAL));
  assert.equal(context.read(`${run.directory}/definition.json`), context.read(DEFAULT_PATH));
});

test('an override without an effort runs a step that holds one at none', (testContext) => {
  const context = answered(testContext, [
    ['claude', {}],
    ['claude', {}],
    ['opencode', {}],
  ]);

  const result = orchestrate(context, '--role', 'implementer=claude/claude-opus-5-5');

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  const implementer = context.calls()[1];
  assert.ok(!implementer.options.some((option) => option.startsWith('--effort')), implementer.options.join(' '));
  assert.ok(stepLines(result.stdout).some((line) => line.includes('implementer, claude, claude-opus-5-5: started')));
  const state = stateOf(context, runOf(0));
  assert.equal(state.steps[1].effort, null);
  assert.deepEqual(state.overrides.implementer, { harness: 'claude', model: 'claude-opus-5-5', effort: null });
});

test('two steps are overridden in one run', (testContext) => {
  const context = answered(testContext, [
    ['claude', {}],
    ['opencode', {}],
    ['claude', {}],
  ]);

  const result = orchestrate(
    context,
    '--role',
    `implementer=opencode/${LOCAL}`,
    '--role',
    'reviewer=claude/claude-opus-5-5',
  );

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.deepEqual(stateOf(context, runOf(0)).steps.map(stepKeysOf), [
    ['planner', 'claude', 'claude-opus-5-5', 'medium'],
    ['implementer', 'opencode', LOCAL, null],
    ['reviewer', 'claude', 'claude-opus-5-5', null],
  ]);
});

const groupDefinition = (names) => ({
  steps: [
    {
      parallel: {
        steps: [
          { ...names[0], role: 'reviewer', harness: 'claude', model: 'opus' },
          { ...names[1], role: 'reviewer', harness: 'opencode', model: 'gpt' },
        ],
      },
    },
    MERGER_STEP,
  ],
});
const GROUP_DEFINITION = JSON.stringify(groupDefinition([{ name: 'first' }, { name: 'second' }]));

test('one of the steps of a group is overridden alone', (testContext) => {
  const done = [['claude', {}], ['claude', {}], ['claude', {}]];
  const context = answered(testContext, done, { [DEFINITION_FILE]: GROUP_DEFINITION });

  const result = orchestrate(context, '--definition', DEFINITION_FILE, '--role', 'second=claude/haiku');

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  const steps = stateOf(context, runOf(0)).steps.map(stepKeysOf);
  assert.deepEqual(steps, [
    ['reviewer', 'claude', 'opus', null],
    ['reviewer', 'claude', 'haiku', null],
    ['review-merger', 'claude', 'opus', null],
  ]);
});

test('a definition whose steps hold no name runs as before, with empty overrides', (testContext) => {
  const definition = { steps: [{ role: 'implementer', harness: 'claude', model: 'm' }] };
  const context = answered(testContext, [['claude', {}]], { [DEFINITION_FILE]: JSON.stringify(definition) });

  const result = orchestrate(context, '--definition', DEFINITION_FILE);

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.deepEqual(stateOf(context, runOf(0)).overrides, {});
});

test('the end report of a run an overridden step stops names the harness and model of the override', (testContext) => {
  const context = answered(testContext, [
    ['claude', {}],
    ['opencode', { outcome: 'needs-human', questions: ['Which reading?'] }],
  ]);

  const result = orchestrate(context, '--role', `implementer=opencode/${LOCAL}`);

  assert.equal(result.status, 3, `${result.stdout}${result.stderr}`);
  const row = result.stdout.split('\n').find((line) => /^1\s+implementer\s/.test(line));
  assert.ok(row?.includes('opencode') && row.includes(LOCAL), result.stdout);
});

// R6

const REFUSAL_TAIL = '. --role takes the name of a step, which the step holds as name';

test('--role is refused, and nothing runs or is written, for what the definition cannot take', (testContext) => {
  const held = `the definition ${DEFAULT_PATH} holds the steps planner, implementer and reviewer by name`;
  for (const [name, args] of [
    ['other', ['--role', 'other=claude/m']],
    ['review', ['--role', 'review=claude/m']],
    ['other', ['--role', 'implementer=claude/m', '--role', 'other=claude/m']],
  ]) {
    refused(testContext, () => {}, ['0029', ...args], `--role names the step ${name}, and ${held}${REFUSAL_TAIL}`);
  }
  refused(
    testContext,
    () => {},
    ['0029', '--role', 'implementer=junie/m'],
    '--role gives the step implementer the harness junie, which harnesses in agentrite.json does not name. ' +
      'The project has claude and opencode',
  );
  const bare = { steps: [{ role: 'implementer', harness: 'claude', model: 'm' }] };
  refused(
    testContext,
    ({ write }) => write(DEFINITION_FILE, JSON.stringify(bare)),
    ['0029', '--definition', DEFINITION_FILE, '--role', 'implementer=claude/m'],
    `--role names the step implementer, and the definition ${DEFINITION_FILE} holds no step with a name` +
      REFUSAL_TAIL,
  );
});

test('--role is refused when the definition with the overrides is one the command refuses', (testContext) => {
  const { base, agentrite, calls, write } = project(testContext);
  write(DEFINITION_FILE, GROUP_DEFINITION);

  const result = agentrite('orchestrate', '0029', '--definition', DEFINITION_FILE, '--role', 'second=claude/opus');

  assert.equal(result.status, 1, result.stdout);
  assert.ok(
    result.stderr.startsWith(
      'agentrite: --role second=claude/opus makes the definition one the command refuses: ' +
        `${DEFINITION_FILE}: steps[0].parallel.steps[1] is `,
    ),
    result.stderr,
  );
  assert.ok(result.stderr.includes('since the two would share one session'), result.stderr);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')));
});

// R6: the definition is judged with every override in place.

test('two steps of a group that swap their harnesses and models run', (testContext) => {
  // The steps of a group start in no fixed order, so each prompt names the answer of its step.
  const definition = groupDefinition([
    { name: 'first', prompt: 'slot=one' },
    { name: 'second', prompt: 'slot=two' },
  ]);
  const context = answered(testContext, [], { [DEFINITION_FILE]: JSON.stringify(definition) });
  context.answer('one', opencodePrinted(responseOf(DONE)));
  context.answer('two', claudePrinted(responseOf(DONE)));
  context.answer(3, claudePrinted(responseOf(DONE)));

  const roles = ['--role', 'first=opencode/gpt', '--role', 'second=claude/opus'];
  const result = orchestrate(context, '--definition', DEFINITION_FILE, ...roles);

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.deepEqual(stateOf(context, runOf(0)).steps.map(stepKeysOf).slice(0, 2), [
    ['reviewer', 'opencode', 'gpt', null],
    ['reviewer', 'claude', 'opus', null],
  ]);
});

test('a refusal for a shared session names the override that shares it, not one given after it', (testContext) => {
  const { agentrite, calls, write } = project(testContext);
  const definition = groupDefinition([{ name: 'first' }, { name: 'second' }]);
  definition.steps[1] = { ...MERGER_STEP, name: 'merger' };
  write(DEFINITION_FILE, JSON.stringify(definition));
  const roles = ['--role', 'second=claude/opus', '--role', 'merger=claude/haiku'];

  const result = agentrite('orchestrate', '0029', '--definition', DEFINITION_FILE, ...roles);

  assert.equal(result.status, 1, result.stdout);
  assert.ok(result.stderr.startsWith('agentrite: --role second=claude/opus makes the definition'), result.stderr);
  assert.equal(calls().length, 0);
});

test('a refusal for a shared session never names an override that leaves its harness and model', (testContext) => {
  const { agentrite, calls, write } = project(testContext);
  write(DEFINITION_FILE, GROUP_DEFINITION);

  for (const [changing, keeping] of [
    ['second=claude/opus', 'first=claude/opus,high'],
    ['first=opencode/gpt', 'second=opencode/gpt,high'],
  ]) {
    for (const [one, two] of [
      [changing, keeping],
      [keeping, changing],
    ]) {
      const roles = ['--role', one, '--role', two];
      const result = agentrite('orchestrate', '0029', '--definition', DEFINITION_FILE, ...roles);

      assert.equal(result.status, 1, result.stdout);
      assert.ok(result.stderr.startsWith(`agentrite: --role ${changing} makes the definition`), result.stderr);
    }
  }
  assert.equal(calls().length, 0);
});

// R7, R8

test('a resume, and a resume of it, run the overridden steps and hold the overrides', (testContext) => {
  const stops = { outcome: 'needs-human', questions: ['Which reading?'] };
  const context = answered(testContext, [
    ['claude', {}],
    ['opencode', stops],
    ['opencode', stops],
    ['opencode', stops],
  ]);
  const role = `implementer=opencode/${LOCAL},low`;
  assert.equal(orchestrate(context, '--role', role).status, 3);
  context.write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'in-progress'));
  const overrides = { implementer: { harness: 'opencode', model: LOCAL, effort: 'low' } };

  for (const minutes of [1, 2]) {
    const result = resume(context, minutes);

    assert.equal(result.status, 3, `${result.stdout}${result.stderr}`);
    assert.ok(result.stdout.startsWith('Resuming the run '), result.stdout);
    assert.ok(result.stdout.split('\n')[0].endsWith(`implementer, opencode, ${LOCAL}, effort low`), result.stdout);
    const made = context.calls().at(-1);
    assert.equal(modelOf(made), `${LOCAL}#low`);
    assert.deepEqual(made.options.slice(-2), ['--session', 'ses_test']);
    assert.deepEqual(stateOf(context, runOf(minutes)).overrides, overrides);
  }
});

test('--role is not taken with --resume', (testContext) => {
  resumeRefused(
    testContext,
    (context) => writeRun(context, 0),
    ['--role', 'implementer=claude/x'],
    '--role is not taken with --resume, since a resume runs the steps as the run it resumes ran them',
  );
});

test('a resume refuses an override whose harness agentrite.json does not name', (testContext) => {
  const overrides = { implementer: { harness: 'junie', model: 'm', effort: null } };
  resumeRefused(
    testContext,
    (context) => writeRun(context, 0, { state: { overrides } }),
    [],
    /state\.json: overrides\.implementer\.harness is "junie"\. It must hold a harness that harnesses/,
  );
});

test('a resume names state.json and the step of an override whose harness the project no longer has', (testContext) => {
  const overrides = { reviewer: { harness: 'opencode', model: 'm', effort: null } };
  resumeRefused(
    testContext,
    (context) => {
      writeRun(context, 0, { state: { overrides } });
      const settings = JSON.parse(context.read('agentrite.json'));
      context.write('agentrite.json', JSON.stringify({ ...settings, harnesses: ['claude'] }));
    },
    [],
    /state\.json: overrides\.reviewer\.harness is "opencode"\. It must hold a harness that harnesses/,
  );
});
