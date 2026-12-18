// The harness versions, and when an image is built for them.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  harnessRecord,
  hostVersions,
  imageLabelsText,
  kitVersion,
  latestVersions,
  listAddress,
  listPrinted,
  STANDARD,
  STANDARD_NAMES,
  shapedVersion,
  versionPrinted,
  writeCommand,
} from './wrapper-fixture.mjs';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';
import {
  kitPath,
  othersOf,
  composeCalls,
  homeLogs,
  setUp,
  runOnly,
  buildAndRun,
  recordsNoneLine,
  latestLine,
  notFoundLines,
  assertAsked,
} from './wrapper-project.mjs';

// What an image built earlier holds, where a test needs it to differ from what the fake host has and from what
// the fake `npm` gives as the latest: a version of each harness of the list that no release has.
const builtBefore = Object.fromEntries(
  STANDARD.map((harness, index) => [harness.name, shapedVersion(harness, 0, index + 1)]),
);

// An exact version of the harness that a project's compose file gives, which no host and no image holds.
const projectVersionOf = (harness) => shapedVersion(harness, 2, 18);

// `versions` with the version of the harness named `name` replaced by `version`.
const withVersion = (versions, name, version) => ({ ...versions, [name]: version });

const noVersionLine = (command, harness) =>
  `sandbox.sh: '${command} --version' printed no version, so ${harness} counts as not installed on the host.\n`;
const holdsLine = (harness, held, wanted, source) =>
  `sandbox.sh: the image holds ${harness} ${held} and ${wanted} is wanted, from ${source}. Rebuilding.\n`;

// Removes the command of every harness of the list from the fake host.
const removeAllHarnesses = (bin) => {
  for (const { start } of HARNESSES) rmSync(join(bin, start.command));
};

// The caller's environment is no source of the values the wrapper hands Compose for the harnesses.
const callerEnvironment = {
  SANDBOX_HARNESS_PACKAGES: 'evil@1.0.0',
  SANDBOX_HARNESS_RECORD: 'evil@1.0.0',
  SANDBOX_HARNESS_DIRECTORIES: '.evil',
  SANDBOX_HARNESS_ALLOWLIST: 'evil.example',
  SANDBOX_MODEL_SERVER_ADMITTED: 'true',
  ...Object.fromEntries(HARNESSES.map(({ sandbox }) => [`SANDBOX_${sandbox.versionArgument}`, '0.0.1'])),
  ...Object.fromEntries(HARNESSES.map(({ sandbox }) => [sandbox.versionArgument, '0.0.2'])),
};

const allLatestLines = STANDARD.map((harness) =>
  latestLine(harness.title, latestVersions[harness.name], harness),
).join('');

test("the wrapper hands Compose the host's versions, in every call, and asks npm nothing", (testContext) => {
  const { root, container, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  assert.deepEqual(npmCalls(), []);
});

test(
  'the wrapper keeps the versions the image records with no harness on the PATH, and says nothing',
  (testContext) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
    removeAllHarnesses(bin);
    writeFileSync(imageLabels, imageLabelsText(builtBefore));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, builtBefore));
    assert.deepEqual(npmCalls(), []);
  },
);

