import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  accessSync,
  chmodSync,
  constants,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  statSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { agentsListNotice, instructionsList } from '../scripts/agentrite-instructions.mjs';
import { claudeKitStandardsNotice, claudeRefreshNotice } from '../scripts/harnesses/claude.mjs';
import { codexRefreshNotice } from '../scripts/harnesses/codex.mjs';
import { agyRefreshNotice } from '../scripts/harnesses/agy.mjs';
import { junieRefreshNotice } from '../scripts/harnesses/junie.mjs';
import { opencodeKitStandardsNotice, opencodeRefreshNotice } from '../scripts/harnesses/opencode.mjs';
import {
  foreignHookNotice,
  KIT_HOOKS,
  missingImageHookNotice,
  noRepositoryNotice,
  oldGitNotice,
} from '../scripts/agentrite-hook.mjs';

const [COMMIT_MSG, REFERENCE_TRANSACTION] = KIT_HOOKS;
const HOOK_MARK = COMMIT_MSG.mark;
import { plannedFiles } from '../scripts/agentrite-harness.mjs';
import { refreshedWrapper } from '../scripts/agentrite-roles.mjs';
import { fillTemplate } from '../scripts/agentrite.mjs';
import { writeExtension } from './extension-fixture.mjs';
import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';
import { installKit, KIT_ROLES, KIT_SETTINGS, kitSettingsText } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { gitOfVersion } from './git-version.mjs';

const CLAUDE_READERS = ['Claude Code'];

const TEMPLATE = readFileSync(new URL('../templates/project/agentrite.json', import.meta.url), 'utf-8');
const SHIM_TEMPLATE = readFileSync(new URL('../templates/project/sandbox.sh', import.meta.url), 'utf-8');
// The shim of a project with the process, and that of a sandbox-only project, as unit 0095 has them.
const SHIM = fillTemplate(SHIM_TEMPLATE, { root_argument: '" "$here', mode_comment: '' });
const SANDBOX_ONLY_EXEC = 'exec "$here/node_modules/agentrite/container/sandbox.sh" --sandbox-only "$here" "$@"';
const HOOK_TEMPLATE = readFileSync(new URL('../templates/project/commit-msg', import.meta.url), 'utf-8');
const PRE_COMMIT = '.git/hooks/pre-commit';
const EARLIER_HOOK = '#!/bin/sh\n# agentrite: pre-commit hook\nexit 0\n';
const REFERENCE_HOOK = readFileSync(new URL('../container/hooks/reference-transaction', import.meta.url), 'utf-8');
// The notice of R11 of unit 0078, which every project of the suite that is not a git repository gets.
const NO_REPOSITORY = noRepositoryNotice('the project is not inside a git repository');

function rendered(harness, role) {
  const directory = harness === 'claude' ? '.claude/agents' : '.opencode/agents';
  return plannedFiles([harness], KIT_ROLES).find((file) => file.path === `${directory}/${role}.md`).content;
}

// `wrapper` with `lines` added to its frontmatter, straight after the line that starts with `after`.
function withFrontmatter(wrapper, after, lines) {
  const all = wrapper.split('\n');
  const at = all.findIndex((line) => line.startsWith(after));
  assert.notEqual(at, -1, `the wrapper has no line starting with ${after}`);
  return [...all.slice(0, at + 1), ...lines, ...all.slice(at + 1)].join('\n');
}

// The lines of a wrapper's frontmatter, between its two `---` lines.
function frontmatter(wrapper) {
  const lines = wrapper.split('\n');
  return lines.slice(1, lines.indexOf('---', 1));
}

// The OpenCode reviewer wrapper with `lines` added at the end of its frontmatter.
function withAdded(lines) {
  return withFrontmatter(rendered('opencode', 'reviewer'), 'mode:', lines);
}

// R4, R5: a refreshed wrapper keeps the pinned model and is otherwise what the release writes.

test('a wrapper that is what the release writes comes back unchanged', () => {
  for (const harness of ['claude', 'opencode']) {
    const wrapper = rendered(harness, 'planner');
    assert.equal(refreshedWrapper(wrapper, wrapper), wrapper);
  }
});

test('a pinned model is kept, after the keys the kit writes, wherever it stood', () => {
  for (const [harness, before] of [
    ['claude', '---'],
    ['claude', 'name:'],
    ['opencode', '---'],
    ['opencode', 'mode:'],
  ]) {
    const wrapper = rendered(harness, 'reviewer');
    const pinned = withFrontmatter(wrapper, before, ['model: some/model']);

    const result = refreshedWrapper(pinned, wrapper);

    assert.deepEqual(frontmatter(result), [...frontmatter(wrapper), 'model: some/model'], `${harness} ${before}`);
    assert.equal(result.slice(result.lastIndexOf('---\n')), wrapper.slice(wrapper.lastIndexOf('---\n')));
  }
});

test('the model line is kept as it is written, whatever its value', () => {
  const wrapper = rendered('opencode', 'reviewer');
  const lines = ['model: "some/model"', "model:   'a b'  # cheaper", 'model: [not, a, name]', 'model:'];
  // Review S4: what follows the colon is not looked at, a tab and no space at all included.
  for (const line of [...lines, 'model:\tsome/model', 'model:some/model']) {
    const result = refreshedWrapper(withAdded([line]), wrapper);

    assert.deepEqual(frontmatter(result), [...frontmatter(wrapper), line]);
    assert.equal(refreshedWrapper(result, wrapper), result);
  }
});

test('several model lines are kept in their order', () => {
  const wrapper = rendered('claude', 'planner');
  const edited = withFrontmatter(withFrontmatter(wrapper, 'name:', ['model: first']), '---', ['model: second']);

  assert.deepEqual(frontmatter(refreshedWrapper(edited, wrapper)), [
    ...frontmatter(wrapper),
    'model: second',
    'model: first',
  ]);
});

test('nothing else a project added to the frontmatter is kept', () => {
  const wrapper = rendered('opencode', 'reviewer');
  const added = ['# cheaper for reviews', 'model: some/model', 'temperature: 0.1', 'permission:', '  edit: deny'];

  assert.equal(refreshedWrapper(withAdded(added), wrapper), withAdded(['model: some/model']));
});

test('a line that only looks like a pin is not taken for one', () => {
  const wrapper = rendered('opencode', 'reviewer');
  const lookalikes = ['models: a/b', 'model : a/b', 'Model: a/b', '"model": a/b', 'options:', '  model: a/b'];
  assert.equal(refreshedWrapper(withAdded(lookalikes), wrapper), wrapper);

  const inTheBody = `${wrapper}\nmodel: a/b\n`;
  assert.equal(refreshedWrapper(inTheBody, wrapper), wrapper);
});

test("the keys the kit writes and the body are the release's, whatever the wrapper held", () => {
  const claude = rendered('claude', 'implementer');
  const stale = [
    '---',
    'name: builder',
    'description: An older description, on one line.',
    'model: some/model',
    '---',
    '',
    'An older body.',
    '',
    'And a paragraph the project added.',
    '',
  ].join('\n');

  assert.equal(refreshedWrapper(stale, claude), claude.replace('\n---\n\n', '\nmodel: some/model\n---\n\n'));
});

test('a file with no frontmatter, or with one that is never closed, becomes the wrapper the release writes', () => {
  const wrapper = rendered('opencode', 'planner');
  for (const existing of ['', 'Read the planner role.\n', 'model: some/model\n---\n', '---\nmodel: some/model\n']) {
    assert.equal(refreshedWrapper(existing, wrapper), wrapper);
  }
});

// Review S1

test('a wrapper with CRLF line endings keeps its model, and is written with LF', () => {
  const wrapper = rendered('opencode', 'reviewer');
  const stale = withAdded(['model: some/model']).replace('mode: all', 'mode: primary');

  const result = refreshedWrapper(stale.replaceAll('\n', '\r\n'), wrapper);

  assert.doesNotMatch(result, /\r/);
  assert.equal(result, withAdded(['model: some/model']));
});

test('refreshing what a refresh returned changes nothing', () => {
  for (const harness of ['claude', 'opencode']) {
    const wrapper = rendered(harness, 'reviewer');
    const once = refreshedWrapper(withFrontmatter(wrapper, '---', ['model: a/b', 'steps: 5']), wrapper);

    assert.equal(refreshedWrapper(once, wrapper), once);
  }
});

// End to end: the executable in a temporary project.

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const WRAPPERS = plannedFiles(['claude', 'opencode'], KIT_ROLES);
const LIST = '.agentrite/instructions.md';
const REVIEWS_IGNORE = '.reviews/.gitignore';
const REVIEWS_IGNORE_CONTENT = '*\n!.gitignore\n';
const KIT_OWNED = [...WRAPPERS.map((file) => file.path), LIST, REVIEWS_IGNORE, 'sandbox.sh'];
// An AGENTS.md that names the list, of which refresh says nothing.
const AGENTS_NAMING_LIST = `# Development Guidelines\n\nRead the files ${LIST} names.\n`;
// The files init writes or amends that refresh must never touch.
const PROJECT_OWNED = {
  'AGENTS.md': AGENTS_NAMING_LIST,
  'CLAUDE.md': '@AGENTS.md\n',
  'sandbox/compose.project.yml': 'name: my-app-sandbox\n',
  'package.json': '{\n  "name": "my-app"\n}\n',
  '.dockerignore': 'node_modules\n',
  'opencode.json': '{}\n',
  '.gitignore': 'node_modules\n',
};

function project(testContext) {
  const base = temporaryDirectory(testContext, 'agentrite-refresh-');
  installKit(base);
  writeFileSync(join(base, 'AGENTS.md'), AGENTS_NAMING_LIST);
  const run = (...args) =>
    spawnSync(process.execPath, [script, ...args], {
      cwd: base,
      encoding: 'utf-8',
      env: withoutGitEnvironmentConfiguration(process.env),
    });
  const read = (path) => readFileSync(join(base, path), 'utf-8');
  const write = (path, content) => {
    mkdirSync(dirname(join(base, path)), { recursive: true });
    writeFileSync(join(base, path), content);
  };
  // Runs refresh, with no argument, on an agentrite.json that names the harnesses and the sandbox setting.
  const refresh = (harnesses, sandbox = true) => {
    write('agentrite.json', kitSettingsText({ defaultBranch: 'master', harnesses, sandbox }));
    return run('refresh');
  };
  return { base, run, read, write, refresh };
}

