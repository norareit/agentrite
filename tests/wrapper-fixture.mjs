// The host the two wrapper tests run the wrapper on: a `bin` directory that is the whole PATH, so that no test
// depends on which harnesses the host that runs the suite has, or at which version.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { basename, delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HARNESS_NAMES, HARNESSES } from '../scripts/agentrite-harness.mjs';
import { copySharedModules, copyKitInstructions, kitSettingsText } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

// The harnesses whose version a project or the host can hold, which are the ones the tests of the wrapper's versions go
// over and the default of a project of the fixture. A harness of the latest release has tests of its own.
export const STANDARD = HARNESSES.filter(({ sandbox }) => sandbox.install.from !== 'latest');
export const STANDARD_NAMES = STANDARD.map(({ name }) => name);

// Whether the image installs a harness with its vendor's installer, and not from npm.
export const isInstalled = ({ sandbox }) => sandbox.install.from === 'installer';

// A version of the shape the harness takes: three numbers for a package of npm, and the two of a build for a harness
// its vendor's installer installs.
export const shapedVersion = (harness, major, minor) =>
  isInstalled(harness) ? `${major}.${minor}` : `${major}.${minor}.0`;

// What the fake `npm` gives as the latest published version of each harness's package, and the fake `curl` the list
// or manifest of each harness's vendor reads it from. They differ from `hostVersions`, so that the tests tell the two
// sources apart by their values.
export const latestVersions = Object.fromEntries(
  STANDARD.map((harness, index) => [harness.name, shapedVersion(harness, 97 - index, index + 3)]),
);

// The version each fake harness prints, by its name, for every harness of the list. The versions are ones no release
// of a harness has, so that no test comes to depend on what the registry holds.
export const hostVersions = Object.fromEntries(
  STANDARD.map((harness, index) => [
    harness.name,
    shapedVersion(harness, 99 - index, index + 1),
  ]),
);

// What the fake `curl` gives as the version of the manifest of each harness of the latest release, which no host and no
// image of a test holds unless the test says so.
export const manifestVersions = Object.fromEntries(
  HARNESSES.filter(({ sandbox }) => sandbox.install.from === 'latest').map((harness) => [
    harness.name,
    shapedVersion(harness, 93, 7),
  ]),
);

// What a fake harness prints for --version: the first of the bare version, its name and the version, its command and
// the version, its command with -cli and the version, as Codex prints it, and `GitHub <title> <version>.`, as Copilot
// CLI prints it, that its module reads as the version.
// A harness whose module reads none of them fails here, naming it, so that a harness added to the list gets a fake
// of its own.
export function versionPrinted({ name, title, start, sandbox }, version) {
  const candidates = [
    version,
    `${name} ${version}`,
    `${start.command} ${version}`,
    `${start.command}-cli ${version}`,
    `${title} version: 26.1.0 (${version})`,
    `GitHub ${title} ${version}.`,
  ];
  const printed = candidates.find(
    (candidate) => sandbox.readVersion(`${candidate}\n`) === version,
  );
  assert.ok(printed, `the fake ${name} prints no version that its readVersion reads`);
  return printed;
}

// The address of the list or manifest of a harness its vendor installs, for the architecture of the suite's host.
export const listAddress = ({ sandbox }) =>
  sandbox.install.from === 'latest' ? sandbox.install.latest.url(process.arch) : sandbox.install.latest.url;

// What a fake `curl` prints for the address of the list of a harness its vendor's installer installs, so that the
// harness's module reads `version` of it: the first of some forms of a list that its `latest.read` reads that
// version of. A harness whose reader reads none of them fails here, naming it, so that a harness added to the list
// gets a list of its own.
export function listPrinted({ name, sandbox }, version) {
  const candidates = [
    version,
    `${name} ${version}`,
    `{"version":"${version}","platform":"linux-amd64"}\n`,
  ];
  const printed = candidates.find((candidate) => sandbox.install.latest.read(candidate) === version);
  assert.ok(printed, `the fake list of ${name} holds no text that its latest.read reads`);
  return printed;
}

// The version of the kit that `installKitPackage` installs, which no release has, so that no test comes to depend on
// the version of the working tree.
export const kitVersion = '97.0.0';

// Writes the `package.json` of an installed kit into `installed`, a directory that stands for one, with the version
// `kitVersion`. The wrapper reads it beside its `container/`.
export function installKitPackage(installed) {
  mkdirSync(installed, { recursive: true });
  writeFileSync(join(installed, 'package.json'), `${JSON.stringify({ name: 'agentrite', version: kitVersion })}\n`);
}

// The record of the harnesses an image holds, as its label writes it: `<name>@<version>` of each harness of `versions`,
// a map of names to versions, in the order of the list, a version left out or empty leaving its harness out.
export function harnessRecord(versions) {
  return HARNESS_NAMES.filter((name) => versions[name])
    .map((name) => `${name}@${versions[name]}`)
    .join(' ');
}

// The packages of the harnesses of npm among those of `versions`, at their versions, as the wrapper hands them to the
// build.
export function harnessPackages(versions) {
  return HARNESSES.filter(({ name, sandbox }) => versions[name] && sandbox.install.from === 'npm')
    .map(({ name, sandbox }) => `${sandbox.install.package}@${versions[name]}`)
    .join(' ');
}

// The words <name>@<version> of the harnesses their vendor's installer installs among those of `versions`, as the
// wrapper hands them to the build.
export function harnessInstalls(versions) {
  return HARNESSES.filter(({ name, sandbox }) => versions[name] && sandbox.install.from !== 'npm')
    .map(({ name }) => `${name}@${versions[name]}`)
    .join(' ');
}

// The content of a fake host's `imageLabels`: the image's two labels, the record of the harnesses of `versions` and
// the version of the kit, as `<record>|<kit>`. The kit's is `kitVersion` unless it is given as `kit`.
export function imageLabelsText({ kit = kitVersion, ...versions }) {
  return `${harnessRecord(versions)}|${kit}\n`;
}

// The lines of a fake `docker` that answer `image inspect` with the labels in `imageLabels`, which the wrapper's
// format asks for both of.
function labelsAnswer(imageLabels) {
  return `cat "${imageLabels}"; exit 0`;
}