for (const harness of STANDARD) {
  const { name, title, start, sandbox } = harness;

  // A pre-release version is a shape of npm's, which a harness its vendor's installer installs has none of.
  const preRelease = sandbox.install.from === 'npm' ? test : test.skip;

  preRelease(`the wrapper keeps a pre-release version the image records of ${name}, not on the PATH`, (context) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(context, kitPath);
    rmSync(join(bin, start.command));
    const versions = withVersion(hostVersions, name, '0.0.0-dev-202610030456');
    writeFileSync(imageLabels, imageLabelsText(versions));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
    assert.deepEqual(npmCalls(), []);
  });

  test(`the wrapper takes the host's version of the others and the image's of ${name}, which is absent`, (context) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(context, kitPath);
    rmSync(join(bin, start.command));
    const versions = withVersion(hostVersions, name, builtBefore[name]);
    writeFileSync(imageLabels, imageLabelsText(versions));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
    assert.deepEqual(npmCalls(), []);
  });

  preRelease(`the wrapper passes a pre-release version of ${name} on the host on`, (testContext) => {
    const { root, container, bin, run, dockerCalls } = setUp(testContext, kitPath);
    writeCommand(bin, start.command, `echo ${versionPrinted(harness, '0.0.0-dev-202610030456')}`);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const versions = withVersion(hostVersions, name, '0.0.0-dev-202610030456');
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
  });

  for (const [what, script] of [
    ['exits 1 after printing a version', 'echo 9.9.9; exit 1'],
    ['prints nothing', ':'],
    ['prints an error', "echo 'error: not a version'"],
    ['prints two numbers', 'echo 1.2'],
    ['prints a version with a command after it', "echo '1.2.3; rm -rf x'"],
    ['prints a version on its second line only', "printf 'warning\\n9.9.9\\n'"],
    ['prints a version on standard error only', 'echo 9.9.9 >&2'],
  ]) {
    test(`the wrapper counts ${name} on the host as not installed when it ${what}, and says so`, (testContext) => {
      const { root, container, bin, imageLabels, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
      writeCommand(bin, start.command, script);
      const versions = withVersion(hostVersions, name, builtBefore[name]);
      writeFileSync(imageLabels, imageLabelsText(versions));
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stderr, noVersionLine(start.command, title));
      assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
      assert.deepEqual(npmCalls(), []);
    });
  }

  test(`the wrapper builds with the latest published ${name} when the host's prints no version`, (testContext) => {
    const { root, container, bin, run, dockerCalls, npmCalls, curlCalls } = setUp(testContext, kitPath);
    writeCommand(bin, start.command, 'exit 1');
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, noVersionLine(start.command, title) + latestLine(title, latestVersions[name], harness));
    const versions = withVersion(hostVersions, name, latestVersions[name]);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
    assertAsked({ npmCalls, curlCalls }, harness);
  });

  test(`the wrapper gives the host's ${name} no input`, (testContext) => {
    const { root, container, home, bin, dockerCalls } = setUp(testContext, kitPath);
    writeCommand(bin, start.command, `cat; echo '${versionPrinted(harness, hostVersions[name])}'`);
    const result = spawnSync(join(container, 'sandbox.sh'), [root, '--in-place', 'echo', 'hi'], {
      encoding: 'utf-8',
      env: { HOME: home, PATH: bin },
      input: '7.7.7\n',
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
  });

  test(`the wrapper says that ${name} differs from the image, and builds before it runs`, (testContext) => {
    const { root, container, imageLabels, run, dockerCalls } = setUp(testContext, kitPath);
    writeFileSync(imageLabels, imageLabelsText(withVersion(hostVersions, name, builtBefore[name])));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, holdsLine(title, builtBefore[name], hostVersions[name], 'the host'));
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  });

  test(`the wrapper builds nothing when the image holds the project's ${name} and the host's others`, (context) => {
    const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath, {
      [sandbox.versionArgument]: projectVersionOf(harness),
    });
    const versions = withVersion(hostVersions, name, projectVersionOf(harness));
    writeFileSync(imageLabels, imageLabelsText(versions));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, versions));
  });

  test(`the wrapper rebuilds for the project's version of ${name}, whatever the host has`, (testContext) => {
    const { root, container, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, {
      [sandbox.versionArgument]: projectVersionOf(harness),
    });
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    const held = holdsLine(title, hostVersions[name], projectVersionOf(harness), "the project's compose file");
    assert.equal(result.stderr, held);
    const built = withVersion(hostVersions, name, projectVersionOf(harness));
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, built));
    assert.deepEqual(npmCalls(), []);
  });

  // A project may hold the very version the host has. The value is the same and the source is not: the project's
  // file stands first.
  test(`the wrapper names the project's file for a version of ${name} it gives that equals the host's`, (context) => {
    const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath, {
      [sandbox.versionArgument]: hostVersions[name],
    });
    writeFileSync(imageLabels, imageLabelsText(withVersion(hostVersions, name, builtBefore[name])));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, holdsLine(title, builtBefore[name], hostVersions[name], "the project's compose file"));
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  });

  // 0123 R3: a version of OpenCode below 2 is refused before anything is built or the registry asked.
  if (name === 'opencode') {
    test('the wrapper refuses the version 1.19.6 of OpenCode that the project gives', (testContext) => {
      const { root, run, dockerCalls, npmCalls, curlCalls } = setUp(testContext, kitPath, {
        [sandbox.versionArgument]: '1.19.6',
      });
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 1);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, `sandbox.sh: ${sandbox.versionRefusal('1.19.6', 'sandbox/compose.project.yml')}.\n`);
      assert.deepEqual(dockerCalls(), []);
      assert.deepEqual(npmCalls(), []);
      assert.deepEqual(curlCalls(), []);
      assert.equal(existsSync(homeLogs(root)), false);
    });

    test('the wrapper refuses a host OpenCode of 1.19.6, and takes opencode v2.4.2 as 2.4.2', (testContext) => {
      const { root, container, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
      writeCommand(bin, start.command, "echo 'opencode v1.19.6'");
      const refused = run(root, '--in-place', 'echo', 'hi');
      assert.equal(refused.status, 1);
      assert.equal(refused.stderr, `sandbox.sh: ${sandbox.versionRefusal('1.19.6', "the host's opencode")}.\n`);
      assert.deepEqual(dockerCalls(), []);
      assert.deepEqual(npmCalls(), []);

      writeCommand(bin, start.command, "echo 'opencode v2.4.2'");
      const taken = run(root, '--in-place', 'echo', 'hi');
      assert.equal(taken.status, 0, taken.stderr);
      const versions = withVersion(hostVersions, name, '2.4.2');
      assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
    });

    test('the wrapper does not refuse a host OpenCode of 1.19.6 for a project that does not name it', (testContext) => {
      const { root, bin, run } = setUp(testContext, kitPath);
      writeFileSync(join(root, 'agentrite.json'), '{"bell": false, "modelServer": false, "harnesses": ["claude"]}\n');
      writeCommand(bin, start.command, "echo 'opencode v1.19.6'");
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 0, result.stderr);
    });
  }

  // 0097 R6: a version of the project's file is installed as root, so one of another shape is refused first.
  const refused =
    sandbox.install.from === 'npm'
      ? ['latest', '1.2', '1.2.3; id', '', '1.2.3\nid']
      : ['latest', '1.2.3', '1.2; id', '', '1.2\nid'];
  for (const value of refused) {
    test(`the wrapper refuses ${JSON.stringify(value)} as the project's version of ${name}`, (testContext) => {
      const { root, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, { [sandbox.versionArgument]: value });
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 1);
      const shown = /\n/.test(value) ? JSON.stringify(value) : value;
      assert.equal(
        result.stderr,
        `sandbox.sh: sandbox/compose.project.yml gives ${sandbox.versionArgument} as '${shown}', which is not a ` +
          'version.\n' +
          (sandbox.install.from === 'npm'
            ? 'Give an exact version, as 1.2.3.\n'
            : `Give an exact version of the shape ${sandbox.install.shape}.\n`),
      );
      assert.deepEqual(dockerCalls(), []);
      assert.deepEqual(npmCalls(), []);
      assert.equal(existsSync(homeLogs(root)), false);
    });
  }

  test(`the wrapper takes the latest of an absent ${name} when another differs from the image`, (testContext) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls, curlCalls } = setUp(testContext, kitPath);
    rmSync(join(bin, start.command));
    writeFileSync(imageLabels, imageLabelsText(builtBefore));
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    const lines = STANDARD.map((each) =>
      each === harness ? '' : holdsLine(each.title, builtBefore[each.name], hostVersions[each.name], 'the host'),
    ).join('');
    assert.equal(result.stderr, lines + latestLine(title, latestVersions[name], harness));
    const versions = withVersion(hostVersions, name, latestVersions[name]);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
    assertAsked({ npmCalls, curlCalls }, harness);
  });

  for (const [what, label] of [
    ['no version', ''],
    ['a tag', 'latest'],
    sandbox.install.from === 'npm' ? ['two numbers', '1.2'] : ['three numbers', '1.2.3'],
  ]) {
    test(`the wrapper builds when the image records ${what} of ${name}, which has no other source`, (context) => {
      const { root, container, bin, imageLabels, run, dockerCalls, npmCalls, curlCalls } = setUp(context, kitPath);
      rmSync(join(bin, start.command));
      const record = harnessRecord(hostVersions).replace(`${name}@${hostVersions[name]}`, label && `${name}@${label}`);
      writeFileSync(imageLabels, `${record}|${kitVersion}\n`);
      const result = run(root, '--in-place', 'echo', 'hi');
      assert.equal(result.status, 0, result.stderr);
      // A harness the record does not hold is named among the image's harnesses, unless the record holds none. A tag
      // and two numbers are words the label records, which are not a version the harness's shape accepts.
      const held = STANDARD.filter((each) => each !== harness).map((each) => each.name);
      const holds =
        label === '' && held.length > 0
          ? `sandbox.sh: the image holds the harnesses ${held.join(', ').replace(/, ([^,]*)$/, ' and $1')}, ` +
            'and agentrite.json names ' +
            `${STANDARD_NAMES.join(', ').replace(/, ([^,]*)$/, ' and $1')}. Rebuilding.\n`
          : '';
      assert.equal(result.stderr, holds + latestLine(title, latestVersions[name], harness));
      const versions = withVersion(hostVersions, name, latestVersions[name]);
      assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
      assertAsked({ npmCalls, curlCalls }, harness);
    });
  }

  // The latest that cannot be found. The wrapper stops before the build, also when an image exists that it could
  // have run.
  test(`the wrapper says nothing of the latest of the others when that of ${name} cannot be found`, (context) => {
    const { root, bin, run, dockerCalls } = setUp(context, kitPath);
    removeAllHarnesses(bin);
    const others = (from) => othersOf(harness).filter((other) => other.sandbox.install.from === from);
    const published = others('npm')
      .map((other) => `  ${other.sandbox.install.package}) echo '${latestVersions[other.name]}' ;;`)
      .join('\n');
    writeCommand(bin, 'npm', `case "$2" in\n${published}\n  *) exit 1 ;;\nesac`);
    const listed = others('installer')
      .map((other) => {
        const list = listPrinted(other, latestVersions[other.name]);
        return `  *"${listAddress(other)}"*) printf '%s' '${list}' ;;`;
      })
      .join('\n');
    writeCommand(bin, 'curl', `case "$*" in\n${listed}\n  *) exit 22 ;;\nesac`);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.equal(result.stderr, notFoundLines(harness));
    assert.deepEqual(dockerCalls(), []);
  });
}

