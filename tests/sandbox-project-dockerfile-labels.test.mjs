// Unit 0059: the labels a project's sandbox/Dockerfile sets, and a harness of the latest release. The tests build real
// images, so they need Docker.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import { harnessRecord, hostVersions, STANDARD, versionPrinted, writeCommand } from './wrapper-fixture.mjs';
import {
  skip,
  projectLabel,
  harnessesLabel,
  adding,
  newVersionOf,
  label,
  setUp,
  assertStarted,
  builtNothing,
  builtBoth,
} from './project-dockerfile-project.mjs';

for (const [name, labelled] of [
  [harnessesLabel, 'the harnesses'],
  [projectLabel, "a project's file"],
]) {
  test(
    `a project's file that sets the label of ${labelled} does not have the next start build`,
    { skip },
    (testContext) => {
      const project = setUp(testContext);
      const value = name === projectLabel ? `sha256:${'0'.repeat(64)}` : `"${HARNESSES[0].name}@1.0.0"`;
      project.writeProjectFile(adding(`LABEL ${name}=${value}\n`));
      assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
      assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtNothing);
    },
  );
}

// A harness of the latest release does not follow the host's version, which its own tests show.
for (const harness of STANDARD) {
  const { name, title, start } = harness;
  test(
    `a label of the harnesses in a project's file that names the host's new ${name} does not stop a build`,
    { skip },
    (testContext) => {
      const newVersion = newVersionOf(harness);
      const project = setUp(testContext);
      const record = harnessRecord({ ...hostVersions, [name]: newVersion });
      project.writeProjectFile(adding(`LABEL ${harnessesLabel}="${record}"\n`));
      assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
      writeCommand(project.bin, start.command, `echo '${versionPrinted(harness, newVersion)}'`);
      const result = project.start('--in-place', 'echo', 'hi');
      assertStarted(project, result, builtBoth);
      const rebuilding = new RegExp(`the image holds ${title} \\S+ and ${newVersion.replaceAll('.', '\\.')} is wanted`);
      assert.match(result.stderr, rebuilding);
      assert.equal(label(`${project.image}-base`, harnessesLabel), record);
    },
  );
}

test('the dev shim builds both images at every start, and --connect builds nothing', { skip }, (testContext) => {
  const project = setUp(testContext, 'dev');
  project.writeProjectFile(adding());
  assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
  assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
  const connect = project.start('--connect', 'task-0001-doc', 'echo', 'hi');
  assert.notEqual(connect.status, 0);
  assert.deepEqual(project.kitBuilds(), []);
  assert.deepEqual(project.projectBuilds(), []);
  assert.deepEqual(project.tags(), []);
});
