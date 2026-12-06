// OpenCode's plugin of the bell. OpenCode's module, scripts/harnesses/opencode.mjs, names this directory under
// `plugins` in OPENCODE_CONFIG_CONTENT, which container/sandbox.sh gives a run when the project's agentrite.json holds
// "bell": true, and mounts it in a directory that also holds ring-bell.sh, which this runs each time a turn ends,
// each time a turn fails and each time OpenCode asks for a permission, the moments Claude Code's hooks in
// container/harnesses/claude/bell-settings.json ring at.
//
// The script is not detached, so that it has OpenCode's controlling terminal. Each handler waits for it and resolves
// whether it ran or not: OpenCode is given no rejected promise and nothing is printed. It imports nothing but node:
// modules, since OpenCode installs nothing for a plugin it is given by a path.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../ring-bell.sh', import.meta.url));

const RINGING = ['session.execution.succeeded', 'session.execution.failed', 'permission.asked'];

function ring() {
  return new Promise((resolve) => {
    const child = spawn('sh', [script], { stdio: 'ignore' });
    child.on('exit', () => resolve(undefined));
    child.on('error', () => resolve(undefined));
  });
}

// The loop is not awaited, so that OpenCode's start does not wait for events that come as long as it runs.
async function ringOnEvents(context) {
  try {
    for await (const ignored of context.event.subscribe({ types: RINGING })) await ring();
  } catch {
    // An event stream that fails leaves OpenCode without a bell, and says nothing.
  }
}

export default {
  id: 'agentrite-bell',
  setup(context) {
    ringOnEvents(context);
  },
};
