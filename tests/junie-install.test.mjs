import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { temporaryDirectory } from './temporary-directory.mjs';

// 0129 R2, R9: the script that installs Junie in the image, run with a fake curl and a fake vendor installer, in
// directories of its own instead of the image's.

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'container', 'harnesses', 'junie', 'install.sh');
const BUILD = '4231.3';

// What the fake vendor installer does, written by the test: the shim and the build it leaves in the home it is given.
const INSTALLER = (printedBuild, { shim = true, build = true } = {}) => `#!/bin/bash
echo "$JUNIE_VERSION" > "$HOME/installed-build"
${shim ? 'mkdir -p "$HOME/.local/bin"' : ''}
${build ? 'mkdir -p "$HOME/.local/share/junie/versions/$JUNIE_VERSION"' : ''}
${
  shim
    ? `cat > "$HOME/.local/bin/junie" <<'SHIM'
#!/bin/sh
if [ "$1" = --version ]; then echo "Junie version: 26.11.4 (${printedBuild})"; exit 0; fi
printf '%s\\n' "HOME=$HOME" "JUNIE_DATA=$JUNIE_DATA" "$@" > "$HOME/shim-call"
SHIM
chmod +x "$HOME/.local/bin/junie"`
    : ''
}
`;

function setUp(testContext, { installer = INSTALLER(BUILD), curlFails = false } = {}) {
  const base = temporaryDirectory(testContext, 'junie-install-');
  const bin = join(base, 'bin');
  mkdirSync(bin);
  const vendor = join(base, 'vendor-install.sh');
  writeFileSync(vendor, installer);
  // A curl that copies the file it is given as the vendor's script to the file named by -o.
  writeFileSync(
    join(bin, 'curl'),
    `#!/bin/sh\n${curlFails ? 'exit 22\n' : `while [ "$1" != -o ]; do shift; done\ncp '${vendor}' "$2"\n`}`,
  );
  chmodSync(join(bin, 'curl'), 0o755);
  const home = join(base, 'opt-junie');
  const launcher = join(base, 'launcher');
  const run = (build) =>
    spawnSync('sh', [script, ...(build === undefined ? [] : [build])], {
      encoding: 'utf-8',
      env: {
        PATH: `${bin}:${process.env.PATH}`,
        JUNIE_INSTALL_HOME: home,
        JUNIE_INSTALL_LAUNCHER: launcher,
        JUNIE_INSTALLER_URL: 'https://example.invalid/install.sh',
      },
    });
  return { base, home, launcher, run };
}

test('the script installs the given build into its own home and says nothing', (testContext) => {
  const { home, launcher, run } = setUp(testContext);

  const result = run(BUILD);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(readFileSync(join(home, 'installed-build'), 'utf-8'), `${BUILD}\n`);
  assert.ok(existsSync(join(home, '.local', 'share', 'junie', 'versions', BUILD)));
  assert.ok(statSync(launcher).mode & 0o111, 'the launcher is executable');
});

test('the launcher keeps the HOME and the arguments it is given and points the shim at the build', (testContext) => {
  const { home, launcher, run } = setUp(testContext);
  assert.equal(run(BUILD).status, 0);
  const agentHome = join(home, 'agent-home');
  mkdirSync(agentHome);

  const called = spawnSync(launcher, ['--agent', 'reviewer', 'a b'], { encoding: 'utf-8', env: { HOME: agentHome } });

  assert.equal(called.status, 0, called.stderr);
  const shimCall = readFileSync(join(agentHome, 'shim-call'), 'utf-8').split('\n');
  assert.deepEqual(shimCall.slice(0, 4), [
    `HOME=${agentHome}`,
    `JUNIE_DATA=${join(home, '.local', 'share', 'junie')}`,
    '--agent',
    'reviewer',
  ]);
  assert.equal(shimCall[4], 'a b');
});

test('nothing under the install is writable by group or others', (testContext) => {
  const { home, run } = setUp(testContext);
  assert.equal(run(BUILD).status, 0);

  const found = spawnSync('find', [home, '-perm', '/022'], { encoding: 'utf-8' });

  assert.equal(found.stdout, '');
});

test('a word that is not a build is refused before anything is downloaded', (testContext) => {
  for (const build of [undefined, '', 'latest', '4231', '4231.3.1', '.3', '4231.', '42..3', '4231.3; id', '1.2\n3']) {
    const { home, run } = setUp(testContext);

    const result = run(build);

    assert.equal(result.status, 1, String(build));
    assert.match(result.stderr, /is not a Junie build, which is two numbers separated by a dot/, String(build));
    assert.equal(existsSync(home), false, 'nothing was made');
  }
});

test('a download that fails fails the script and runs no installer', (testContext) => {
  const { home, launcher, run } = setUp(testContext, { curlFails: true });

  const result = run(BUILD);

  assert.notEqual(result.status, 0);
  assert.equal(existsSync(join(home, 'installed-build')), false);
  assert.equal(existsSync(launcher), false);
});

test('an installer that fails fails the script and writes no launcher', (testContext) => {
  const { launcher, run } = setUp(testContext, { installer: '#!/bin/bash\nexit 3\n' });

  const result = run(BUILD);

  assert.notEqual(result.status, 0);
  assert.equal(existsSync(launcher), false);
});

test('an installer that leaves no shim, or no build, fails the script naming both', (testContext) => {
  for (const left of [{ shim: false }, { build: false }]) {
    const { launcher, run } = setUp(testContext, { installer: INSTALLER(BUILD, left) });

    const result = run(BUILD);

    assert.equal(result.status, 1, JSON.stringify(left));
    assert.match(result.stderr, /the installer left no shim at .* or no build in .*versions\/4231\.3/);
    assert.equal(existsSync(launcher), false);
  }
});

test('a build that reports another build than the one asked for fails the script', (testContext) => {
  const { run } = setUp(testContext, { installer: INSTALLER('4000.1') });

  const result = run(BUILD);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /'junie --version' printed 'Junie version: 26\.11\.4 \(4000\.1\)' and the build 4231\.3/);
});
