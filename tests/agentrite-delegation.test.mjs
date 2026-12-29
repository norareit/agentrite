import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { approvalMessage } from '../scripts/agentrite-approve.mjs';
import { completionMessage } from '../scripts/agentrite-complete.mjs';
import { logEntries, runEntries } from '../scripts/agentrite-log-forms.mjs';
import { logEntry } from '../scripts/agentrite-log.mjs';
import { sessionTraceFile } from '../scripts/agentrite-session-trace.mjs';
import { settingsText } from '../scripts/agentrite-settings.mjs';
import { writeExtension } from './extension-fixture.mjs';
import { installKit, KIT_SETTINGS } from './installed-kit.mjs';
import { environment, git, write } from './record-command.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

// Unit 0216: `approve` and `complete` by a role of an extension that the project delegates them to. The module is
// loaded in each test of its own functions, so that the tests of the command run without it.
const delegation = () => import('../scripts/agentrite-delegation.mjs');

const INSTANT = '2026-12-29T11:40:02Z';
const APPROVER = 'OpenCode, openai/gpt-6.3-astra';
const LANDER = 'Claude Code, anthropic/claude-opus-5-6';

const GRANTS = { epics: { delegations: { approve: 'approver' } }, sagas: { delegations: { complete: 'lander' } } };

test('grantedExtension gives the extension that is granted the action for the role', async () => {
  const { grantedExtension } = await delegation();
  assert.equal(grantedExtension(GRANTS, 'approve', 'approver', 'master'), 'epics');
  assert.equal(grantedExtension(GRANTS, 'complete', 'lander', 'master'), 'sagas');
});

test('grantedExtension throws naming the action, the role and the default branch', async () => {
  const { grantedExtension } = await delegation();
  for (const extensions of [{}, { epics: {} }, GRANTS]) {
    assert.throws(() => grantedExtension(extensions, 'approve', 'other', 'trunk'), {
      message:
        'no extension is granted approve for the role other. A project grants a delegation in agentrite.json on ' +
        'its default branch trunk, under extensions',
    });
  }
});

test('grantedExtension says where the role is granted the other action', async () => {
  const { grantedExtension } = await delegation();
  assert.throws(() => grantedExtension(GRANTS, 'complete', 'approver', 'master'), {
    message:
      'no extension is granted complete for the role approver. A project grants a delegation in agentrite.json on ' +
      'its default branch master, under extensions. The role approver is granted approve, which does not ' +
      'delegate complete',
  });
});

const entriesOf = (/** @type {string[]} */ ...lines) => logEntries(`## Log\n\n${lines.join('\n')}\n`);
const logged = (author, role, variant = '') => `- ${INSTANT} [${author}] as the ${role}, ${variant}decided`;
const APPROVING = { role: 'approver', author: APPROVER };

test('lastEntryRefusal passes a last entry of the role by the author', async () => {
  const { lastEntryRefusal } = await delegation();
  const entries = entriesOf(logged('other', 'reviewer'), logged(APPROVER, 'approver'));
  assert.equal(lastEntryRefusal(entries, APPROVING), undefined);
});

test('lastEntryRefusal refuses another role, another author, the human and an empty log', async () => {
  const { lastEntryRefusal } = await delegation();
  const own = logged(APPROVER, 'approver');
  for (const lines of [
    [own, logged(APPROVER, 'reviewer')],
    [own, logged('other', 'approver')],
    [own, `- ${INSTANT} [human] decided`],
    [],
  ]) {
    assert.equal(
      lastEntryRefusal(entriesOf(...lines), APPROVING),
      `the last entry of ## Log is not one of the role approver by ${APPROVER}, and the role logs its decision on ` +
        'the unit before the command runs',
      lines.join(' '),
    );
  }
});

