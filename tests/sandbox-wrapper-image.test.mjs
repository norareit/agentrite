// The kit's version, the harnesses of the image and the allowlist, and the build arguments.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, symlinkSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import {
  bellEnvironment,
  bellMounts,
  hostVersions,
  imageLabelsText,
  kitAllowlist,
  kitVersion,
  latestVersions,
  listAddress,
  manifestVersions,
  STANDARD,
  STANDARD_NAMES,
  logDirectoriesOf,
  shapedVersion,
  versionPrinted,
  writeCommand,
  writeAgyLogin,
  writeStartSettings,
} from './wrapper-fixture.mjs';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import {
  kitPath,
  othersOf,
  composeCalls,
  homeLogs,
  runCommand,
  setUp,
  runOnly,
  buildAndRun,
  recordsNoneLine,
  latestLine,
  notFoundLines,
  assertAsked,
  startForms,
} from './wrapper-project.mjs';

// Unit 0078: the kit's version. The image records the kit it was built from, and is built again for another.
const kitBuiltBefore = '96.0.0';
const kitDiffersLine = (held) =>
  `sandbox.sh: the image was built from the kit ${held} and ${kitVersion} is installed. Rebuilding.\n`;
const kitRecordsNoneLine = `sandbox.sh: the image records no kit version and ${kitVersion} is installed. Rebuilding.\n`;

// 0097 R18: the image, the allowlist and a run hold only the harnesses the project's agentrite.json names.
const joinedNames = (names) => names.join(', ').replace(/, ([^,]*)$/, ' and $1');
const harnessesLine = (held, named) =>
  `sandbox.sh: the image holds the harnesses ${joinedNames(held)}, and agentrite.json names ` +
  `${joinedNames(named)}. Rebuilding.\n`;

// The allowlist the wrapper composes for the harnesses `harnesses`: a comment with each host's reason, then the host.
const allowlistOf = (harnesses) =>
  harnesses.flatMap(({ sandbox }) => sandbox.hosts.flatMap(({ host, reason }) => [`# ${reason}`, host])).join('\n');

// R16, R24
test('the wrapper builds an image again that records another version of the kit, and says so first', (testContext) => {
  const { root, container, imageLabels, run, dockerCalls } = setUp(testContext, kitPath);
  writeFileSync(imageLabels, imageLabelsText({ ...hostVersions, kit: kitBuiltBefore }));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, kitDiffersLine(kitBuiltBefore));
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
});

// R16, R24
test('the wrapper builds an image again that records no version of the kit, and says so first', (testContext) => {
  const { root, container, imageLabels, run, dockerCalls } = setUp(testContext, kitPath);
  writeFileSync(imageLabels, imageLabelsText({ ...hostVersions, kit: '' }));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, kitRecordsNoneLine);
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
});

// R16, R24
test('the wrapper builds nothing for the kit when the image records the installed version', (testContext) => {
  const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
});

// R16, R24
test('the wrapper hands the build the installed kit version, and --rebuild builds without the line', (testContext) => {
  const { root, container, imageLabels, run, dockerCalls } = setUp(testContext, kitPath);
  writeFileSync(imageLabels, imageLabelsText({ ...hostVersions, kit: kitBuiltBefore }));
  const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  const [build] = dockerCalls();
  assert.ok(build.includes(` SANDBOX_AGENTRITE_VERSION=${kitVersion} `), build);
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
});

