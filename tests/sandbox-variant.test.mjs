import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { HARNESS_NAMES, HARNESSES } from '../scripts/agentrite-harness.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { containerProject, containerUnitBranch as unitBranch, logDirectory, writeCommand } from './wrapper-fixture.mjs';

const dockerLacking = spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0;
const skip = dockerLacking
    ? 'needs Docker, which the host lacks. The sandbox holds no Docker, so run npm test on a host that has it'
    : false;

const variantNames = ['opus', 'gpt-6-1'];
// Named after the process, because Docker's container names are shared by every suite that runs on the host.
const project = `project-sandbox-${process.pid}`;
const containerOf = (branch) => `${project}-${branch}`;
const homeVolume = `${project}_agent-home`;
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
async function waitForRun({ label, gate, container, docker = 'docker', timeout = 60000 }) {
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
function setUp(testContext, harnesses) {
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

// Each run of a unit is a unit run of a branch of its own. The unit run of `task-0026-doc` and its variants run in
// containers named after their branches, on clones of their own, and each brings its commit back to its own branch.
test(
    'a unit run and its variants run at once, each on its own clone, and land on their own branches',
    { skip },
    async (testContext) => {
        const host = setUp(testContext);
        const variants = { opus: `${unitBranch}--opus`, 'gpt-6-1': `${unitBranch}--gpt-6-1` };
        const ended = {
            unit: host.start([unitBranch], 'unit'),
            opus: host.start([unitBranch, '--variant', 'opus'], 'opus'),
            'gpt-6-1': host.start(['0026', '--variant=gpt-6-1'], 'gpt-6-1'),
        };
        for (const label of Object.keys(ended)) await host.wait(label);

        const names = host.runningNames();
        for (const branch of [unitBranch, ...Object.values(variants)]) {
            assert.ok(names.includes(containerOf(branch)), `${containerOf(branch)} is running: ${names}`);
            assert.ok(existsSync(host.clone(branch)), `${branch} has a clone of its own`);
        }
        assert.equal(new Set([unitBranch, ...Object.values(variants)].map(host.clone)).size, 3);

        for (const label of Object.keys(ended)) {
            host.release(label);
            const result = await ended[label];
            assert.equal(result.status, 0, result.stderr);
        }
        assert.deepEqual(host.added(unitBranch), ['unit.txt']);
        assert.deepEqual(host.added(variants.opus), ['opus.txt']);
        assert.deepEqual(host.added(variants['gpt-6-1']), ['gpt-6-1.txt']);
        for (const branch of [unitBranch, ...Object.values(variants)]) {
            assert.equal(existsSync(host.clone(branch)), false, `the clone of ${branch} is gone`);
        }
        assert.equal(host.git('for-each-ref', 'refs/remotes/sandbox'), '');
    },
);

test(
    'a variant started beside the unit run, and one started alone, both run and land',
    { skip },
    async (testContext) => {
        const host = setUp(testContext);

        const alone = host.start([unitBranch, '--variant', 'opus'], 'opus');
        await host.wait('opus');
        host.release('opus');
        assert.equal((await alone).status, 0);

        const unitRun = host.start([unitBranch], 'unit');
        await host.wait('unit');
        const beside = host.start([unitBranch, '--variant', 'gpt-6-1'], 'gpt-6-1');
        await host.wait('gpt-6-1');
        assert.ok(host.runningNames().includes(containerOf(unitBranch)));
        host.release('gpt-6-1');
        assert.equal((await beside).status, 0);
        host.release('unit');
        assert.equal((await unitRun).status, 0);

        assert.deepEqual(host.added(`${unitBranch}--opus`), ['opus.txt']);
        assert.deepEqual(host.added(`${unitBranch}--gpt-6-1`), ['gpt-6-1.txt']);
        assert.deepEqual(host.added(unitBranch), ['unit.txt']);
    },
);

test(
    'a variant that ends while the unit run still runs leaves the unit run as it was',
    { skip },
    async (testContext) => {
        const host = setUp(testContext);
        const unitRun = host.start([unitBranch], 'unit');
        const variant = host.start([unitBranch, '--variant', 'opus'], 'opus');
        await host.wait('unit');
        await host.wait('opus');
        const unitBefore = host.git('rev-parse', unitBranch);

        host.release('opus');
        assert.equal((await variant).status, 0);

        assert.ok(host.runningNames().includes(containerOf(unitBranch)), 'the unit run is still running');
        assert.ok(existsSync(host.clone(unitBranch)), 'its clone is still there');
        assert.equal(host.git('rev-parse', unitBranch), unitBefore, 'its branch has not moved');
        assert.deepEqual(host.added(`${unitBranch}--opus`), ['opus.txt']);

        host.release('unit');
        assert.equal((await unitRun).status, 0);
        assert.deepEqual(host.added(unitBranch), ['unit.txt']);
        assert.deepEqual(host.added(`${unitBranch}--opus`), ['opus.txt']);
    },
);

test(
    'a second run of a variant whose container is running is refused, and the first runs on',
    { skip },
    async (testContext) => {
        const host = setUp(testContext);
        const first = host.start([unitBranch, '--variant', 'opus'], 'opus');
        await host.wait('opus');

        const second = spawnSync(host.wrapper, [host.root, unitBranch, '--variant', 'opus', 'echo', 'hi'], {
            encoding: 'utf-8',
            env: host.environment,
        });

        assert.equal(second.status, 1, second.stderr);
        assert.ok(
            second.stderr.includes(`the container ${containerOf(`${unitBranch}--opus`)} is running`),
            second.stderr,
        );
        assert.ok(host.runningNames().includes(containerOf(`${unitBranch}--opus`)), 'the first run is still running');
        host.release('opus');
        assert.equal((await first).status, 0);
        assert.deepEqual(host.added(`${unitBranch}--opus`), ['opus.txt']);
    },
);

test("--connect with --variant runs its command in the variant's container alone", { skip }, async (testContext) => {
    const host = setUp(testContext);
    const unitRun = host.start([unitBranch], 'unit');
    const variant = host.start([unitBranch, '--variant', 'opus'], 'opus');
    await host.wait('unit');
    await host.wait('opus');

    const connected = spawnSync(
        host.wrapper,
        [host.root, '--connect', '0026', '--variant', 'opus', 'touch', '/work/connected.txt'],
        { encoding: 'utf-8', env: host.environment },
    );

    assert.equal(connected.status, 0, connected.stderr);
    assert.ok(existsSync(join(host.clone(`${unitBranch}--opus`), 'connected.txt')), 'the file is in the variant clone');
    assert.equal(existsSync(join(host.clone(unitBranch), 'connected.txt')), false, 'and not in the unit run clone');
    host.release('opus');
    host.release('unit');
    await variant;
    await unitRun;
});

// Unit 0180, R4, R8. What a run does in its container: writes down what it lists and reads of .reviews and
// .orchestrator, then writes a file in each of its own two directories, whose name it takes from its label, says so in
// the directory mounted from the test, and waits for its release.
const listScript = `
case "$1" in unit) own=0026-doc ;; *) own="0026-doc--$1" ;; esac
cd /work
find .reviews .orchestrator -mindepth 1 | LC_ALL=C sort > "/mnt/gate/listed-$1"
find .reviews .orchestrator -type f -exec cat {} + | LC_ALL=C sort > "/mnt/gate/read-$1"
echo "written by $1" > ".reviews/$own/written"
echo "written by $1" > ".orchestrator/$own/written"
touch "/mnt/gate/ready-$1"
while [ ! -e "/mnt/gate/release-$1" ]; do sleep 0.1; done
`;

test(
    'each run of a unit lists and reads its own directories alone, and what it writes is on the host at once',
    { skip },
    async (testContext) => {
        const host = setUp(testContext);
        const owns = { unit: '0026-doc', opus: '0026-doc--opus', 'gpt-6-1': '0026-doc--gpt-6-1' };
        const seed = (path, text) => {
            mkdirSync(dirname(join(host.root, path)), { recursive: true });
            writeFileSync(join(host.root, path), `${text}\n`);
        };
        for (const own of [...Object.values(owns), '0099-other']) {
            seed(`.reviews/${own}/review.md`, `review of ${own}`);
            seed(`.orchestrator/${own}/state`, `state of ${own}`);
        }
        seed('.reviews/security-accepted.md', 'accepted');

        const ended = {
            unit: host.start([unitBranch], 'unit', listScript),
            opus: host.start([unitBranch, '--variant', 'opus'], 'opus', listScript),
            'gpt-6-1': host.start([unitBranch, '--variant', 'gpt-6-1'], 'gpt-6-1', listScript),
        };
        for (const label of Object.keys(ended)) await host.wait(label);

        const seen = (file) => readFileSync(join(host.gate, file), 'utf-8').trim().split('\n');
        for (const [label, own] of Object.entries(owns)) {
            // The .gitignore is the clone's own, which the wrapper writes beside the run's own directory.
            assert.deepEqual(seen(`listed-${label}`), [
                '.orchestrator/.gitignore',
                `.orchestrator/${own}`,
                `.orchestrator/${own}/state`,
                `.reviews/${own}`,
                `.reviews/${own}/review.md`,
                '.reviews/security-accepted.md',
            ]);
            assert.deepEqual(seen(`read-${label}`), ['*', 'accepted', `review of ${own}`, `state of ${own}`]);
            for (const name of ['.reviews', '.orchestrator']) {
                const written = readFileSync(join(host.root, name, own, 'written'), 'utf-8');
                assert.equal(written, `written by ${label}\n`, `${name}/${own}`);
            }
        }

        for (const label of Object.keys(ended)) {
            host.release(label);
            const result = await ended[label];
            assert.equal(result.status, 0, result.stderr);
        }
    },
);

// Unit 0181, R8. Where the runs of the stand-ins keep their sessions and what else is their own, below the home: in
// the log directories, in the home itself, and where the orchestrator keeps its runs.
const OWN_DIRECTORIES = [
    '.',
    '.claude/projects/-work',
    '.codex/sessions',
    '.junie/sessions',
    '.gemini/antigravity-cli/brain',
    '.copilot/session-state',
    '.local/share/opencode/storage',
    '.local/state/agentrite/.orchestrator-runs',
    '.local/state/agentrite/.session-trace',
    '.claude/file-history',
    '.claude/backups',
    '.codex/memories',
    '.codex/shell_snapshots',
    '.local/share/opencode/snapshot',
];
// The files a run appends to, as the shell's and the harnesses' prompt histories, which it keeps under one name.
const OWN_FILES = ['.bash_history', '.claude/history.jsonl', '.codex/history.jsonl'];
// The shared paths that are directories, in which the stand-ins keep a file.
const SHARED_DIRECTORIES = ['.claude/plugins', '.claude/skills', '.codex/skills', '.config/opencode'];

const sharedPaths = HARNESSES.flatMap(({ sandbox }) => [...sandbox.shared.logins, ...sandbox.shared.settings]).map(
    (path) => (SHARED_DIRECTORIES.includes(path) ? `${path}/kept` : path),
);
const [{ path: database, tables }] = HARNESSES.flatMap(({ sandbox }) => sandbox.shared.databaseLogins);
const ownFiles = (label) => OWN_DIRECTORIES.map((directory) => join(directory, `note-${label}`)).sort();
const ownLines = (label) => OWN_FILES.map(() => label);

// A script of node that writes into the database of the logins a row of each login table and a session, both named
// after the run, when the run is given `write`, and else reports the rows it finds.
const databaseScript = `
const { DatabaseSync } = require('node:sqlite');
const [label, write] = process.argv.slice(1);
const database = new DatabaseSync('/home/agent/${database}');
const tables = ${JSON.stringify([...tables, 'session'])};
if (write) {
  for (const table of write === 'session' ? ['session'] : tables) {
    database.exec('CREATE TABLE IF NOT EXISTS ' + table + ' (name TEXT)');
    database.prepare('INSERT INTO ' + table + ' VALUES (?)').run(label);
  }
}
for (const table of tables) {
  const known = database.prepare('SELECT name FROM sqlite_master WHERE name = ?').get(table);
  const rows = known ? database.prepare('SELECT name FROM ' + table).all() : [];
  console.log(table + ' ' + rows.map((row) => row.name).join());
}
`;

// The files of its own that a run writes.
const writeOwn = `
for directory in ${OWN_DIRECTORIES.join(' ')}; do mkdir -p "$directory"; echo "$1" > "$directory/note-$1"; done
for file in ${OWN_FILES.join(' ')}; do mkdir -p "$(dirname "$file")"; echo "$1" >> "$file"; done
`;

// What the unit run does: writes every shared file and every login row, as a developer who logs in and changes the
// settings there does, and files of its own.
const unitScript = `
set -e
cd /home/agent
for path in ${sharedPaths.join(' ')}; do mkdir -p "$(dirname "$path")"; echo "$path of $1" > "$path"; done
${writeOwn}
node -e "$DATABASE_SCRIPT" "$1" write > /dev/null
`;

// What a variant's run does: reports the shared files it reads, the login rows it finds and the files of runs it
// sees, then writes files of its own, waits for its release when it is told to, and runs `after`.
const variantScript = ({ held = false, after = '' } = {}) => `
set -e
cd /home/agent
for path in ${sharedPaths.join(' ')}; do cat "$path"; done > "/mnt/gate/shared-$1"
node -e "$DATABASE_SCRIPT" "$1" > "/mnt/gate/rows-$1"
find . -name 'note-*' | sed 's|^\\./||' | LC_ALL=C sort > "/mnt/gate/seen-$1"
for file in ${OWN_FILES.join(' ')}; do [ ! -e "$file" ] || cat "$file"; done > "/mnt/gate/lines-$1"
${writeOwn}
node -e "$DATABASE_SCRIPT" "$1" session > /dev/null
${after}
${held ? 'touch "/mnt/gate/ready-$1"; while [ ! -e "/mnt/gate/release-$1" ]; do sleep 0.1; done' : ''}
`;

// The script with DATABASE_SCRIPT set for it, which the flags of a run cannot give the container here.
const withDatabaseScript = (script) =>
    `DATABASE_SCRIPT=$(cat <<'DATABASE_SCRIPT_END'\n${databaseScript}\nDATABASE_SCRIPT_END\n)\n${script}`;

// The home volume as the kit's image makes a new one: the agent's, with the directories the logs are mounted at. The
// image of the tests has no /home/agent, so Docker would make the volume and its mount points as root.
function makeHomeVolume() {
    const directories = HARNESSES.flatMap(({ sandbox }) => sandbox.logDirectories);
    const script =
        `cd /home/agent && mkdir -p ${directories.join(' ')} .local/state/agentrite/.session-trace ` +
        `&& chown -R ${process.getuid()}:${process.getgid()} .`;
    const dockerfile = readFileSync(new URL('../container/Dockerfile', import.meta.url), 'utf-8');
    const image = /^FROM (\S+) AS base$/m.exec(dockerfile)[1];
    const volume = `${homeVolume}:/home/agent`;
    const made = spawnSync('docker', ['run', '--rm', '--volume', volume, image, 'sh', '-c', script]);
    assert.equal(made.status, 0, String(made.stderr));
}

test(
    "a variant reads the project's logins and settings and keeps its sessions to itself, clone or no clone",
    { skip },
    async (testContext) => {
        const host = setUp(testContext, HARNESS_NAMES);
        makeHomeVolume();
        const run = async (args, label, script) => {
            const result = await host.start(args, label, withDatabaseScript(script));
            assert.equal(result.status, 0, result.stderr);
        };
        const opus = [unitBranch, '--variant', 'opus'];
        const second = [unitBranch, '--variant', 'gpt-6-1'];
        const report = (file) => readFileSync(join(host.gate, file), 'utf-8').split('\n').filter(Boolean);
        const sharedAs = (label) => sharedPaths.map((path) => `${path} of ${label}`);
        // The login rows are the unit run's, and the sessions are those the variant itself wrote.
        const rowsAs = (sessions) => [...tables.map((table) => `${table} unit`), `session ${sessions}`];
        const login = '.claude/.credentials.json';
        const seesNothingOfItsOwnOrOthers = (label) => {
            assert.deepEqual(report(`rows-${label}`), rowsAs(''));
            assert.deepEqual(report(`seen-${label}`), []);
            assert.deepEqual(report(`lines-${label}`), []);
        };
        const findsItsOwn = (label, when) => {
            assert.deepEqual(report(`rows-${label}`), rowsAs(label), when);
            assert.deepEqual(report(`seen-${label}`), ownFiles(label), when);
            assert.deepEqual(report(`lines-${label}`), ownLines(label), when);
        };

        await run([unitBranch], 'unit', unitScript);
        await run(opus, 'opus', variantScript({ after: `echo "${login} of opus" > ${login}` }));
        assert.deepEqual(report('shared-opus'), sharedAs('unit'));
        seesNothingOfItsOwnOrOthers('opus');

        const changed = sharedAs('unit').map((line) => (line === `${login} of unit` ? `${login} of opus` : line));
        // The untracked file keeps the clone of the first run of the second variant.
        await run(second, 'gpt-6-1', variantScript({ after: ': > /work/kept' }));
        assert.deepEqual(report('shared-gpt-6-1'), changed, 'a login a variant changed holds for another');
        seesNothingOfItsOwnOrOthers('gpt-6-1');
        assert.ok(existsSync(host.clone(`${unitBranch}--gpt-6-1`)), 'the clone of the variant is kept');
        await run([unitBranch], 'later', variantScript());
        assert.deepEqual(report('shared-later'), changed, 'and for the unit run');
        assert.deepEqual(report('seen-later'), ownFiles('unit'));

        await run(second, 'gpt-6-1', variantScript({ after: 'rm /work/kept' }));
        findsItsOwn('gpt-6-1', 'with its clone kept');
        assert.equal(existsSync(host.clone(`${unitBranch}--gpt-6-1`)), false, 'the clone of the variant is gone');

        const held = host.start(second, 'gpt-6-1', withDatabaseScript(variantScript({ held: true })));
        await host.wait('gpt-6-1');
        const connected = spawnSync(
            host.wrapper,
            [host.root, '--connect', ...second, 'cat', '/home/agent/.codex/sessions/note-gpt-6-1'],
            { encoding: 'utf-8', env: host.environment },
        );
        assert.equal(connected.stdout, 'gpt-6-1\n', connected.stderr);
        host.release('gpt-6-1');
        assert.equal((await held).status, 0);
        assert.deepEqual(report('seen-gpt-6-1'), ownFiles('gpt-6-1'), 'with its clone removed');
        assert.deepEqual(report('rows-gpt-6-1'), rowsAs('gpt-6-1,gpt-6-1'), 'with its clone removed');
        assert.deepEqual(report('lines-gpt-6-1'), [...ownLines('gpt-6-1'), ...ownLines('gpt-6-1')].sort());

        const logs = logDirectory(join(host.home, '.local', 'share'), host.root);
        const inTheProjectLogs = join(logs, '.codex', 'sessions', 'note-gpt-6-1');
        assert.equal(existsSync(inTheProjectLogs), false, "none of the variant's files is among the project's");
    },
);

// A `docker` that answers `ps` with `other-container` alone on its first `leftOut` calls, and with `run-container` as
// well from then on, or never when `leftOut` is huge. It counts its calls in `calls`, beside it.
function fakeDocker(testContext, leftOut) {
    const directory = temporaryDirectory(testContext, 'wait-for-run-');
    const calls = join(directory, 'calls');
    writeCommand(
        directory,
        'docker',
        `count=$(cat "${calls}" 2>/dev/null || echo 0)
count=$((count + 1))
echo "$count" > "${calls}"
echo other-container
[ "$count" -gt ${leftOut} ] && echo run-container
exit 0`,
    );
    return { docker: join(directory, 'docker'), callCount: () => Number(readFileSync(calls, 'utf-8')) };
}

test('waitForRun goes on while docker ps leaves the container out, and ends once it lists it', async (testContext) => {
    const { docker, callCount } = fakeDocker(testContext, 3);
    const gate = temporaryDirectory(testContext, 'wait-for-run-gate-');
    writeFileSync(join(gate, 'ready-opus'), '');

    await waitForRun({ label: 'opus', gate, container: 'run-container', docker });

    assert.equal(callCount(), 4);
});

test('waitForRun fails naming the container and the ones listed when docker ps never lists it', async (testContext) => {
    const { docker } = fakeDocker(testContext, 1000000);
    const gate = temporaryDirectory(testContext, 'wait-for-run-gate-');
    writeFileSync(join(gate, 'ready-opus'), '');

    await assert.rejects(
        waitForRun({ label: 'opus', gate, container: 'run-container', docker, timeout: 300 }),
        (error) =>
            error.message.includes('the run opus touched its ready file') &&
            error.message.includes('docker ps did not list its container run-container within 300 milliseconds') &&
            error.message.includes('It listed: other-container'),
    );
});

test('waitForRun fails naming the ready file when it is missing, and does not ask docker', async (testContext) => {
    const { docker } = fakeDocker(testContext, 0);
    const gate = temporaryDirectory(testContext, 'wait-for-run-gate-');

    await assert.rejects(
        waitForRun({ label: 'opus', gate, container: 'run-container', docker, timeout: 300 }),
        (error) =>
            error.message.includes(`the run opus did not touch ${join(gate, 'ready-opus')} within 300 milliseconds`),
    );
    assert.equal(existsSync(join(docker, '..', 'calls')), false, 'docker was never called');
});