// The harnesses of the list named `names`, in the order of the list.
const harnessesNamed = (names) => HARNESSES.filter(({ name }) => names.includes(name));

const TRACE_DIRECTORY = '.local/state/agentrite/.session-trace';

// The directories the wrapper mounts from the host for the harnesses named `names`, as they lie in a home: theirs,
// in the order of the list, and then that of the session trace. In the project's log directory they have these
// places, and in the container the same under /home/agent.
export function logDirectoriesOf(names = STANDARD_NAMES) {
  return [...harnessesNamed(names).flatMap(({ sandbox }) => sandbox.logDirectories), TRACE_DIRECTORY];
}

// The directories of every harness of the list.
export const logDirectories = logDirectoriesOf();

// The flags of the environment a run is given for the harnesses named `names` that turn off each one's updates, each
// followed by a space.
export function updateEnvironment(names = STANDARD_NAMES) {
  return harnessesNamed(names)
    .flatMap(({ sandbox }) => sandbox.updates.environment)
    .map((entry) => `--env ${entry} `)
    .join('');
}

// The flags of the environment a run with "bell": true is given for the harnesses named `names` that ring the bell.
export function bellEnvironment(names = STANDARD_NAMES) {
  return harnessesNamed(names)
    .flatMap(({ sandbox }) => sandbox.bell.environment)
    .map((entry) => `--env ${entry} `)
    .join('');
}

// The flags of the environment a run is given for the secrets of the harnesses named `names`, by name alone, each
// followed by a space, as the wrapper gives them with a token file of each harness in the home. Read from the
// harnesses' modules, which are asked with a reader that finds a token, so that a harness that takes a secret is
// found without an edit here.
export function secretEnvironment(names = STANDARD_NAMES) {
  const found = { found: true, text: junieToken, shared: false };
  const start = {
    modelServer: false,
    readKit: () => ({ found: false }),
    config: '/config',
    readPrivate: () => found,
    inLogs: () => true,
  };
  return harnessesNamed(names)
    .flatMap(({ sandbox }) => sandbox.host('/home', () => ({ found: false }), start).secrets)
    .map(({ name }) => `--env ${name} `)
    .join('');
}

// The flag of a file of the kit at `container` that a harness mounts of its own directory.
const kitMount = (container, name) => ({ path, target }) =>
  `--volume ${container}/harnesses/${name}/${path}:${target}:ro `;

// The flags of the files of the kit at `container` that a run mounts for the harnesses named `names` to turn off each
// one's updates.
export function updateMounts(container, names = STANDARD_NAMES) {
  return harnessesNamed(names)
    .flatMap(({ name, sandbox }) => sandbox.updates.mounts.map(kitMount(container, name)))
    .join('');
}

// The flags of the files of the kit at `container` that a run with "bell": true mounts: the script every harness's
// bell runs, then the files of the bell of each harness named `names`.
export function bellMounts(container, names = STANDARD_NAMES) {
  return [
    `--volume ${container}/bell/ring-bell.sh:/etc/agentrite/bell/ring-bell.sh:ro `,
    ...harnessesNamed(names).flatMap(({ name, sandbox }) => sandbox.bell.mounts.map(kitMount(container, name))),
  ].join('');
}

// Writes the agentrite.json of a start of the sandbox into `root`: `bell`, `modelServer`, false unless it is given,
// and `harnesses`, every harness of the list unless it is given, the three keys a start reads.
export function writeStartSettings(root, { bell = false, modelServer = false, harnesses = STANDARD_NAMES } = {}) {
  writeFileSync(join(root, 'agentrite.json'), `${JSON.stringify({ bell, modelServer, harnesses })}\n`);
}

// Writes into `root` an agentrite.json that is valid whole, with the default branch `master`, every harness of the list
// and no bell, and the kit's instruction files it names under `node_modules/agentrite`. A unit run that makes a new
// clone reads `defaultBranch` of a file that is valid whole, where a start reads the three keys of
// `writeStartSettings`.
export function writeUnitRunSettings(root) {
  copyKitInstructions(join(root, 'node_modules', 'agentrite'));
  writeFileSync(
    join(root, 'agentrite.json'),
    kitSettingsText({ defaultBranch: 'master', harnesses: STANDARD_NAMES, sandbox: true, bell: false }),
  );
}

// Asserts that `stderr` lists the four forms of the wrapper, as it does with every refusal of its arguments.
export function assertFormsListed(stderr) {
  assert.match(stderr, /sandbox\.sh UNIT /);
  assert.match(stderr, /sandbox\.sh --in-place /);
  assert.match(stderr, /sandbox\.sh --workdir DIR /);
  assert.match(stderr, /sandbox\.sh --connect UNIT /);
}

// The token of Junie in the developer's configuration directory under `home`, where a start of the sandbox reads it,
// mode 0600 as it must be, so that the start of a project that names Junie prints nothing of it.
export const junieToken = 'a-token-of-the-suite';
// The login of Antigravity CLI in the log directory `logs`, where a start reads it, so that the start of a project that
// names it prints no note of a missing login.
export function writeAgyLogin(logs) {
  const directory = join(logs, '.gemini', 'antigravity-cli');
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'antigravity-oauth-token'), '{}\n', { mode: 0o600 });
}

export function writeJunieToken(home, text = `${junieToken}\n`) {
  writeTokenFile(home, 'junie-token', text);
}

// The token of Copilot CLI, as `junieToken` is Junie's.
export const copilotToken = 'another-token-of-the-suite';

export function writeCopilotToken(home, text = `${copilotToken}\n`) {
  writeTokenFile(home, 'copilot-token', text);
}

// The token of Claude Code, as `junieToken` is Junie's.
export const claudeToken = 'a-third-token-of-the-suite';

export function writeClaudeToken(home, text = `${claudeToken}\n`) {
  writeTokenFile(home, 'claude-token', text);
}

function writeTokenFile(home, name, text) {
  const directory = join(home, '.config', 'agentrite');
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, name), text, { mode: 0o600 });
}

// The log directory of the project at `root` on a host whose data directory is `data`.
export function logDirectory(data, root) {
  return join(data, 'agentrite', basename(root));
}