test('lastEntryRefusal judges the entries of the run it is given', async () => {
  const { lastEntryRefusal } = await delegation();
  const entries = entriesOf(logged(APPROVER, 'approver', 'on the variant `opus`, '), logged('other', 'reviewer'));
  assert.equal(lastEntryRefusal(runEntries(entries, 'opus'), APPROVING), undefined);
  assert.match(lastEntryRefusal(runEntries(entries, null), APPROVING), /is not one of the role approver/);
});

const joined = (/** @type {string[]} */ lines) => lines.map((line) => line.trim()).join(' ');

test('the entries and subjects of a delegated command name the author, the role and the extension', async () => {
  const { delegatedApprovalEntry, delegatedCompletionEntry, delegatedMessage } = await delegation();
  for (const variant of [null, 'opus']) {
    const by = { author: APPROVER, role: 'approver', extension: 'agentrite-epic', variant };
    const opening = `- ${INSTANT} [${APPROVER}] as the approver, ${variant ? `on the variant \`${variant}\`, ` : ''}`;
    for (const document of ['spec', 'record']) {
      const lines = delegatedApprovalEntry(INSTANT, by, document, 120);
      assert.equal(
        joined(lines),
        `${opening}approved the ${document} by the delegation of \`agentrite-epic\`. The status is \`approved\``,
      );
      for (const line of lines) assert.ok(line.length <= 120, line);
    }
    const lines = delegatedCompletionEntry(INSTANT, by, 'ff437ce', 120);
    assert.ok(lines.length > 1);
    for (const line of lines) assert.ok(line.length <= 120, line);
    assert.equal(
      joined(lines),
      `${opening}set the unit to implemented by the delegation of \`agentrite-epic\`, on the review at \`ff437ce\`. ` +
        'The status is `implemented`',
    );
  }
  for (const [kind, prefix, document] of [
    ['feature', 'feature', 'spec'],
    ['bug', 'bugfix', 'spec'],
    ['task', 'task', 'record'],
  ]) {
    assert.equal(
      delegatedMessage(approvalMessage(kind, FEATURE)),
      `${prefix}-0010 Approve the ${document} by delegation`,
    );
    assert.equal(
      delegatedMessage(completionMessage(kind, FEATURE)),
      `${prefix}-0010 Set the unit to implemented by delegation`,
    );
  }
});

test('lastEntryRefusal knows its author as given where the entry is wrapped', async () => {
  const { lastEntryRefusal } = await delegation();
  const [long, other] = ['o'.repeat(60), 'x'.repeat(60)];
  for (const author of [`${long}  ${other}`, `${long} \t${other}`, `OpenCode, \t${'x'.repeat(84)}`]) {
    for (const width of [100, 120]) {
      const lines = logEntry(INSTANT, { author, role: 'approver', variant: null, text: 'decided' }, width);

      assert.equal(lastEntryRefusal(entriesOf(...lines), { role: 'approver', author }), undefined, author);
    }
  }
});

test('lastEntryRefusal refuses an author that differs in a run of spaces', async () => {
  const { lastEntryRefusal } = await delegation();
  for (const [logged, given] of [
    ['Test,  p/m', 'Test, p/m'],
    ['Test, p/m', 'Test,  p/m'],
  ]) {
    const lines = logEntry(INSTANT, { author: logged, role: 'approver', variant: null, text: 'decided' }, 120);

    assert.match(lastEntryRefusal(entriesOf(...lines), { role: 'approver', author: given }), /is not one of/);
  }
});

test('checkDelegatedRole names the file whose roles lack the role', async () => {
  const { checkDelegatedRole } = await delegation();
  const holding = { approver: 'a.md' };
  checkDelegatedRole(holding, holding, 'approver', 'master');
  for (const [granted, working, lacking] of [
    [{}, holding, 'on the default branch master'],
    [{}, {}, 'on the default branch master'],
    [holding, {}, 'in the working tree'],
  ]) {
    assert.throws(() => checkDelegatedRole(granted, working, 'approver', 'master'), {
      message:
        `roles of agentrite.json ${lacking} holds no role approver. A project grants a delegation in ` +
        'agentrite.json on its default branch master',
    });
  }
  assert.throws(() => checkDelegatedRole(holding, holding, 'toString', 'master'), /holds no role toString/);
});

