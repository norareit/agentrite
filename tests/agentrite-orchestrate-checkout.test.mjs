// The refusals of a unit and a project, a draft unit, and the branch and the variant of a run.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import {
  APPROVED,
  BLOCKING,
  DONE,
  SETTINGS,
  UNIT,
  claudePrinted,
  onBranch,
  project,
  responseOf,
} from './orchestrate-project.mjs';
import {
  USAGE_FORM,
  answerDefault,
  runDirectoryOf,
  refused,
  OPTED_OUT,
  TRY_BRANCH,
  STARTED_AT,
  implemented,
  snapshot,
  ONE_STEP,
} from './orchestrate-helpers.mjs';

// R11

// The refusal of a unit that is draft: the message of every status, and what a checkout from before the approval needs.
const DRAFT_REFUSAL = [
  `the unit changes/${UNIT}/ is draft, and a run starts the work of an approved unit.`,
  'The record read in this checkout is draft. A unit not yet approved is approved on the default branch, with ' +
    `npx agentrite approve ${UNIT}.`,
  'When the unit is approved on the default branch already, this checkout holds the record from before the ' +
    'approval: merge the default branch into the branch the run is on, on the host, and run again.',
  'A clone the sandbox kept is resumed as it is, so bring its work back to the host first.',
].join('\n');

test('the refusals of requirement 11 exit 1, start nothing and make no .orchestrator', (testContext) => {
  const settings = JSON.parse(SETTINGS);
  const optOut = ({ write }) => write('agentrite.json', JSON.stringify({ ...settings, orchestrator: false }));
  const status = (record) => ({ write }) => write(`changes/${UNIT}/record.md`, record);
  for (const [prepare, args, message] of [
    [
      ({ base }) => rmSync(join(base, 'agentrite.json')),
      ['0029'],
      'the project has no agentrite.json. Run: npx agentrite config, which writes one',
    ],
    [
      ({ write }) => write('agentrite.json', JSON.stringify({ ...settings, orchestrator: true })),
      ['0029'],
      'agentrite.json: orchestrator is true. It must hold false, for a project that does not use the orchestrator, ' +
        'or the path of a file, relative to the project root, that does not lead outside the project',
    ],
    [optOut, ['0029'], OPTED_OUT],
    [optOut, ['0029', '--definition', 'node_modules/agentrite/orchestrator.json'], OPTED_OUT],
    [() => {}, ['0029', '--definition', 'missing.json'], '--definition names missing.json, and there is no file at it'],
    [
      ({ write }) => write('dir.json/x', ''),
      ['0029', '--definition=dir.json'],
      '--definition names dir.json, and there is no file at it',
    ],
    [
      ({ write }) => {
        const step = { role: 'reviewer', harness: 'opencode', model: '' };
        write('bad.json', JSON.stringify({ steps: [{ repeat: { name: 'review', times: 2, steps: [step] } }] }));
      },
      ['0029', '--definition', 'bad.json'],
      'bad.json: steps[0].repeat.steps[0].model is "". It must hold the harness\'s own id of a model, as a string ' +
        'that is not empty',
    ],
    [
      ({ write }) => {
        const step = { role: 'reviewer', harness: 'opencode', model: 'm' };
        write('unnamed.json', JSON.stringify({ steps: [step, { repeat: { times: 2, steps: [step] } }] }));
      },
      ['0029', '--definition', 'unnamed.json'],
      'unnamed.json: steps[1].repeat.name is missing. It must hold a name of one or more words of the lowercase ' +
        'letters a to z and the digits 0 to 9, joined by single hyphens',
    ],
    [
      ({ write }) => {
        const steps = [
          { role: 'reviewer', harness: 'opencode', model: 'm' },
          { role: 'implementer', harness: 'claude', model: 'm' },
        ];
        write('group.json', JSON.stringify({ steps: [{ parallel: { steps } }] }));
      },
      ['0029', '--definition', 'group.json'],
      'group.json: steps[0].parallel.steps[1].role is "implementer". It must hold a role that runs beside other ' +
        'steps, since this step is in a group. The front matter of node_modules/agentrite/roles/implementer.md, the ' +
        'file of the role implementer, holds no parallelizable: true',
    ],
    [() => {}, ['0042'], 'changes/ holds no directory for the unit 0042'],
    [
      ({ write }) => write('changes/0029-another/record.md', APPROVED),
      ['0029'],
      'the digits 0029 open more than one directory of changes/, so give the unit by its name:\n' +
        `- changes/0029-another\n- changes/${UNIT}`,
    ],
    [status(APPROVED.replace('approved', 'draft')), ['0029'], DRAFT_REFUSAL],
    ...['in-progress', 'implemented', 'cancelled'].map((name) => [
      status(APPROVED.replace('approved', name)),
      ['0029'],
      `the unit changes/${UNIT}/ is ${name}, and a run starts the work of an approved unit`,
    ]),
    [status('# 0029\n'), ['0029'], `changes/${UNIT}/record.md is missing a status field`],
    [
      ({ base }) => rmSync(join(base, 'changes', UNIT, 'record.md')),
      ['0029'],
      `changes/${UNIT}/record.md is missing a status field`,
    ],
  ]) {
    refused(testContext, prepare, args, message);
  }
});

