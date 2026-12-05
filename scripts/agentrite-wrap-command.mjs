/**
 * What is pure of the `wrap` command: how it is run, how its arguments are read and what it prints.
 */

export const WRAP_FORM = 'usage: agentrite wrap [--check] [<file>...]';

/** The line that ends the output of `--check` where a file would change. */
export const CHECK_CLOSING = 'Run npx agentrite wrap on these files, and stage them';

/**
 * The arguments of `wrap`. Throws the form for an option other than `--check`, for `--check` or a file given twice, and
 * for a file that does not end in `.md`.
 *
 * @param {string[]} args
 * @returns {{ check: boolean, files: string[] }}
 */
export function parseWrapArgs(args) {
  let check = false;
  /** @type {string[]} */
  const files = [];
  for (const argument of args) {
    if (argument === '--check') {
      if (check) throw new Error(WRAP_FORM);
      check = true;
    } else if (argument.startsWith('-') || !argument.endsWith('.md') || files.includes(argument)) {
      throw new Error(WRAP_FORM);
    } else {
      files.push(argument);
    }
  }
  return { check, files };
}

/**
 * @param {string} path
 * @returns {string}
 */
export function wrappedLine(path) {
  return `wrapped ${path}`;
}

/**
 * @param {string[]} paths the files that would change
 * @returns {string[]} the lines `--check` prints for them, none when no file would change
 */
export function wouldChangeLines(paths) {
  return paths.length === 0 ? [] : [...paths.map((path) => `would change ${path}`), CHECK_CLOSING];
}

/**
 * The mode and the object of a file that `git ls-files -s -z` printed, for the entry of stage 0.
 *
 * @param {string} output
 * @param {string} path
 * @returns {{ mode: string, object: string } | undefined} undefined where the index holds no such file
 */
export function indexEntry(output, path) {
  for (const entry of output.split('\0')) {
    const match = /^(\d{6}) ([0-9a-f]{40,64}) 0\t([\s\S]*)$/.exec(entry);
    if (match !== null && match[3] === path) return { mode: match[1], object: match[2] };
  }
  return undefined;
}