// The commands, in a git repository with an extension made for the tests.

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const checkChanges = join(import.meta.dirname, '..', 'scripts', 'check-changes.mjs');
const FEATURE = '0010-a-feature';
const TASK = '0011-a-task';
const BRANCH = `feature-${FEATURE}`;
const APPROVER_FILE = 'node_modules/epics/roles/approver.md';
const LANDER_FILE = 'node_modules/epics/roles/lander.md';
const BY_APPROVER = ['--role', 'approver', '--author', APPROVER];
const BY_LANDER = ['--role', 'lander', '--author', LANDER];
const DELEGATIONS = { approve: 'approver', complete: 'lander' };

// The command of the extension, which runs the kit's command on the arguments it gets.
const EPIC = `
import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath, [${JSON.stringify(script)}, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
`;

// The text of the project's `agentrite.json`: the delegations of `epics`, and the two roles by the files given.
function settings({ delegations = DELEGATIONS, roles = {}, extensions = {} } = {}) {
  return settingsText({
    defaultBranch: 'master',
    harnesses: ['claude'],
    process: true,
    sandbox: false,
    bell: true,
    modelServer: false,
    ...KIT_SETTINGS,
    roles: { ...KIT_SETTINGS.roles, approver: APPROVER_FILE, lander: LANDER_FILE, ...roles },
    extensions: { epics: { delegations }, ...extensions },
    wrapWidth: 120,
  });
}

function recordText(kind) {
  const front = `---\nkind: ${kind}\nstatus: draft\ntimestamp: 2026-10-23T10:00:00Z\n---\n`;
  return `${front}\n# A unit\n\n## Log\n\n- 2026-10-23T10:00:00Z [human] began\n`;
}

// A project on `master` with a draft feature and a draft task, in the directory `inside` of its repository.
function fixture(testContext, { inside = '' } = {}) {
  const base = temporaryDirectory(testContext, 'agentrite-delegation-');
  const repository = join(base, 'repository');
  const project = join(repository, inside);
  mkdirSync(join(base, 'home'));
  writeFileSync(join(base, 'home', '.gitconfig'), '[user]\n\tname = Ada Lovelace\n\temail = ada@example.com\n');
  mkdirSync(project, { recursive: true });
  git(base, repository, 'init', '--quiet', '--initial-branch', 'master');
  installKit(project);
  writeExtension(project, 'epics', {
    commands: { epic: EPIC },
    manifest: {
      commands: { epic: 'commands/epic.mjs' },
      delegations: { approve: 'roles/approver.md', complete: 'roles/lander.md' },
    },
    files: { 'roles/approver.md': '# Approver\n', 'roles/lander.md': '# Lander\n' },
  });
  write(project, 'agentrite.json', settings());
  write(project, '.gitignore', 'node_modules\n');
  write(project, `changes/${FEATURE}/spec.md`, '# A feature\n');
  write(project, `changes/${FEATURE}/record.md`, recordText('feature'));
  write(project, `changes/${TASK}/record.md`, recordText('task'));
  write(project, 'tracked.txt', 'one\n');
  const given = { base, project };
  commitAll(given, 'Start');
  return given;
}

function commitAll({ base, project }, message) {
  git(base, project, 'add', '-A');
  git(base, project, 'commit', '--quiet', '--allow-empty', '-m', message);
  return git(base, project, 'rev-parse', '--short=12', 'HEAD').trim();
}

function agentrite({ base, project }, args, added = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: project,
    encoding: 'utf-8',
    env: { ...environment(base), ...added },
  });
}

function succeed(given, args, added) {
  const result = agentrite(given, args, added);
  assert.equal(result.status, 0, result.stderr);
  return result;
}

function logAs(given, directory, author, role, text) {
  succeed(given, ['log', directory, '--author', author, '--role', role, '--text', text, '--message', 'Log']);
}