// A git of the test, with an identity, in `base`.
function gitIdentity(base) {
  return (...args) => {
    const identity = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com'];
    const result = spawnSync('git', [...identity, ...args], { cwd: base, encoding: 'utf-8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  };
}

test('the refusal of a draft unit is the same on a branch, on a detached HEAD and outside git', (testContext) => {
  const draft = ({ write }) => write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'draft'));
  const onTryBranch = (context) => {
    draft(context);
    onBranch(context.base, TRY_BRANCH);
  };
  const detached = (context) => {
    draft(context);
    const git = gitIdentity(context.base);
    git('init', '--quiet');
    git('add', 'changes');
    git('commit', '--quiet', '--message', 'the draft');
    git('checkout', '--quiet', '--detach', git('rev-parse', 'HEAD'));
  };
  refused(testContext, onTryBranch, ['0029'], DRAFT_REFUSAL);
  refused(testContext, detached, ['0029'], DRAFT_REFUSAL);
  refused(testContext, draft, ['0029'], DRAFT_REFUSAL);
});

test('a branch cut before the approval, behind master, is refused with the draft refusal', (testContext) => {
  const { base, write, agentrite, calls } = project(testContext);
  const git = gitIdentity(base);
  git('init', '--quiet', '--initial-branch=master');
  write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'draft'));
  git('add', 'changes');
  git('commit', '--quiet', '--message', 'the draft');
  git('branch', TRY_BRANCH);
  write(`changes/${UNIT}/record.md`, APPROVED);
  git('add', 'changes');
  git('commit', '--quiet', '--message', 'the approval');
  git('checkout', '--quiet', TRY_BRANCH);
  const refs = git('for-each-ref');
  const head = git('rev-parse', 'HEAD');

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stderr, `agentrite: ${DRAFT_REFUSAL}\n`);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')));
  assert.equal(git('rev-parse', 'HEAD'), head);
  assert.equal(git('for-each-ref'), refs);
});

// R25: the branch and the variant of a run

test('agentrite runs lists a run the orchestrator wrote, with its end, step and followed file', (testContext) => {
  const { base, write, agentrite, answer } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  assert.equal(agentrite('orchestrate', '0029', '--definition', 'one.json').status, 0);

  const result = agentrite('runs', '--json');

  assert.equal(result.status, 0, result.stderr);
  const { runs, total } = JSON.parse(result.stdout);
  const run = runDirectoryOf(base);
  assert.equal(total, 1);
  assert.equal(runs[0].state, 'ended');
  assert.equal(runs[0].branch, null);
  assert.equal(runs[0].directory, run.name);
  assert.equal(runs[0].step.number, 0);
  assert.equal(runs[0].step.role, 'implementer');
  assert.equal(runs[0].followed, `${run.name}/00-implementer.followed.jsonl`);
  assert.equal(runs[0].ended.status, 0);
  // Unit 0142, R8
  assert.equal(runs[0].steps.length, 1);
  assert.equal(runs[0].steps[0].followed, runs[0].followed);
  assert.equal(runs[0].steps[0].outcome.summary, 'Built.');
});

test('three runs in one second, on two variants and the unit branch, each run and keep their branch', (testContext) => {
  const { base, write, agentriteAt, answer, read } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  const branches = [`${TRY_BRANCH}--opus`, `${TRY_BRANCH}--gpt-6-1`, TRY_BRANCH];
  branches.forEach((_branch, index) => answer(index + 1, implemented()));

  const directories = branches.map((branch) => {
    onBranch(base, branch);
    const result = agentriteAt(Date.parse(STARTED_AT), 'orchestrate', '0029', '--definition', 'one.json');
    assert.equal(result.status, 0, result.stderr);
    return branch;
  });

  for (const [own, branch] of [
    [`${UNIT}--opus`, directories[0]],
    [`${UNIT}--gpt-6-1`, directories[1]],
    [UNIT, directories[2]],
  ]) {
    assert.deepEqual(readdirSync(join(base, '.orchestrator', own)), [STARTED_AT], own);
    assert.equal(JSON.parse(read(`.orchestrator/${own}/${STARTED_AT}/state.json`)).branch, branch);
  }
});

