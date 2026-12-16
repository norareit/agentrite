import { copyFileSync, cpSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readRoles } from '../scripts/agentrite-roles.mjs';
import { parseSettings, settingsText } from '../scripts/agentrite-settings.mjs';

// What the suite's projects need of an installed kit: the kit's paths in `agentrite.json`, and files at those paths.

const KIT_ROOT = join(import.meta.dirname, '..');

const TEMPLATE = readFileSync(join(KIT_ROOT, 'templates', 'project', 'agentrite.json'), 'utf-8');

const {
  standards,
  orchestrator,
  roles,
  extensions: defaultExtensions,
  wrapWidth: defaultWrapWidth,
} = parseSettings(TEMPLATE);

// The `standards`, `orchestrator` and `roles` of the default file, which name the kit's own files.
export const KIT_SETTINGS = { standards, orchestrator, roles };

// The kit's roles as `readRoles` gives them in a project with the kit installed: the working tree's role files, by
// the paths the default file names.
const ownRoleFiles = Object.fromEntries(Object.keys(roles).map((name) => [name, `roles/${name}.md`]));
export const KIT_ROLES = readRoles(KIT_ROOT, ownRoleFiles).map((role) => ({ ...role, path: roles[role.name] }));

// The text of an `agentrite.json` with the settings given and the kit's own files. The project has the process
// unless `process` is given as false, the bell rings unless `bell` is given as false, the local model server is not
// admitted unless `modelServer` is given as true, and the orchestrator is the kit's default unless `orchestrator` is
// given, as in the default file. The project names no extension unless `extensions` is given, and the width of `wrap`
// is the default file's unless `wrapWidth` is given.
export function kitSettingsText({
  defaultBranch,
  harnesses,
  process = true,
  sandbox,
  bell = true,
  modelServer = false,
  orchestrator = KIT_SETTINGS.orchestrator,
  extensions = defaultExtensions,
  wrapWidth = defaultWrapWidth,
}) {
  return settingsText({
    defaultBranch,
    harnesses,
    process,
    sandbox,
    bell,
    modelServer,
    ...KIT_SETTINGS,
    orchestrator,
    extensions,
    wrapWidth,
  });
}

// Installs the kit's instruction files into `node_modules/agentrite` of the project at `root`, so that the kit's paths
// name copies of the working tree's `process.md`, `standards.md`, `orchestrator.json` and role files. They are copies
// and not a link to this repository, so that a test that writes under `node_modules/agentrite` cannot change the kit
// itself. A project that is a git repository ignores `node_modules` before its first `git add`, so that the copies
// are not committed.
export function installKit(root) {
  copyKitInstructions(join(root, 'node_modules', 'agentrite'));
}

// Copies the kit's instruction files into `installed`, a directory that stands for an installed kit, for a test
// that copies the kit's `scripts/` into one.
export function copyKitInstructions(installed) {
  mkdirSync(installed, { recursive: true });
  for (const file of ['process.md', 'standards.md', 'orchestrator.json']) {
    cpSync(join(KIT_ROOT, file), join(installed, file));
  }
  cpSync(join(KIT_ROOT, 'roles'), join(installed, 'roles'), { recursive: true });
}

// Copies the modules that the kit's scripts and checkers share, by which they tell that they are run and end, into the
// `container/` of `installed`, a directory that stands for an installed kit, for a test that copies those into one.
export function copySharedModules(installed) {
  mkdirSync(join(installed, 'container'), { recursive: true });
  for (const file of ['entry-point.mjs', 'exit-after-output.mjs']) {
    copyFileSync(join(KIT_ROOT, 'container', file), join(installed, 'container', file));
  }
}