test("the wrapper does not use what the caller's environment holds for the harnesses", (testContext) => {
  const { root, container, home, bin, dockerCalls, harnessAllowlist, modelServerAdmitted } = setUp(
    testContext,
    kitPath,
  );
  const result = spawnSync(join(container, 'sandbox.sh'), [root, '--in-place', '--rebuild', 'echo', 'hi'], {
    encoding: 'utf-8',
    env: { HOME: home, PATH: bin, ...callerEnvironment },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  assert.doesNotMatch(harnessAllowlist(), /evil/);
  // 0104 R9: whether the local model server is admitted comes from agentrite.json alone.
  assert.deepEqual(modelServerAdmitted(), ['false', 'false']);
});

test(
  "the wrapper does not use what the caller's environment holds for harnesses with no other source",
  (testContext) => {
    const { root, container, home, bin, imageLabels, dockerCalls } = setUp(testContext, kitPath);
    removeAllHarnesses(bin);
    writeFileSync(imageLabels, imageLabelsText(builtBefore));
    const result = spawnSync(join(container, 'sandbox.sh'), [root, '--in-place', 'echo', 'hi'], {
      encoding: 'utf-8',
      env: { HOME: home, PATH: bin, ...callerEnvironment },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), runOnly(root, container, builtBefore));
  },
);

test('the wrapper builds nothing when the image holds the wanted versions', (testContext) => {
  const { root, container, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
  assert.deepEqual(npmCalls(), []);
});

test('the wrapper says so for each harness when every one differs from the image', (testContext) => {
  const { root, container, imageLabels, run, dockerCalls, npmCalls } = setUp(testContext, kitPath);
  writeFileSync(imageLabels, imageLabelsText(builtBefore));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stderr,
    STANDARD.map(({ name, title }) => holdsLine(title, builtBefore[name], hostVersions[name], 'the host')).join(''),
  );
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  assert.deepEqual(npmCalls(), []);
});

test('the wrapper rebuilds an image that records no harnesses, which one built before the label is', (context) => {
  const { root, container, imageLabels, run, dockerCalls } = setUp(context, kitPath);
  writeFileSync(imageLabels, imageLabelsText({}));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stderr,
    STANDARD.map(({ name, title }) => recordsNoneLine(title, hostVersions[name], 'the host')).join(''),
  );
  assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
});

test(
  'the wrapper asks npm nothing on --rebuild when the project gives every version and the host has none',
  (testContext) => {
    const buildArgs = Object.fromEntries(
      STANDARD.map((harness, index) => [harness.sandbox.versionArgument, shapedVersion(harness, 2, index)]),
    );
    const { root, container, bin, run, dockerCalls, npmCalls } = setUp(testContext, kitPath, buildArgs);
    removeAllHarnesses(bin);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    const versions = Object.fromEntries(
      STANDARD.map((harness, index) => [harness.name, shapedVersion(harness, 2, index)]),
    );
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, versions));
    assert.deepEqual(npmCalls(), []);
  },
);

