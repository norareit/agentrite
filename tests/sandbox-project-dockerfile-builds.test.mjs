// Unit 0059: when a project's sandbox/Dockerfile is built on the kit's image, and the dev shim. The tests build real
// images, so they need Docker.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import { harnessRecord, hostVersions, writeCommand } from './wrapper-fixture.mjs';
import {
  skip,
  projectLabel,
  harnessesLabel,
  opening,
  adding,
  newVersionOf,
  docker,
  label,
  setUp,
  assertStarted,
  builtNothing,
  builtBoth,
} from './project-dockerfile-project.mjs';

const exists = (image) => spawnSync('docker', ['image', 'inspect', image], { stdio: 'ignore' }).status === 0;

// Whether the image holds a file at `path`, asked of a container that is created and never started.
function holds(image, path) {
  const container = docker('create', image);
  try {
    return spawnSync('docker', ['cp', `${container}:${path}`, '-'], { stdio: 'ignore' }).status === 0;
  } finally {
    docker('rm', container);
  }
}

const digest = (content) => `sha256:${createHash('sha256').update(content).digest('hex')}`;

test(
  "a project's file is built on the kit's image, kept under -base, and is not built again unchanged",
  { skip },
  (testContext) => {
    const project = setUp(testContext);
    const { root, image, projectFile } = project;
    project.writeProjectFile(adding());
    const first = project.start('--in-place', 'echo', 'hi');
    assertStarted(project, first, builtBoth);
    assert.deepEqual(project.tags(), [` docker tag ${image} ${image}-base`]);
    assert.doesNotMatch(first.stderr, /InvalidDefaultArgInFrom/);
    assert.deepEqual(project.projectBuilds(), [
      ` docker build --build-arg AGENTRITE_IMAGE=${image}-base ` +
        '--build-arg BUILDKIT_DOCKERFILE_CHECK=skip=InvalidDefaultArgInFrom ' +
        `--label ${projectLabel}=${digest(readFileSync(projectFile))} --file ${projectFile} --tag ${image} ${root}`,
    ]);
    assert.ok(holds(image, '/added'), "the image holds the project's file");
    assert.ok(holds(image, '/kit-marker'), "the image holds the kit's");
    assert.ok(holds(`${image}-base`, '/kit-marker'), "the kit's image is kept under -base");
    assert.ok(!holds(`${image}-base`, '/added'), "the kit's image holds nothing of the project's file");
    assert.equal(label(image, projectLabel), digest(readFileSync(projectFile)));

    assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtNothing);
  },
);

test(
  "without a project's file, a start builds the kit's image under the image's name and no -base",
  { skip },
  (testContext) => {
    const project = setUp(testContext);
    assertStarted(project, project.start('--in-place', 'echo', 'hi'), { kit: true, project: false });
    assert.deepEqual(project.tags(), []);
    assert.ok(holds(project.image, '/kit-marker'));
    assert.ok(!exists(`${project.image}-base`));
    assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtNothing);
  },
);

test("a project's file changed after a build is built again, and the kit's image is not", { skip }, (testContext) => {
  const project = setUp(testContext);
  project.writeProjectFile(adding());
  assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
  project.writeProjectFile(adding('COPY added /added-again\n'));
  const result = project.start('--in-place', 'echo', 'hi');
  assertStarted(project, result, { kit: false, project: true });
  assert.match(
    result.stderr,
    /sandbox\.sh: sandbox\/Dockerfile is not the file the image was built from\. Rebuilding\./,
  );
  assert.equal(label(project.image, projectLabel), digest(readFileSync(project.projectFile)));
  assert.ok(holds(project.image, '/added-again'));
});

test("a project's file added after a build without one is built, and then not again", { skip }, (testContext) => {
  const project = setUp(testContext);
  assertStarted(project, project.start('--in-place', 'echo', 'hi'), { kit: true, project: false });
  project.writeProjectFile(adding());
  const result = project.start('--in-place', 'echo', 'hi');
  assertStarted(project, result, builtBoth);
  assert.match(result.stderr, /sandbox\/Dockerfile is not the file the image was built from\. Rebuilding\./);
  assert.ok(holds(project.image, '/added'));
  assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtNothing);
});

test(
  "a project's file removed after a build leaves the kit's image, built anew, and then not again",
  { skip },
  (testContext) => {
    const project = setUp(testContext);
    project.writeProjectFile(adding());
    assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
    rmSync(project.projectFile);
    const result = project.start('--in-place', 'echo', 'hi');
    assertStarted(project, result, { kit: true, project: false });
    assert.match(
      result.stderr,
      /sandbox\.sh: the image was built from a sandbox\/Dockerfile that is no longer there\. Rebuilding\./,
    );
    const labels = JSON.parse(docker('image', 'inspect', '--format', '{{json .Config.Labels}}', project.image));
    assert.ok(!(projectLabel in labels), "the image holds no label of a project's file");
    assert.ok(!holds(project.image, '/added'));
    assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtNothing);
  },
);

test("--rebuild builds the kit's image and the project's file on it", { skip }, (testContext) => {
  const project = setUp(testContext);
  project.writeProjectFile(adding());
  assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
  assertStarted(project, project.start('--rebuild', '--in-place', 'echo', 'hi'), builtBoth);
});

test(
  "a kit's image built anew for another harness version has the project's file built on it",
  { skip },
  (testContext) => {
    const [harness] = HARNESSES;
    const { name, title, start } = harness;
    const newVersion = newVersionOf(harness);
    const project = setUp(testContext);
    project.writeProjectFile(adding());
    assertStarted(project, project.start('--in-place', 'echo', 'hi'), builtBoth);
    writeCommand(project.bin, start.command, `echo '${newVersion}'`);
    const result = project.start('--in-place', 'echo', 'hi');
    assertStarted(project, result, builtBoth);
    assert.match(result.stderr, new RegExp(`the image holds ${title} ${hostVersions[name]} and ${newVersion}`));
    assert.equal(label(project.image, harnessesLabel), harnessRecord({ ...hostVersions, [name]: newVersion }));
    assert.ok(holds(project.image, '/added'));
  },
);

test(
  "a project's file that fails to build ends the start with Docker's output, and runs nothing",
  { skip },
  (testContext) => {
    const project = setUp(testContext);
    project.writeProjectFile(`${opening}COPY not-there /not-there\n`);
    const result = project.start('--in-place', 'echo', 'hi');
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /not-there/);
    assert.equal(project.projectBuilds().length, 1);
    assert.deepEqual(project.runs(), []);
  },
);

test("a kit's build that fails ends the start before the project's file is built", { skip }, (testContext) => {
  const project = setUp(testContext);
  project.writeProjectFile(adding());
  writeFileSync(project.buildFails, '');
  const result = project.start('--in-place', 'echo', 'hi');
  assert.equal(result.status, 17);
  assert.match(result.stderr, /failed to solve: no network/);
  assert.deepEqual(project.projectBuilds(), []);
  assert.deepEqual(project.tags(), []);
  assert.deepEqual(project.runs(), []);
});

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