// R16, R24
for (const [what, content] of [
  ['is missing', null],
  ['holds no version', '{"name": "agentrite"}\n'],
  ['is not JSON', 'not json\n'],
  ['holds a version of another shape', '{"name": "agentrite", "version": "8.0"}\n'],
]) {
  test(`the wrapper refuses a kit whose package.json ${what}, before anything is built`, (testContext) => {
    const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
    const manifest = join(container, '..', 'package.json');
    if (content === null) rmSync(manifest);
    else writeFileSync(manifest, content);
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.ok(result.stderr.includes(manifest), result.stderr);
    assert.match(result.stderr, /Install the project's dependencies again/);
    assert.deepEqual(dockerCalls(), []);
  });
}

for (const harness of STANDARD) {
  const { name, sandbox } = harness;
  const versions = { [name]: hostVersions[name] };

  test(`a project of ${name} alone gets only its package, directories, hosts, environment, mounts and bell`, (
    testContext,
  ) => {
    const { base, root, container, bin, imageLabels, run, dockerCalls, npmCalls, harnessAllowlist } = setUp(
      testContext,
      kitPath,
    );
    writeStartSettings(root, { bell: true, harnesses: [name] });
    writeFileSync(imageLabels, imageLabelsText(versions));
    // The login of Antigravity CLI is part of the logs of a project that names it, and a start prints a note without.
    if (name === 'agy') writeAgyLogin(homeLogs(root));
    // Every other harness's command leaves a mark when it is asked anything.
    const asked = join(base, 'others-asked');
    for (const other of othersOf(harness)) writeCommand(bin, other.start.command, `echo asked >> "${asked}"`);

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const command = runCommand(root, root, bellMounts(container, [name]), homeLogs(root), '', bellEnvironment([name]), [
      name,
    ]);
    assert.deepEqual(dockerCalls(), composeCalls(root, container, versions, command));
    assert.equal(harnessAllowlist(), allowlistOf([harness]));
    assert.deepEqual(npmCalls(), []);
    assert.equal(existsSync(asked), false);
    // Antigravity CLI's login, and the mount point the wrapper makes of its hooks file for the bell, are in its log
    // directory beside the directories that every harness's holds.
    const files = name === 'agy'
      ? [
          '.gemini/antigravity-cli',
          '.gemini/antigravity-cli/antigravity-oauth-token',
          '.gemini/config',
          '.gemini/config/hooks.json',
        ]
      : name === 'copilot'
        ? ['.copilot/hooks', '.copilot/hooks/agentrite-bell.json']
        : [];
    assert.deepEqual(readdirSync(homeLogs(root), { recursive: true }).sort(), [
      ...new Set(logDirectoriesOf([name]).flatMap((directory) => directory.split('/').map((_, index, parts) =>
        parts.slice(0, index + 1).join('/')))),
      ...files,
    ].sort());
  });

  test(`a project of ${name} alone asks npm only of its package when a build is due`, (testContext) => {
    const { root, container, bin, run, dockerCalls, npmCalls, curlCalls } = setUp(
      testContext,
      kitPath,
      undefined,
      false,
    );
    writeStartSettings(root, { harnesses: [name] });
    rmSync(join(bin, harness.start.command));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, latestLine(harness.title, latestVersions[name], harness));
    const latest = { [name]: latestVersions[name] };
    assert.deepEqual(
      dockerCalls(),
      composeCalls(root, container, latest, 'build', runCommand(root, root, '', homeLogs(root), '', '', [name])),
    );
    assertAsked({ npmCalls, curlCalls }, harness);
  });

  if (STANDARD.length > 1) {
    test(`a project of ${name} alone is built when the image holds every harness, and says which`, (context) => {
      const { root, container, run, dockerCalls } = setUp(context, kitPath);
      writeStartSettings(root, { harnesses: [name] });
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stderr, harnessesLine(STANDARD_NAMES, [name]));
      const command = runCommand(root, root, '', homeLogs(root), '', '', [name]);
      assert.deepEqual(dockerCalls(), composeCalls(root, container, versions, 'build', command));
    });

    test(`a project of every harness is built when the image holds ${name} alone, and says which`, (context) => {
      const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath);
      writeFileSync(imageLabels, imageLabelsText(versions));
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 0, result.stderr);
      const others = othersOf(harness)
        .map((other) => recordsNoneLine(other.title, hostVersions[other.name], 'the host'))
        .join('');
      assert.equal(result.stderr, harnessesLine([name], STANDARD_NAMES) + others);
      assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
    });
  }

  test(`the version a project's file gives of ${name}, which the project does not name, is ignored`, (context) => {
    const other = othersOf(harness)[0];
    if (other === undefined) return;
    const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath, {
      [sandbox.versionArgument]: 'not a version',
    });
    writeStartSettings(root, { harnesses: [other.name] });
    const otherVersions = { [other.name]: hostVersions[other.name] };
    writeFileSync(imageLabels, imageLabelsText(otherVersions));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const command = runCommand(root, root, '', homeLogs(root), '', '', [other.name]);
    assert.deepEqual(dockerCalls(), composeCalls(root, container, otherVersions, command));
  });
}

test('a start reads harnesses again at each start, and builds when they changed', (testContext) => {
  const { root, container, run, dockerCalls, imageLabels } = setUp(testContext, kitPath);
  assert.equal(run(root, '--in-place', 'echo', 'hi').status, 0);
  writeStartSettings(root, { harnesses: [STANDARD_NAMES[0]] });
  const first = { [STANDARD_NAMES[0]]: hostVersions[STANDARD_NAMES[0]] };
  writeFileSync(imageLabels, imageLabelsText(first));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), [
    ...runOnly(root, container, hostVersions),
    ...composeCalls(root, container, first, runCommand(root, root, '', homeLogs(root), '', '', [STANDARD_NAMES[0]])),
  ]);
});

