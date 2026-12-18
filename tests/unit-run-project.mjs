// What the tests of a unit run share: the project they set up and the calls they read.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandWrapperPath } from './entrypoint-drop.mjs';
import { copySharedModules, copyKitInstructions, kitSettingsText } from './installed-kit.mjs';
import {
  assertFormsListed,
  fakeHost,
  homeMount,
  hostVersions,
  imageLabelsText,
  installKitPackage,
  logDirectoriesOf,
  logDirectory,
  logMounts,
  variantHomeCall,
  variantMount,
  updateEnvironment,
  updateMounts,
} from './wrapper-fixture.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

export const kitContainer = fileURLToPath(new URL('../container/', import.meta.url));
export const kitScripts = fileURLToPath(new URL('../scripts/', import.meta.url));
export const kitPath = 'node_modules/agentrite/container';

// The harnesses of the project, which its agentrite.json names and its image holds.
export const PROJECT_HARNESSES = ['claude'];

// The directories of the logs of the project's harnesses.
export const logDirectories = logDirectoriesOf(PROJECT_HARNESSES);

// An agentrite.json that names `defaultBranch`, and in which the bell does not ring.
export function settingsFor(defaultBranch) {
  return kitSettingsText({ defaultBranch, harnesses: PROJECT_HARNESSES, sandbox: true, bell: false });
}

export const branch = 'task-0026-doc';

// The mounts of a unit run's own directories of .reviews and .orchestrator of the project at `root`.
export const ownMounts = (root, directory) =>
  ['.reviews', '.orchestrator']
    .map((name) => `--volume ${root}/${name}/${directory}:/work/${name}/${directory} `)
    .join('');
export const containerName = `project-sandbox-${branch}`;
export const sandboxRef = `refs/remotes/sandbox/${branch}`;

// A project that is a git repository, with the kit's wrapper, its unit-clone.sh and its scripts installed under its
// ignored `node_modules`, and the host of `fakeHost`, whose Compose project is `project-sandbox`. The repository is
// on `master`, which its committed `agentrite.json` names as the default branch, and has three more branches, of
// which `task-0026-doc` is one commit ahead of `master`. It ignores
// `node_modules`, `.reviews` and `.env`, and holds a file that is not committed, `draft.txt`. The home has a git
// identity and nothing else, so the state directory is `.local/state` in it unless a run sets XDG_STATE_HOME. `run`
// runs the wrapper with the project root and `args`, and `git` runs the real git in the repository.
export function setUp(testContext, { imageExists = true, recorded = ['AGENTRITE_CONTAINER'] } = {}) {
  const base = temporaryDirectory(testContext, 'sandbox-unit-run-');
  const root = join(base, 'project');
  const container = join(root, kitPath);
  mkdirSync(container, { recursive: true });
  for (const file of ['sandbox.sh', 'unit-clone.sh', 'compose.yml']) {
    copyFileSync(join(kitContainer, file), join(container, file));
  }
  chmodSync(join(container, 'sandbox.sh'), 0o755);
  // The wrapper runs the reader of agentrite.json from the kit's scripts/, beside its container/.
  cpSync(kitScripts, join(container, '..', 'scripts'), { recursive: true });
  // The files agentrite.json names, which the reader checks.
  copyKitInstructions(join(container, '..'));
  copySharedModules(join(container, '..'));
  installKitPackage(join(container, '..'));
  writeFileSync(join(root, 'agentrite.json'), settingsFor('master'));
  mkdirSync(join(root, 'sandbox'));
  writeFileSync(join(root, 'sandbox', 'compose.project.yml'), '');
  writeFileSync(join(root, '.gitignore'), 'node_modules\n.reviews\n.env\n');
  const home = join(base, 'home');
  mkdirSync(home);
  writeFileSync(join(home, '.gitconfig'), '[user]\n\tname = Tester\n\temail = tester@example.com\n');
  const host = fakeHost(base, recorded);
  writeFileSync(host.imageLabels, imageLabelsText({ claude: hostVersions.claude }));
  if (!imageExists) rmSync(host.imageLabels);

  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf-8', env: { HOME: home, PATH: process.env.PATH } }).trim();
  git('init', '--quiet', '--initial-branch', 'master');
  git('add', '.');
  git('commit', '--quiet', '--message', 'the project');
  git('branch', 'feature-0010-init');
  git('branch', 'feature-0010-init2');
  git('checkout', '--quiet', '-b', branch);
  writeFileSync(join(root, 'unit.md'), 'the unit\n');
  git('add', '.');
  git('commit', '--quiet', '--message', 'the unit');
  git('checkout', '--quiet', 'master');
  writeFileSync(join(root, 'draft.txt'), 'not committed\n');

  const state = join(home, '.local', 'state');
  const clone = join(state, 'agentrite', 'project-sandbox', branch);
  const run = (args, env = {}) =>
    spawnSync(join(container, 'sandbox.sh'), [root, ...args], {
      encoding: 'utf-8',
      env: { ...env, HOME: home, PATH: host.bin },
    });
  // What every recorded Compose call opens with.
  const compose =
    `AGENTRITE_CONTAINER=${kitPath} docker compose --project-directory ${root} ` +
    `-f ${container}/compose.yml -f ${root}/sandbox/compose.project.yml`;
  // The project's log directory, which is named after the root and lies in the home's data directory unless a run
  // sets XDG_DATA_HOME.
  const logs = logDirectory(join(home, '.local', 'share'), root);
  // The calls of a unit run that mounts `mounted` at /work, with the flags of the host's terminal in `terminal`
  // and then the environment of the project's harnesses and `environment` before the mounts, the files that turn
  // off the harnesses' updates and `mounts` after the three of the unit run, and the directories of `logDirectory`
  // last. The run's own directories are named after the branch, which names the clone.
  const unitRun = (mounted, mounts = '', logDirectory = logs, terminal = '', environment = '') => [
    `AGENTRITE_CONTAINER=${kitPath} docker rm ${containerName}`,
    `${compose} run --rm --name ${containerName} ${terminal}${updateEnvironment(PROJECT_HARNESSES)}${environment}` +
      `--volume ${mounted}:/work ` +
      `${ownMounts(root, basename(mounted).replace(/^[a-z]+-/, ''))}` +
      `${updateMounts(container, PROJECT_HARNESSES)}${mounts}${homeMount()}` +
      `${logMounts(logDirectory, PROJECT_HARNESSES)}` +
      'sandbox echo hi',
  ];
  // The script the stand-in `docker` runs as the agent, in the directory mounted at /work.
  const agent = (script) => writeFileSync(host.agentScript, `set -e\n${script}\n`);
  return { base, root, container, home, state, clone, logs, run, git, compose, unitRun, agent, ...host };
}

