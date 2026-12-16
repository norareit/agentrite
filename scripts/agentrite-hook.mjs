import { isAbsolute, relative, resolve } from 'node:path';
import { wrapWords } from './agentrite-roles.mjs';

const SECTION = 'See "Git hooks" in node_modules/agentrite/SETUP.md';

// The longest line of a notice whose words are wrapped by the kit rather than by hand.
const NOTICE_WIDTH = 120;

/**
 * The git hooks the kit writes, in the order `init` and `refresh` write them. `mark` is the line by which `refresh`
 * knows a hook as the kit's: a hook without it is the project's own, which the kit never writes over, since a project
 * may have had one at that path before it took the kit. `template` is the path of the hook's file in the kit,
 * `unchecked` says what goes unchecked where the hook is not the kit's, `calls` what the hook of the project must call
 * for it to be, and `inImage` whether the sandbox image holds the hook.
 *
 * @type {{ name: string, mark: string, template: string, unchecked: string, calls: string, inImage: boolean }[]}
 */
export const KIT_HOOKS = [
  {
    name: 'commit-msg',
    mark: '# agentrite: commit-msg hook',
    template: 'templates/project/commit-msg',
    unchecked: 'Commit messages are not checked for the trailers the standards forbid',
    calls: "the kit's checker",
    inImage: true,
  },
  {
    name: 'pre-commit',
    mark: '# agentrite: pre-commit hook',
    template: 'templates/project/pre-commit',
    unchecked: 'Markdown is not checked for lines that npx agentrite wrap would change',
    calls: 'npx agentrite wrap --check',
    inImage: false,
  },
  {
    name: 'reference-transaction',
    mark: '# agentrite: reference-transaction hook',
    // One file serves the host and the image, whose build reads only container/.
    template: 'container/hooks/reference-transaction',
    unchecked:
      'Git does not check the commits a branch is moved to for the trailers the standards forbid, so that a commit ' +
      'made with --no-verify is not refused',
    calls: 'node_modules/agentrite/container/hooks/reference-transaction',
    inImage: true,
  },
];

/** The directory of the hooks of the sandbox image, which a project in the sandbox has git use. */
export const IMAGE_HOOKS_DIRECTORY = '/usr/local/lib/agentrite/hooks';

/**
 * @typedef {(typeof KIT_HOOKS)[number]} KitHook
 */

/**
 * @param {string} text
 * @param {KitHook} hook
 * @returns {boolean}
 */
export function isKitHook(text, hook) {
  return text.split(/\r?\n/).includes(hook.mark);
}

/**
 * Whether `directory` is the image's hooks directory and cannot be written, as in the sandbox, where it belongs to
 * root. The kit's `pre-commit` hook is not written there.
 *
 * @param {string} directory
 * @param {boolean} writable
 * @returns {boolean}
 */
export function isImageHooksDirectory(directory, writable) {
  return resolve(directory) === IMAGE_HOOKS_DIRECTORY && !writable;
}

/**
 * Whether `init` and `refresh` write the hook: every hook of the kit, and in the image's hooks directory only one that
 * the image holds, which an image of an earlier kit may lack.
 *
 * @param {KitHook} hook
 * @param {boolean} inImage whether the hooks directory is the image's
 * @param {boolean} present whether a file is at the hook's path
 * @returns {boolean}
 */
export function isWrittenHook(hook, inImage, present) {
  return !inImage || (hook.inImage && present);
}

/**
 * The hook's path as `init` and `refresh` print it: relative to the project root under it, and as it is outside it,
 * where a hooks directory that `core.hooksPath` names may be.
 *
 * @param {string} root
 * @param {string} path
 * @returns {string}
 */
export function printedHookPath(root, path) {
  const fromRoot = relative(root, path);
  return fromRoot.startsWith('..') || isAbsolute(fromRoot) ? path : fromRoot;
}

/**
 * @param {string} text
 * @returns {string}
 */
function notice(text) {
  return `${wrapWords(text, NOTICE_WIDTH, '').join('\n')}\n`;
}

/**
 * What `refresh` tells a project whose hook at the path is its own.
 *
 * @param {string} printedPath
 * @param {KitHook} hook
 * @returns {string}
 */
export function foreignHookNotice(printedPath, hook) {
  return notice(
    `${printedPath} is not the kit's ${hook.name} hook, and refresh leaves it as it is. ${hook.unchecked} unless ` +
      `that hook calls ${hook.calls}. ${SECTION} for how to call it.`,
  );
}

/**
 * What `init` and `refresh` tell a project for which they write no hook, with the reason there is no hooks
 * directory to write them to.
 *
 * @param {string} reason
 * @returns {string}
 */
export function noRepositoryNotice(reason) {
  const unchecked = KIT_HOOKS.map((hook) => hook.unchecked).join('. ');
  return notice(
    `No git hook was written, because ${reason}. ${unchecked}. That is so until npx agentrite refresh writes the ` +
      `hooks in a git repository. ${SECTION}.`,
  );
}

/**
 * What `init` and `refresh` tell a project whose git hooks directory is the sandbox image's, where no `pre-commit`
 * hook is written.
 *
 * @param {string} printedPath where the hook would have been written
 * @returns {string}
 */
export function imageHooksNotice(printedPath) {
  return notice(
    `No pre-commit hook was written at ${printedPath}, because git's hooks directory here is the sandbox image's, ` +
      'which cannot be written. The sandbox runs no hook that checks the Markdown that npx agentrite wrap would ' +
      `change, so run npx agentrite wrap before a commit, as process.md says. ${SECTION}.`,
  );
}

/**
 * What `init` and `refresh` tell a project whose git hooks directory is the sandbox image's, for a hook of the image
 * that an image of an earlier kit lacks.
 *
 * @param {string} printedPath where the hook would have been written
 * @param {KitHook} hook
 * @returns {string}
 */
export function missingImageHookNotice(printedPath, hook) {
  return notice(
    `No ${hook.name} hook was written at ${printedPath}, because git's hooks directory here is the sandbox ` +
      `image's, which cannot be written and holds none. ${hook.unchecked}. An image built from this version of the ` +
      `kit holds it. ${SECTION}.`,
  );
}

/**
 * What `init` and `refresh` tell a project where git is older than the first version that runs the
 * `reference-transaction` hook. A version that cannot be read gets no notice.
 *
 * @param {string} versionOutput what `git --version` printed
 * @returns {string | undefined}
 */
export function oldGitNotice(versionOutput) {
  const [, major, minor] = /^git version (\d+)\.(\d+)/.exec(versionOutput) ?? [];
  if (major === undefined) return undefined;
  if (Number(major) > 2 || (Number(major) === 2 && Number(minor) >= 28)) return undefined;
  return notice(
    'This git does not run the reference-transaction hook, so only the commit-msg hook checks the trailers the ' +
      `standards forbid. A git of 2.28 or later runs it. ${SECTION}.`,
  );
}
