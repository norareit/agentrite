// Where each run keeps its sessions, below the home.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { HARNESS_NAMES, HARNESSES } from '../scripts/agentrite-harness.mjs';
import { containerUnitBranch as unitBranch, logDirectory } from './wrapper-fixture.mjs';
import { skip, homeVolume, setUp } from './variant-project.mjs';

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