// The flags the wrapper passes for the log directory `logs` and the harnesses named `names`, as a recorded call holds
// them, each followed by a space.
export function logMounts(logs, names = STANDARD_NAMES) {
  return logDirectoriesOf(names)
    .map((directory) => `--volume ${logs}/${directory}:/home/agent/${directory} `)
    .join('');
}

// The flag of the home volume of the Compose project `project`, which every run that is not a variant's mounts as the
// agent's home.
export const homeMount = (project = 'project-sandbox') => `--volume ${project}_agent-home:/home/agent `;

// Unit 0181. The directory of the variant `branch` under the log directory `logs`, and the flag that mounts it as the
// agent's home.
export const variantDirectory = (logs, branch) => join(logs, 'variants', branch.replaceAll('/', '~'));
export const variantMount = (logs, branch) =>
  `--env SANDBOX_VARIANT_HOME=1 --volume ${variantDirectory(logs, branch)}:/home/agent `;

// The call of Docker that runs the script of a variant's home with `command`, as a recorded call holds it after its
// variables: in a container of `image` with no network and no capability, which mounts the home volume of `project` and
// the log directory, and for `copy-in` the variant's directory, and is given what the harnesses named `names` share.
// `branch` is the variant the run is of, and none for the `copy-back` of a run that is of no variant.
export function variantHomeCall(command, { logs, branch, names, project = 'project-sandbox', image = 'image' }) {
  const shared = harnessesNamed(names).flatMap(({ sandbox }) => [
    ...sandbox.shared.logins.map((path) => `login=${path}`),
    ...sandbox.shared.settings.map((path) => `settings=${path}`),
    ...sandbox.shared.databaseLogins.map(({ path, tables }) => `database-login=${path}:${tables.join()}`),
    ...sandbox.shared.loginState.map(({ login, path, keys }) => `login-state=${login}:${path}:${keys.join()}`),
  ]);
  const directories = logDirectoriesOf(names).map((directory) => `log-directory=${directory}`);
  const key = branch?.replaceAll('/', '~');
  const copyIn = command === 'copy-in';
  const roots = copyIn
    ? ['variant=/variant', `state=/shared/logs/variant-logins/${key}`]
    : ['variants=/shared/logs/variants', 'states=/shared/logs/variant-logins', ...(key ? [`own=${key}`] : [])];
  return (
    'docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges:true ' +
    `--user ${process.getuid()}:${process.getgid()} --entrypoint /usr/local/bin/node ` +
    `${homeMount(project)}--volume ${logs}:/shared/logs ` +
    (copyIn ? `--volume ${variantDirectory(logs, branch)}:/variant ` : '') +
    `${image} /usr/local/lib/agentrite/variant-home.mjs ${command} home=/home/agent logs=/shared/logs ` +
    [...roots, ...directories, ...shared].join(' ')
  );
}

// The commands the wrapper, the dev shim and the fakes below run, besides `docker`, `npm` and the harnesses, and
// those a unit run and the scripts that play its agent run: `git` and what follows it. A node's own directory
// cannot be put on the PATH instead, because a harness installed with `npm install -g` sits in it, and so does the
// real `npm`.
const linkedCommands = [
  'bash',
  'basename',
  'cat',
  'chmod',
  'dirname',
  'id',
  'git',
  'grep',
  'mkdir',
  'mktemp',
  'mv',
  'rm',
];

function findOnPath(command) {
  for (const directory of (process.env.PATH ?? '').split(delimiter)) {
    const candidate = join(directory, command);
    if (directory !== '' && existsSync(candidate)) return candidate;
  }
  throw new Error(`${command} is not on the PATH of the suite, and the wrapper needs it`);
}

export function writeCommand(bin, name, script) {
  writeFileSync(join(bin, name), `#!/usr/bin/env bash\n${script}\n`);
  chmodSync(join(bin, name), 0o755);
}

// The text of the base Compose file's KIT_ALLOWLIST block as Compose gives it, with the variable it holds replaced by
// `harnessAllowlist`: the block's lines without their indentation, and one line break at the end.
const baseCompose = readFileSync(new URL('../container/compose.yml', import.meta.url), 'utf-8');
export function kitAllowlist(harnessAllowlist) {
  const lines = baseCompose.split('\n');
  const block = [];
  for (const line of lines.slice(lines.indexOf('      KIT_ALLOWLIST: |') + 1)) {
    if (line.trim() !== '' && !line.startsWith('        ')) break;
    block.push(line.slice(8));
  }
  while (block.at(-1) === '') block.pop();
  return `${block.join('\n').replace(/\$\{SANDBOX_HARNESS_ALLOWLIST:\?[^}]*\}/, harnessAllowlist)}\n`;
}

// The node script with which both hosts' `docker` answers `config --format json`: it reads the JSON object of the
// project's build arguments on its input, the project's environment from PROJECT_ENVIRONMENT, a file of a JSON object,
// and the project's Compose file from PROJECT_COMPOSE. The base file's build arguments, KIT_ALLOWLIST and
// MODEL_SERVER_ADMITTED come from the wrapper's variables, as Compose interpolates them, and the project's stand over
// them.
const mergedConfiguration = `
    let json = "";
    process.stdin.on("data", (chunk) => (json += chunk));
    process.stdin.on("end", () => {
      const fs = require("fs");
      const env = process.env;
      const args = {
        HARNESS_PACKAGES: env.SANDBOX_HARNESS_PACKAGES,
        HARNESS_INSTALLS: env.SANDBOX_HARNESS_INSTALLS,
        HARNESS_RECORD: env.SANDBOX_HARNESS_RECORD,
        HARNESS_DIRECTORIES: env.SANDBOX_HARNESS_DIRECTORIES,
        AGENTRITE_VERSION: env.SANDBOX_AGENTRITE_VERSION,
        ...JSON.parse(json),
      };
      const environment = {
        KIT_ALLOWLIST: JSON.parse(env.KIT_ALLOWLIST_TEXT).replace("\\u0000", env.SANDBOX_HARNESS_ALLOWLIST),
        MODEL_SERVER_ADMITTED: env.SANDBOX_MODEL_SERVER_ADMITTED,
        ...JSON.parse(fs.readFileSync(env.PROJECT_ENVIRONMENT, "utf-8")),
      };
      const file = env.PROJECT_COMPOSE;
      const project = file && fs.existsSync(file) ? fs.readFileSync(file, "utf-8") : "";
      const literal = project.match(/^name: (\\S+)$/m)?.[1];
      const name = literal ?? "project-sandbox";
      const sandbox = { image: literal ?? "image", build: { args }, environment };
      // Compose merges a service the project still names agent beside the kit, which gives no image
      const services = /^  agent:$/m.test(project) ? { agent: sandbox, sandbox: { build: { args } } } : { sandbox };
      console.log(JSON.stringify({ name, services }));
    });
  `;

