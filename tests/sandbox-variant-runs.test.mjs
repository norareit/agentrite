// The runs of a unit side by side, and `--connect --variant`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { containerUnitBranch as unitBranch } from './wrapper-fixture.mjs';
import { skip, containerOf, setUp } from './variant-project.mjs';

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
