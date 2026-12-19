// What the end-to-end tests of a group of the orchestrator share: the definition of two reviewers and the
// review-merger, and a repository with it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { APPROVED, DONE, UNIT, claudePrinted, opencodePrinted, project, responseOf } from './orchestrate-project.mjs';

export const GROUP_DEFINITION = {
  steps: [
    {
      parallel: {
        steps: [
          { role: 'reviewer', harness: 'claude', model: 'opus', prompt: 'Review it, slot=a.' },
          { role: 'reviewer', harness: 'opencode', model: 'gpt', prompt: 'Review it, slot=b.' },
        ],
      },
    },
    { role: 'review-merger', harness: 'claude', model: 'opus', prompt: 'Merge them, slot=m.' },
  ],
};

// A project with the group's definition, each step of which the fake tells by its slot.
export function groupProject(testContext) {
  const control = project(testContext);
  const settings = JSON.parse(control.read('agentrite.json'));
  settings.roles['review-merger'] ??= 'node_modules/agentrite/roles/review-merger.md';
  control.write('agentrite.json', JSON.stringify(settings, null, 2));
  assert.equal(control.agentrite('refresh').status, 0);
  control.write('definitions/group.json', JSON.stringify(GROUP_DEFINITION));
  return control;
}

// The group's project as a repository of one commit, with every step of the group answered as done.
export function groupRepository(testContext) {
  const control = groupProject(testContext);
  const git = (...args) => {
    // The project holds no checker for the hooks that `refresh` installs, and no hook matters to these tests.
    const result = spawnSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], {
      cwd: control.base,
      encoding: 'utf-8',
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  control.write('.gitignore', '/fakes/\n/bin/\n/node_modules/\n/.orchestrator/\n/.reviews/\n');
  control.write(`changes/${UNIT}/record.md`, `${APPROVED}\n## Log\n`);
  control.write('tracked.txt', 'one\n');
  git('init', '--quiet');
  git('config', 'user.name', 'Tester');
  git('config', 'user.email', 'tester@example.com');
  git('add', '-A');
  git('commit', '--quiet', '--no-verify', '-m', 'Begin');
  for (const slot of ['a', 'b', 'm']) {
    control.answer(slot, slot === 'b' ? opencodePrinted(responseOf(DONE)) : claudePrinted(responseOf(DONE)));
  }
  return { ...control, git };
}
