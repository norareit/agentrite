import { closeSync, constants, openSync, rmSync, writeSync } from 'node:fs';

/** How long a call waits for the lock before it refuses, in milliseconds. */
export const LOCK_WAIT_MILLISECONDS = 60_000;

/** How long a call sleeps between two tries at the lock, in milliseconds. */
const RETRY_MILLISECONDS = 100;

/**
 * Sleeps without a busy loop, in a synchronous function, since the commands that take the lock are synchronous.
 *
 * @param {number} milliseconds
 */
function sleepFor(milliseconds) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, milliseconds);
}

/**
 * @param {string} path
 * @param {number} waitMilliseconds
 * @returns {string}
 */
function lockRefusal(path, waitMilliseconds) {
  return (
    `waited ${waitMilliseconds / 1000} seconds for the lock ${path}, which another call of log, approve, cancel or ` +
    `complete holds while it writes record.md. When none of them runs, remove ${path} and run the command again`
  );
}

/**
 * Takes the lock that the commands which write a unit's `record.md` share, and returns the function that gives it
 * back. The lock is the file at `path`, created so that only one call can: a symbolic link at the path is not
 * followed, and counts as the lock held. A call that finds the lock held tries again until `waitMilliseconds` have
 * passed, and then throws, leaving the file as it found it.
 *
 * @param {string} path
 * @param {{ waitMilliseconds?: number, now?: () => number, sleep?: (milliseconds: number) => void }} [options]
 *   `now` and `sleep` are given by tests, so that they need not wait
 * @returns {() => void}
 */
export function takeLock(path, { waitMilliseconds = LOCK_WAIT_MILLISECONDS, now = Date.now, sleep = sleepFor } = {}) {
  const flags = constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | constants.O_NOFOLLOW;
  const started = now();
  for (;;) {
    try {
      const descriptor = openSync(path, flags, 0o600);
      writeSync(descriptor, `${process.pid}\n`);
      closeSync(descriptor);
      return () => rmSync(path, { force: true });
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'EEXIST') throw error;
    }
    if (now() - started >= waitMilliseconds) throw new Error(lockRefusal(path, waitMilliseconds));
    sleep(RETRY_MILLISECONDS);
  }
}
