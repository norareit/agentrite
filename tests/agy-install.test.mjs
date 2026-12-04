import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { agy } from '../scripts/harnesses/agy.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

// 0130 R8, R19: the script that installs Antigravity CLI in the image, run with a fake curl, a fake uname and a fake
// binary, in directories of its own instead of the image's.

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'container', 'harnesses', 'agy', 'install.sh');
const VERSION = '1.5.23';
const MANIFEST_URL = 'https://example.invalid/manifest.json';
const BINARY_URL = 'https://example.invalid/cli_linux_x64.tar.gz';
const hex = (bytes) => createHash('sha512').update(bytes).digest('hex');

// A fake binary that prints `printed` for --version.
const binary = (printed) => `#!/bin/sh\nif [ "$1" = --version ]; then echo "${printed}"; exit 0; fi\n`;

// Sets up a directory with a fake `curl` that copies the file `served` maps the address it is given to into the file
// named by -o and fails for any other address, and a fake `uname -m` that prints `machine`. The archive is made by tar
// of the fake binary named `antigravity`, unless `bare` serves the binary itself.
function setUp(
  testContext,
  { printed = VERSION, manifest = {}, machine = 'x86_64', bare = false, corrupt = false } = {},
) {
  const base = temporaryDirectory(testContext, 'agy-install-');
  const bin = join(base, 'bin');
  const served = join(base, 'served');
  mkdirSync(bin);
  mkdirSync(served);
  let download = join(served, 'download');
  if (bare) {
    writeFileSync(download, binary(printed));
  } else {
    writeFileSync(join(served, 'antigravity'), binary(printed));
    chmodSync(join(served, 'antigravity'), 0o755);
    download = join(served, 'download.tar.gz');
    const made = spawnSync('tar', ['-czf', download, '-C', served, 'antigravity']);
    assert.equal(made.status, 0);
  }
  const sum = hex(readFileSync(download));
  const fields = {
    version: VERSION,
    url: bare ? 'https://example.invalid/cli_linux_x64' : BINARY_URL,
    sha512: corrupt ? hex('other') : sum,
    ...manifest,
  };
  writeFileSync(join(served, 'manifest.json'), JSON.stringify(fields));
  writeFileSync(
    join(bin, 'curl'),
    `#!/bin/sh
echo "$*" >> '${join(base, 'curl-calls')}'
while [ "$1" != -o ]; do shift; done
out="$2"
url="$3"
case "$url" in
  ${MANIFEST_URL}) [ -f '${join(served, 'manifest.json')}' ] && cp '${join(served, 'manifest.json')}' "$out" ;;
  ${BINARY_URL} | https://example.invalid/cli_linux_x64) cp '${download}' "$out" ;;
  *) exit 22 ;;
esac
`,
  );
  writeFileSync(join(bin, 'uname'), `#!/bin/sh\necho ${machine}\n`);
  chmodSync(join(bin, 'curl'), 0o755);
  chmodSync(join(bin, 'uname'), 0o755);
  const destination = join(base, 'installed', 'agy');
  mkdirSync(dirname(destination));
  const run = (version, env = {}) =>
    spawnSync('sh', [script, ...(version === undefined ? [] : [version])], {
      encoding: 'utf-8',
      env: {
        PATH: `${bin}:${process.env.PATH}`,
        AGY_MANIFEST_URL: MANIFEST_URL,
        AGY_INSTALL_PATH: destination,
        ...env,
      },
    });
  return { base, bin, destination, run, served };
}

test('the script installs the binary of the archive at its place, executable, and says nothing', (testContext) => {
  const { destination, run } = setUp(testContext);

  const result = run(VERSION);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.equal(statSync(destination).mode & 0o777, 0o755);
});

test('a download whose address does not end in .tar.gz is installed as the binary itself', (testContext) => {
  const { destination, run } = setUp(testContext, { bare: true });

  const result = run(VERSION);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(statSync(destination).mode & 0o777, 0o755);
});

test('a word that is not a version is refused before anything is downloaded', (testContext) => {
  for (const version of [undefined, '', 'latest', '1.5', '1.5.23.1', '.1.5', '1.5.', '1..5', '1.5.23; id', '1.5\n23']) {
    const { base, run } = setUp(testContext);

    const result = run(version);

    assert.equal(result.status, 1, String(version));
    assert.match(result.stderr, /is not an Antigravity CLI version, which is three numbers/, String(version));
    assert.equal(existsSync(join(base, 'curl-calls')), false, 'nothing was downloaded');
  }
});

test('a platform the vendor publishes nothing for is refused', (testContext) => {
  const { destination, run } = setUp(testContext, { machine: 'riscv64' });

  const result = run(VERSION);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /is published for x86_64 and aarch64, and this is riscv64/);
  assert.equal(existsSync(destination), false);
});

test('a failed download of the manifest or of the binary fails and installs nothing', (testContext) => {
  const manifestFails = setUp(testContext);
  const noManifest = manifestFails.run(VERSION, { AGY_MANIFEST_URL: 'https://example.invalid/other.json' });
  assert.notEqual(noManifest.status, 0);
  assert.equal(existsSync(manifestFails.destination), false);

  const binaryFails = setUp(testContext, { manifest: { url: 'https://example.invalid/missing.tar.gz' } });
  const noBinary = binaryFails.run(VERSION);
  assert.notEqual(noBinary.status, 0);
  assert.equal(existsSync(binaryFails.destination), false);
});

test('a manifest that lacks a field fails and installs nothing', (testContext) => {
  for (const field of ['version', 'url', 'sha512']) {
    const { destination, run, served } = setUp(testContext);
    const manifest = JSON.parse(readFileSync(join(served, 'manifest.json'), 'utf-8'));
    delete manifest[field];
    writeFileSync(join(served, 'manifest.json'), JSON.stringify(manifest));

    const result = run(VERSION);

    assert.notEqual(result.status, 0, field);
    assert.equal(existsSync(destination), false, field);
  }
});

test('a manifest that names another version fails, naming both, and installs nothing', (testContext) => {
  const { destination, run } = setUp(testContext, { manifest: { version: '1.5.24' } });

  const result = run(VERSION);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /manifest names Antigravity CLI 1\.5\.24 and 1\.5\.23 was given/);
  assert.equal(existsSync(destination), false);
});

test('a download whose SHA-512 is not the manifest\'s fails, naming both, and installs nothing', (testContext) => {
  const { destination, run } = setUp(testContext, { corrupt: true });

  const result = run(VERSION);

  assert.equal(result.status, 1);
  assert.match(result.stderr, new RegExp(`the manifest gives ${hex('other')}`));
  assert.equal(existsSync(destination), false);
});

test('a binary that prints another version fails and is not left installed', (testContext) => {
  const { destination, run } = setUp(testContext, { printed: '1.5.22' });

  const result = run(VERSION);

  assert.equal(result.status, 1);
  assert.match(result.stderr, /'agy --version' printed '1\.5\.22' and the version 1\.5\.23 was installed/);
  assert.equal(existsSync(destination), false);
});

test("the script's default address of each platform is the module's address of its architecture", (testContext) => {
  for (const [machine, architecture] of [
    ['x86_64', 'x64'],
    ['aarch64', 'arm64'],
  ]) {
    const { base, run } = setUp(testContext, { machine });

    run(VERSION, { AGY_MANIFEST_URL: '' });

    const first = readFileSync(join(base, 'curl-calls'), 'utf-8').split('\n')[0];
    assert.ok(first.endsWith(agy.sandbox.install.latest.url(architecture)), `${machine}: ${first}`);
  }
});
