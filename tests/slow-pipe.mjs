import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// More than a pipe holds, so that an output left to be written after the command ends would still be waiting.
const MORE_THAN_A_PIPE_HOLDS = 131_072;

// Runs a shell command in `root` twice, once with its standard output in a file and once through a pipe whose reader
// starts a second late, and gives what each produced. The exit status of the command, not of the reader, is the
// status of the piped run. The fixture must make an output larger than a pipe holds, or the test proves nothing.
export function outputInFileAndThroughSlowPipe(root, command, deadline) {
  const toFile = join(root, 'whole-output');
  const written = spawnSync('bash', ['-c', `${command} >${JSON.stringify(toFile)}`], { cwd: root, timeout: deadline });
  assert.equal(written.status, 0);
  const inFile = readFileSync(toFile);
  assert.ok(inFile.length > MORE_THAN_A_PIPE_HOLDS, `the output is ${inFile.length} bytes`);

  const piped = spawnSync('bash', ['-c', `${command} | (sleep 1; cat); exit \${PIPESTATUS[0]}`], {
    cwd: root,
    encoding: 'utf-8',
    timeout: deadline,
  });
  return { inFile: inFile.toString('utf-8'), piped };
}
