// `waitForRun`.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { temporaryDirectory } from './temporary-directory.mjs';
import { writeCommand } from './wrapper-fixture.mjs';
import { waitForRun } from './variant-project.mjs';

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