test(
  'the wrapper builds a missing image with the latest published versions when the host has no harness',
  (testContext) => {
    const { root, container, bin, run, dockerCalls, npmCalls, curlCalls } = setUp(
      testContext,
      kitPath,
      undefined,
      false,
    );
    removeAllHarnesses(bin);
    const result = run(root, '--in-place', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, allLatestLines);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, latestVersions));
    assertAsked({ npmCalls, curlCalls }, ...STANDARD);
  },
);

test(
  'the wrapper builds with the latest on --rebuild with no harness, whatever the image records',
  (testContext) => {
    const { root, container, bin, imageLabels, run, dockerCalls, npmCalls, curlCalls } = setUp(testContext, kitPath);
    removeAllHarnesses(bin);
    writeFileSync(imageLabels, imageLabelsText(builtBefore));
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, allLatestLines);
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, latestVersions));
    assertAsked({ npmCalls, curlCalls }, ...STANDARD);
  },
);

for (const [what, arrange] of [
  ['npm fails', ({ npmFails }) => writeFileSync(npmFails, '')],
  ['npm prints nothing', ({ npmPrints }) => writeFileSync(npmPrints, '')],
  ['npm prints a tag', ({ npmPrints }) => writeFileSync(npmPrints, 'latest\n')],
  ['npm prints a version with a command after it', ({ npmPrints }) => writeFileSync(npmPrints, '1.2.3;id\n')],
  ['npm is not on the PATH', ({ bin }) => rmSync(join(bin, 'npm'))],
]) {
  test(`the wrapper stops, and builds and runs nothing, when the latest is needed and ${what}`, (testContext) => {
    const host = setUp(testContext, kitPath);
    removeAllHarnesses(host.bin);
    arrange(host);
    const result = host.run(host.root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 1);
    assert.equal(result.stderr, notFoundLines(STANDARD[0]));
    assert.deepEqual(host.dockerCalls(), []);
  });
}