// A host on which a build would be due and would need the registry, so that a refusal that comes too late shows
// in the calls: no image, and no Claude Code on the host.
export function setUpWithBuildDue(testContext) {
  const host = setUp(testContext, { imageExists: false });
  rmSync(join(host.bin, 'claude'));
  return host;
}

export const formLines = [
  'An ID with no branch gets one, cut from the default branch once',
  'the unit is approved there. A draft unit gets none, nor does an',
  'implemented one: further work on it is a new unit.',
  "cut from the unit's branch as it is when it does not exist",
];

export const cutDirectory = '0031-cut-me';

// Commits `files` as the unit's directory on the branch that is checked out, with whatever else the index holds,
// and returns the commit, abbreviated.
// The files are the record alone, with `frontmatter` between its two lines of dashes, unless others are given.
export function commitUnit(
  { root, git },
  frontmatter,
  files = { 'record.md': `---\n${frontmatter}\n---\n\n# Cut me\n` },
) {
  mkdirSync(join(root, 'changes', cutDirectory), { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(root, 'changes', cutDirectory, name), content);
  }
  git('add', 'changes');
  git('commit', '--quiet', '--message', 'the spec of a unit');
  return git('rev-parse', '--short', 'HEAD');
}

export const draftSays = [
  /^sandbox\.sh: changes\/0031-cut-me is draft on master and not approved, so no branch is cut for it\.$/m,
  /^Approve it on master with 'npx agentrite approve 0031-cut-me', and run the same command again\.$/m,
];
export const implementedSays = [
  /^sandbox\.sh: changes\/0031-cut-me is implemented on master, so its work is done and no branch is cut for it\.$/m,
  /^Undoing or correcting implemented work is a new unit that names 0031-cut-me in supersedes\.$/m,
];