function exists(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

function line(word, path) {
  return new RegExp(`^${word} ${path.replaceAll('.', '\\.')}`, 'm');
}

// The lines refresh prints for the files, without the notices, which follow an empty line.
function linesOf(result) {
  return result.stdout.split('\n\n')[0].trimEnd().split('\n');
}

// The notices refresh prints after the lines, each after an empty line.
function noticesOf(result) {
  return result.stdout.split('\n\n').slice(1).join('\n\n');
}

// The notices that `noticesOf` gives for a project of `project`, which is not a git repository, when the other
// notices are `notices`.
function withNoRepository(notices) {
  return `${notices === '' ? '' : `${notices}\n`}${NO_REPOSITORY}\n`;
}

// A project whose files are all out of date: the wrappers name the old package, one pins a model, the shim is
// another script that is not executable, and the list is another text.
function staleProject(testContext) {
  const made = project(testContext);
  for (const file of WRAPPERS) {
    made.write(file.path, file.content.replace('node_modules/agentrite', 'node_modules/@ritenoar/agent-kit'));
  }
  const pinnedPath = '.opencode/agents/reviewer.md';
  made.write(pinnedPath, withFrontmatter(made.read(pinnedPath), 'mode:', ['model: some/model']));
  made.write('sandbox.sh', '#!/usr/bin/env bash\nexec something-else "$@"\n');
  chmodSync(join(made.base, 'sandbox.sh'), 0o644);
  made.write(LIST, '# An old list\n');
  made.write(REVIEWS_IGNORE, '*\n');
  return { ...made, pinnedPath };
}

test('stale wrappers and a stale shim are refreshed, a pinned model is kept, and the run exits 0', (testContext) => {
  const { base, refresh, read, pinnedPath } = staleProject(testContext);

  const result = refresh(['claude', 'opencode']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  for (const file of WRAPPERS) {
    const expected =
      file.path === pinnedPath ? withFrontmatter(file.content, 'mode:', ['model: some/model']) : file.content;
    assert.equal(read(file.path), expected, file.path);
  }
  assert.equal(read('sandbox.sh'), SHIM);
  assert.notEqual(statSync(join(base, 'sandbox.sh')).mode & 0o111, 0);
  for (const path of KIT_OWNED) assert.match(result.stdout, line('refreshed', path));
  assert.equal(linesOf(result).length, KIT_OWNED.length);
});

test('a wrapper that holds mode: subagent is refreshed to mode: all, and keeps its pinned model', (testContext) => {
  const { refresh, read, write } = project(testContext);
  const wrappers = plannedFiles(['opencode'], KIT_ROLES);
  const pinnedPath = '.opencode/agents/reviewer.md';
  for (const file of wrappers) {
    const earlier = file.content.replace('mode: all\n', 'mode: subagent\n');
    write(file.path, file.path === pinnedPath ? withFrontmatter(earlier, 'mode:', ['model: some/model']) : earlier);
  }

  const result = refresh(['opencode']);

  assert.equal(result.status, 0, result.stderr);
  for (const file of wrappers) {
    assert.match(result.stdout, line('refreshed', file.path));
    assert.match(read(file.path), /^mode: all$/m, file.path);
    assert.doesNotMatch(read(file.path), /subagent/, file.path);
  }
  assert.equal(read(pinnedPath), withFrontmatter(rendered('opencode', 'reviewer'), 'mode:', ['model: some/model']));
});

test('a second run reports every file as up to date and writes none', (testContext) => {
  const { base, refresh, read } = staleProject(testContext);
  assert.equal(refresh(['claude', 'opencode']).status, 0);
  const before = Object.fromEntries(KIT_OWNED.map((path) => [path, read(path)]));
  const longAgo = new Date('2020-01-01T00:00:00Z');
  for (const path of KIT_OWNED) utimesSync(join(base, path), longAgo, longAgo);

  const result = refresh(['claude', 'opencode']);

  assert.equal(result.status, 0, result.stderr);
  for (const path of KIT_OWNED) {
    assert.match(result.stdout, line('up to date', path));
    assert.equal(read(path), before[path], path);
    assert.equal(statSync(join(base, path)).mtimeMs, longAgo.getTime(), path);
  }
  assert.doesNotMatch(result.stdout, /^(wrote|refreshed) /m);
});

test('a project with none of the files gets all of them, listed as written', (testContext) => {
  const { base, refresh, read } = project(testContext);

  const result = refresh(['claude', 'opencode']);

  assert.equal(result.status, 0, result.stderr);
  for (const file of WRAPPERS) {
    assert.equal(read(file.path), file.content, file.path);
    assert.match(result.stdout, line('wrote', file.path));
  }
  assert.equal(read('sandbox.sh'), SHIM);
  assert.notEqual(statSync(join(base, 'sandbox.sh')).mode & 0o111, 0);
  assert.match(result.stdout, line('wrote', 'sandbox.sh'));
  assert.equal(read(LIST), instructionsList(KIT_SETTINGS));
  assert.deepEqual(linesOf(result), KIT_OWNED.map((path) => `wrote ${path}`));
});

// The descriptions the planner's and the implementer's wrappers held in the release before the specifier, as that
// release wrapped them.
const EARLIER_DESCRIPTIONS = {
  planner: [
    '  Writes the documents a change unit needs in changes/, which is a spec and a plan for a feature and ' +
      'less for a bug or a',
    '  task. Use before implementing anything. Dispatch it with the unit directory, and with the request ' +
      'itself when the unit',
    '  does not exist yet.',
  ],
  implementer: [
    "  Builds an approved change unit and keeps its documents true. Use once the documents the unit's kind " +
      'requires are',
    '  approved, which for a single-commit bug or a small task may be fewer than a spec and a plan. Dispatch ' +
      'it with the unit',
    '  directory.',
  ],
};

// The wrapper of `role` as the release before the specifier wrote it. The reviewer's is what it is now.
function earlierWrapper(harness, role) {
  const now = rendered(harness, role);
  if (!Object.hasOwn(EARLIER_DESCRIPTIONS, role)) return now;
  const lines = now.split('\n');
  const start = lines.indexOf('description: >-') + 1;
  const end = lines.findIndex((line, index) => index >= start && !line.startsWith('  '));
  return [...lines.slice(0, start), ...EARLIER_DESCRIPTIONS[role], ...lines.slice(end)].join('\n');
}

test(
  'a project with the three wrappers of the release before gets the fourth, and keeps a pinned model',
  (testContext) => {
    const { base, refresh, read, write } = project(testContext);
    write('sandbox.sh', SHIM);
    chmodSync(join(base, 'sandbox.sh'), 0o755);
    for (const harness of ['claude', 'opencode']) {
      for (const role of ['planner', 'implementer', 'reviewer']) {
        write(`.${harness}/agents/${role}.md`, earlierWrapper(harness, role));
      }
    }
    const pinnedPath = '.opencode/agents/planner.md';
    write(pinnedPath, withFrontmatter(read(pinnedPath), 'mode:', ['model: some/model']));

    const result = refresh(['claude', 'opencode']);

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(linesOf(result), [
      'wrote .claude/agents/specifier.md',
      'refreshed .claude/agents/planner.md',
      'refreshed .claude/agents/implementer.md',
      'up to date .claude/agents/reviewer.md',
      'wrote .claude/agents/review-merger.md',
      'wrote .claude/agents/spec-reviewer.md',
      'wrote .opencode/agents/specifier.md',
      'refreshed .opencode/agents/planner.md',
      'refreshed .opencode/agents/implementer.md',
      'up to date .opencode/agents/reviewer.md',
      'wrote .opencode/agents/review-merger.md',
      'wrote .opencode/agents/spec-reviewer.md',
      `wrote ${LIST}`,
      `wrote ${REVIEWS_IGNORE}`,
      'up to date sandbox.sh',
    ]);
    for (const file of WRAPPERS) {
      const expected =
        file.path === pinnedPath ? withFrontmatter(file.content, 'mode:', ['model: some/model']) : file.content;
      assert.equal(read(file.path), expected, file.path);
    }
  },
);

test('a shim with the right content that is not executable is made executable', (testContext) => {
  const { base, refresh, write } = project(testContext);
  write('sandbox.sh', SHIM);
  chmodSync(join(base, 'sandbox.sh'), 0o644);

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.notEqual(statSync(join(base, 'sandbox.sh')).mode & 0o111, 0);
  assert.match(result.stdout, line('refreshed', 'sandbox.sh'));
});

// Review C1
test(
  'a shim only someone other than its owner may execute is made executable, and is then up to date',
  (testContext) => {
    const { base, refresh, write } = project(testContext);
    write('sandbox.sh', SHIM);
    chmodSync(join(base, 'sandbox.sh'), 0o645);

    const result = refresh(['claude']);

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, line('refreshed', 'sandbox.sh'));
    assert.equal(statSync(join(base, 'sandbox.sh')).mode & 0o777, 0o755);
    assert.match(refresh(['claude']).stdout, line('up to date', 'sandbox.sh'));
  },
);

// Review S1
test('a pinned model in a wrapper with CRLF line endings survives the command', (testContext) => {
  const { refresh, read, write } = project(testContext);
  const path = '.opencode/agents/reviewer.md';
  const wrapper = rendered('opencode', 'reviewer');
  write(path, withFrontmatter(wrapper, 'mode:', ['model: some/model']).replaceAll('\n', '\r\n'));

  const result = refresh(['opencode']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(path), withFrontmatter(wrapper, 'mode:', ['model: some/model']));
  assert.match(result.stdout, line('refreshed', path));
  assert.match(refresh(['opencode']).stdout, line('up to date', path));
});

// Review S4
test('a model set off from its colon by a tab survives the command, in LF and in CRLF', (testContext) => {
  for (const [harness, ending] of [
    ['opencode', '\n'],
    ['claude', '\r\n'],
  ]) {
    const { refresh, read, write } = project(testContext);
    const path = `.${harness}/agents/reviewer.md`;
    const wrapper = rendered(harness, 'reviewer');
    const pinned = wrapper.replace('\n---\n\n', '\nmodel:\tsome/model\n---\n\n');
    write(path, pinned.replace('node_modules/agentrite', 'node_modules/@ritenoar/agent-kit').replaceAll('\n', ending));

    const result = refresh([harness]);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(read(path), pinned, harness);
    assert.match(result.stdout, line('refreshed', path));
    assert.match(refresh([harness]).stdout, line('up to date', path));
  }
});

test(
  'the files that are the project own are byte for byte unchanged, and a missing one stays missing',
  (testContext) => {
    const present = staleProject(testContext);
    for (const [path, content] of Object.entries(PROJECT_OWNED)) present.write(path, content);
    assert.equal(present.refresh(['claude', 'opencode']).status, 0);
    for (const [path, content] of Object.entries(PROJECT_OWNED)) assert.equal(present.read(path), content, path);

    const absent = staleProject(testContext);
    rmSync(join(absent.base, 'AGENTS.md'));
    assert.equal(absent.refresh(['claude', 'opencode']).status, 0);
    for (const path of [...Object.keys(PROJECT_OWNED), 'sandbox', 'package-lock.json']) {
      assert.equal(exists(join(absent.base, path)), false, path);
    }
  },
);

test('only the wrappers of the harnesses given are touched', (testContext) => {
  const { base, refresh, read } = staleProject(testContext);
  const opencodeBefore = WRAPPERS.filter((file) => file.path.startsWith('.opencode/')).map((file) => [
    file.path,
    read(file.path),
  ]);

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  for (const [path, content] of opencodeBefore) assert.equal(read(path), content, path);
  assert.doesNotMatch(result.stdout, /\.opencode/);
  assert.equal(read('.claude/agents/planner.md'), rendered('claude', 'planner'));

  const fresh = project(testContext);
  assert.equal(fresh.refresh(['opencode']).status, 0);
  assert.equal(exists(join(fresh.base, '.claude')), false);
  assert.equal(exists(join(base, '.opencode', 'agents', 'planner.md')), true);
});

test(
  'a symbolic link or a directory where a file would go is left, named, and the rest is refreshed',
  (testContext) => {
    const { base, refresh, read } = staleProject(testContext);
    const outside = temporaryDirectory(testContext, 'agentrite-refresh-outside-');
    const target = join(outside, 'target.md');
    writeFileSync(target, 'outside the project\n');
    const linked = '.claude/agents/planner.md';
    rmSync(join(base, linked));
    symlinkSync(target, join(base, linked));
    const dangling = '.claude/agents/reviewer.md';
    rmSync(join(base, dangling));
    symlinkSync(join(outside, 'nowhere.md'), join(base, dangling));
    rmSync(join(base, 'sandbox.sh'));
    mkdirSync(join(base, 'sandbox.sh'));

    const result = refresh(['claude', 'opencode']);

    assert.equal(result.status, 1);
    for (const path of [linked, dangling, 'sandbox.sh']) {
      assert.match(result.stderr, new RegExp(path.replaceAll('.', '\\.')));
      assert.doesNotMatch(result.stdout, new RegExp(` ${path.replaceAll('.', '\\.')}$`, 'm'));
    }
    assert.equal(readFileSync(target, 'utf-8'), 'outside the project\n');
    assert.equal(exists(join(outside, 'nowhere.md')), false);
    assert.equal(lstatSync(join(base, linked)).isSymbolicLink(), true);
    assert.equal(lstatSync(join(base, 'sandbox.sh')).isDirectory(), true);
    assert.equal(read('.claude/agents/implementer.md'), rendered('claude', 'implementer'));
    assert.equal(read('.opencode/agents/planner.md'), rendered('opencode', 'planner'));
    assert.match(result.stdout, line('refreshed', '.claude/agents/implementer.md'));
  },
);

test('a project with no package.json and no lockfile is refreshed', (testContext) => {
  const { base, refresh, read } = staleProject(testContext);
  assert.equal(exists(join(base, 'package.json')), false);
  assert.equal(exists(join(base, 'package-lock.json')), false);

  const result = refresh(['claude', 'opencode']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('sandbox.sh'), SHIM);
});

const REFRESH_USAGE =
  'usage: agentrite refresh\nThe harnesses and the sandbox setting are read from agentrite.json\n';

// R21
test(
  'every argument refresh took before prints its usage and where the settings are, writes nothing, exits 2',
  (testContext) => {
    for (const args of [['claude'], ['claude', 'opencode'], ['--no-sandbox'], ['--no-sandbox', 'claude'], ['codex']]) {
      for (const withFile of [true, false]) {
        const { base, run, read, write } = staleProject(testContext);
        if (withFile) write('agentrite.json', TEMPLATE);
        const before = Object.fromEntries(KIT_OWNED.map((path) => [path, read(path)]));

        const result = run('refresh', ...args);

        assert.equal(result.status, 2, args.join(' '));
        assert.equal(result.stdout, '');
        assert.equal(result.stderr, REFRESH_USAGE);
        for (const path of KIT_OWNED) assert.equal(read(path), before[path], path);
        assert.equal(exists(join(base, 'agentrite.json')), withFile);
        if (withFile) assert.equal(read('agentrite.json'), TEMPLATE);
      }
    }
  },
);

// R6
test(
  'refresh in a project with no agentrite.json names the command that writes one, and writes nothing',
  (testContext) => {
    const { base, run, read } = staleProject(testContext);
    const before = Object.fromEntries(KIT_OWNED.map((path) => [path, read(path)]));

    const result = run('refresh');

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(
      result.stderr,
      'agentrite: the project has no agentrite.json. Run: npx agentrite config, which writes one\n',
    );
    for (const path of KIT_OWNED) assert.equal(read(path), before[path], path);
    assert.equal(exists(join(base, 'agentrite.json')), false);
  },
);

// R5
test('refresh refuses a file that is not valid in a key it does not use, and writes nothing', (testContext) => {
  const { run, read, write } = staleProject(testContext);
  const invalid = '{ "defaultBranch": 5, "harnesses": ["claude"], "sandbox": true }\n';
  write('agentrite.json', invalid);
  const before = Object.fromEntries(KIT_OWNED.map((path) => [path, read(path)]));

  const result = run('refresh');

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^agentrite: agentrite\.json: defaultBranch is 5\. It must hold /);
  for (const path of KIT_OWNED) assert.equal(read(path), before[path], path);
  assert.equal(read('agentrite.json'), invalid);
});

