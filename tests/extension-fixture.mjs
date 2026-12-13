import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// Writes the package of an extension into `node_modules/<name>` of `root` and gives its directory. `commands` maps the
// name of each command to the source of its file. The `package.json` names the peer dependency and the manifest names
// the commands, and a test replaces either by giving a value, or a string that is written as it is, or leaves it out by
// giving null. `files` are further files by their paths in the package, which replace a command's file of the path.
export function writeExtension(root, name, { commands = {}, packageJson, manifest, files = {} } = {}) {
  const directory = join(root, 'node_modules', name);
  const names = Object.keys(commands);
  const written = {
    'package.json':
      packageJson === undefined ? { name, type: 'module', peerDependencies: { agentrite: '*' } } : packageJson,
    'agentrite-extension.json':
      manifest === undefined
        ? { commands: Object.fromEntries(names.map((command) => [command, `commands/${command}.mjs`])) }
        : manifest,
    ...Object.fromEntries(names.map((command) => [`commands/${command}.mjs`, commands[command]])),
    ...files,
  };
  mkdirSync(directory, { recursive: true });
  for (const [path, content] of Object.entries(written)) {
    if (content === null) continue;
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), typeof content === 'string' ? content : JSON.stringify(content));
  }
  return directory;
}
