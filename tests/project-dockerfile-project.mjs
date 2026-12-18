// What the tests of a project's sandbox/Dockerfile share: the project they set up and the calls to Docker. The
// tests build real images, on a stand-in for the kit's image that `dockerHost` builds without the network.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dockerHost, installKitPackage, shapedVersion, standInFilter, writeStartSettings } from './wrapper-fixture.mjs';
import { copySharedModules } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

const wrapper = fileURLToPath(new URL('../container/sandbox.sh', import.meta.url));
const unitClone = fileURLToPath(new URL('../container/unit-clone.sh', import.meta.url));
const baseCompose = fileURLToPath(new URL('../container/compose.yml', import.meta.url));
const shim = fileURLToPath(new URL('../sandbox-dev.sh', import.meta.url));
const kitScripts = fileURLToPath(new URL('../scripts/', import.meta.url));

const dockerLacking = spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0;
export const skip = dockerLacking
  ? 'needs Docker, which the host lacks. The sandbox holds no Docker, so run npm test on a host that has it'
  : false;

export const projectLabel = 'com.ritenoar.agentrite.project-dockerfile';
export const harnessesLabel = 'com.ritenoar.agentrite.harnesses';

// The two lines a project's file opens with, as SANDBOX.md gives them.
export const opening = 'ARG AGENTRITE_IMAGE\nFROM ${AGENTRITE_IMAGE}\n';
// A project's file that adds the file `added` of the project root to the image, and `more` after it.
export const adding = (more = '') => `${opening}COPY added /added\n${more}`;

// A version a harness's command on the host reports after an image was built, which no release has, in the shape the
// harness takes.
export const newVersionOf = (harness) => shapedVersion(harness, 99, 5);

let images = 0;

export function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf-8' }).trim();
}

export const label = (image, name) =>
  docker('image', 'inspect', '--format', `{{ index .Config.Labels "${name}" }}`, image);

// A project whose kit is laid out as `layout` says, under the image name `image` unique to the test, on the host of
// `dockerHost`, with an empty home of its own and an agentrite.json that holds `"bell": false`, `"modelServer": false`
// and every harness. The kit lies at node_modules/agentrite/ with the wrapper, its git functions and the base Compose
// file in its container/ and the readers of agentrite.json and of the harnesses in its scripts/, or, for `dev`, as in
// this repository, with the dev shim at the root. `start` runs the wrapper, through the shim for `dev`, with `args`,
// and forgets the calls of earlier starts first. `builds`, `tags` and `runs` read the calls of the last start. The
// images are removed when the test ends, and so are the earlier builds of the test that later ones left without a name.
export function setUp(testContext, layout = 'installed') {
  const base = temporaryDirectory(testContext, 'sandbox-project-dockerfile-');
  const root = join(base, 'project');
  const image = `agentrite-project-dockerfile-test-${process.pid}-${(images += 1)}`;
  testContext.after(() => {
    spawnSync('docker', ['image', 'rm', '--force', image, `${image}-base`], { stdio: 'ignore' });
    spawnSync('docker', ['image', 'prune', '--force', '--filter', standInFilter], { stdio: 'ignore' });
  });
  mkdirSync(join(root, 'sandbox'), { recursive: true });
  writeFileSync(join(root, 'sandbox', 'compose.project.yml'), `name: ${image}\n`);
  writeStartSettings(root);
  writeFileSync(join(root, 'added'), 'the project\n');
  const kit = layout === 'dev' ? root : join(root, 'node_modules', 'agentrite');
  mkdirSync(join(kit, 'container'), { recursive: true });
  mkdirSync(join(kit, 'scripts'));
  for (const [from, to] of [
    [wrapper, join(kit, 'container', 'sandbox.sh')],
    [unitClone, join(kit, 'container', 'unit-clone.sh')],
    [baseCompose, join(kit, 'container', 'compose.yml')],
    ...(layout === 'dev' ? [[shim, join(root, 'sandbox-dev.sh')]] : []),
  ]) {
    copyFileSync(from, to);
    chmodSync(to, 0o755);
  }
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
    copyFileSync(join(kitScripts, file), join(kit, 'scripts', file));
  }
  cpSync(join(kitScripts, 'harnesses'), join(kit, 'scripts', 'harnesses'), { recursive: true });
  installKitPackage(kit);
  copySharedModules(kit);
  const home = join(base, 'home');
  mkdirSync(home);
  const host = dockerHost(base, []);
  const command = layout === 'dev' ? [join(root, 'sandbox-dev.sh')] : [join(kit, 'container', 'sandbox.sh'), root];
  const start = (...args) => {
    rmSync(join(base, 'docker-calls'), { force: true });
    return spawnSync(command[0], [...command.slice(1), ...args], {
      encoding: 'utf-8',
      env: { HOME: home, PATH: host.bin },
    });
  };
  const calls = (pattern) => () => host.dockerCalls().filter((call) => pattern.test(call));
  const projectFile = join(root, 'sandbox', 'Dockerfile');
  return {
    ...host,
    base,
    root,
    home,
    image,
    projectFile,
    start,
    writeProjectFile: (content) => writeFileSync(projectFile, content),
    kitBuilds: calls(/^ ?docker compose .* build$/),
    projectBuilds: calls(/^ ?docker build /),
    tags: calls(/^ ?docker tag /),
    runs: calls(/^ ?docker compose .* run /),
  };
}

// Asserts that a start succeeded and that it built the kit's image, the project's file, or both, as `kit` and
// `project` say, and ran the command once.
export function assertStarted(project, result, { kit: kitBuilt, project: projectBuilt }) {
  assert.equal(result.status, 0, result.stderr);
  assert.equal(project.kitBuilds().length, kitBuilt ? 1 : 0, 'the builds of the kit image');
  assert.equal(project.projectBuilds().length, projectBuilt ? 1 : 0, "the builds of the project's file");
  assert.equal(project.runs().length, 1, 'the runs');
}

export const builtNothing = { kit: false, project: false };
export const builtBoth = { kit: true, project: true };
