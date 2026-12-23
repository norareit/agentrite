// What the tests of the wrapper share: the project they set up and the calls they read.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  fakeHost,
  homeMount,
  harnessInstalls,
  harnessPackages,
  harnessRecord,
  hostVersions,
  installKitPackage,
  kitVersion,
  listAddress,
  STANDARD,
  STANDARD_NAMES,
  logDirectoriesOf,
  logDirectory,
  logMounts,
  secretEnvironment,
  updateEnvironment,
  updateMounts,
  writeJunieToken,
  writeCopilotToken,
  writeClaudeToken,
  writeStartSettings,
} from './wrapper-fixture.mjs';
import { HARNESS_NAMES } from '../scripts/agentrite-harness.mjs';
import { copySharedModules } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const wrapper = fileURLToPath(new URL('../container/sandbox.sh', import.meta.url));
const kitScripts = fileURLToPath(new URL('../scripts/', import.meta.url));
export const kitPath = 'project/node_modules/agentrite/container';

// The harnesses of the list other than `harness`, which a test that varies one harness keeps as they are.
export const othersOf = (harness) => STANDARD.filter((other) => other !== harness);

// The calls the fake `docker` recorded for a wrapper that handed Compose the harnesses of `versions`, a map of each
// harness of the project to its version, and the installed kit's version: each of `commands` after what every call
// opens with.
export function composeCalls(root, container, versions, ...commands) {
  const names = HARNESS_NAMES.filter((name) => versions[name] !== undefined);
  const opening =
    'AGENTRITE_CONTAINER=node_modules/agentrite/container ' +
    `SANDBOX_HARNESS_PACKAGES=${harnessPackages(versions)} SANDBOX_HARNESS_INSTALLS=${harnessInstalls(versions)} ` +
    `SANDBOX_HARNESS_RECORD=${harnessRecord(versions)} ` +
    `SANDBOX_HARNESS_DIRECTORIES=${logDirectoriesOf(names).join(' ')} ` +
    `SANDBOX_AGENTRITE_VERSION=${kitVersion} docker compose ` +
    `--project-directory ${root} -f ${container}/compose.yml -f ${root}/sandbox/compose.project.yml`;
  return commands.map((command) => `${opening} ${command}`);
}

// The flags of the log directory of the project at `root`, where `setUp` puts it: in the data directory of the home
// that lies beside the project.
export const homeLogs = (root) => logDirectory(join(dirname(root), 'home', '.local', 'share'), root);

// The kit's container/ of the project at `root`, where `setUp` installs it.
const containerOf = (root) => join(root, 'node_modules', 'agentrite', 'container');

// The `run` of a wrapper given `echo hi` for the project at `root` and its harnesses `names`: the flags of the host's
// terminal in `terminal`, then the environment that turns off the harnesses' updates, then `environment`, then
// `mounted` at /work, then the files that turn off the updates, then `mounts`, and last the directories of `logs`.
export const runCommand = (
  root,
  mounted = root,
  mounts = '',
  logs = homeLogs(root),
  terminal = '',
  environment = '',
  names = STANDARD_NAMES,
) =>
  `run --rm --name project-sandbox-run-<run> ${terminal}${updateEnvironment(names)}${environment}` +
  `${secretEnvironment(names)}--volume ${mounted}:/work ` +
  `${updateMounts(containerOf(root), names)}${mounts}${homeMount()}${logMounts(logs, names)}sandbox echo hi`;

// A project with the kit's wrapper installed at `kitPath` under `root`, the kit's readers of agentrite.json and of the
// harnesses beside it and nothing else of the kit, an agentrite.json that holds `"bell": false`, `"modelServer":
// false` and every harness of the list alone, and the host of `fakeHost`, whose `docker` records each call with the
// AGENTRITE_CONTAINER and the variables of the harnesses and the kit's version it saw. The project's
// Compose file gives the build arguments `buildArgs`, where `null` stands for a configuration Compose refuses, and
// the image exists unless `imageExists` is false. The wrapper runs with a home of its own, `home`, which is empty
// until a test fills it, so that no test depends on what the home of whoever runs the suite holds. `run` runs the
// wrapper with that home alone, and `runWith` with the variables of `env` besides and in the working directory
// `cwd`.
export function setUp(
  testContext,
  kitPath = 'node_modules/agentrite/container',
  buildArgs = { PLAYWRIGHT_VERSION: '1.59.1' },
  imageExists = true,
) {
  const base = temporaryDirectory(testContext, 'sandbox-wrapper-');
  const root = join(base, 'project');
  mkdirSync(join(root, 'sandbox'), { recursive: true });
  writeFileSync(join(root, 'sandbox', 'compose.project.yml'), '');
  const container = join(base, kitPath);
  mkdirSync(container, { recursive: true });
  copyFileSync(wrapper, join(container, 'sandbox.sh'));
  // The wrapper reads the kit's KIT_ALLOWLIST from the base Compose file beside it.
  copyFileSync(join(dirname(wrapper), 'compose.yml'), join(container, 'compose.yml'));
  chmodSync(join(container, 'sandbox.sh'), 0o755);
  installKitPackage(join(container, '..'));
  copySharedModules(join(container, '..'));
  // The wrapper reads the start's settings and the harnesses with the kit's helper, in the kit's scripts/ beside its
  // container/, and mounts files of the kit's container/harnesses/ and container/bell/.
  mkdirSync(join(container, '..', 'scripts'));
  for (const file of [
    'agentrite-session-trace.mjs',
    'agentrite-settings.mjs',
    'agentrite-cleanup-period.mjs',
    'agentrite-token-file.mjs',
    'agentrite-opencode-providers.mjs',
    'agentrite-sandbox.mjs',
    'agentrite-roles.mjs',
    'agentrite-harness.mjs',
    'agentrite-headless.mjs',
    'agentrite-instructions.mjs',
    'agentrite-json.mjs',
  ]) {
    copyFileSync(join(kitScripts, file), join(container, '..', 'scripts', file));
  }
  cpSync(join(kitScripts, 'harnesses'), join(container, '..', 'scripts', 'harnesses'), { recursive: true });
  // OpenCode's host member reads the kit's configuration of OpenCode, to give it the host's local providers.
  mkdirSync(join(container, 'harnesses', 'opencode'), { recursive: true });
  copyFileSync(
    join(dirname(wrapper), 'harnesses', 'opencode', 'opencode.json'),
    join(container, 'harnesses', 'opencode', 'opencode.json'),
  );
  writeStartSettings(root);
  const home = join(base, 'home');
  mkdirSync(home);
  writeJunieToken(home);
  writeCopilotToken(home);
  writeClaudeToken(home);
  const host = fakeHost(base, [
    'AGENTRITE_CONTAINER',
    'SANDBOX_HARNESS_PACKAGES',
    'SANDBOX_HARNESS_INSTALLS',
    'SANDBOX_HARNESS_RECORD',
    'SANDBOX_HARNESS_DIRECTORIES',
    'SANDBOX_AGENTRITE_VERSION',
  ]);
  writeFileSync(host.projectBuildArgs, buildArgs === null ? '' : JSON.stringify(buildArgs));
  if (!imageExists) rmSync(host.imageLabels);
  const runWith = ({ env = {}, cwd }, ...args) =>
    spawnSync(join(container, 'sandbox.sh'), args, {
      encoding: 'utf-8',
      cwd,
      env: { ...env, HOME: home, PATH: host.bin },
    });
  const run = (...args) => runWith({}, ...args);
  return { base, root, container, home, run, runWith, ...host };
}