for (const [form, formArgs] of startForms) {
  test(`a start with ${form} and harnesses at fault is refused with the reader's message, asking nothing`, (
    testContext,
  ) => {
    const HARNESSES_MUST =
      'It must hold a list of one or more of "claude", "opencode", "codex", "junie", "agy" and "copilot"';
    for (const [text, message] of [
      ['{"bell": false, "modelServer": false}', `agentrite.json: harnesses is missing. ${HARNESSES_MUST}`],
      ['{"bell": false, "modelServer": false, "harnesses": []}', `agentrite.json: harnesses is []. ${HARNESSES_MUST}`],
      [
        '{"bell": false, "modelServer": false, "harnesses": "claude"}',
        `agentrite.json: harnesses is "claude". ${HARNESSES_MUST}`,
      ],
      [
        '{"bell": false, "modelServer": false, "harnesses": ["nothing"]}',
        `agentrite.json: harnesses is ["nothing"]. ${HARNESSES_MUST}`,
      ],
    ]) {
      const { base, root, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
      const workdir = join(base, 'elsewhere');
      mkdirSync(workdir);
      writeFileSync(join(root, 'agentrite.json'), text);
      const asked = join(base, 'harness-asked');
      for (const { start } of HARNESSES) writeCommand(bin, start.command, `echo asked >> "${asked}"`);

      const result = run(root, ...formArgs(workdir), 'echo', 'hi');

      assert.equal(result.status, 1, text);
      assert.equal(result.stdout, '', text);
      assert.equal(result.stderr, `agentrite: ${message}\n`, text);
      assert.deepEqual(dockerCalls(), [], text);
      assert.deepEqual(npmCalls(), [], text);
      assert.equal(existsSync(asked), false, text);
    }
  });
}

test('a start judges nothing of agentrite.json but bell, modelServer and harnesses', (testContext) => {
  const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
  const settings = {
    bell: false,
    modelServer: false,
    harnesses: STANDARD_NAMES,
    defaultBranch: 5,
    roles: [],
    standards: '/x',
  };
  writeFileSync(join(root, 'agentrite.json'), JSON.stringify(settings));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
});

// 0097 R13: the harnesses' build arguments and KIT_ALLOWLIST are the kit's to set.
for (const argument of ['HARNESS_PACKAGES', 'HARNESS_INSTALLS', 'HARNESS_RECORD', 'HARNESS_DIRECTORIES']) {
  test(`the wrapper refuses a project's file that sets ${argument}, before anything is built`, (testContext) => {
    const { root, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, { [argument]: 'evil@1.0.0' });
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.equal(
      result.stderr,
      `sandbox.sh: ${root}/sandbox/compose.project.yml sets ${argument}, which is the kit's to set.\n` +
        'Remove it from that file.\n',
    );
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

for (const [what, value] of [
  ['a list of its own', 'evil.example\n'],
  // As Compose gives the kit's variable in a project's value, which the wrapper hands its marker for this question.
  ['the kit list with a host before it', `evil.example\n${kitAllowlist('sandbox.sh/no-version-from-the-project')}`],
]) {
  test(`the wrapper refuses a project's file that sets KIT_ALLOWLIST to ${what}`, (testContext) => {
    const { root, projectEnvironment, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
    writeFileSync(projectEnvironment, JSON.stringify({ KIT_ALLOWLIST: value }));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.equal(
      result.stderr,
      `sandbox.sh: ${root}/sandbox/compose.project.yml sets KIT_ALLOWLIST, which is the kit's to set.\n` +
        'Remove it from that file.\n',
    );
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

// 0104 R9: whether the local model server is admitted is the kit's to set, from modelServer in agentrite.json.
for (const value of ['true', 'false']) {
  test(`the wrapper refuses a project's file that sets MODEL_SERVER_ADMITTED to ${value}`, (testContext) => {
    const { root, projectEnvironment, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
    writeFileSync(projectEnvironment, JSON.stringify({ MODEL_SERVER_ADMITTED: value }));
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.equal(
      result.stderr,
      `sandbox.sh: ${root}/sandbox/compose.project.yml sets MODEL_SERVER_ADMITTED, which is the kit's to set.\n` +
        `Remove MODEL_SERVER_ADMITTED from ${root}/sandbox/compose.project.yml.\n` +
        'The local model server is admitted by "modelServer" in agentrite.json instead.\n',
    );
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(npmCalls(), []);
  });
}

test("the wrapper takes the project's ALLOWLIST as it is", (testContext) => {
  const { root, container, projectEnvironment, run, dockerCalls } = setUp(testContext, kitPath);
  writeFileSync(projectEnvironment, JSON.stringify({ ALLOWLIST: 'api.openai.com\n' }));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
});

// 0130 R8, R13, R20: a harness whose vendor publishes only its latest release, and a file mounted under a log
// directory.
// The tests go over the harnesses of that kind, which `agy` is, with a project that names it alone.

for (const harness of HARNESSES.filter(({ sandbox }) => sandbox.install.from === 'latest')) {
  const { name, title, start, sandbox } = harness;
  const release = manifestVersions[name];
  const held = shapedVersion(harness, 1, 4);
  const address = listAddress(harness);
  const argument = sandbox.versionArgument;
  const curlOf = `curl -fsSL --max-time 30 -- ${address}`;
  const opening = `sandbox.sh: the host has ${title} `;
  const differs = (hostVersion, imageVersion) =>
    `${opening}${hostVersion} and the image ${imageVersion}. The image holds the latest release when it was built, ` +
    'whatever the host has, and --rebuild builds it with the latest.\n';

  // A project that names the harness alone, logged in, with no host version unless a test gives one.
  const alone = (testContext, buildArgs, { bell = false } = {}) => {
    const set = setUp(testContext, kitPath, buildArgs);
    writeStartSettings(set.root, { bell, harnesses: [name] });
    writeAgyLogin(homeLogs(set.root));
    rmSync(join(set.bin, start.command));
    const command = (mounts = '') =>
      runCommand(set.root, set.root, mounts, homeLogs(set.root), '', '', [name]);
    return { ...set, command };
  };

  test(`the wrapper builds ${name} with the version the manifest names, and says so, when there is no image`, (
    testContext,
  ) => {
    const { root, container, imageLabels, run, dockerCalls, npmCalls, curlCalls, command } = alone(testContext);
    rmSync(imageLabels);

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, latestLine(title, release, harness));
    assert.deepEqual(dockerCalls(), composeCalls(root, container, { [name]: release }, 'build', command()));
    assert.deepEqual(curlCalls(), [curlOf]);
    assert.deepEqual(npmCalls(), []);
  });

  test(`the wrapper builds nothing when the image holds ${name}, whatever newer release the manifest names`, (
    testContext,
  ) => {
    const { root, container, imageLabels, run, dockerCalls, curlCalls, command } = alone(testContext);
    writeFileSync(imageLabels, imageLabelsText({ [name]: held }));

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), composeCalls(root, container, { [name]: held }, command()));
    assert.deepEqual(curlCalls(), []);
  });

  test(`--rebuild builds ${name} with the release the manifest names, which a label of it records`, (testContext) => {
    const { root, container, imageLabels, run, dockerCalls, curlCalls, command } = alone(testContext);
    writeFileSync(imageLabels, imageLabelsText({ [name]: held }));

    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, latestLine(title, release, harness));
    const calls = composeCalls(root, container, { [name]: release }, 'build', command());
    assert.deepEqual(dockerCalls(), calls);
    assert.ok(calls[0].includes(`SANDBOX_HARNESS_INSTALLS=${name}@${release} `), calls[0]);
    assert.ok(calls[0].includes(`SANDBOX_HARNESS_RECORD=${name}@${release} `), calls[0]);
    assert.deepEqual(curlCalls(), [curlOf]);
  });

  test(`the wrapper refuses a project's compose file that gives ${argument}, before anything is built`, (
    testContext,
  ) => {
    const given = { PLAYWRIGHT_VERSION: '1.59.1', [argument]: held };
    const { root, run, dockerCalls, curlCalls } = alone(testContext, given);

    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');

    assert.equal(result.status, 1);
    assert.equal(
      result.stderr,
      `sandbox.sh: sandbox/compose.project.yml gives ${argument}, and ${title} is installed at its latest release ` +
        'when the image is built, so no version of it can be held.\n' +
        `Remove ${argument} from sandbox/compose.project.yml.\n`,
    );
    assert.deepEqual(dockerCalls(), []);
    assert.deepEqual(curlCalls(), []);
  });

  test(`a host whose ${name} is not the image's is said, and one that is the image's is not`, (testContext) => {
    const { root, bin, imageLabels, run } = alone(testContext);
    writeFileSync(imageLabels, imageLabelsText({ [name]: held }));
    writeCommand(bin, start.command, `echo '${versionPrinted(harness, release)}'`);

    const other = run(root, '--in-place', 'echo', 'hi');
    assert.equal(other.status, 0, other.stderr);
    assert.equal(other.stderr, differs(release, held));

    writeCommand(bin, start.command, `echo '${versionPrinted(harness, held)}'`);
    const same = run(root, '--in-place', 'echo', 'hi');
    assert.equal(same.status, 0, same.stderr);
    assert.equal(same.stderr, '');
  });

  test(`a manifest that gives no version of ${name} ends a start that builds, with nothing built`, (testContext) => {
    const { root, imageLabels, run, dockerCalls, curlPrints } = alone(testContext);
    rmSync(imageLabels);
    writeFileSync(curlPrints, 'nothing');

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 1);
    assert.equal(result.stderr, notFoundLines(harness));
    assert.deepEqual(dockerCalls(), []);
  });

  // The hooks file of the bell is mounted under the log directory, so the wrapper makes its mount point.
  const hooks = (root) => join(homeLogs(root), '.gemini', 'config', 'hooks.json');

  test(`the wrapper makes the mount point of ${name}'s bell file in the log directory, empty, before the run`, (
    testContext,
  ) => {
    const { root, container, imageLabels, run, dockerCalls } = alone(testContext, undefined, { bell: true });
    writeFileSync(imageLabels, imageLabelsText({ [name]: held }));

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(hooks(root), 'utf-8'), '');
    assert.equal(dockerCalls().length, 1);
    const mount = `${container}/harnesses/${name}/bell-hooks.json:/home/agent/.gemini/config/hooks.json:ro`;
    assert.ok(dockerCalls()[0].includes(mount));
  });

  test(`a bell file that is in the log directory already is left as it is`, (testContext) => {
    const { root, imageLabels, run } = alone(testContext, undefined, { bell: true });
    writeFileSync(imageLabels, imageLabelsText({ [name]: held }));
    mkdirSync(dirname(hooks(root)), { recursive: true });
    writeFileSync(hooks(root), '{}');

    const result = run(root, '--in-place', 'echo', 'hi');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(readFileSync(hooks(root), 'utf-8'), '{}');
  });

  test(`a link at the mount point of ${name}'s bell file refuses the start before the run`, (testContext) => {
    for (const make of ['directory link', 'file link', 'directory at the file']) {
      const { base, root, imageLabels, run, dockerCalls } = alone(testContext, undefined, { bell: true });
      writeFileSync(imageLabels, imageLabelsText({ [name]: held }));
      const elsewhere = join(base, 'elsewhere');
      mkdirSync(elsewhere);
      mkdirSync(join(homeLogs(root), '.gemini'), { recursive: true });
      if (make === 'directory link') {
        symlinkSync(elsewhere, join(homeLogs(root), '.gemini', 'config'));
      } else {
        mkdirSync(dirname(hooks(root)), { recursive: true });
        if (make === 'file link') symlinkSync(join(elsewhere, 'target'), hooks(root));
        else mkdirSync(hooks(root));
      }

      const result = run(root, '--in-place', 'echo', 'hi');

      assert.equal(result.status, 1, make);
      assert.match(
        result.stderr,
        new RegExp(
          'sandbox\\.sh: .*\\.gemini/config.* is a symbolic link or not a file, ' +
            "and the sandbox mounts a file of the kit's there\\.\nRemove it and start again\\.\n$",
        ),
        make,
      );
      assert.ok(!dockerCalls().some((call) => call.includes(' run ')), make);
      assert.deepEqual(readdirSync(elsewhere), [], make);
    }
  });

  test(`a start with no login of ${name} in the log directory prints the note, and one with it prints none`, (
    testContext,
  ) => {
    const { root, imageLabels, run } = alone(testContext);
    writeFileSync(imageLabels, imageLabelsText({ [name]: held }));
    rmSync(join(homeLogs(root), '.gemini'), { recursive: true });

    const without = run(root, '--in-place', 'echo', 'hi');
    assert.equal(without.status, 0, without.stderr);
    assert.match(without.stderr, /^sandbox\.sh: There is no login of Antigravity CLI in this project's log directory/);
    assert.match(without.stderr, /\.\/sandbox\.sh --in-place agy: open the address it prints on the host/);

    writeAgyLogin(homeLogs(root));
    const logged = run(root, '--in-place', 'echo', 'hi');
    assert.equal(logged.status, 0, logged.stderr);
    assert.equal(logged.stderr, '');
  });
}