// Moves the repository of `setUp` to the default branch `main`, with an agentrite.json that names it and is in the
// index for the next commit.
export function moveToMain({ root, git }) {
  git('branch', '--move', 'master', 'main');
  writeFileSync(join(root, 'agentrite.json'), settingsFor('main'));
  git('add', 'agentrite.json');
}

// After the container. The script the stand-in runs is the agent, and what it leaves in the clone is what the
// wrapper has to bring back or keep.
export const commitWork = 'echo work > work.txt\ngit add work.txt\ngit commit --quiet --message work';
export const subjectOf = (git, ref) => git('log', '--max-count=1', '--format=%s', ref);
export const hasRef = (git, ref) => git('for-each-ref', ref) !== '';

// What the entrypoint, the compose file and the image give the first command of a container, read from the three
// files, the script the entrypoint runs the command through among them. The wrapper holds them a second time, for
// the command it connects. The first command is given the PATH the container was started with, which is the
// container's, so the wrapper gives the connected command none and it has the container's too.
export function firstCommandGets() {
  const read = (file) => readFileSync(join(kitContainer, file), 'utf-8');
  const entrypoint = read('entrypoint.sh');
  const [, home, user, logname] = entrypoint.match(/^export HOME=(\S+) USER=(\S+) LOGNAME=(\S+)$/m);
  return {
    home,
    user,
    logname,
    becomes: entrypoint.match(/^exec setpriv --reuid=(\S+) /m)[1],
    through: commandWrapperPath(entrypoint),
    workingDirectory: read('compose.yml').match(/^ +working_dir: (\S+)$/m)[1],
    defaultCommand: read('Dockerfile').match(/^CMD \["([^"]+)"\]$/m)[1],
  };
}

// The one call of Docker a connect makes, as the stand-in records it: `command` in the unit run's container, run
// through the script that makes the TERM one the image describes, with a terminal when `tty` says so. It gives the
// command `term` and `colorterm` in every call, empty where the shell of the connect lacks one, since a command
// that is given none inherits the run's. A TERM the shell lacks is xterm on a terminal, as Docker gives it. It gives
// no PATH, so the command has the container's.
export const connectCall = (command, { tty = false, term = tty ? 'xterm' : '', colorterm = '' } = {}) =>
  `AGENTRITE_CONTAINER=${kitPath} docker exec --interactive ${tty ? '--tty ' : ''}--user agent --workdir /work ` +
  '--env HOME=/home/agent --env USER=agent --env LOGNAME=agent ' +
  `--env TERM=${term} --env COLORTERM=${colorterm} ${containerName} /usr/local/bin/known-terminal.sh ${command}`;

// What the stand-in's `ps` prints for a container that is running.
export const markRunning = ({ runningContainer }) => writeFileSync(runningContainer, '0123456789ab\n');

// What `--connect` refuses. Each on a host where a build would be due, so that a refusal that came too late
// would show in the calls of Docker and of npm. `status` is 2 for arguments at fault, which lists the forms too, and
// 1 for every other refusal.
export function assertNothingRan(host, result, status) {
  assert.equal(result.status, status, result.stderr);
  if (status === 2) assertFormsListed(result.stderr);
  assert.deepEqual(host.dockerCalls(), []);
  assert.deepEqual(host.npmCalls(), []);
  assert.equal(existsSync(host.state), false);
}

// Variants. A variant is a unit run of the branch `<unit's branch>--<name>`, in a container and on a clone of its
// own.
export const variantBranch = `${branch}--opus`;

// A call of the script of the home of `variant`, as the stand-in `docker` records it.
const variantHome = (host, variant, command) =>
  `AGENTRITE_CONTAINER=${kitPath} ` +
  variantHomeCall(command, { logs: host.logs, branch: variant, names: PROJECT_HARNESSES });

// The calls of a unit run of `variant`, as `unitRun` gives those of the unit's branch, but with the variant's own
// directory in the place of the home volume and the log directories, the copies into it before the run and the copy
// of its logins back after it.
export const variantRun = (host, variant, clone) => {
  const shared = homeMount() + logMounts(host.logs, PROJECT_HARNESSES);
  const [remove, run] = host
    .unitRun(clone)
    .map((call) => call.replaceAll(containerName, `project-sandbox-${variant}`));
  return [
    variantHome(host, variant, 'copy-back'),
    variantHome(host, variant, 'copy-in'),
    remove,
    run.replace(shared, variantMount(host.logs, variant)),
    variantHome(host, variant, 'copy-back'),
  ];
};