// The harness versions. Each is the first of: what the project's Compose file gives, and what the host's command
// reports. A harness with neither keeps the version the image's label records, and gets the latest published one,
// which the wrapper asks `npm` for, when the image is built. The wrapper hands Compose the versions the image is
// built with in variables of its own, and learns of the project's from the merged configuration. Every case that
// varies one harness is made for each harness of the list.
export const runOnly = (root, container, versions) =>
  composeCalls(root, container, versions, runCommand(root));
export const buildAndRun = (root, container, versions) =>
  composeCalls(root, container, versions, 'build', runCommand(root));

export const recordsNoneLine = (harness, wanted, source) =>
  `sandbox.sh: the image records no ${harness} version and ${wanted} is wanted, from ${source}. Rebuilding.\n`;
export const latestLine = (harness, version, { sandbox }) =>
  sandbox.install.from === 'latest'
    ? `sandbox.sh: the image is built with the latest release of ${harness}, ${version}, which its vendor's ` +
      "manifest names.\n"
    : `sandbox.sh: neither the project nor the host gives a version of ${harness}, so the image is built with the ` +
      `latest published, ${version}.\n`;
export const notFoundLines = ({ title, sandbox }) =>
  (sandbox.install.from === 'npm'
    ? `sandbox.sh: could not find the latest published version of ${title}: ` +
      `'npm view ${sandbox.install.package} version' gave none.\n`
    : sandbox.install.from === 'latest'
      ? `sandbox.sh: could not find the latest release of ${title}: '${listAddress({ sandbox })}' gave none.\n` +
        "The image holds the release the vendor's manifest names when it is built. Check that the host reaches that " +
        'address, and start again.\n'
      : `sandbox.sh: could not find the latest version of ${title}: '${sandbox.install.latest.url}' gave none.\n`) +
  (sandbox.install.from === 'latest'
    ? ''
    : `Give a version in sandbox/compose.project.yml, under services.sandbox.build.args as ` +
      `${sandbox.versionArgument}, or install ${title} on the host.\n`);

// What the wrapper asks of the registry and of the vendors' lists for the harnesses `harnesses`, in their order, as
// the fake `npm` and the fake `curl` record it.
const asked = (...harnesses) => ({
  npm: harnesses
    .filter(({ sandbox }) => sandbox.install.from === 'npm')
    .map(({ sandbox }) => `npm view ${sandbox.install.package} version --fetch-retries=0`),
  curl: harnesses
    .filter(({ sandbox }) => sandbox.install.from !== 'npm')
    .map((harness) => `curl -fsSL --max-time 30 -- ${listAddress(harness)}`),
});
export const assertAsked = ({ npmCalls, curlCalls }, ...harnesses) => {
  assert.deepEqual(npmCalls(), asked(...harnesses).npm);
  assert.deepEqual(curlCalls(), asked(...harnesses).curl);
};

// The developer's Claude Code status line, which the module of Claude Code takes from the host. The wrapper mounts
// the host's script and the kit's managed settings file that runs it, both or neither: Docker would create a
// root-owned directory at a script that is not there, and the settings without a script would blank a status line
// set inside the sandbox.
export const statusLinePath = (home) => join(home, '.claude', 'statusline-command.sh');

export function expectedRun(root, container, mounts = '') {
  return composeCalls(root, container, hostVersions, runCommand(root, root, mounts));
}

export const startForms = [
  ['--in-place', () => ['--in-place']],
  ['--workdir', (workdir) => ['--workdir', workdir]],
];

// The `run` of a start of `form` in the project at `root`, with `mounts` and `environment`.
export function startRun(root, container, form, workdir, mounts, environment) {
  const mounted = form === '--in-place' ? root : workdir;
  return composeCalls(
    root,
    container,
    hostVersions,
    runCommand(root, mounted, mounts, homeLogs(root), '', environment),
  );
}