// R20, R22
test(
  'refresh does for each value of the two settings what it did for the arguments, and leaves the file',
  (testContext) => {
    for (const harnesses of [['claude'], ['opencode'], ['claude', 'opencode'], ['opencode', 'claude']]) {
      for (const sandbox of [true, false]) {
        const { base, refresh, read } = project(testContext);
        const text = kitSettingsText({ defaultBranch: 'master', harnesses, sandbox });

        const result = refresh(harnesses, sandbox);

        assert.equal(result.status, 0, result.stderr);
        const expected = plannedFiles(harnesses, KIT_ROLES).map((file) => `wrote ${file.path}`);
        expected.push(`wrote ${LIST}`, `wrote ${REVIEWS_IGNORE}`);
        if (sandbox) expected.push('wrote sandbox.sh');
        assert.deepEqual(linesOf(result), expected);
        assert.equal(exists(join(base, 'sandbox.sh')), sandbox);
        for (const harness of ['claude', 'opencode']) {
          assert.equal(exists(join(base, `.${harness}`)), harnesses.includes(harness), harness);
        }
        assert.equal(read('agentrite.json'), text);
      }
    }
  },
);

test('refresh runs through a node_modules bin symlink the way npx does', (testContext) => {
  const { base, read, write } = staleProject(testContext);
  mkdirSync(join(base, 'node_modules', '.bin'), { recursive: true });
  const bin = join(base, 'node_modules', '.bin', 'agentrite');
  symlinkSync(script, bin);

  write('agentrite.json', kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true }));

  const result = spawnSync(process.execPath, [bin, 'refresh'], {
    cwd: base,
    encoding: 'utf-8',
    env: withoutGitEnvironmentConfiguration(process.env),
  });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('.claude/agents/planner.md'), rendered('claude', 'planner'));
});

// sandbox false, which --no-sandbox was

const WRAPPER_PATHS = WRAPPERS.map((file) => file.path);

test(
  'refresh with sandbox false refreshes the wrappers, keeps a pinned model and says nothing of sandbox.sh',
  (testContext) => {
    const { refresh, read, pinnedPath } = staleProject(testContext);
    const shimBefore = read('sandbox.sh');

    const result = refresh(['claude', 'opencode'], false);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    for (const file of WRAPPERS) {
      const expected =
        file.path === pinnedPath ? withFrontmatter(file.content, 'mode:', ['model: some/model']) : file.content;
      assert.equal(read(file.path), expected, file.path);
      assert.match(result.stdout, line('refreshed', file.path));
    }
    assert.deepEqual(linesOf(result), [...WRAPPER_PATHS, LIST, REVIEWS_IGNORE].map((path) => `refreshed ${path}`));
    assert.doesNotMatch(result.stdout, /sandbox\.sh/);
    assert.equal(read('sandbox.sh'), shimBefore);
  },
);

test(
  'refresh with sandbox false leaves a missing sandbox.sh missing, and refresh without it writes one',
  (testContext) => {
    const { base, refresh } = project(testContext);

    const without = refresh(['claude'], false);
    assert.equal(without.status, 0, without.stderr);
    assert.equal(exists(join(base, 'sandbox.sh')), false);
    assert.doesNotMatch(without.stdout, /sandbox\.sh/);

    const result = refresh(['claude']);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, line('wrote', 'sandbox.sh'));
    assert.equal(readFileSync(join(base, 'sandbox.sh'), 'utf-8'), SHIM);
  },
);

test('refresh with sandbox false does not look at what is at the path of sandbox.sh', (testContext) => {
  const plain = project(testContext);
  const expected = plain.refresh(['claude'], false);

  const link = project(testContext);
  symlinkSync('/no/such/target', join(link.base, 'sandbox.sh'));
  const directory = project(testContext);
  mkdirSync(join(directory.base, 'sandbox.sh'));

  for (const made of [link, directory]) {
    const result = made.refresh(['claude'], false);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.equal(result.stdout, expected.stdout);
  }
  assert.equal(lstatSync(join(link.base, 'sandbox.sh')).isSymbolicLink(), true);
  assert.equal(lstatSync(join(directory.base, 'sandbox.sh')).isDirectory(), true);

  const without = link.refresh(['claude']);
  assert.equal(without.status, 1);
  assert.match(without.stderr, /left sandbox\.sh, which is not a regular file/);
});

// R5: an `agent.sh` that a project holds is not read, changed or mentioned.

const OLD_SHIM = '#!/bin/sh\necho old\n';

function withOldShim(testContext, make) {
  const made = project(testContext);
  make(join(made.base, 'agent.sh'));
  return made;
}

function assertNothingSaid(result) {
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /agent\.sh/);
}

test('refresh writes the missing sandbox.sh beside an agent.sh, and leaves the agent.sh as it is', (testContext) => {
  const { base, refresh } = withOldShim(testContext, (path) => {
    writeFileSync(path, OLD_SHIM);
    chmodSync(path, 0o750);
  });

  const result = refresh(['claude']);

  assertNothingSaid(result);
  assert.match(result.stdout, /^wrote sandbox\.sh$/m);
  assert.equal(readFileSync(join(base, 'agent.sh'), 'utf-8'), OLD_SHIM);
  assert.equal(statSync(join(base, 'agent.sh')).mode & 0o777, 0o750);
});

test('refresh leaves an agent.sh that is a directory, or a dangling link, and exits 0', (testContext) => {
  for (const make of [(path) => mkdirSync(path), (path) => symlinkSync('no-such-target', path)]) {
    const { refresh } = withOldShim(testContext, make);
    assertNothingSaid(refresh(['claude']));
  }
});

test('refresh with sandbox false writes no sandbox.sh and says nothing of an agent.sh', (testContext) => {
  const { base, refresh } = withOldShim(testContext, (path) => writeFileSync(path, OLD_SHIM));

  const result = refresh(['claude'], false);

  assertNothingSaid(result);
  assert.doesNotMatch(result.stdout, /sandbox\.sh/);
  assert.equal(lstatSync(join(base, 'agent.sh')).isFile(), true);
  assert.throws(() => lstatSync(join(base, 'sandbox.sh')));
});

// R9, R10 of unit 0048, R18 of unit 0052: refresh reads CLAUDE.md and opencode.json, notices one that does not load
// the kit's instructions, and writes neither.

const PROCESS = 'node_modules/agentrite/process.md';
const STANDARDS = 'node_modules/agentrite/standards.md';
const IMPORT = `@${PROCESS}`;
const STANDARDS_IMPORT = `@${STANDARDS}`;
const LINES = [IMPORT, STANDARDS_IMPORT, '@AGENTS.md'];
const CLAUDE_LOADS = `# Ours\n\n${IMPORT}\n${STANDARDS_IMPORT}\n@AGENTS.md\n`;
const OPENCODE_LOADS = `{\n  "instructions": [\n    "${PROCESS}",\n    "${STANDARDS}"\n  ]\n}\n`;

// Puts `text` at `path` in the project: nothing for undefined, a directory for null, and a file otherwise.
function place(made, path, text) {
  if (text === null) mkdirSync(join(made.base, path));
  else if (text !== undefined) made.write(path, text);
}