test('a run on a detached HEAD writes no branch, and its directory is named by the instant alone', (testContext) => {
  const { base, write, agentriteAt, answer, read } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, implemented());
  onBranch(base, TRY_BRANCH);
  const identity = ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false'];
  const commit = [...identity, 'commit', '--quiet', '--allow-empty', '-m', 'x'];
  const commands = [commit, ['checkout', '--quiet', '--detach']];
  for (const args of commands) {
    assert.equal(spawnSync('git', args, { cwd: base, encoding: 'utf-8' }).status, 0);
  }

  const result = agentriteAt(Date.parse(STARTED_AT), 'orchestrate', '0029', '--definition', 'one.json');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(join(base, '.orchestrator', UNIT)), [STARTED_AT]);
  assert.equal(JSON.parse(read(`.orchestrator/${UNIT}/${STARTED_AT}/state.json`)).branch, null);
});

test('a run keeps the branch it started on when another is checked out while it runs', async (testContext) => {
  const { base, write, started, answer, waits, read } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, implemented());
  waits(1, 2);
  onBranch(base, `${TRY_BRANCH}--opus`);
  const { ended } = started('orchestrate', '0029', '--definition', 'one.json');
  const ownDirectory = join(base, '.orchestrator', `${UNIT}--opus`);
  const made = () => existsSync(ownDirectory) && readdirSync(ownDirectory).length > 0;
  for (let tries = 0; tries < 250 && !made(); tries += 1) await delay(20);
  const [name] = readdirSync(ownDirectory);

  onBranch(base, 'other');
  const result = await ended;

  assert.equal(result.status, 0, result.stderr);
  const state = JSON.parse(read(`.orchestrator/${UNIT}--opus/${name}/state.json`));
  assert.equal(state.branch, `${TRY_BRANCH}--opus`);
  assert.notEqual(state.ended, null);
});

test('a run on a branch whose variant is not of the form is refused, writing nothing', (testContext) => {
  const branch = `${TRY_BRANCH}--Opus`;
  refused(
    testContext,
    ({ base }) => onBranch(base, branch),
    ['0029'],
    `the branch ${branch} gives the variant "Opus", and a variant is one or more words of the lowercase letters a to ` +
      'z and the digits 0 to 9, joined by single hyphens',
  );
});

const ORCHESTRATE_USAGE_FORM = USAGE_FORM;

test(
  'no argument, or one it does not take, prints the usage on standard error and exits 2, starting nothing',
  (testContext) => {
    for (const [args, first] of [
      [[], ORCHESTRATE_USAGE_FORM],
      [['0029', '--model', 'x'], 'unknown option: --model'],
    ]) {
      const { base, agentrite, calls } = project(testContext);

      const result = agentrite('orchestrate', ...args);

      assert.equal(result.status, 2);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr.split('\n')[0], first);
      assert.ok(result.stderr.includes(`${ORCHESTRATE_USAGE_FORM}\n\n  <unit>`), result.stderr);
      assert.equal(calls().length, 0);
      assert.ok(!existsSync(join(base, '.orchestrator')));
    }
  },
);

// R24

test(
  '.orchestrator/.gitignore is written when missing or holding anything else, and left when it holds *',
  (testContext) => {
    for (const [before, kept] of [
      [undefined, false],
      ['node_modules\n', false],
      ['*', false],
      ['*\n', true],
    ]) {
      const { base, write, agentrite, answer } = project(testContext);
      const path = join(base, '.orchestrator', '.gitignore');
      if (before !== undefined) {
        write('.orchestrator/.gitignore', before);
        utimesSync(path, new Date(2020, 0, 1), new Date(2020, 0, 1));
      }
      answerDefault(answer, [{}, {}, {}]);

      assert.equal(agentrite('orchestrate', '0029').status, 0);

      assert.equal(readFileSync(path, 'utf-8'), '*\n');
      assert.equal(statSync(path).mtime.getFullYear() === 2020, kept, JSON.stringify(before));
    }
  },
);

// R22

test('a run writes nothing outside .orchestrator, and leaves the record as it was', (testContext) => {
  const { base, agentrite, answer } = project(testContext);
  answerDefault(answer, [{}, { findings: [BLOCKING] }, { findings: [BLOCKING] }, {}, {}]);
  const before = snapshot(base);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(snapshot(base), before);
});