const recordPath = ({ project }, directory = FEATURE) => join(project, 'changes', directory, 'record.md');
const recordOf = (given, directory) => readFileSync(recordPath(given, directory), 'utf-8');
const lastEntry = (given, directory) => logEntries(recordOf(given, directory)).at(-1);
const headOf = ({ base, project }) => git(base, project, 'rev-parse', 'HEAD').trim();

function stateOf(given) {
  return {
    head: headOf(given),
    status: git(given.base, given.project, 'status', '--porcelain'),
    records: [recordOf(given, FEATURE), recordOf(given, TASK)],
  };
}

// The unit's branch with the feature in progress, its plan done, its work committed and reviewed.
function buildAndReview(given, { branch = BRANCH, blocking = 'none' } = {}) {
  const { base, project } = given;
  git(base, project, 'checkout', '--quiet', '-b', branch);
  write(project, `changes/${FEATURE}/plan.md`, '- [x] the work\n');
  writeFileSync(recordPath(given), recordOf(given).replace('status: approved', 'status: in-progress'));
  write(project, 'tracked.txt', 'two\n');
  const commit = commitAll(given, 'The work');
  const review = `reviewed the unit at \`${commit}\` in full. Blocking findings: ${blocking}.`;
  logAs(given, '0010', 'a, b/c', 'reviewer', review);
  return commit;
}

// The delegated approval of the feature, by the extension's command.
function approveByDelegation(given) {
  logAs(given, '0010', APPROVER, 'approver', 'decided to approve the spec');
  return succeed(given, ['epic', 'approve', '0010', ...BY_APPROVER]);
}

function assertDelegated(given, result, { directory = FEATURE, before, message, line, author, role, text }) {
  const hash = git(given.base, given.project, 'rev-parse', '--short', 'HEAD').trim();
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, `changes/${directory}/ ${line}, in ${hash} ${message}\n`);
  assert.equal(git(given.base, given.project, 'log', '-1', '--format=%s').trim(), message);
  assert.equal(git(given.base, given.project, 'rev-parse', 'HEAD~1').trim(), before);
  assert.match(
    git(given.base, given.project, 'show', '--name-only', '--format=').trim(),
    new RegExp(`^(?:.*/)?changes/${directory}/record\\.md$`),
  );
  const entry = lastEntry(given, directory);
  assert.deepEqual([entry.author, entry.role, entry.text], [author, role, text]);
  assert.equal(git(given.base, given.project, 'status', '--porcelain'), '');
}

function assertChecksPass(given) {
  const result = spawnSync(process.execPath, [checkChanges], {
    cwd: given.project,
    encoding: 'utf-8',
    env: environment(given.base),
  });
  assert.equal(result.status, 0, result.stderr + result.stdout);
}

test('a feature is approved and set to implemented by delegation, through the command of the extension', (context) => {
  const given = fixture(context);
  logAs(given, '0010', APPROVER, 'approver', 'decided to approve the spec');
  let before = headOf(given);

  const approval = succeed(given, ['epic', 'approve', '0010', ...BY_APPROVER]);

  assertDelegated(given, approval, {
    before,
    message: 'feature-0010 Approve the spec by delegation',
    line: 'is approved',
    author: APPROVER,
    role: 'approver',
    text: 'approved the spec by the delegation of `epics`. The status is `approved`',
  });
  assert.match(recordOf(given), /\nstatus: approved\n/);

  const commit = buildAndReview(given);
  logAs(given, '0010', LANDER, 'lander', 'decided that the unit is implemented');
  before = headOf(given);

  const completion = succeed(given, ['epic', 'complete', '0010', ...BY_LANDER]);

  assertDelegated(given, completion, {
    before,
    message: 'feature-0010 Set the unit to implemented by delegation',
    line: `is implemented on ${BRANCH}`,
    author: LANDER,
    role: 'lander',
    text:
      `set the unit to implemented by the delegation of \`epics\`, on the review at \`${commit}\`. ` +
      'The status is `implemented`',
  });
  assert.match(recordOf(given), /\nstatus: implemented\n/);
  for (const line of recordOf(given).split('\n')) assert.ok(line.length <= 120, line);
  assertChecksPass(given);

  // The same unit taken through the human's commands is listed in the same form.
  const human = fixture(context);
  succeed(human, ['approve', '0010']);
  buildAndReview(human);
  succeed(human, ['complete', '0010']);
  const listed = (project) => succeed(project, ['units', '--json']).stdout;
  assert.equal(listed(given), listed(human));
});