// What is at `path` in the project, in the terms `place` takes.
function placed(made, path) {
  if (!exists(join(made.base, path))) return undefined;
  if (lstatSync(join(made.base, path)).isDirectory()) return null;
  return made.read(path);
}

// Runs refresh in a project whose files are up to date, with `claude` and `opencode` at the paths of the two files,
// and checks that it wrote neither and printed for the files what a project whose two files load the kit's
// instructions gets.
function refreshWith(testContext, harnesses, { claude, opencode }) {
  const loading = project(testContext);
  loading.write('CLAUDE.md', CLAUDE_LOADS);
  loading.write('opencode.json', OPENCODE_LOADS);
  const expected = loading.refresh(harnesses);
  assert.equal(noticesOf(expected), withNoRepository(''));

  const made = project(testContext);
  place(made, 'CLAUDE.md', claude);
  place(made, 'opencode.json', opencode);
  const result = made.refresh(harnesses);

  assert.equal(result.status, expected.status, result.stderr);
  assert.deepEqual(linesOf(result), linesOf(expected));
  assert.equal(placed(made, 'CLAUDE.md'), claude);
  assert.equal(placed(made, 'opencode.json'), opencode);
  return result;
}

test(
  'refresh with claude notices a CLAUDE.md that is missing or lacks a line, after the lines of the files',
  (testContext) => {
    const cases = [
      [undefined, claudeRefreshNotice(true, LINES, CLAUDE_READERS)],
      [`${STANDARDS_IMPORT}\n@AGENTS.md\n`, claudeRefreshNotice(false, [IMPORT], CLAUDE_READERS)],
      ['@AGENTS.md\n', claudeRefreshNotice(false, [IMPORT, STANDARDS_IMPORT], CLAUDE_READERS)],
      // The CLAUDE.md of the last release, which loads process.md alone.
      [`# Ours\n\n${IMPORT}\n@AGENTS.md\n`, claudeRefreshNotice(false, [STANDARDS_IMPORT], CLAUDE_READERS)],
      ['our own\n', claudeRefreshNotice(false, LINES, CLAUDE_READERS)],
    ];
    for (const [claude, notice] of cases) {
      const result = refreshWith(testContext, ['claude'], { claude });
      assert.equal(noticesOf(result), withNoRepository(`${notice}\n`), JSON.stringify(claude));
      assert.ok(result.stdout.endsWith(`\n\n${notice}\n\n${NO_REPOSITORY}\n`), result.stdout);
    }
  },
);

test(
  'refresh with claude prints nothing of a CLAUDE.md that holds the three lines, in LF or in CRLF',
  (testContext) => {
    for (const claude of [CLAUDE_LOADS, CLAUDE_LOADS.replaceAll('\n', '\r\n')]) {
      const result = refreshWith(testContext, ['claude'], { claude });
      assert.equal(noticesOf(result), withNoRepository(''));
      assert.doesNotMatch(result.stdout, /CLAUDE\.md/);
    }
  },
);

test(
  'refresh with opencode notices an opencode.json that does not load the kit\'s instructions, with why',
  (testContext) => {
    const both = [PROCESS, STANDARDS];
    const cases = [
      [undefined, 'it is missing', both],
      ['{\n  "model": "x"\n}\n', 'it has no instructions list', both],
      ['{ "instructions": ["a.md"] }\n', `its instructions list does not hold ${PROCESS} or ${STANDARDS}`, both],
      // The opencode.json of the last release, which loads process.md alone.
      [`{ "instructions": ["${PROCESS}"] }\n`, `its instructions list does not hold ${STANDARDS}`, [STANDARDS]],
      ['not json\n', 'it is not JSON: ', both],
      [`{\n  // ours\n  "instructions": ["${PROCESS}"]\n}\n`, 'it is not JSON: ', [STANDARDS]],
      [null, 'it cannot be read: ', both],
    ];
    for (const [opencode, problem, lacks] of cases) {
      const result = refreshWith(testContext, ['opencode'], { opencode });
      const notices = noticesOf(result);
      assert.ok(notices.startsWith(`opencode.json does not load the kit's instructions,\nbecause ${problem}`), notices);
      if (!problem.endsWith(': ')) {
        assert.equal(notices, withNoRepository(`${opencodeRefreshNotice(problem, lacks)}\n`));
      }
      assert.match(notices, /refresh\ndoes not add them/);
      assert.ok(notices.includes(`does not add them:\n\n${lacks.join('\n')}\n\n`), notices);
    }
  },
);

test(
  'refresh with opencode prints nothing of an opencode.json that loads both paths, also one with a comment',
  (testContext) => {
    for (const opencode of [OPENCODE_LOADS, `{\n  // ours\n  "instructions": ["${PROCESS}", "${STANDARDS}"]\n}\n`]) {
      const result = refreshWith(testContext, ['opencode'], { opencode });
      assert.equal(noticesOf(result), withNoRepository(''));
      assert.doesNotMatch(result.stdout, /opencode\.json/);
    }
  },
);

test('refresh with both harnesses prints the notice of CLAUDE.md and then that of opencode.json', (testContext) => {
  const result = refreshWith(testContext, ['claude', 'opencode'], { claude: undefined, opencode: undefined });
  const claude = claudeRefreshNotice(true, LINES, CLAUDE_READERS);
  const opencode = opencodeRefreshNotice('it is missing', [PROCESS, STANDARDS]);
  assert.equal(noticesOf(result), withNoRepository(`${claude}\n\n${opencode}\n`));
});

test('refresh with one harness says nothing of the file of the other, whatever is at its path', (testContext) => {
  for (const other of [undefined, 'not json\n', '{}\n', null]) {
    const claudeOnly = refreshWith(testContext, ['claude'], { claude: CLAUDE_LOADS, opencode: other });
    assert.doesNotMatch(claudeOnly.stdout, /opencode\.json/, String(other));
    assert.equal(noticesOf(claudeOnly), withNoRepository(''));

    const opencodeOnly = refreshWith(testContext, ['opencode'], { claude: other, opencode: OPENCODE_LOADS });
    assert.doesNotMatch(opencodeOnly.stdout, /CLAUDE\.md/, String(other));
    assert.equal(noticesOf(opencodeOnly), withNoRepository(''));
  }
});

test(
  'the notices change neither what refresh writes nor its status, also when a wrapper is a symbolic link',
  (testContext) => {
    const loading = project(testContext);
    loading.write('CLAUDE.md', CLAUDE_LOADS);
    loading.write('opencode.json', OPENCODE_LOADS);
    const made = project(testContext);
    for (const each of [loading, made]) {
      mkdirSync(join(each.base, '.claude', 'agents'), { recursive: true });
      symlinkSync('/no/such/target', join(each.base, '.claude', 'agents', 'planner.md'));
    }

    const expected = loading.refresh(['claude', 'opencode']);
    const result = made.refresh(['claude', 'opencode']);

    assert.equal(expected.status, 1);
    assert.equal(result.status, 1);
    assert.equal(result.stderr, expected.stderr);
    assert.deepEqual(linesOf(result), linesOf(expected));
    assert.match(noticesOf(result), /^CLAUDE\.md does not load/m);
    assert.match(noticesOf(result), /^opencode\.json does not load/m);
    for (const path of ['CLAUDE.md', 'opencode.json']) assert.equal(exists(join(made.base, path)), false, path);
  },
);

// Unit 0054: the list, and what follows the settings.

const OWN_REVIEWER = '---\ndescription: Reviews as this project does.\n---\n\n# Our reviewer\n';
const HOUSE = 'rules/house.md';

// Runs refresh on an agentrite.json with both harnesses and the sandbox whose standards and roles are `own`, after
// writing a file at each path of `own` that is not the kit's.
function refreshOwn(made, own) {
  const settings = { ...KIT_SETTINGS, ...own, roles: { ...KIT_SETTINGS.roles, ...own.roles } };
  for (const path of [settings.standards].flat().filter((each) => each.startsWith('rules/'))) {
    made.write(path, '# Our standards\n');
  }
  if (settings.roles.reviewer !== KIT_SETTINGS.roles.reviewer) made.write(settings.roles.reviewer, OWN_REVIEWER);
  const text = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude', 'opencode'], sandbox: true });
  made.write('agentrite.json', JSON.stringify({ ...JSON.parse(text), ...settings }));
  return made.run('refresh');
}

// R13, R14
test('refresh writes the list, refreshes one that differs, and finds one that is up to date', (testContext) => {
  const { refresh, read, write } = project(testContext);

  assert.match(refresh(['claude']).stdout, line('wrote', LIST));
  assert.equal(read(LIST), instructionsList(KIT_SETTINGS));
  assert.match(refresh(['claude']).stdout, line('up to date', LIST));
  write(LIST, `${read(LIST)}Our line.\n`);
  assert.match(refresh(['claude']).stdout, line('refreshed', LIST));
  assert.equal(read(LIST), instructionsList(KIT_SETTINGS));
});

test(
  'a directory or a link at the path of the list or of .reviews/.gitignore is left, named, and the rest is written',
  (testContext) => {
    for (const left of [LIST, REVIEWS_IGNORE]) {
      for (const [make, assertKept] of [
        [(path) => mkdirSync(path), (path) => assert.ok(lstatSync(path).isDirectory(), path)],
        [
          (path) => symlinkSync('/no/such/target', path),
          (path) => assert.equal(readlinkSync(path), '/no/such/target', path),
        ],
      ]) {
        const { base, refresh } = project(testContext);
        mkdirSync(dirname(join(base, left)));
        make(join(base, left));

        const result = refresh(['claude', 'opencode']);

        assert.equal(result.status, 1);
        assert.equal(result.stderr, `agentrite: left ${left}, which is not a regular file\n`);
        assert.deepEqual(
          linesOf(result),
          KIT_OWNED.filter((path) => path !== left).map((path) => `wrote ${path}`),
        );
        assertKept(join(base, left));
      }
    }
  },
);

// Unit 0175
test('refresh writes .reviews/.gitignore and rewrites a changed one, with and without the sandbox', (testContext) => {
  for (const sandbox of [true, false]) {
    const { refresh, read, write } = project(testContext);
    const run = (word) => {
      const result = refresh(['claude'], sandbox);
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, line(word, REVIEWS_IGNORE), `sandbox ${sandbox}`);
      assert.equal(read(REVIEWS_IGNORE), REVIEWS_IGNORE_CONTENT, `${word}, sandbox ${sandbox}`);
    };

    run('wrote');
    run('up to date');
    write(REVIEWS_IGNORE, '*\n');
    run('refreshed');
  }
});

test('refresh neither reads nor writes a directory at the path of the project .gitignore', (testContext) => {
  const expected = project(testContext).refresh(['claude']);

  const made = project(testContext);
  mkdirSync(join(made.base, '.gitignore'));
  const result = made.refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, expected.stdout);
});

