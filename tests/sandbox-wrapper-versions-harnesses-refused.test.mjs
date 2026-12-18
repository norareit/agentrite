// The harness versions, harness by harness: a version that is refused, and the latest release when it is needed.
import assert from 'node:assert/strict';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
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
  writeCommand,
} from './wrapper-fixture.mjs';
import {
  kitPath,
  othersOf,
  homeLogs,
  setUp,
  buildAndRun,
  latestLine,
  notFoundLines,
  assertAsked,
} from './wrapper-project.mjs';
import { builtBefore, holdsLine, removeAllHarnesses, withVersion } from './wrapper-versions-project.mjs';

for (const harness of STANDARD) {
  const { name, title, start, sandbox } = harness;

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