test('a task is approved by delegation, as the record', (context) => {
  const given = fixture(context);
  logAs(given, '0011', APPROVER, 'approver', 'decided to approve the record');
  const before = headOf(given);

  const result = succeed(given, ['approve', '0011', ...BY_APPROVER]);

  assertDelegated(given, result, {
    directory: TASK,
    before,
    message: 'task-0011 Approve the record by delegation',
    line: 'is approved',
    author: APPROVER,
    role: 'approver',
    text: 'approved the record by the delegation of `epics`. The status is `approved`',
  });
});

test('a delegated complete on a variant takes the last entry of the run of the variant', (context) => {
  const given = fixture(context);
  approveByDelegation(given);
  const branch = `${BRANCH}--opus`;
  const commit = buildAndReview(given, { branch });
  logAs(given, '0010', LANDER, 'lander', 'decided that the unit is implemented');
  writeFileSync(recordPath(given), `${recordOf(given)}- ${INSTANT} [other] as the reviewer, noted\n`);
  commitAll(given, 'An entry of the unit branch');

  succeed(given, ['complete', '0010', ...BY_LANDER]);

  const entry = lastEntry(given);
  assert.deepEqual([entry.role, entry.variant], ['lander', 'opus']);
  assert.ok(entry.text.includes(`on the review at \`${commit}\``), entry.text);
});

test('a project in a directory of its repository is granted by the file of its default branch', (context) => {
  const given = fixture(context, { inside: 'tools/project' });

  approveByDelegation(given);

  assert.match(recordOf(given), /\nstatus: approved\n/);
});

test('no delegated command writes a line of the session trace', (context) => {
  const given = fixture(context);
  const session = { CLAUDE_CODE_SESSION_ID: 'a1' };
  logAs(given, '0010', APPROVER, 'approver', 'decided to approve the spec');
  succeed(given, ['approve', '0010', ...BY_APPROVER], session);
  buildAndReview(given);
  logAs(given, '0010', LANDER, 'lander', 'decided that the unit is implemented');
  succeed(given, ['complete', '0010', ...BY_LANDER], session);

  assert.equal(existsSync(sessionTraceFile(join(given.base, 'home'))), false);
});

for (const [command, args, message] of [
  ['approve', ['--role', 'approver'], /--author was not given/],
  ['approve', ['--author', APPROVER], /--role was not given/],
  ['approve', ['--role', 'approver', '--author', 'human'], /--author is human/],
  ['approve', ['--role', 'approver', '--author', 'a]'], /--author holds a \]/],
  ['approve', ['--role', 'approver', '--author', 'a\nb'], /--author holds a line break/],
  ['complete', ['--role', 'lander', '--author', 'a\nb'], /--author holds a line break/],
  ['cancel', ['--reason', 'r', '--role', 'approver'], /unknown option: --role/],
  ['cancel', ['--reason', 'r', '--author', APPROVER], /unknown option: --author/],
  ['complete', ['--role', 'lander'], /--author was not given/],
  ['complete', ['--role', 'lander', '--author', 'human'], /--author is human/],
  ['complete', [...BY_LANDER, '--force'], /never delegated/],
]) {
  test(`${command} ${args.join(' ')} exits 2 with its usage, and writes nothing`, (context) => {
    const given = fixture(context);
    const before = stateOf(given);

    const result = agentrite(given, [command, '0010', ...args]);

    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, message);
    assert.match(result.stderr, new RegExp(`\\nusage: agentrite ${command} <unit> `));
    assert.deepEqual(stateOf(given), before);
  });
}