// R9, R13
test('the list and the wrappers follow a changed roles.reviewer and a changed standards', (testContext) => {
  const made = project(testContext);
  assert.equal(made.refresh(['claude', 'opencode']).status, 0);

  const result = refreshOwn(made, { standards: HOUSE, roles: { reviewer: 'rules/reviewer.md' } });

  assert.equal(result.status, 0, result.stderr);
  const changed = ['.claude/agents/reviewer.md', '.opencode/agents/reviewer.md', LIST];
  for (const path of KIT_OWNED) {
    assert.match(result.stdout, line(changed.includes(path) ? 'refreshed' : 'up to date', path), path);
  }
  const roles = { ...KIT_SETTINGS.roles, reviewer: 'rules/reviewer.md' };
  assert.equal(made.read(LIST), instructionsList({ standards: [HOUSE], roles }));
  for (const path of changed.slice(0, 2)) {
    assert.match(made.read(path), /^ {2}Reviews as this project does\.$/m, path);
    assert.match(made.read(path), /^Read `rules\/reviewer\.md` in the project root and follow it\./m, path);
  }
});

// Unit 0056, R6: a wrapper of a role that is gone
const EXTRA_ROLE_FILE = '---\ndescription: Reviews security.\n---\n\n# S\n';
const WRAPPER_DIRS = ['.claude/agents', '.opencode/agents'];

// Runs refresh on both harnesses and no sandbox, with the four roles and `extra`, a list of the names of roles of the
// project's own, each with a file at `rules/<name>.md`.
function refreshWithRoles(made, extra) {
  const roles = { ...KIT_SETTINGS.roles };
  for (const name of extra) {
    made.write(`rules/${name}.md`, EXTRA_ROLE_FILE);
    roles[name] = `rules/${name}.md`;
  }
  const text = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude', 'opencode'], sandbox: false });
  made.write('agentrite.json', JSON.stringify({ ...JSON.parse(text), roles }));
  return made.run('refresh');
}

test(
  'refresh removes the wrappers of a role taken out of roles, after the files and before the notices',
  (testContext) => {
    const made = project(testContext);
    assert.equal(refreshWithRoles(made, ['security-reviewer']).status, 0);
    const pinned = made.read('.opencode/agents/security-reviewer.md').replace('\n---\n\n', '\nmodel: x/y\n---\n\n');
    made.write('.opencode/agents/security-reviewer.md', pinned);

    const result = refreshWithRoles(made, []);

    assert.equal(result.status, 0, result.stderr);
    for (const directory of WRAPPER_DIRS) {
      assert.match(result.stdout, line('removed', `${directory}/security-reviewer.md`));
      assert.ok(!exists(join(made.base, directory, 'security-reviewer.md')), directory);
    }
    const lines = result.stdout.split('\n');
    const first = lines.findIndex((entry) => entry.startsWith('removed '));
    assert.deepEqual(
      lines.slice(first, first + 2),
      WRAPPER_DIRS.map((directory) => `removed ${directory}/security-reviewer.md`),
    );
    assert.ok(lines.slice(0, first).every((entry) => /^(wrote|refreshed|up to date) /.test(entry)), result.stdout);
    assert.equal(lines[first + 2], '', result.stdout);
    const second = refreshWithRoles(made, []);
    assert.doesNotMatch(second.stdout, /^removed /m);
  },
);

test('a renamed role loses the wrappers of its old name and gets those of its new one', (testContext) => {
  const made = project(testContext);
  assert.equal(refreshWithRoles(made, ['security-reviewer']).status, 0);

  const result = refreshWithRoles(made, ['security-checker']);

  assert.match(result.stdout, line('removed', '.claude/agents/security-reviewer.md'));
  assert.match(result.stdout, line('wrote', '.claude/agents/security-checker.md'));
  assert.ok(!exists(join(made.base, '.claude/agents/security-reviewer.md')));
  assert.ok(exists(join(made.base, '.opencode/agents/security-checker.md')));
});

test('refresh leaves an agent of the projects own, a link and a directory, and says nothing of them', (testContext) => {
  const made = project(testContext);
  for (const directory of WRAPPER_DIRS) {
    made.write(`${directory}/ours.md`, '---\nname: ours\ndescription: Ours.\n---\n\n# Ours\n');
    mkdirSync(join(made.base, directory, 'folder.md'));
    symlinkSync('ours.md', join(made.base, directory, 'linked.md'));
  }

  const result = refreshWithRoles(made, []);

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /removed|ours|folder|linked/);
  for (const directory of WRAPPER_DIRS) {
    assert.ok(exists(join(made.base, directory, 'ours.md')));
    assert.ok(exists(join(made.base, directory, 'folder.md')));
    assert.ok(exists(join(made.base, directory, 'linked.md')));
  }
});

test('refresh leaves the wrappers of a harness that harnesses no longer names', (testContext) => {
  const made = project(testContext);
  assert.equal(refreshWithRoles(made, ['security-reviewer']).status, 0);
  const text = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: false });
  made.write('agentrite.json', text);

  const result = made.run('refresh');

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, line('removed', '.claude/agents/security-reviewer.md'));
  assert.ok(exists(join(made.base, '.opencode/agents/security-reviewer.md')));
});

// Unit 0056, R5, R9
test(
  'refresh writes the wrappers of a role of the projects own for the harnesses named, and lists it',
  (testContext) => {
    const made = project(testContext);
    made.write('rules/test-writer.md', '---\ndescription: Writes the tests first.\n---\n\n# T\n');
    const roles = { ...KIT_SETTINGS.roles, 'test-writer': 'rules/test-writer.md' };
    const text = kitSettingsText({ defaultBranch: 'master', harnesses: ['opencode'], sandbox: false });
    made.write('agentrite.json', JSON.stringify({ ...JSON.parse(text), roles }));

    const result = made.run('refresh');

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, line('wrote', '.opencode/agents/test-writer.md'));
    assert.doesNotMatch(result.stdout, /\.claude\/agents\/test-writer/);
    assert.match(made.read('.opencode/agents/test-writer.md'), /^Read `rules\/test-writer\.md` in the project root/m);
    assert.match(made.read('.opencode/agents/test-writer.md'), /^ {2}Writes the tests first\.$/m);
    assert.equal(made.read(LIST), instructionsList({ standards: KIT_SETTINGS.standards, roles }));
    assert.ok(made.read(LIST).indexOf('* reviewer: ') < made.read(LIST).indexOf('* test-writer: '));
  },
);

// R11, R12
test('refresh judges CLAUDE.md and opencode.json against the standards the settings give', (testContext) => {
  const made = project(testContext);
  made.write('CLAUDE.md', `@${PROCESS}\n@${HOUSE}\n@AGENTS.md\n`);
  made.write('opencode.json', `{ "instructions": ["${PROCESS}", "${HOUSE}"] }\n`);

  const result = refreshOwn(made, { standards: HOUSE });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(noticesOf(result), withNoRepository(''));
});

test(
  'refresh notices the kit standards in CLAUDE.md and opencode.json beside the project own, removing none',
  (testContext) => {
    const claude = `@${PROCESS}\n@${HOUSE}\n${STANDARDS_IMPORT}\n@AGENTS.md\n`;
    const opencode = `{ "instructions": ["${PROCESS}", "${HOUSE}", "${STANDARDS}"] }\n`;
    const made = project(testContext);
    made.write('CLAUDE.md', claude);
    made.write('opencode.json', opencode);

    const result = refreshOwn(made, { standards: HOUSE });

    assert.equal(result.status, 0, result.stderr);
    const claudes = claudeKitStandardsNotice([HOUSE], CLAUDE_READERS);
    assert.equal(noticesOf(result), withNoRepository(`${claudes}\n\n${opencodeKitStandardsNotice([HOUSE])}\n`));
    assert.equal(made.read('CLAUDE.md'), claude);
    assert.equal(made.read('opencode.json'), opencode);
  },
);

test('refresh gives no notice of the kit standards in a project that uses them', (testContext) => {
  const made = project(testContext);
  made.write('CLAUDE.md', CLAUDE_LOADS);
  made.write('opencode.json', OPENCODE_LOADS);

  const result = made.refresh(['claude', 'opencode']);

  assert.equal(noticesOf(result), withNoRepository(''));
});

// R16
test(
  'refresh notices an AGENTS.md that is missing or does not name the list, whatever the harnesses',
  (testContext) => {
    for (const harnesses of [['claude'], ['opencode'], ['claude', 'opencode']]) {
      for (const [agents, notice] of [
        [undefined, agentsListNotice(true)],
        ['# Ours\n\nRead node_modules/agentrite/standards.md.\n', agentsListNotice(false)],
      ]) {
        const made = project(testContext);
        made.write('CLAUDE.md', CLAUDE_LOADS);
        made.write('opencode.json', OPENCODE_LOADS);
        rmSync(join(made.base, 'AGENTS.md'));
        if (agents !== undefined) made.write('AGENTS.md', agents);

        const result = made.refresh(harnesses);

        assert.equal(result.status, 0, result.stderr);
        assert.equal(noticesOf(result), withNoRepository(`${notice}\n`), `${harnesses} ${JSON.stringify(agents)}`);
        assert.equal(placed(made, 'AGENTS.md'), agents);
      }
    }
  },
);

test(
  'refresh prints the notices: CLAUDE.md, the kit standards in it, opencode.json, in it, then AGENTS.md',
  (testContext) => {
    const made = project(testContext);
    made.write('CLAUDE.md', `${STANDARDS_IMPORT}\n`);
    made.write('opencode.json', `{ "instructions": ["${STANDARDS}"] }\n`);
    rmSync(join(made.base, 'AGENTS.md'));

    const result = refreshOwn(made, { standards: HOUSE });

    assert.equal(result.status, 0, result.stderr);
    const notices = noticesOf(result);
    const order = [
      /^CLAUDE\.md does not load/m,
      /^CLAUDE\.md imports the kit's standards\.md/m,
      /^opencode\.json does not load/m,
      /^opencode\.json lists the kit's standards\.md/m,
      /^AGENTS\.md is missing/m,
    ].map((pattern) => notices.search(pattern));
    assert.ok(order.every((at) => at !== -1), notices);
    assert.deepEqual([...order].sort((first, second) => first - second), order, notices);
  },
);

// R8
test('refresh refuses a role file without front matter, and writes nothing', (testContext) => {
  const { run, read, write } = staleProject(testContext);
  write('rules/reviewer.md', '# Our reviewer\n');
  const text = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude', 'opencode'], sandbox: true });
  const settings = { ...JSON.parse(text), roles: { ...KIT_SETTINGS.roles, reviewer: 'rules/reviewer.md' } };
  write('agentrite.json', JSON.stringify(settings));
  const before = Object.fromEntries(KIT_OWNED.map((path) => [path, read(path)]));

  const result = run('refresh');

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(
    result.stderr,
    'agentrite: rules/reviewer.md has no front matter that a role file must open with. It must be a line ---, ' +
      'then either the line description: <text>, or the line description: >- followed by the text on lines ' +
      'indented by two spaces, then optionally the line parallelizable: true or parallelizable: false, ' +
      'then a line ---\n',
  );
  for (const path of KIT_OWNED) assert.equal(read(path), before[path], path);
});

// Unit 0058, R8, R11
test('refresh refuses a file that lacks bell, or whose bell is a string, and writes nothing', (testContext) => {
  for (const [replacement, found] of [
    ['', 'missing'],
    ['  "bell": "true",\n', '"true"'],
  ]) {
    const { run, read, write } = staleProject(testContext);
    const valid = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true });
    const text = valid.replace('  "bell": true,\n', replacement);
    assert.notEqual(text, valid);
    write('agentrite.json', text);
    const before = Object.fromEntries(KIT_OWNED.map((path) => [path, read(path)]));

    const result = run('refresh');

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(result.stderr, `agentrite: agentrite.json: bell is ${found}. It must hold true or false\n`);
    for (const path of KIT_OWNED) assert.equal(read(path), before[path], path);
    assert.equal(read('agentrite.json'), text);
  }
});