test('the wrapper asks npm nothing, and so needs none, when no build is due', (testContext) => {
  const { root, container, bin, imageLabels, run, dockerCalls } = setUp(testContext, kitPath);
  removeAllHarnesses(bin);
  rmSync(join(bin, 'npm'));
  writeFileSync(imageLabels, imageLabelsText(builtBefore));
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.deepEqual(dockerCalls(), runOnly(root, container, builtBefore));
});

test(
  'the wrapper builds on --rebuild although the image holds the wanted versions, and says nothing',
  (testContext) => {
    const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
    const result = run(root, '--in-place', '--rebuild', 'echo', 'hi');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(dockerCalls(), buildAndRun(root, container, hostVersions));
  },
);

test("the wrapper stops with the build's own error when the build fails, and runs and makes nothing", (testContext) => {
  const { root, container, imageLabels, buildFails, run, dockerCalls } = setUp(testContext, kitPath);
  writeFileSync(imageLabels, imageLabelsText(builtBefore));
  writeFileSync(buildFails, '');
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 17);
  assert.match(result.stderr, /failed to solve: no network/);
  assert.deepEqual(dockerCalls(), composeCalls(root, container, hostVersions, 'build'));
  assert.equal(existsSync(homeLogs(root)), false);
});

test('the wrapper runs with no Dockerfile beside it to read a version from', (testContext) => {
  const { root, container, run, dockerCalls } = setUp(testContext, kitPath);
  const brought = ['compose.yml', 'entry-point.mjs', 'exit-after-output.mjs', 'harnesses', 'sandbox.sh'];
  assert.deepEqual(readdirSync(container).sort(), brought);
  const result = run(root, '--in-place', 'echo', 'hi');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(dockerCalls(), runOnly(root, container, hostVersions));
});
