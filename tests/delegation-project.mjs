import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { logEntries } from '../scripts/agentrite-log-forms.mjs';
import { settingsText } from '../scripts/agentrite-settings.mjs';
import { writeExtension } from './extension-fixture.mjs';
import { installKit, KIT_SETTINGS } from './installed-kit.mjs';
import { environment, git, write } from './record-command.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

// A git project with an extension made for the tests, which the tests of the delegated commands run in.

export const APPROVER = 'OpenCode, openai/gpt-6.3-astra';
export const LANDER = 'Claude Code, anthropic/claude-opus-5-6';

export const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
export const checkChanges = join(import.meta.dirname, '..', 'scripts', 'check-changes.mjs');
export const FEATURE = '0010-a-feature';
export const TASK = '0011-a-task';
export const BRANCH = `feature-${FEATURE}`;
export const APPROVER_FILE = 'node_modules/epics/roles/approver.md';
export const LANDER_FILE = 'node_modules/epics/roles/lander.md';
export const BY_APPROVER = ['--role', 'approver', '--author', APPROVER];
export const BY_LANDER = ['--role', 'lander', '--author', LANDER];
const DELEGATIONS = { approve: 'approver', complete: 'lander' };

// The command of the extension, which runs the kit's command on the arguments it gets.
const EPIC = `
import { spawnSync } from 'node:child_process';
const result = spawnSync(process.execPath, [${JSON.stringify(script)}, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
`;

// The text of the project's `agentrite.json`: the delegations of `epics`, and the two roles by the files given.
export function settings({ delegations = DELEGATIONS, roles = {}, extensions = {} } = {}) {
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

export function recordText(kind) {
  const front = `---\nkind: ${kind}\nstatus: draft\ntimestamp: 2026-10-23T10:00:00Z\n---\n`;
  return `${front}\n# A unit\n\n## Log\n\n- 2026-10-23T10:00:00Z [human] began\n`;
}

const ASKED = { approve: 'roles/approver.md', complete: 'roles/lander.md' };
const ROLE_FILES = { 'roles/approver.md': '# Approver\n', 'roles/lander.md': '# Lander\n' };

// A project on `master` with a draft feature and a draft task, in the directory `inside` of its repository. `asked` is
// `delegations` of the manifest of `epics`, and `files` are the role files the package holds.
export function fixture(testContext, { inside = '', asked = ASKED, files = ROLE_FILES } = {}) {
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
      delegations: asked,
    },
    files,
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

export function commitAll({ base, project }, message) {
  git(base, project, 'add', '-A');
  git(base, project, 'commit', '--quiet', '--allow-empty', '-m', message);
  return git(base, project, 'rev-parse', '--short=12', 'HEAD').trim();
}

export function agentrite({ base, project }, args, added = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: project,
    encoding: 'utf-8',
    env: { ...environment(base), ...added },
  });
}

export function succeed(given, args, added) {
  const result = agentrite(given, args, added);
  assert.equal(result.status, 0, result.stderr);
  return result;
}

export function logAs(given, directory, author, role, text) {
  succeed(given, ['log', directory, '--author', author, '--role', role, '--text', text, '--message', 'Log']);
}

export const recordPath = ({ project }, directory = FEATURE) => join(project, 'changes', directory, 'record.md');
export const recordOf = (given, directory) => readFileSync(recordPath(given, directory), 'utf-8');
export const lastEntry = (given, directory) => logEntries(recordOf(given, directory)).at(-1);
export const headOf = ({ base, project }) => git(base, project, 'rev-parse', 'HEAD').trim();

export function stateOf(given) {
  return {
    head: headOf(given),
    status: git(given.base, given.project, 'status', '--porcelain'),
    records: [recordOf(given, FEATURE), recordOf(given, TASK)],
  };
}

// The unit's branch with the feature in progress, its plan done, its work committed and reviewed.
export function buildAndReview(given, { branch = BRANCH, blocking = 'none' } = {}) {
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
export function approveByDelegation(given) {
  logAs(given, '0010', APPROVER, 'approver', 'decided to approve the spec');
  return succeed(given, ['epic', 'approve', '0010', ...BY_APPROVER]);
}

export function assertDelegated(given, result, { directory = FEATURE, before, message, line, author, role, text }) {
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

export function assertChecksPass(given) {
  const result = spawnSync(process.execPath, [checkChanges], {
    cwd: given.project,
    encoding: 'utf-8',
    env: environment(given.base),
  });
  assert.equal(result.status, 0, result.stderr + result.stdout);
}

// Runs a delegated command that must refuse, and asserts that it writes and commits nothing.
export function assertRefused(given, args, message) {
  const before = stateOf(given);
  const result = agentrite(given, args);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, message);
  assert.deepEqual(stateOf(given), before);
  return result;
}
