// What the tests of the harness versions share: what the fake host and the image hold of them.
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { STANDARD, shapedVersion } from './wrapper-fixture.mjs';
import { HARNESSES } from '../scripts/agentrite-harness.mjs';

// What an image built earlier holds, where a test needs it to differ from what the fake host has and from what
// the fake `npm` gives as the latest: a version of each harness of the list that no release has.
export const builtBefore = Object.fromEntries(
  STANDARD.map((harness, index) => [harness.name, shapedVersion(harness, 0, index + 1)]),
);

export const holdsLine = (harness, held, wanted, source) =>
  `sandbox.sh: the image holds ${harness} ${held} and ${wanted} is wanted, from ${source}. Rebuilding.\n`;

// Removes the command of every harness of the list from the fake host.
export const removeAllHarnesses = (bin) => {
  for (const { start } of HARNESSES) rmSync(join(bin, start.command));
};

// `versions` with the version of the harness named `name` replaced by `version`.
export const withVersion = (versions, name, version) => ({ ...versions, [name]: version });
