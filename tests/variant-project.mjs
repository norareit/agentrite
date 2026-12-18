// What the tests of variants share: the project they set up and the wait for a run.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { containerProject, containerUnitBranch as unitBranch } from './wrapper-fixture.mjs';

const dockerLacking = spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0;
export const skip = dockerLacking
    ? 'needs Docker, which the host lacks. The sandbox holds no Docker, so run npm test on a host that has it'
    : false;

const variantNames = ['opus', 'gpt-6-1'];
// Named after the process, because Docker's container names are shared by every suite that runs on the host.
const project = `project-sandbox-${process.pid}`;
export const containerOf = (branch) => `${project}-${branch}`;
export const homeVolume = `${project}_agent-home`;
// The labels of the file are `unit` and the names of the variants.
const branchOf = (label) => (label === 'unit' ? unitBranch : `${unitBranch}--${label}`);

// What a run does in its container: commits a file named after the run in /work, says so by creating a file in the
// directory mounted from the test, and waits until the test creates the run's release file there.
const runScript = `
echo "$1" > "$1.txt"
git add "$1.txt"
git -c user.name=Agent -c user.email=agent@example.com commit --quiet --message "$1"
touch "/mnt/gate/ready-$1"
while [ ! -e "/mnt/gate/release-$1" ]; do sleep 0.1; done
`;

async function sleep(milliseconds) {
    await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// The names of the containers that `docker ps` lists as running, by the command `docker`.
function runningContainers(docker) {
    const listing = spawnSync(docker, ['ps', '--format', '{{.Names}}'], { encoding: 'utf-8' });
    return listing.stdout.split('\n').filter(Boolean);
}

// Waits until the run `label` has touched its ready file in `gate` and `docker ps` lists its `container`. The ready
// file comes first, and `docker ps` leaves out a container for a moment after its process has started, so a test
// that read Docker as soon as the file was there would sometimes find the container missing. Docker is asked only
// once the file is there.
export async function waitForRun({ label, gate, container, docker = 'docker', timeout = 60000 }) {
    const bound = timeout === 60000 ? 'a minute' : `${timeout} milliseconds`;
    const ready = join(gate, `ready-${label}`);
    const deadline = Date.now() + timeout;
    let listed = [];
    while (true) {
        if (existsSync(ready)) {
            listed = runningContainers(docker);
            if (listed.includes(container)) return;
        }
        if (Date.now() >= deadline) break;
        await sleep(100);
    }
    assert.fail(
        existsSync(ready)
            ? `the run ${label} touched its ready file, but docker ps did not list its container ${container} ` +
                  `within ${bound}. It listed: ${listed.join(', ') || 'none'}`
            : `the run ${label} did not touch ${ready} within ${bound}`,
    );
}

// The project of `containerProject`, with a directory `gate` mounted in every run. `start` runs the wrapper for a
// run named `label` in the background, with `args` before the command, and returns what it ends with; `wait` waits
// for the run to be in its container and for Docker to list the container, and `release` lets it end. Every
// container and the home volume are removed when the test ends.
export function setUp(testContext, harnesses) {
    const { base, root, home, git, state, clone, wrapper, environment } = containerProject(
        testContext,
        'sandbox-variant-',
        project,
        harnesses,
    );
    const gate = join(base, 'gate');
    mkdirSync(gate);
    const running = [];
    const start = (args, label, script = runScript) => {
        const child = spawn(wrapper, [root, '--mount', gate, ...args, 'sh', '-c', script, 'sh', label], {
            env: environment,
            stdio: ['ignore', 'ignore', 'pipe'],
        });
        let stderr = '';
        child.stderr.on('data', (chunk) => (stderr += chunk));
        const ended = new Promise((resolve) => child.on('close', (status) => resolve({ status, stderr })));
        running.push(child);
        return ended;
    };
    const wait = (label) => waitForRun({ label, gate, container: containerOf(branchOf(label)) });
    const release = (label) => writeFileSync(join(gate, `release-${label}`), '');
    const runningNames = () => runningContainers('docker');
    // What a branch holds that the unit's branch did at the start does not.
    const startCommit = git('rev-parse', unitBranch);
    const added = (branch) => git('diff', '--name-only', startCommit, branch).split('\n').filter(Boolean);
    testContext.after(() => {
        for (const child of running) child.kill('SIGKILL');
        for (const branch of [unitBranch, ...variantNames.map((name) => `${unitBranch}--${name}`)]) {
            spawnSync('docker', ['rm', '-f', containerOf(branch)], { stdio: 'ignore' });
        }
        spawnSync('docker', ['volume', 'rm', '-f', homeVolume], { stdio: 'ignore' });
    });
    return { root, home, git, state, clone, gate, wrapper, environment, start, wait, release, runningNames, added };
}
