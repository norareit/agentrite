/**
 * Waits until a stream has taken what was written to it, or is closed or has failed.
 *
 * @param {import('node:stream').Writable} stream
 * @returns {Promise<void>}
 */
function taken(stream) {
  if (stream.destroyed || stream.writableLength === 0) return Promise.resolve();
  return new Promise((settle) => {
    // An error here, as an EPIPE of a reader that went away, is ended by the wait and not thrown.
    stream.once('error', settle);
    stream.once('close', settle);
    stream.write('', settle);
  });
}

/**
 * Ends the command with `status` once its standard output and standard error have taken everything written to them.
 *
 * A write to a pipe that is full is queued, and `process.exit` drops what is still queued, so a reader that has not
 * yet read gets only what the pipe's buffer holds. The command still ends by `process.exit` and not by its event loop,
 * so that a process a step left behind, or another open handle, does not keep it running. There is no time limit: a
 * reader that is only slow must still get everything.
 *
 * @param {number} status
 * @returns {Promise<never>}
 */
export async function exitAfterOutput(status) {
  await Promise.all([taken(process.stdout), taken(process.stderr)]);
  return process.exit(status);
}