// Runs a delegated command that must refuse, and asserts that it writes and commits nothing.
function assertRefused(given, args, message) {
  const before = stateOf(given);
  const result = agentrite(given, args);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, message);
  assert.deepEqual(stateOf(given), before);
  return result;
}

// Writes the settings and commits them on the branch checked out.
function commitSettings(given, changed) {
  write(given.project, 'agentrite.json', settings(changed));
  commitAll(given, 'Settings');
}

const APPROVE = ['approve', '0010', ...BY_APPROVER];
const NO_GRANT = /no extension is granted approve for the role approver\. .*on its default branch master/;
const NOT_LAST = /the last entry of ## Log is not one of the role approver by /;

for (const [name, arrange, message] of [
  [
    'a role that roles lacks',
    () => {},
    /roles of agentrite\.json on the default branch master holds no role other\. .*on its default branch master/,
  ],
  ['no grant', (given) => commitSettings(given, { delegations: {} }), NO_GRANT],
  [
    'the other action granted',
    (given) => commitSettings(given, { delegations: { complete: 'approver' }, roles: { approver: LANDER_FILE } }),
    /no extension is granted approve for the role approver\..*is granted complete/,
  ],
  [
    'a last entry of another role',
    (given) => logAs(given, '0010', APPROVER, 'reviewer', 'reviewed'),
    NOT_LAST,
  ],
  [
    'a last entry of another author',
    (given) => logAs(given, '0010', 'other', 'approver', 'decided'),
    NOT_LAST,
  ],
  ['a last entry of the human', () => {}, NOT_LAST],
]) {
  test(`a delegated approve refuses ${name}`, (context) => {
    const given = fixture(context);
    arrange(given);
    const args = name === 'a role that roles lacks' ? ['approve', '0010', '--role', 'other', '--author', 'a'] : APPROVE;

    assertRefused(given, args, message);
  });
}

test('a delegated command refuses an extension at fault with the message of refresh', (context) => {
  const given = fixture(context);
  logAs(given, '0010', APPROVER, 'approver', 'decided');
  commitSettings(given, { extensions: { gone: {} } });
  const refreshed = agentrite(given, ['refresh']);
  assert.equal(refreshed.status, 1);
  assert.match(refreshed.stderr, /^agentrite: gone, an extension of the project, is not installed/);

  const result = assertRefused(given, APPROVE, /is not installed/);

  assert.equal(result.stderr, refreshed.stderr);
});

for (const [name, arrange] of [
  ['a blocking finding open', (given) => buildAndReview(given, { blocking: '`S1`' })],
  [
    'a proposed decline undecided',
    (given) => {
      buildAndReview(given);
      logAs(given, '0010', 'a', 'implementer', 'proposed to decline `S2`: a reason');
    },
  ],
  [
    'code after the review',
    (given) => {
      buildAndReview(given);
      write(given.project, 'tracked.txt', 'three\n');
      commitAll(given, 'More work');
    },
  ],
]) {
  test(`a delegated complete refuses ${name} as complete does without the options`, (context) => {
    const given = fixture(context);
    approveByDelegation(given);
    arrange(given);
    logAs(given, '0010', LANDER, 'lander', 'decided');
    const before = stateOf(given);
    const human = agentrite(given, ['complete', '0010']);
    assert.equal(human.status, 1, human.stderr);

    const result = assertRefused(given, ['complete', '0010', ...BY_LANDER], /./);

    assert.equal(result.stderr, human.stderr);
    assert.deepEqual(stateOf(given), before);
  });
}