// The variables that the kit's base Compose file requires with `${NAME:?...}`, which Compose refuses to read the file
// without, or with an empty value, and with `${NAME?...}`, which it refuses to read it without, whatever it is asked.
const composeText = readFileSync(new URL('../container/compose.yml', import.meta.url), 'utf-8');
const requiredVariables = [...composeText.matchAll(/\$\{(\w+):\?/g)].map((match) => match[1]);
const settableVariables = [...composeText.matchAll(/\$\{(\w+)\?/g)].map((match) => match[1]);

// The lines of a fake `docker` that answer `config --format json` with the build arguments of the file
// `projectBuildArgs` and the environment of the file `projectEnvironment`, as `fakeHost` describes. As Compose does,
// it refuses when a variable of `requiredVariables` is missing a value.
function configAnswer(projectBuildArgs, projectEnvironment) {
  const required = [
    ...requiredVariables.map(
      (name) => `  [ -n "\${${name}:-}" ] || { echo "required variable ${name} is missing a value" >&2; exit 15; }`,
    ),
    ...settableVariables.map(
      (name) => `  [ -n "\${${name}+x}" ] || { echo "required variable ${name} is missing a value" >&2; exit 15; }`,
    ),
  ].join('\n');
  const allowlistText = JSON.stringify(kitAllowlist('\u0000')).replaceAll("'", "'\\''");
  return `if [[ " $* " == *" config --format json "* ]]; then
${required}
  export PROJECT_ENVIRONMENT="${projectEnvironment}" KIT_ALLOWLIST_TEXT='${allowlistText}'
  [ -s "${projectBuildArgs}" ] || { echo "validating compose.project.yml: invalid" >&2; exit 15; }
  for argument in "$@"; do
    [ "$previous" != "-f" ] || export PROJECT_COMPOSE="$argument"
    previous="$argument"
  done
  exec node -e '${mergedConfiguration}' < "${projectBuildArgs}"
fi`;
}

// The lines of `file` as a function that reads them each time it is called, with none for a file not there.
const linesOf = (file) => () => {
  try {
    return readFileSync(file, 'utf-8').trim().split('\n');
  } catch {
    return [];
  }
};

// Creates `bin` under `base`, holding `node`, the commands of `linkedCommands`, the command of each harness of the
// list and the `npm` that `fakeHost` describes, and no `docker`, and returns `bin` and what a test needs of `npm`.
function hostBin(base) {
  const bin = join(base, 'bin');
  mkdirSync(bin);
  symlinkSync(process.execPath, join(bin, 'node'));
  for (const command of linkedCommands) symlinkSync(findOnPath(command), join(bin, command));
  for (const harness of HARNESSES) {
    // A harness of the latest release is on the host with a version of its own, which no project names.
    const version = hostVersions[harness.name] ?? shapedVersion(harness, 5, 5);
    writeCommand(bin, harness.start.command, `echo '${versionPrinted(harness, version)}'`);
  }

  const npmRecord = join(base, 'npm-calls');
  const npmPrints = join(base, 'npm-prints');
  const npmFails = join(base, 'npm-fails');
  writeCommand(
    bin,
    'npm',
    `echo "npm $*" >> "${npmRecord}"
if [ -f "${npmFails}" ]; then echo "npm error code ECONNREFUSED" >&2; exit 1; fi
if [ -f "${npmPrints}" ]; then cat "${npmPrints}"; exit 0; fi
[ "$1 $3" = "view version" ] || exit 64
case "$2" in
${HARNESSES.filter(({ sandbox }) => sandbox.install.from === 'npm')
  .map(({ name, sandbox }) => `  ${sandbox.install.package}) echo '${latestVersions[name]}' ;;`)
  .join('\n')}
  *) echo "npm error code E404" >&2; exit 1 ;;
esac`,
  );

  const curlRecord = join(base, 'curl-calls');
  const curlPrints = join(base, 'curl-prints');
  const curlFails = join(base, 'curl-fails');
  const lists = HARNESSES.filter(({ sandbox }) => sandbox.install.from !== 'npm').map((harness) => {
    const list = listPrinted(harness, latestVersions[harness.name] ?? manifestVersions[harness.name]);
    return `  *"${listAddress(harness)}"*) printf '%s' '${list}' ;;`;
  });
  writeCommand(
    bin,
    'curl',
    `echo "curl $*" >> "${curlRecord}"
if [ -f "${curlFails}" ]; then echo "curl: (7) Failed to connect" >&2; exit 7; fi
if [ -f "${curlPrints}" ]; then cat "${curlPrints}"; exit 0; fi
case "$*" in
${lists.join('\n')}
  *) echo "curl: (22) The requested URL returned error: 404" >&2; exit 22 ;;
esac`,
  );

  return {
    bin,
    npmPrints,
    npmFails,
    npmCalls: linesOf(npmRecord),
    curlPrints,
    curlFails,
    curlCalls: linesOf(curlRecord),
  };
}

// The `docker compose run` of a run without a terminal, under way: its container is running under the name written into
// the file it is given, and on a signal it ends at once with the status Compose gives and leaves the container there.
// Node and not bash, because it has to notice a SIGINT that was ignored when it started, as Compose does. It ends by
// itself after a while, so that a test that fails leaves no process. The second file it is given holds the status for
// SIGTERM of a Compose that does not give 130, or nothing.
const outlivedRunScript = `
const onTerm = Number(require('fs').readFileSync(process.argv[3], 'utf-8')) || 130;
for (const [signal, status] of [['SIGINT', 130], ['SIGTERM', onTerm], ['SIGHUP', 129]]) {
  process.on(signal, () => process.exit(status));
}
require('fs').writeFileSync(process.argv[2], '0123456789ab\\n');
setTimeout(() => process.exit(0), 20000);
`;

// Creates `bin` under `base` and returns what a test needs of it:
//
// * the command of each harness of the list, which prints its version of `hostVersions`. A test that wants a harness
//   absent removes its file, and one that wants it to misbehave rewrites it with `writeCommand`
// * a `docker` that records each call in `calls`, opened by the variables named in `recorded` as it saw them. Three
//   questions it answers without recording them:
//     * `config --format json`, with the merged configuration: the image name, the build arguments the base
//       Compose file takes from the wrapper's variables with the JSON object in `projectBuildArgs` over them, which
//       stands for what the project's Compose file gives, and the environment, the base file's KIT_ALLOWLIST with
//       the JSON object in `projectEnvironment` over it. An empty `projectBuildArgs` stands for a configuration
//       Compose refuses. The name and the services come from the file of the last `-f` of the call: a line
//       `name: <name>` at the left margin gives the name and the image, and a line `  agent:` makes a service
//       `agent` beside a `sandbox` that has no image, as Compose merges the two files
//     * `image inspect`, with the content of `imageLabels`, which is the image's two labels as `imageLabelsText`
//       writes them, or with exit 1 when the file is not there, which stands for a missing image. An
//       `image inspect` whose format names the label of a project's Dockerfile is answered with the content of
//       `imageProjectDockerfile` instead, which is empty unless a test writes it, and with exit 1 likewise
//     * `ps`, with the content of the file `runningContainer` when that is there, which stands for a container
//       running under the name the file holds, and with nothing otherwise. It fails instead, as it does with no
//       daemon to ask, when the file `psFails` is there
//   Every call it records writes the SANDBOX_HARNESS_ALLOWLIST it saw, which `harnessAllowlist` reads, and adds a line
//   of the SANDBOX_MODEL_SERVER_ADMITTED it saw, which `modelServerAdmitted` reads, one for each call. A `build` is
//   recorded and then fails when the file `buildFails` is there. An `rm` is recorded and does nothing. An `exec` is
//   recorded, runs nothing, and exits with the status the file `execStatus` holds when that is there, which stands for
//   the status of the command Docker ran in the container. A `run` is recorded and then plays the agent when the file
//   `agentScript` is there: it runs that file with `bash` in the directory the call mounts at `/work`, and exits with
//   its status. When the file `outlivedRun` is there, the `run` then stays, as `outlivedRunScript` says, for a signal
//   that ends it and leaves its container running, a `SIGTERM` with the status the file holds when it holds one. A
//   `stop` is recorded, runs the file `stopScript` with `bash` when that is there, which stands for what the command
//   does before it ends, and then removes `runningContainer`. When the file `oldDocker` is there, which stands for a
//   Docker before 23.0, a `stop` with `--signal` fails and leaves the container running. A `run` of Docker itself,
//   which is the script of a variant's home, is recorded and runs nothing, and fails when the command it is given is
//   the content of the file `variantHomeFails`. Given the command of `variantHomeSays`, it says that it passed a
//   variant over, and does not fail
//
//   `dockerCalls` gives `<run>` in place of what sets apart the name of one run in place from that of another, and
//   `dockerCallsAsMade` gives the calls as they were made
// * an `npm` that records each call, which `npmCalls` reads, and answers `view <package> version` for the package of
//   each harness of npm among the list with the harness's version of `latestVersions`. It prints the content of the
//   file `npmPrints` instead when that is there, and fails, as the real one does with no registry to reach, when the
//   file `npmFails` is. A test that wants a host without `npm` removes its file
// * a `curl` that records each call, which `curlCalls` reads, and answers the address of the list of each harness its
//   vendor's installer installs with a list that gives the harness's version of `latestVersions`. It prints the
//   content of the file `curlPrints` instead when that is there, and fails, as the real one does with no vendor to
//   reach, when the file `curlFails` is
export function fakeHost(base, recorded) {
  const host = hostBin(base);
  const { bin } = host;

  const calls = join(base, 'docker-calls');
  const projectBuildArgs = join(base, 'project-build-args.json');
  const projectEnvironment = join(base, 'project-environment.json');
  const imageLabels = join(base, 'image-labels');
  const imageProjectDockerfile = join(base, 'image-project-dockerfile');
  const buildFails = join(base, 'build-fails');
  const runningContainer = join(base, 'running-container');
  const agentScript = join(base, 'agent-script');
  const psFails = join(base, 'ps-fails');
  const execStatus = join(base, 'exec-status');
  const outlivedRun = join(base, 'outlived-run');
  const outlivedRunProgram = join(base, 'outlived-run.cjs');
  const stopScript = join(base, 'stop-script');
  const oldDocker = join(base, 'old-docker');
  const variantHomeFails = join(base, 'variant-home-fails');
  const variantHomeSays = join(base, 'variant-home-says');
  writeFileSync(outlivedRunProgram, outlivedRunScript);
  const harnessAllowlist = join(base, 'harness-allowlist');
  const modelServerAdmitted = join(base, 'model-server-admitted');
  writeFileSync(projectBuildArgs, '{}');
  writeFileSync(projectEnvironment, '{}');
  writeFileSync(imageLabels, imageLabelsText(hostVersions));
  writeFileSync(imageProjectDockerfile, '');
  const record = recorded.map((variable) => `${variable}=$${variable}`).join(' ');
  writeCommand(
    bin,
    'docker',
    `if [ "$1 $2" = "image inspect" ]; then
  [ -f "${imageLabels}" ] || exit 1
  [[ " $* " != *com.ritenoar.agentrite.project-dockerfile* ]] || { cat "${imageProjectDockerfile}"; exit 0; }
  ${labelsAnswer(imageLabels)}
fi
if [ "$1" = "ps" ]; then
  if [ -f "${psFails}" ]; then echo "Cannot connect to the Docker daemon" >&2; exit 1; fi
  [ ! -f "${runningContainer}" ] || cat "${runningContainer}"
  exit 0
fi
${configAnswer(projectBuildArgs, projectEnvironment)}
echo "${record} docker $*" >> "${calls}"
printf '%s' "\${SANDBOX_HARNESS_ALLOWLIST:-}" > "${harnessAllowlist}"
printf '%s\\n' "\${SANDBOX_MODEL_SERVER_ADMITTED:-}" >> "${modelServerAdmitted}"
if [ "$1" = "exec" ]; then
  [ ! -f "${execStatus}" ] || exit "$(cat "${execStatus}")"
  exit 0
fi
if [[ " $* " == *" build "* ]] && [ -f "${buildFails}" ]; then echo "failed to solve: no network" >&2; exit 17; fi
if [ "$1" = "stop" ]; then
  if [ -f "${oldDocker}" ] && [[ " $* " == *" --signal "* ]]; then echo "unknown flag: --signal" >&2; exit 125; fi
  [ ! -f "${stopScript}" ] || bash "${stopScript}"
  rm -f "${runningContainer}"
  exit 0
fi
if [ "$1" = "run" ]; then
  if [ -f "${variantHomeFails}" ] && [[ " $* " == *" $(cat "${variantHomeFails}") "* ]]; then
    echo "variant-home.mjs: a link is in the way" >&2
    exit 1
  fi
  if [ -f "${variantHomeSays}" ] && [[ " $* " == *" $(cat "${variantHomeSays}") "* ]]; then
    echo "variant-home.mjs: the logins of the variant other were not copied back: a link" >&2
  fi
  exit 0
fi
if [[ " $* " == *" run "* ]]; then
  if [ -f "${agentScript}" ]; then
    for argument in "$@"; do
      case "$argument" in *:/work) work="\${argument%:/work}" ;; esac
    done
    cd "$work"
    # The agent takes the place of this process, so that its parent is the wrapper, unless the run stays after it.
    [ -f "${outlivedRun}" ] || exec bash "${agentScript}"
    bash "${agentScript}" || exit
  fi
  [ ! -f "${outlivedRun}" ] || exec node "${outlivedRunProgram}" "${runningContainer}" "${outlivedRun}"
fi`,
  );

  const dockerCallsAsMade = linesOf(calls);
  const dockerCalls = () => dockerCallsAsMade().map((call) => call.replace(/(--name \S+-run-)\d+-\d+/, '$1<run>'));
  return {
    ...host,
    projectBuildArgs,
    projectEnvironment,
    imageLabels,
    imageProjectDockerfile,
    buildFails,
    runningContainer,
    agentScript,
    psFails,
    execStatus,
    outlivedRun,
    stopScript,
    oldDocker,
    variantHomeFails,
    variantHomeSays,
    harnessAllowlist: () => readFileSync(harnessAllowlist, 'utf-8'),
    modelServerAdmitted: linesOf(modelServerAdmitted),
    dockerCalls,
    dockerCallsAsMade,
  };
}

// The Dockerfile of the stand-in for the kit's image that `dockerHost` builds: an image of one marker file, with the
// two labels the kit's image has, from the build arguments the kit's image sets them from, and the working directory,
// the entrypoint and the command of the kit's. It runs nothing, so it builds without the network. The label
// `standInLabel` marks it, and every image built on it, so that a test can remove the ones its builds left unnamed. The
// label's value is the test process's own, and `standInFilter` selects it, so that the prune of one test process leaves
// the images of another alone.
const standInLabel = 'com.ritenoar.agentrite.test-stand-in';
export const standInFilter = `label=${standInLabel}=${process.pid}`;
const standInDockerfile = `FROM scratch
COPY kit-marker /kit-marker
LABEL ${standInLabel}=${process.pid}
ARG HARNESS_RECORD
ARG AGENTRITE_VERSION
LABEL com.ritenoar.agentrite.harnesses="$HARNESS_RECORD"
LABEL com.ritenoar.agentrite.kit-version=$AGENTRITE_VERSION
WORKDIR /work
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["bash"]
`;

// Creates `bin` under `base` as `fakeHost` does, with the same harnesses and `npm`, and a `docker` that is
// the real one of the suite's PATH but for Compose, so that images are built and read without building the kit's
// image, which needs the network and minutes. Its `docker` records each call it records in `calls`, opened by the
// variables named in `recorded` as it saw them:
//
// * `config --format json` it answers as `fakeHost`'s does, from `projectBuildArgs`, without recording it
// * `compose ... build` it records, and then runs a real `docker build` of the stand-in for the kit's image under
//   `base`, tagged with the image name of the merged configuration and given the record of the harnesses and the
//   kit's version of the wrapper's variables. It fails instead, without building, when the file `buildFails` is there
// * `compose ... run` it records, and runs nothing
// * every other call it passes to the real `docker`, recording a `build` and a `tag`. It gives the real one the
//   suite's DOCKER_CONFIG and DOCKER_HOST, which the home of a test would otherwise hide
export function dockerHost(base, recorded) {
  const host = hostBin(base);
  const { bin } = host;
  const docker = findOnPath('docker');
  const standIn = join(base, 'kit-stand-in');
  mkdirSync(standIn);
  writeFileSync(join(standIn, 'Dockerfile'), standInDockerfile);
  writeFileSync(join(standIn, 'kit-marker'), 'the kit\n');

  const calls = join(base, 'docker-calls');
  const projectBuildArgs = join(base, 'project-build-args.json');
  const projectEnvironment = join(base, 'project-environment.json');
  const buildFails = join(base, 'build-fails');
  writeFileSync(projectBuildArgs, '{}');
  writeFileSync(projectEnvironment, '{}');
  const record = recorded.map((variable) => `${variable}=$${variable}`).join(' ');
  const passed = [
    `export DOCKER_CONFIG="${process.env.DOCKER_CONFIG ?? join(homedir(), '.docker')}"`,
    ...(process.env.DOCKER_HOST ? [`export DOCKER_HOST="${process.env.DOCKER_HOST}"`] : []),
  ].join('\n');
  writeCommand(
    bin,
    'docker',
    `${passed}
${configAnswer(projectBuildArgs, projectEnvironment)}
if [ "$1" = "compose" ]; then
  echo "${record} docker $*" >> "${calls}"
  [[ " $* " == *" build "* ]] || exit 0
  if [ -f "${buildFails}" ]; then echo "failed to solve: no network" >&2; exit 17; fi
  # The image is the name the merged configuration gives, from the project's file of the last -f.
  for argument in "$@"; do
    [ "$previous" != "-f" ] || project_compose="$argument"
    previous="$argument"
  done
  image=image
  while read -r line; do
    [[ ! "$line" =~ ^name:\\ (.+)$ ]] || image="\${BASH_REMATCH[1]}"
  done < "$project_compose"
  exec "${docker}" build --quiet --tag "$image" \\
    --build-arg "HARNESS_RECORD=$SANDBOX_HARNESS_RECORD" \\
    --build-arg "AGENTRITE_VERSION=$SANDBOX_AGENTRITE_VERSION" "${standIn}"
fi
[ "$1" != "build" ] && [ "$1" != "tag" ] || echo "${record} docker $*" >> "${calls}"
exec "${docker}" "$@"`,
  );

  return { ...host, projectBuildArgs, projectEnvironment, buildFails, dockerCalls: linesOf(calls) };
}

// Creates `bin` under `base` as `fakeHost` does, with the same harnesses and `npm`, and a `docker` that
// runs real containers of `image`, so that the containers of several runs of one unit can run at once. The image is
// one that is on the host already, and no image is built. Its `docker` records each call it records in `calls`,
// opened by the variables named in `recorded` as it saw them:
//
// * `config --format json` and `image inspect` it answers as `fakeHost`'s does, from `projectBuildArgs` and
//   `imageLabels`, without recording them
// * `compose ... run` it records, and turns into a real `docker run --rm --name <name>` of `image`, with the volumes
//   of the call, the user and group of the suite, `/work` as its working directory, `HOME` in `/tmp`, and the
//   call's command. The flags of the call besides its name and its volumes are not passed on. The image is not the
//   kit's, so the working tree's `container/install-dependencies.sh` is mounted read-only at the path the kit's
//   image holds it at, and a unit run of a new clone runs the real script with the `npm` of the image
// * `exec` it records, and turns into a real `docker exec` as the user and group of the suite, with the call's working
//   directory, environment and command. The image has no `agent` account and no `known-terminal.sh`, so the call's
//   user is replaced and the script is left out
// * every other call, `ps` and `rm` among them, it passes to the real `docker`, giving it the suite's DOCKER_CONFIG
//   and DOCKER_HOST, which the home of a test would otherwise hide
export function containerHost(base, recorded, image) {
  const host = hostBin(base);
  const { bin } = host;
  const docker = findOnPath('docker');
  const installDependencies = fileURLToPath(new URL('../container/install-dependencies.sh', import.meta.url));
  const variantHome = fileURLToPath(new URL('../container/variant-home.mjs', import.meta.url));

  const calls = join(base, 'docker-calls');
  const projectBuildArgs = join(base, 'project-build-args.json');
  const projectEnvironment = join(base, 'project-environment.json');
  const imageLabels = join(base, 'image-labels');
  writeFileSync(projectBuildArgs, '{}');
  writeFileSync(projectEnvironment, '{}');
  writeFileSync(imageLabels, imageLabelsText(hostVersions));
  const record = recorded.map((variable) => `${variable}=$${variable}`).join(' ');
  const passed = [
    `export DOCKER_CONFIG="${process.env.DOCKER_CONFIG ?? join(homedir(), '.docker')}"`,
    ...(process.env.DOCKER_HOST ? [`export DOCKER_HOST="${process.env.DOCKER_HOST}"`] : []),
  ].join('\n');
  writeCommand(
    bin,
    'docker',
    `${passed}
if [ "$1 $2" = "image inspect" ]; then
  [[ " $* " != *com.ritenoar.agentrite.project-dockerfile* ]] || exit 1
  ${labelsAnswer(imageLabels)}
fi
${configAnswer(projectBuildArgs, projectEnvironment)}
if [ "$1" = "compose" ]; then
  echo "${record} docker $*" >> "${calls}"
  # A call of Compose that is no run, as a build, runs nothing. Without this the loops below would shift forever.
  [[ " $* " == *" run "* ]] || exit 0
  while [ $# -gt 0 ] && [ "$1" != "run" ]; do shift; done
  shift
  flags=()
  while [ $# -gt 0 ] && [ "$1" != "sandbox" ]; do
    case "$1" in
      --name | --volume) flags+=("$1" "$2"); shift 2 ;;
      *) shift ;;
    esac
  done
  shift
  exec "${docker}" run --rm "\${flags[@]}" \\
    --volume "${installDependencies}:/usr/local/bin/install-dependencies.sh:ro" \\
    --user "$(id -u):$(id -g)" --workdir /work --env HOME=/tmp "${image}" "$@"
fi
# The script of a variant's home: the image of the call is not the kit's, so it runs in \`image\`, with the working
# tree's script at the path the kit's image holds it at.
if [ "$1" = "run" ]; then
  echo "${record} docker $*" >> "${calls}"
  arguments=()
  previous=""
  for argument in "$@"; do
    if [ "$argument" = /usr/local/lib/agentrite/variant-home.mjs ]; then
      unset "arguments[\$((\${#arguments[@]} - 1))]"
      arguments+=(--volume "${variantHome}:$argument:ro" "${image}")
    fi
    arguments+=("$argument")
  done
  exec "${docker}" "\${arguments[@]}"
fi
if [ "$1" = "exec" ]; then
  echo "${record} docker $*" >> "${calls}"
  shift
  flags=()
  while [[ "$1" == --* ]]; do
    case "$1" in
      --user) flags+=(--user "$(id -u):$(id -g)"); shift 2 ;;
      --workdir | --env) flags+=("$1" "$2"); shift 2 ;;
      *) shift ;;
    esac
  done
  name="$1"
  shift 2
  exec "${docker}" exec "\${flags[@]}" "$name" "$@"
fi
exec "${docker}" "$@"`,
  );

  return { ...host, projectBuildArgs, projectEnvironment, imageLabels, dockerCalls: linesOf(calls) };
}

const kitContainer = fileURLToPath(new URL('../container/', import.meta.url));
const kitScripts = fileURLToPath(new URL('../scripts/', import.meta.url));
const dockerfile = readFileSync(new URL('../container/Dockerfile', import.meta.url), 'utf-8');
const kitPath = 'node_modules/agentrite/container';

// The branch of the unit of `containerProject`, one commit ahead of `master`.
export const containerUnitBranch = 'task-0026-doc';

// A project under a temporary directory named from `prefix`, whose unit runs start real containers: a git repository
// on `master`, with `task-0026-doc` one commit ahead, the kit's wrapper installed under its ignored `node_modules`,
// and the host of `containerHost`, whose containers are of the image the kit's Dockerfile builds on. Its Compose
// project is `name`, which its containers are named after, and its clones are under `state`. Its agentrite.json names
// `harnesses`, and its image holds them.
export function containerProject(testContext, prefix, name, harnesses = ['claude']) {
  const base = temporaryDirectory(testContext, prefix);
  const root = join(base, 'project');
  const container = join(root, kitPath);
  mkdirSync(container, { recursive: true });
  for (const file of ['sandbox.sh', 'unit-clone.sh', 'compose.yml']) {
    copyFileSync(join(kitContainer, file), join(container, file));
  }
  chmodSync(join(container, 'sandbox.sh'), 0o755);
  // The files the wrapper mounts for the harnesses. Docker makes a missing source of a mount a directory owned by
  // root, which the test could not remove.
  cpSync(join(kitContainer, 'harnesses'), join(container, 'harnesses'), { recursive: true });
  cpSync(kitScripts, join(container, '..', 'scripts'), { recursive: true });
  copyKitInstructions(join(container, '..'));
  copySharedModules(join(container, '..'));
  installKitPackage(join(container, '..'));
  writeFileSync(
    join(root, 'agentrite.json'),
    kitSettingsText({ defaultBranch: 'master', harnesses, sandbox: true, bell: false }),
  );
  mkdirSync(join(root, 'sandbox'));
  writeFileSync(join(root, 'sandbox', 'compose.project.yml'), `name: ${name}\n`);
  writeFileSync(join(root, '.gitignore'), 'node_modules\n.reviews\n.env\n');
  const home = join(base, 'home');
  mkdirSync(home);
  writeFileSync(join(home, '.gitconfig'), '[user]\n\tname = Tester\n\temail = tester@example.com\n');
  const image = /^FROM (\S+) AS base$/m.exec(dockerfile)?.[1];
  assert.ok(image, 'the Dockerfile has a base stage');
  const host = containerHost(base, [], image);
  // A run that is not a variant's mounts the home volume of the project, which would stay behind.
  testContext.after(() => spawnSync('docker', ['volume', 'rm', '-f', `${name}_agent-home`], { stdio: 'ignore' }));
  // The image holds the harnesses the project names and no other, so that no start has a build due.
  const versions = harnesses.map((harness) => [harness, hostVersions[harness] ?? manifestVersions[harness]]);
  writeFileSync(host.imageLabels, imageLabelsText(Object.fromEntries(versions)));

  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf-8', env: { HOME: home, PATH: process.env.PATH } }).trim();
  git('init', '--quiet', '--initial-branch', 'master');
  git('add', '.');
  git('commit', '--quiet', '--message', 'the project');
  git('checkout', '--quiet', '-b', containerUnitBranch);
  writeFileSync(join(root, 'unit.md'), 'the unit\n');
  git('add', '.');
  git('commit', '--quiet', '--message', 'the unit');
  git('checkout', '--quiet', 'master');

  const state = join(home, '.local', 'state', 'agentrite', name);
  const wrapper = join(container, 'sandbox.sh');
  const environment = { HOME: home, PATH: host.bin };
  const clone = (branch) => join(state, branch);
  return { base, root, home, git, state, clone, wrapper, environment, host };
}

// Unit 0179: what a new clone holds. Makes the agent report, from inside the clone, its refs, its tags and every object
// it holds, to files beside the clone, and gives their reader.
export function reportClone(host) {
  // Absolute, since a branch named with a slash has its clone a directory deeper.
  const directory = join(host.state, 'agentrite', 'project-sandbox');
  host.agent(
    `git for-each-ref --format='%(refname) %(objectname) %(symref)' > "${directory}/refs-seen"\n` +
      `git tag > "${directory}/tags-seen"\n` +
      `git cat-file --batch-all-objects --batch-check='%(objectname)' > "${directory}/objects-seen"`,
  );
  const seen = (file) => readFileSync(join(directory, file), 'utf-8').trim();
  return {
    refs: () => seen('refs-seen').split('\n').filter(Boolean).sort(),
    tags: () => seen('tags-seen'),
    objects: () => seen('objects-seen').split('\n').filter(Boolean).sort(),
  };
}

// Asserts that the clone `seen` of the branch `own` holds that branch, as its own and as origin/<own>, and each of
// `defaults` as origin/<name>, at the commits the host has them at, and no other ref but an origin/HEAD that points to
// one of those, and no tag. It holds the objects that `own` and `defaults` reach and no other, so that the commits of
// the branches in `absent`, which the host has, are not in it.
export function assertCloneHolds(host, seen, own, defaults, absent = []) {
  // R1 allows an origin/HEAD that points to one of the two remote-tracking branches, and no other ref of that name.
  const aliasTargets = [own, ...defaults].map((name) => `refs/remotes/origin/${name}`);
  const refs = seen
    .refs()
    .map((line) => line.split(' '))
    .filter(([ref, , target]) => !(ref === 'refs/remotes/origin/HEAD' && aliasTargets.includes(target)))
    .map(([ref, object]) => `${ref} ${object}`);
  assert.deepEqual(
    refs,
    [
      `refs/heads/${own} ${host.git('rev-parse', own)}`,
      `refs/remotes/origin/${own} ${host.git('rev-parse', own)}`,
      ...defaults.map((name) => `refs/remotes/origin/${name} ${host.git('rev-parse', name)}`),
    ].sort(),
  );
  assert.equal(seen.tags(), '');
  const reachable = host
    .git('rev-list', '--objects', ...[own, ...defaults].map((name) => `refs/heads/${name}`))
    .split('\n')
    .map((line) => line.split(' ')[0])
    .sort();
  assert.deepEqual(seen.objects(), reachable);
  for (const name of absent) assert.equal(seen.objects().includes(host.git('rev-parse', name)), false, name);
}