// Unit 0065, R3
test(
  'refresh refuses a file that lacks orchestrator, or whose orchestrator names no file, and writes nothing',
  (testContext) => {
    const line = '  "orchestrator": "node_modules/agentrite/orchestrator.json",\n';
    for (const [replacement, message] of [
      ['', `orchestrator is missing. ${ORCHESTRATOR_MUST}`],
      [
        '  "orchestrator": "rules/missing.json",\n',
        'orchestrator is "rules/missing.json", and there is no file at it. ' +
          "It must name a file in the project's working tree",
      ],
    ]) {
      const { run, read, write } = staleProject(testContext);
      const valid = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true });
      const text = valid.replace(line, replacement);
      assert.notEqual(text, valid);
      write('agentrite.json', text);
      const before = Object.fromEntries(KIT_OWNED.map((path) => [path, read(path)]));

      const result = run('refresh');

      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, `agentrite: agentrite.json: ${message}\n`);
      for (const path of KIT_OWNED) assert.equal(read(path), before[path], path);
      assert.equal(read('agentrite.json'), text);
    }
  },
);

const ORCHESTRATOR_MUST =
  'It must hold false, for a project that does not use the orchestrator, or the path of a file, relative to the ' +
  'project root, that does not lead outside the project';

// The commit-msg hook of unit 0078.

const HOOK = '.git/hooks/commit-msg';

function git(base, ...args) {
  const result = spawnSync('git', args, { cwd: base, encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

// A project of `project` that is a git repository, with the kit's other files up to date.
function repositoryProject(testContext) {
  const made = project(testContext);
  git(made.base, 'init', '-q');
  return made;
}

function executable(path) {
  return (statSync(path).mode & 0o100) !== 0;
}

// R10, R21
test('refresh writes the hook where there is none, executable, and says it wrote it', (testContext) => {
  const { base, refresh, read } = repositoryProject(testContext);
  rmSync(join(base, '.git/hooks'), { recursive: true, force: true });

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(HOOK), HOOK_TEMPLATE);
  assert.ok(executable(join(base, HOOK)));
  assert.match(result.stdout, /^wrote \.git\/hooks\/commit-msg$/m);
  assert.ok(!result.stdout.includes(NO_REPOSITORY), result.stdout);
});

// R10, R21
test('refresh rewrites a hook that carries the mark and differs, as one an older kit wrote', (testContext) => {
  const { base, refresh, read, write } = repositoryProject(testContext);
  write(HOOK, `#!/bin/sh\n${HOOK_MARK}\nexec node old-checker.mjs "$1"\n`);
  chmodSync(join(base, HOOK), 0o755);

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(HOOK), HOOK_TEMPLATE);
  assert.ok(executable(join(base, HOOK)));
  assert.match(result.stdout, /^refreshed \.git\/hooks\/commit-msg$/m);
});

// R10, R21
test('refresh makes a marked hook with the template content executable, then finds it up to date', (testContext) => {
  const { base, refresh, write } = repositoryProject(testContext);
  write(HOOK, HOOK_TEMPLATE);
  chmodSync(join(base, HOOK), 0o644);

  const first = refresh(['claude']);

  assert.equal(first.status, 0, first.stderr);
  assert.ok(executable(join(base, HOOK)));
  assert.match(first.stdout, /^refreshed \.git\/hooks\/commit-msg$/m);

  const second = refresh(['claude']);

  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /^up to date \.git\/hooks\/commit-msg$/m);
});

// R10, R21
test('refresh leaves a hook without the mark as it is, with a notice after the other notices', (testContext) => {
  const { base, refresh, read, write } = repositoryProject(testContext);
  const own = '#!/bin/sh\nnpx lint-commit "$1"\n';
  write(HOOK, own);
  chmodSync(join(base, HOOK), 0o644);
  rmSync(join(base, 'AGENTS.md'));

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(HOOK), own);
  assert.equal(executable(join(base, HOOK)), false);
  assert.doesNotMatch(linesOf(result).join('\n'), /commit-msg/);
  const notices = noticesOf(result);
  assert.ok(notices.includes(foreignHookNotice(HOOK, COMMIT_MSG)), notices);
  assert.ok(notices.indexOf('AGENTS.md') < notices.indexOf(foreignHookNotice(HOOK, COMMIT_MSG)), notices);
});

// Unit 0212, R7
test('refresh removes the pre-commit hook of the earlier kit, and says so once', (testContext) => {
  const { base, refresh, write } = repositoryProject(testContext);
  write(PRE_COMMIT, EARLIER_HOOK);

  const first = refresh(['claude']);

  assert.equal(first.status, 0, first.stderr);
  assert.equal(exists(join(base, PRE_COMMIT)), false);
  assert.match(first.stdout, /^removed \.git\/hooks\/pre-commit$/m);
  assert.doesNotMatch(refresh(['claude']).stdout, /pre-commit/);
  assert.equal(exists(join(base, PRE_COMMIT)), false);
});

// Unit 0212, R7
test('refresh removes the earlier hook where core.hooksPath points, printing it as the hooks are', (testContext) => {
  const { base, refresh, write } = repositoryProject(testContext);
  git(base, 'config', 'core.hooksPath', 'tools/hooks');
  write('tools/hooks/pre-commit', EARLIER_HOOK);

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, 'tools/hooks/pre-commit')), false);
  assert.match(result.stdout, /^removed tools\/hooks\/pre-commit$/m);
});

// Unit 0212, R7
test('refresh leaves a pre-commit hook without the mark as it is, with no line and no notice', (testContext) => {
  const { base, refresh, read, write } = repositoryProject(testContext);
  const own = '#!/bin/sh\nnpx lint\n';
  write(PRE_COMMIT, own);

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(PRE_COMMIT), own);
  assert.doesNotMatch(result.stdout, /pre-commit/);
});

// Unit 0212, R7
test('refresh leaves a symbolic link at pre-commit, also to a file with the mark', (testContext) => {
  const { base, refresh, write } = repositoryProject(testContext);
  write('hooks/earlier', EARLIER_HOOK);
  mkdirSync(join(base, '.git/hooks'), { recursive: true });
  symlinkSync(join(base, 'hooks/earlier'), join(base, PRE_COMMIT));

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(lstatSync(join(base, PRE_COMMIT)).isSymbolicLink(), true);
  assert.doesNotMatch(result.stdout, /pre-commit/);
});

// R17: the sandbox image's hooks directory, which belongs to root, exists only where the image does.
const IMAGE_HOOKS = '/usr/local/lib/agentrite/hooks';
function writable(path) {
  try {
    accessSync(path, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
const imageLacking = !exists(IMAGE_HOOKS) || writable(IMAGE_HOOKS);
// An image of a release with another hook than the working tree: refresh would rewrite it, and cannot.
const imageHook = join(IMAGE_HOOKS, 'reference-transaction');
const imageOutdated = !imageLacking && exists(imageHook) && readFileSync(imageHook, 'utf-8') !== REFERENCE_HOOK;
const inImage = {
  skip:
    (imageLacking && 'needs the sandbox image\'s hooks directory, which cannot be written') ||
    (imageOutdated && 'needs a sandbox image with the reference-transaction hook of the working tree'),
};

// R17
const IN_IMAGE_TITLE = 'refresh writes no pre-commit hook in the image\'s hooks directory, and says nothing of one';
test(IN_IMAGE_TITLE, inImage, (testContext) => {
  const { base, refresh } = repositoryProject(testContext);
  git(base, 'config', 'core.hooksPath', IMAGE_HOOKS);

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(IMAGE_HOOKS, 'pre-commit')), false);
  assert.doesNotMatch(result.stdout, /pre-commit/);
  // Unit 0186, R3: an image of an earlier kit holds no reference-transaction hook, and none can be written there.
  const path = `${IMAGE_HOOKS}/reference-transaction`;
  const said = exists(path) ? `up to date ${path}` : missingImageHookNotice(path, REFERENCE_TRANSACTION);
  assert.ok(result.stdout.includes(said), result.stdout);
});

// R17; unit 0212, R7
test('refresh leaves the pre-commit hook of an earlier kit in a sandbox-only project', (testContext) => {
  const { base, run, read, write } = repositoryProject(testContext);
  const settings = {
    defaultBranch: 'master',
    harnesses: ['claude'],
    sandbox: true,
    process: false,
    orchestrator: false,
  };
  write('agentrite.json', kitSettingsText(settings));
  write(PRE_COMMIT, EARLIER_HOOK);

  const result = run('refresh');

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /pre-commit/);
  assert.equal(exists(join(base, PRE_COMMIT)), true);
  assert.equal(read(PRE_COMMIT), EARLIER_HOOK);
});

// R10, R21
test('refresh takes a symbolic link at the path of the hook for the project own, with the notice', (testContext) => {
  const { base, refresh, write } = repositoryProject(testContext);
  write('hooks/ours', HOOK_TEMPLATE);
  mkdirSync(join(base, '.git/hooks'), { recursive: true });
  symlinkSync(join(base, 'hooks/ours'), join(base, HOOK));

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.ok(lstatSync(join(base, HOOK)).isSymbolicLink());
  assert.doesNotMatch(linesOf(result).join('\n'), /commit-msg/);
  assert.ok(noticesOf(result).includes(foreignHookNotice(HOOK, COMMIT_MSG)), result.stdout);
});

// R10, R21
test('refresh writes the hook where core.hooksPath points', (testContext) => {
  const { base, refresh, read } = repositoryProject(testContext);
  git(base, 'config', 'core.hooksPath', 'tools/hooks');

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read('tools/hooks/commit-msg'), HOOK_TEMPLATE);
  assert.match(result.stdout, /^wrote tools\/hooks\/commit-msg$/m);
});

// R11, R21
test('refresh outside a git repository writes no hook and notices why, last', (testContext) => {
  const { base, refresh } = project(testContext);
  rmSync(join(base, 'AGENTS.md'));

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.git')), false);
  assert.doesNotMatch(linesOf(result).join('\n'), /commit-msg/);
  const notices = noticesOf(result);
  assert.ok(notices.endsWith(`${NO_REPOSITORY}\n`), notices);
  assert.ok(notices.indexOf('AGENTS.md') < notices.indexOf(NO_REPOSITORY), notices);
});

// R10, R11, R21
test('the hook changes not the status of a refresh that leaves a file which is not a regular one', (testContext) => {
  for (const repository of [true, false]) {
    const { base, refresh, write } = repository ? repositoryProject(testContext) : project(testContext);
    mkdirSync(join(base, LIST), { recursive: true });
    if (repository) write(HOOK, '#!/bin/sh\n');

    const result = refresh(['claude']);

    assert.equal(result.status, 1, `${repository}`);
    assert.match(result.stderr, /left \.agentrite\/instructions\.md, which is not a regular file/);
  }
});

// Unit 0095: refresh in a sandbox-only project writes the shim of the mode, and nothing of the process.

