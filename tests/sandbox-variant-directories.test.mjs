// Each run's own `.reviews` and `.orchestrator`.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { containerUnitBranch as unitBranch } from './wrapper-fixture.mjs';
import { skip, setUp } from './variant-project.mjs';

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
