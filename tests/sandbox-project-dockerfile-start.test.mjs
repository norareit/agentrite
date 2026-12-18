// Unit 0059: the refusal of a project's sandbox/Dockerfile that changes how a container starts. The tests build real
// images, so they need Docker.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { writeUnitRunSettings } from './wrapper-fixture.mjs';
import { skip, adding, setUp, assertStarted } from './project-dockerfile-project.mjs';

// What the kit's stand-in holds of how a container starts, as the refusal writes it.
const kitStart = {
  entrypoint: '["/usr/local/bin/entrypoint.sh"]',
  command: '["bash"]',
  user: 'none',
  'working directory': '/work',
};

for (const { instruction, line, differs } of [
  {
    instruction: 'ENTRYPOINT',
    line: 'ENTRYPOINT ["/bin/sh"]',
    // A file that sets the entrypoint empties the command it inherits.
    differs: { entrypoint: '["/bin/sh"]', command: 'none' },
  },
  { instruction: 'CMD', line: 'CMD ["sh"]', differs: { command: '["sh"]' } },
  { instruction: 'USER', line: 'USER nobody', differs: { user: 'nobody' } },
  { instruction: 'WORKDIR', line: 'WORKDIR /elsewhere', differs: { 'working directory': '/elsewhere' } },
]) {
  test(
    `an image whose project's file sets ${instruction} is refused at every start until the file drops it`,
    { skip },
    (testContext) => {
      const project = setUp(testContext);
      const { image } = project;
      project.writeProjectFile(adding(`${line}\n`));
      const assertRefused = (result) => {
        assert.equal(result.status, 1, result.stderr);
        assert.deepEqual(project.runs(), []);
        for (const [what, value] of Object.entries(differs)) {
          assert.ok(
            result.stderr.includes(
              `sandbox.sh: the image ${image} has the ${what} ${value}, and the kit's image ${image}-base has ` +
                `${kitStart[what]}.\n`,
            ),
            result.stderr,
          );
        }
        const named = (result.stderr.match(/^sandbox\.sh: the image /gm) ?? []).length;
        assert.equal(named, Object.keys(differs).length, result.stderr);
        assert.match(result.stderr, /installs the firewall and drops to the agent/);
        assert.match(result.stderr, new RegExp(`[Rr]emove from sandbox/Dockerfile .*${instruction}`));
      };
      const first = project.start('--in-place', 'echo', 'hi');
      assertRefused(first);
      assert.equal(project.projectBuilds().length, 1);
      const second = project.start('--in-place', 'echo', 'hi');
      assertRefused(second);
      assert.deepEqual(project.kitBuilds(), []);
      assert.deepEqual(project.projectBuilds(), []);

      project.writeProjectFile(adding());
      assertStarted(project, project.start('--in-place', 'echo', 'hi'), { kit: false, project: true });
    },
  );
}

test(
  "a unit run of an image whose project's file sets ENTRYPOINT is refused before its clone is made",
  { skip },
  (testContext) => {
    const project = setUp(testContext);
    const { root, home } = project;
    writeFileSync(join(root, '.gitignore'), 'node_modules/\n');
    const git = (...args) =>
      execFileSync('git', ['-c', 'user.name=Tester', '-c', 'user.email=tester@example.com', ...args], { cwd: root });
    git('init', '--quiet', '--initial-branch', 'master');
    git('add', '.');
    git('commit', '--quiet', '--message', 'the project');
    git('branch', 'task-0001-doc');
    writeUnitRunSettings(root);
    project.writeProjectFile(adding('ENTRYPOINT ["/bin/sh"]\n'));
    const result = project.start('task-0001-doc', 'echo', 'hi');
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /installs the firewall and drops to the agent/);
    assert.deepEqual(project.runs(), []);
    assert.ok(!existsSync(join(home, '.local', 'state')), 'no clone was made');
  },
);