// The agentrite.json of a sandbox-only project with both harnesses.
const SANDBOX_ONLY_SETTINGS = kitSettingsText({
  defaultBranch: 'master',
  harnesses: ['claude', 'opencode'],
  process: false,
  sandbox: true,
  orchestrator: false,
});

// Every path under `base`, node_modules apart, with what a file holds.
function snapshot(base, directory = '') {
  return readdirSync(join(base, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (path === 'node_modules') return [];
    if (entry.isDirectory()) return [[path, null], ...snapshot(base, path)];
    return [[path, entry.isFile() ? readFileSync(join(base, path), 'utf-8') : null]];
  });
}

// R11, R12
test('refresh in a sandbox-only project writes the sandbox-only shim alone, and prints no notice', (testContext) => {
  const { base, run, read, write } = repositoryProject(testContext);
  write('agentrite.json', SANDBOX_ONLY_SETTINGS);
  rmSync(join(base, 'AGENTS.md'));

  const result = run('refresh');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, 'wrote sandbox.sh\n');
  assert.ok(read('sandbox.sh').split('\n').includes(SANDBOX_ONLY_EXEC), read('sandbox.sh'));
  assert.notEqual(statSync(join(base, 'sandbox.sh')).mode & 0o100, 0);
  assert.equal(exists(join(base, HOOK)), false);
  assert.equal(exists(join(base, LIST)), false);
  assert.equal(exists(join(base, '.reviews')), false);
  assert.equal(exists(join(base, '.claude')), false);
  assert.equal(exists(join(base, '.opencode')), false);

  const again = run('refresh');

  assert.equal(again.status, 0, again.stderr);
  assert.equal(again.stdout, 'up to date sandbox.sh\n');
});

// R3, R11
test(
  'refresh in a sandbox-only project leaves the files of the process as they are, and reads no role file',
  (testContext) => {
    const { base, run, write } = repositoryProject(testContext);
    write('agentrite.json', SANDBOX_ONLY_SETTINGS);
    for (const file of WRAPPERS) write(file.path, 'an old wrapper\n');
    write('.claude/agents/gone.md', rendered('claude', 'planner'));
    write(LIST, '# An old list\n');
    write(REVIEWS_IGNORE, 'ours\n');
    write(HOOK, `#!/bin/sh\n# ${HOOK_MARK}\necho old\n`);
    // Role files that hold no description, which readRoles refuses, so that a role that is read shows.
    for (const name of ['specifier', 'planner', 'implementer', 'reviewer']) {
      write(`node_modules/agentrite/roles/${name}.md`, '# no front matter\n');
    }
    const before = snapshot(base).filter(([path]) => path !== 'sandbox.sh');

    const result = run('refresh');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'wrote sandbox.sh\n');
    assert.deepEqual(
      snapshot(base).filter(([path]) => path !== 'sandbox.sh'),
      before,
    );
  },
);

// R25
test('switching process to false and back rewrites the shim each way, init writing what is missing', (testContext) => {
  const { base, run, read, write } = repositoryProject(testContext);
  write('agentrite.json', kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true }));
  assert.equal(run('refresh').status, 0);
  assert.equal(read('sandbox.sh'), SHIM);

  const sandboxOnly = { defaultBranch: 'master', harnesses: ['claude'], process: false, sandbox: true };
  write('agentrite.json', kitSettingsText(sandboxOnly));
  const toSandboxOnly = run('refresh');

  assert.equal(toSandboxOnly.status, 0, toSandboxOnly.stderr);
  assert.equal(toSandboxOnly.stdout, 'refreshed sandbox.sh\n');
  assert.ok(read('sandbox.sh').split('\n').includes(SANDBOX_ONLY_EXEC));

  rmSync(join(base, '.claude'), { recursive: true });
  rmSync(join(base, LIST));
  rmSync(join(base, HOOK));
  write('package.json', '{\n  "name": "my-app"\n}\n');
  write('sandbox/compose.project.yml', 'name: my-app-sandbox\n');
  write('.dockerignore', `node_modules\n!node_modules/agentrite/container/**\n`);
  write('agentrite.json', kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true }));
  const init = run('init');

  assert.equal(init.status, 0, init.stderr);
  for (const file of plannedFiles(['claude'], KIT_ROLES)) assert.equal(read(file.path), file.content, file.path);
  assert.equal(read(LIST), instructionsList(KIT_SETTINGS));
  assert.equal(read(HOOK), HOOK_TEMPLATE);
  assert.match(init.stdout, /^skipped sandbox\.sh, which exists$/m);

  const toProcess = run('refresh');

  assert.equal(toProcess.status, 0, toProcess.stderr);
  assert.match(toProcess.stdout, /^refreshed sandbox\.sh$/m);
  assert.equal(read('sandbox.sh'), SHIM);
});

// Unit 0100, R4, R5: the wrappers and the instruction file of Codex

const CODEX_INSTRUCTIONS =
  'developer_instructions = "Read node_modules/agentrite/process.md and node_modules/agentrite/standards.md."\n';

test('refresh keeps a model key of a Codex wrapper, and leaves it up to date the next time', (testContext) => {
  const { refresh, read, write } = project(testContext);
  write('.codex/config.toml', CODEX_INSTRUCTIONS);
  assert.equal(refresh(['codex']).status, 0);
  const path = '.codex/agents/reviewer.toml';
  const pinned = read(path).replace('\ndeveloper_instructions', '\nmodel = "gpt-6.1-sol"\ndeveloper_instructions');
  write(path, pinned.replace('Reviews', 'Reviewed'));

  const result = refresh(['codex']);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, line('refreshed', path));
  assert.equal(read(path), pinned);
  assert.match(refresh(['codex']).stdout, line('up to date', path));
});

test('refresh removes a Codex wrapper the kit wrote for a role gone, and leaves one of its own', (context) => {
  const { refresh, read, write, base } = project(context);
  write('.codex/config.toml', CODEX_INSTRUCTIONS);
  assert.equal(refresh(['codex']).status, 0);
  write('.codex/agents/auditor.toml', read('.codex/agents/reviewer.toml').replace('"reviewer"', '"auditor"'));
  write('.codex/agents/ours.toml', 'name = "ours"\ndescription = "Ours."\ndeveloper_instructions = "Do it."\n');
  write('.codex/agents/notes.md', read('.codex/agents/reviewer.toml'));

  const result = refresh(['codex']);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^removed \.codex\/agents\/auditor\.toml$/m);
  assert.equal(exists(join(base, '.codex/agents/auditor.toml')), false);
  assert.ok(exists(join(base, '.codex/agents/ours.toml')));
  assert.ok(exists(join(base, '.codex/agents/notes.md')));
});

test('refresh gives the notice of a .codex/config.toml that lacks a path, and none for one naming both', (context) => {
  const { refresh, write } = project(context);
  write('.codex/config.toml', 'developer_instructions = "Read node_modules/agentrite/process.md."\n');

  const lacking = refresh(['codex']);

  assert.equal(lacking.status, 0, lacking.stderr);
  const standards = 'node_modules/agentrite/standards.md';
  assert.ok(noticesOf(lacking).includes(codexRefreshNotice(`it does not name ${standards}`, [standards])));
  write('.codex/config.toml', CODEX_INSTRUCTIONS);
  assert.doesNotMatch(noticesOf(refresh(['codex'])), /codex/);
});

test('refresh of a project of claude and opencode touches nothing of Codex', (testContext) => {
  const { base, refresh } = project(testContext);

  const result = refresh(['claude', 'opencode']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.codex')), false);
  assert.doesNotMatch(result.stdout, /codex/);
  assert.deepEqual(
    linesOf(result).filter((printed) => printed.startsWith('wrote ')),
    [...WRAPPERS, { path: LIST }, { path: REVIEWS_IGNORE }, { path: 'sandbox.sh' }].map((file) => `wrote ${file.path}`),
  );
});

// Unit 0129: the wrappers and the instruction file of Junie

const JUNIE_INSTRUCTIONS =
  '# Instructions\n\nRead node_modules/agentrite/process.md and node_modules/agentrite/standards.md.\n';

test('refresh keeps a model line of a Junie wrapper, and leaves it up to date the next time', (testContext) => {
  const { refresh, read, write } = project(testContext);
  write('.junie/AGENTS.md', JUNIE_INSTRUCTIONS);
  assert.equal(refresh(['junie']).status, 0);
  const path = '.junie/agents/reviewer.md';
  const pinned = read(path).replace('\n---\n\n', '\nmodel: some/model\n---\n\n');
  write(path, pinned.replace('Reviews', 'Reviewed'));

  const result = refresh(['junie']);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, line('refreshed', path));
  assert.equal(read(path), pinned);
  assert.match(refresh(['junie']).stdout, line('up to date', path));
});

test('refresh removes a Junie wrapper the kit wrote for a role gone, and leaves one of its own', (context) => {
  const { refresh, read, write, base } = project(context);
  write('.junie/AGENTS.md', JUNIE_INSTRUCTIONS);
  assert.equal(refresh(['junie']).status, 0);
  write('.junie/agents/auditor.md', read('.junie/agents/reviewer.md').replace('name: reviewer', 'name: auditor'));
  write('.junie/agents/ours.md', '---\nname: ours\ndescription: Ours.\n---\n\nDo it.\n');

  const result = refresh(['junie']);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^removed \.junie\/agents\/auditor\.md$/m);
  assert.equal(exists(join(base, '.junie/agents/auditor.md')), false);
  assert.ok(exists(join(base, '.junie/agents/ours.md')));
});

test('refresh writes no missing .junie/AGENTS.md and gives its notice', (context) => {
  const { refresh, base } = project(context);

  const result = refresh(['junie']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.junie/AGENTS.md')), false);
  const lacks = ['node_modules/agentrite/process.md', 'node_modules/agentrite/standards.md'];
  assert.ok(noticesOf(result).includes(junieRefreshNotice('it is missing', lacks)));
});

test('refresh of a project of claude and opencode touches nothing of Junie', (testContext) => {
  const { base, refresh } = project(testContext);

  const result = refresh(['claude', 'opencode']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.junie')), false);
  assert.doesNotMatch(result.stdout, /junie/i);
});

// Unit 0130: the wrappers and the instruction file of Antigravity CLI

const AGY_INSTRUCTIONS =
  '# Instructions\n\n@[process.md](../node_modules/agentrite/process.md)\n' +
  '@[standards.md](../node_modules/agentrite/standards.md)\n';

test('refresh keeps a model line of an agy wrapper, and leaves it up to date the next time', (testContext) => {
  const { refresh, read, write } = project(testContext);
  write('.agents/AGENTS.md', AGY_INSTRUCTIONS);
  assert.equal(refresh(['agy']).status, 0);
  const path = '.agents/agents/reviewer.md';
  const pinned = read(path).replace('\n---\n\n', '\nmodel: some-model\n---\n\n');
  write(path, pinned.replace('Reviews', 'Reviewed'));

  const result = refresh(['agy']);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, line('refreshed', path));
  assert.equal(read(path), pinned);
  assert.match(refresh(['agy']).stdout, line('up to date', path));
});

test('refresh removes an agy wrapper the kit wrote for a role gone, and leaves one of its own', (context) => {
  const { refresh, read, write, base } = project(context);
  write('.agents/AGENTS.md', AGY_INSTRUCTIONS);
  assert.equal(refresh(['agy']).status, 0);
  write('.agents/agents/auditor.md', read('.agents/agents/reviewer.md').replace('name: reviewer', 'name: auditor'));
  write('.agents/agents/ours.md', '---\nname: ours\ndescription: Ours.\n---\n\nDo it.\n');

  const result = refresh(['agy']);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^removed \.agents\/agents\/auditor\.md$/m);
  assert.equal(exists(join(base, '.agents/agents/auditor.md')), false);
  assert.ok(exists(join(base, '.agents/agents/ours.md')));
});

