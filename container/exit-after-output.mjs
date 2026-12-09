/**
 * Whether a stream still holds what was written to it that it may yet take.
 *
 * @param {import('node:stream').Writable} stream
 * @returns {boolean}
 */
function holdsOutput(stream) {
  return !stream.destroyed && !stream.errored && stream.writableLength > 0;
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
  const streams = [process.stdout, process.stderr];
  let wake = () => {};
  // Listeners stay for the whole wait, an empty stream's included: a late write that fails, as to a reader that went
  // away, must end that stream's wait and not be thrown, and one set of them keeps the count of listeners bounded.
  for (const stream of streams) {
    for (const event of ['error', 'close']) stream.on(event, () => wake());
  }
  // Waiting on one stream lets the command write to the other, so both are looked at again until neither holds any.
  while (streams.some(holdsOutput)) {
    await new Promise((settle) => {
      wake = settle;
      // The callback of an empty write is called once what was written before it is taken, or the write failed.
      for (const stream of streams.filter(holdsOutput)) stream.write('', settle);
    });
  }
  return process.exit(status);
}