test('a delegated complete refuses a last entry of the run that is not of the role', (context) => {
  const given = fixture(context);
  approveByDelegation(given);
  buildAndReview(given);

  assertRefused(given, ['complete', '0010', ...BY_LANDER], /the last entry of ## Log .* is not one of the role lander/);
});

// R12: the grant is read from the head of the local default branch.

function decided(given) {
  logAs(given, '0010', APPROVER, 'approver', 'decided to approve the spec');
}

test('a grant that the working tree alone holds grants nothing', (context) => {
  const given = fixture(context);
  commitSettings(given, { delegations: {} });
  decided(given);
  write(given.project, 'agentrite.json', settings());

  assertRefused(given, APPROVE, NO_GRANT);
});

// The feature built and reviewed on its branch, with the lander's decision logged, under the settings given first on
// the branch.
function readyToLand(context, onBranch) {
  const given = fixture(context);
  approveByDelegation(given);
  buildAndReview(given);
  if (onBranch !== undefined) onBranch(given);
  logAs(given, '0010', LANDER, 'lander', 'decided');
  return given;
}

const COMPLETE = ['complete', '0010', ...BY_LANDER];

test('a grant committed on the unit branch alone grants nothing', (context) => {
  const given = fixture(context);
  commitSettings(given, { delegations: { approve: 'approver' } });
  approveByDelegation(given);
  buildAndReview(given);
  commitSettings(given);
  logAs(given, '0010', LANDER, 'lander', 'decided');

  assertRefused(given, COMPLETE, /no extension is granted complete for the role lander\. .*default branch master/);
});

test('a role that the branch gives another file is refused, naming both paths', (context) => {
  const given = readyToLand(context, (made) => {
    write(made.project, 'own.md', '# Lander\n');
    commitSettings(made, { roles: { lander: 'own.md' } });
  });

  assertRefused(given, COMPLETE, new RegExp(`own\\.md.*${LANDER_FILE}`));
});

test('a role that the branch lacks is refused', (context) => {
  const given = readyToLand(context);
  const lacking = JSON.parse(settings({ delegations: { approve: 'approver' } }));
  delete lacking.roles.lander;
  write(given.project, 'agentrite.json', JSON.stringify(lacking));
  commitAll(given, 'Settings');

  assertRefused(given, COMPLETE, /roles of agentrite\.json in the working tree holds no role lander/);
});

test('a delegated command refuses without a local default branch, whatever a remote holds', (context) => {
  const given = readyToLand(context);
  git(given.base, given.project, 'update-ref', 'refs/remotes/origin/master', 'master');
  git(given.base, given.project, 'branch', '--quiet', '-D', 'master');

  assertRefused(given, COMPLETE, /holds no local branch master/);
});

test('a delegated command refuses a default branch whose head has no agentrite.json', (context) => {
  const given = fixture(context);
  decided(given);
  git(given.base, given.project, 'rm', '--quiet', '--cached', 'agentrite.json');
  git(given.base, given.project, 'commit', '--quiet', '-m', 'Remove the settings');

  assertRefused(given, APPROVE, /the head of the default branch master holds no agentrite\.json/);
});

test('a delegated command refuses a default branch whose agentrite.json is not valid', (context) => {
  const given = fixture(context);
  decided(given);
  write(given.project, 'agentrite.json', '{');
  commitAll(given, 'Break the settings');
  write(given.project, 'agentrite.json', settings());

  assertRefused(given, APPROVE, /the head of the default branch master holds no valid agentrite\.json: .*not JSON/);
});

test('a role path written through `..` names the file the role is read from', (context) => {
  const given = fixture(context);
  decided(given);
  const approver = 'node_modules/epics/roles/no/../approver.md';
  write(given.project, 'agentrite.json', settings({ roles: { approver } }));

  succeed(given, APPROVE);
});

// R5: without the two options nothing of an extension is read.

test('approve and complete without the options pass over an extension at fault and a grant that fails', (context) => {
  const given = fixture(context);
  commitSettings(given, { roles: { approver: LANDER_FILE }, extensions: { gone: {} } });
  assert.equal(agentrite(given, ['refresh']).status, 1);

  succeed(given, ['approve', '0010']);
  assert.equal(lastEntry(given).author, 'human');
  buildAndReview(given);
  succeed(given, ['complete', '0010']);
  assert.equal(lastEntry(given).author, 'human');
});