test('refresh writes no missing .agents/AGENTS.md and gives its notice', (context) => {
  const { refresh, base } = project(context);

  const result = refresh(['agy']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.agents/AGENTS.md')), false);
  const lacks = ['node_modules/agentrite/process.md', 'node_modules/agentrite/standards.md'];
  assert.ok(noticesOf(result).includes(agyRefreshNotice('it is missing', lacks)));
});

test('refresh of a project of the four other harnesses touches nothing of Antigravity CLI', (testContext) => {
  const { base, refresh } = project(testContext);

  const result = refresh(['claude', 'opencode']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.agents')), false);
});

// R23
test('an agentrite.json without wrapWidth is refused by refresh, with the line to add, and writes nothing', (
  testContext,
) => {
  const { write, read, run } = project(testContext);
  const text = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true }).replace(
    /,\n {2}"wrapWidth": 120/,
    '',
  );
  assert.ok(!text.includes('wrapWidth'));
  write('agentrite.json', text);

  const result = run('refresh');

  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^agentrite: agentrite\.json: wrapWidth is missing\. /);
  assert.match(result.stderr, /Add the line "wrapWidth": 120\n$/);
  assert.equal(read('agentrite.json'), text);
});

// Unit 0160, R2, R3, R16: the wrappers of Copilot CLI, and the notices of the CLAUDE.md it reads with Claude Code.

test('refresh keeps a model line of a copilot wrapper, and removes the one of a role that is gone', (context) => {
  const { refresh, read, write, base } = project(context);
  write('CLAUDE.md', CLAUDE_LOADS);
  assert.equal(refresh(['copilot']).status, 0);
  const path = '.github/agents/reviewer.agent.md';
  const pinned = read(path).replace('\n---\n\n', '\nmodel: some-model\n---\n\n');
  write(path, pinned.replace('Reviews', 'Reviewed'));
  write('.github/agents/auditor.agent.md', read(path).replace('name: reviewer', 'name: auditor'));
  write('.github/agents/ours.agent.md', '---\nname: ours\ndescription: Ours.\n---\n\nDo it.\n');

  const result = refresh(['copilot']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(path), pinned);
  assert.match(result.stdout, /^removed \.github\/agents\/auditor\.agent\.md$/m);
  assert.equal(exists(join(base, '.github/agents/auditor.agent.md')), false);
  assert.ok(exists(join(base, '.github/agents/ours.agent.md')));
});

for (const [harnesses, readers] of [
  [['copilot'], ['Copilot CLI']],
  [['claude', 'copilot'], ['Claude Code', 'Copilot CLI']],
]) {
  test(`refresh of ${harnesses.join(' and ')} gives each notice of CLAUDE.md once`, (context) => {
    const { refresh, base } = project(context);

    const result = refresh(harnesses);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(exists(join(base, 'CLAUDE.md')), false);
    const notice = claudeRefreshNotice(true, LINES, readers);
    assert.equal(result.stdout.split(notice).length, 2, result.stdout);
  });

  test(`refresh of ${harnesses.join(' and ')} names the lines a CLAUDE.md lacks, once`, (context) => {
    const { refresh, write } = project(context);
    write('CLAUDE.md', '# Ours\n\n@AGENTS.md\n');

    const result = refresh(harnesses);

    assert.equal(result.status, 0, result.stderr);
    const notice = claudeRefreshNotice(false, [IMPORT, STANDARDS_IMPORT], readers);
    assert.equal(result.stdout.split(notice).length, 2, result.stdout);
  });

  test(`refresh of ${harnesses.join(' and ')} names the kit's standards a CLAUDE.md imports, once`, (context) => {
    const { run, write } = project(context);
    write('CLAUDE.md', `${CLAUDE_LOADS}@${HOUSE}\n`);
    write(HOUSE, '# Our standards\n');
    const text = kitSettingsText({ defaultBranch: 'master', harnesses, sandbox: true });
    write('agentrite.json', JSON.stringify({ ...JSON.parse(text), standards: HOUSE }));

    const result = run('refresh');

    assert.equal(result.status, 0, result.stderr);
    const notice = claudeKitStandardsNotice([HOUSE], readers);
    assert.equal(result.stdout.split(notice).length, 2, result.stdout);
  });
}

test('refresh of the five other harnesses writes nothing in .github', (context) => {
  const { base, refresh } = project(context);

  const result = refresh(['claude', 'opencode', 'codex', 'junie', 'agy']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(exists(join(base, '.github')), false);
});

// Unit 0166, R5, R6: refresh judges the extensions before it writes anything.

function namingEpics(processToo) {
  return kitSettingsText({
    defaultBranch: 'master',
    harnesses: ['claude'],
    sandbox: true,
    process: processToo,
    orchestrator: false,
    extensions: { epics: {} },
  });
}

for (const processToo of [true, false]) {
  const kind = processToo ? 'a project with the process' : 'a sandbox-only project';

  test(`refresh refuses an extension at fault in ${kind}, and leaves every file as it was`, (testContext) => {
    const { base, run, write } = repositoryProject(testContext);
    write('agentrite.json', namingEpics(processToo));
    write('sandbox.sh', 'an old shim\n');
    const before = snapshot(base);

    const result = run('refresh');

    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /^agentrite: epics\b.*not installed.*npm install --save-dev epics/);
    assert.deepEqual(snapshot(base), before);
    assert.equal(exists(join(base, HOOK)), false);
  });

  test(`refresh prints and writes in ${kind} with a sound extension what it does without one`, (testContext) => {
    const results = [namingEpics(processToo), namingEpics(processToo).replace('{"epics":{}}', '{}')].map((text) => {
      const { base, run, write } = repositoryProject(testContext);
      writeExtension(base, 'epics', { commands: { epic: '' } });
      write('agentrite.json', text);
      const { status, stdout, stderr } = run('refresh');
      // What git keeps, and the settings file, which is what differs between the two.
      const files = snapshot(base).filter(
        ([path]) => path !== '.git' && !path.startsWith('.git/') && path !== 'agentrite.json',
      );
      return { status, stdout, stderr, files };
    });

    assert.equal(results[0].status, 0, results[0].stderr);
    assert.deepEqual(results[0], results[1]);
  });
}

// Unit 0186: the reference-transaction hook.

const TRANSACTION_HOOK = '.git/hooks/reference-transaction';

// R3
test('refresh writes the reference-transaction hook, refreshes a marked one and finds it up to date', (testContext) => {
  const { base, refresh, read, write } = repositoryProject(testContext);

  const written = refresh(['claude']);

  assert.equal(written.status, 0, written.stderr);
  assert.match(written.stdout, /^wrote \.git\/hooks\/reference-transaction$/m);
  assert.equal(read(TRANSACTION_HOOK), REFERENCE_HOOK);
  assert.ok(executable(join(base, TRANSACTION_HOOK)));
  assert.match(refresh(['claude']).stdout, /^up to date \.git\/hooks\/reference-transaction$/m);

  write(TRANSACTION_HOOK, `#!/bin/sh\n${REFERENCE_TRANSACTION.mark}\nexit 0\n`);
  assert.match(refresh(['claude']).stdout, /^refreshed \.git\/hooks\/reference-transaction$/m);
  assert.equal(read(TRANSACTION_HOOK), REFERENCE_HOOK);
});

// R3
test('refresh leaves a reference-transaction hook of the project as it is, with the notice', (testContext) => {
  const { refresh, read, write } = repositoryProject(testContext);
  const own = '#!/bin/sh\nexit 0\n';
  write(TRANSACTION_HOOK, own);

  const result = refresh(['claude']);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(read(TRANSACTION_HOOK), own);
  assert.ok(noticesOf(result).includes(foreignHookNotice(TRANSACTION_HOOK, REFERENCE_TRANSACTION)), result.stdout);
});

// R11
for (const [version, noticed] of [['2.27.0', true], ['2.28.0', false]]) {
  test(`refresh with a git of ${version} ${noticed ? 'gives' : 'gives no'} notice of the hook`, (testContext) => {
    const { base, write } = repositoryProject(testContext);
    write('agentrite.json', kitSettingsText({ defaultBranch: 'master', harnesses: ['claude'], sandbox: true }));
    const env = withoutGitEnvironmentConfiguration(gitOfVersion(testContext, version));
    const run = () => spawnSync(process.execPath, [script, 'refresh'], { cwd: base, encoding: 'utf-8', env });

    // The first run writes the hooks, and the second keeps them.
    for (const result of [run(), run()]) {
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout.includes(oldGitNotice('git version 2.27.0')), noticed, result.stdout);
    }
  });
}

// Unit 0200, R2, R4, R7: the standards as a string or a list.

test('refresh leaves a standards written as a string as it is, and prints no notice for it', (context) => {
  const made = project(context);
  const text = kitSettingsText({ defaultBranch: 'master', harnesses: ['claude', 'opencode'], sandbox: true });
  const written = JSON.stringify({ ...JSON.parse(text), standards: STANDARDS });
  made.write('agentrite.json', written);
  made.write('CLAUDE.md', CLAUDE_LOADS);
  made.write('opencode.json', OPENCODE_LOADS);

  const result = made.run('refresh');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(made.read('agentrite.json'), written);
  assert.doesNotMatch(result.stdout, /standards\.md|`standards`|standards is/);
});

test('refresh writes the list with an item for each of two standards files', (context) => {
  const made = project(context);
  const standards = [HOUSE, 'rules/second.md'];

  const result = refreshOwn(made, { standards });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(made.read(LIST), instructionsList({ ...KIT_SETTINGS, standards }));
  assert.equal(made.read(LIST).split('* Standards: ').length, 3);
});

test('refresh says nothing of the file of a harness the project does not use', (context) => {
  const made = project(context);
  made.write('CLAUDE.md', `${CLAUDE_LOADS}@${HOUSE}\n@rules/second.md\n`);
  made.write('.junie/AGENTS.md', 'ours\n');

  const result = refreshOwn(made, { standards: [HOUSE, 'rules/second.md'] });

  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout, /\.junie|\.codex|\.agents/);
});

// 0216 R3: a grant that does not hold.
test('refresh refuses a grant that does not hold, writes nothing and exits 1', (testContext) => {
  const made = staleProject(testContext);
  const path = join(made.base, 'agentrite.json');
  const settings = readFileSync(path, 'utf-8').replace(
    '"extensions": {}',
    '"extensions": {"epics":{"delegations":{"approve":"specifier"}}}',
  );
  writeFileSync(path, settings);
  writeExtension(made.base, 'epics');
  const before = snapshot(made.base);

  const result = made.run();

  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /^agentrite: epics, an extension of the project, .*approve.*specifier/);
  assert.deepEqual(snapshot(made.base), before);
});
