import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { LOCK_WAIT_MILLISECONDS, takeLock } from '../scripts/agentrite-record-lock.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';

// A clock that the sleep moves, so that no test waits.
function clock() {
  let instant = 0;
  return { now: () => instant, sleep: (milliseconds) => (instant += milliseconds) };
}

test('the lock is taken when it is free, and its file holds the process id', (testContext) => {
  const path = join(temporaryDirectory(testContext, 'lock-'), 'lock');
  const release = takeLock(path, clock());
  assert.equal(readFileSync(path, 'utf-8'), `${process.pid}\n`);
  release();
});

test('the release removes the file, and the lock can be taken again', (testContext) => {
  const path = join(temporaryDirectory(testContext, 'lock-'), 'lock');
  takeLock(path, clock())();
  assert.equal(existsSync(path), false);
  takeLock(path, clock())();
});

test('a held lock is waited for, and taken once it is gone', (testContext) => {
  const path = join(temporaryDirectory(testContext, 'lock-'), 'lock');
  writeFileSync(path, 'other\n');
  const time = clock();
  let sleeps = 0;
  const sleep = (milliseconds) => {
    sleeps += 1;
    if (sleeps === 3) rmSync(path);
    time.sleep(milliseconds);
  };
  const release = takeLock(path, { now: time.now, sleep });
  assert.equal(sleeps, 3);
  assert.equal(readFileSync(path, 'utf-8'), `${process.pid}\n`);
  release();
});

test('a lock held for 60 seconds is refused, naming the path and what to do, and the file is left', (testContext) => {
  const path = join(temporaryDirectory(testContext, 'lock-'), 'lock');
  writeFileSync(path, 'other\n');
  assert.equal(LOCK_WAIT_MILLISECONDS, 60_000);
  assert.throws(() => takeLock(path, clock()), {
    message:
      `waited 60 seconds for the lock ${path}, which another call of log, approve, cancel or complete holds while ` +
      `it writes record.md. When none of them runs, remove ${path} and run the command again`,
  });
  assert.equal(readFileSync(path, 'utf-8'), 'other\n');
});

test('a symbolic link at the path is not followed', (testContext) => {
  const directory = temporaryDirectory(testContext, 'lock-');
  const target = join(directory, 'target');
  const path = join(directory, 'lock');
  symlinkSync(target, path);
  assert.throws(() => takeLock(path, { ...clock(), waitMilliseconds: 500 }), /waited 0.5 seconds/);
  assert.equal(existsSync(target), false);
});
