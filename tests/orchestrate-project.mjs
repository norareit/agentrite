import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import {
  chmodSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { installKit } from './installed-kit.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { UTIL_LINUX_SCRIPT } from './terminal-skip.mjs';

// What the end-to-end tests of the orchestrator share: a project with the kit installed, an approved unit, and a fake
// harness, and what the fake prints.

export const FENCE = '```';
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

// The final response of a step that gives `outcome`, with prose around it.
export function responseOf(outcome) {
  return `I did the work.\n\n${FENCE}json\n${JSON.stringify(outcome, null, 2)}\n${FENCE}\n`;
}

export const DONE = { outcome: 'done', summary: 'Did it.', questions: [], afterwards: [], findings: [], declines: [] };
export const BLOCKING = { id: 'S1', blocking: true, summary: 'R1 is not met' };
export const MINOR = { id: 'C1', blocking: false, summary: 'A name could be clearer' };

// R10 to R24, R30: `agentrite orchestrate` as a command, in a project with the kit installed, the wrappers refresh
// writes, an approved unit, and a PATH that holds nothing but one fake that stands for both harnesses.

// Takes the number of its call by creating the file slot-<n> that no other call has created, which only one of
// several harnesses that start at once can, writes its name and arguments to call-<n>, prints out-<n>, then the lines
// of err-<n> on standard error, and exits with the status in status-<n>, or 0. With wait-<n>, it writes its process id
// to pid-<n> and becomes a sleep of that many seconds. With linger-<n>, it leaves a sleep of that many seconds in the
// background, holding its standard output, writes its process id to linger-pid-<n>, and exits. With ignore-term-<n>,
// it ignores SIGTERM from its start, and so does the sleep it becomes or leaves. With seen-<n>, it writes to
// seen-<n>.out, before it prints, a line for each followed file of the runs, its name and empty or holding. With
// before-<n>, it reads that file as commands of sh before it prints. Nothing but the builtins of sh and the sleep
// linked into the PATH, since it holds no other command, and what before-<n> runs by its absolute path. The sleep is
// exec'd, so that the harness stays one process whose id the test knows: a job started in the background would
// ignore SIGINT, where the harness would not. Steps that run at the same time start in no fixed order, so a prompt
// that holds slot=<name> makes the call take <name> for the number in the names of every file but call-<n>. With
// own-err-<n>, it prints out-<n> on standard error when its standard error is the file orchestrator.err of FAKE_DIR,
// as Junie prints its lines elsewhere than on standard output when its standard error is the orchestrator's terminal.
export const FAKE_HARNESS = `#!/bin/sh
count=0
while :; do
  count=$((count + 1))
  if (set -C; : > "$FAKE_DIR/slot-$count") 2>/dev/null; then break; fi
done
printf '%s\\n' "\${0##*/}" "$@" > "$FAKE_DIR/call-$count"
for last in "$@"; do :; done
case "$last" in *slot=*) rest=\${last#*slot=}; count=\${rest%%[!A-Za-z0-9]*} ;; esac
if [ -f "$FAKE_DIR/ignore-term-$count" ]; then trap '' TERM; fi
if [ -f "$FAKE_DIR/seen-$count" ]; then
  for file in .orchestrator/*/*/*.followed.jsonl; do
    if [ -f "$file" ]; then
      state=empty
      if [ -s "$file" ]; then state=holding; fi
      printf '%s %s\\n' "\${file##*/}" "$state"
    fi
  done > "$FAKE_DIR/seen-$count.out"
fi
if [ -f "$FAKE_DIR/before-$count" ]; then . "$FAKE_DIR/before-$count"; fi
if [ -f "$FAKE_DIR/out-$count" ]; then
  to=1
  if [ -f "$FAKE_DIR/own-err-$count" ] && [ /dev/stderr -ef "$FAKE_DIR/orchestrator.err" ]; then to=2; fi
  while IFS= read -r line || [ -n "$line" ]; do printf '%s\\n' "$line" >&$to; done < "$FAKE_DIR/out-$count"
fi
if [ -f "$FAKE_DIR/err-$count" ]; then
  while IFS= read -r line || [ -n "$line" ]; do printf '%s\\n' "$line" >&2; done < "$FAKE_DIR/err-$count"
fi
if [ -f "$FAKE_DIR/linger-$count" ]; then
  read -r seconds < "$FAKE_DIR/linger-$count"
  sleep "$seconds" &
  printf '%s\\n' "$!" > "$FAKE_DIR/linger-pid-$count"
fi
if [ -f "$FAKE_DIR/wait-$count" ]; then
  read -r seconds < "$FAKE_DIR/wait-$count"
  printf '%s\\n' "$$" > "$FAKE_DIR/pid-$count"
  exec sleep "$seconds"
fi
status=0
if [ -f "$FAKE_DIR/status-$count" ]; then read -r status < "$FAKE_DIR/status-$count"; fi
exit "$status"
`;

const script = join(import.meta.dirname, '..', 'scripts', 'agentrite.mjs');
const SLEEP = spawnSync('sh', ['-c', 'command -v sleep'], { encoding: 'utf-8' }).stdout.trim();
const GIT = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf-8' }).stdout.trim();
export const [MV, LN] = ['mv', 'ln'].map((name) =>
  spawnSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf-8' }).stdout.trim(),
);
export const SETTINGS = readFileSync(new URL('../templates/project/agentrite.json', import.meta.url), 'utf-8');
export const UNIT = '0029-try-the-orchestrator';
export const APPROVED = '---\nkind: feature\nstatus: approved\ntimestamp: 2026-10-21T10:00:00Z\n---\n\n# 0029\n';

export function project(testContext) {
  const base = temporaryDirectory(testContext, 'agentrite-orchestrate-');
  installKit(base);
  const fakes = join(base, 'fakes');
  mkdirSync(fakes);
  const write = (path, content) => {
    mkdirSync(dirname(join(base, path)), { recursive: true });
    writeFileSync(join(base, path), content);
  };
  const read = (path) => readFileSync(join(base, path), 'utf-8');
  for (const harness of ['claude', 'opencode']) {
    write(`bin/${harness}`, FAKE_HARNESS);
    chmodSync(join(base, 'bin', harness), 0o755);
  }
  symlinkSync(SLEEP, join(base, 'bin', 'sleep'));
  symlinkSync(GIT, join(base, 'bin', 'git'));
  // The records of the runs go to a state directory of the test's own, outside the project.
  const state = temporaryDirectory(testContext, 'agentrite-state-');
  // The home directory is the test's own, so that no command reads the home of the developer who runs the suite.
  const home = temporaryDirectory(testContext, 'agentrite-home-');
  const options = {
    cwd: base,
    env: { PATH: join(base, 'bin'), FAKE_DIR: fakes, XDG_STATE_HOME: state, HOME: home },
  };
  const agentrite = (...args) => spawnSync(process.execPath, [script, ...args], { ...options, encoding: 'utf-8' });
  // The command run as if it was `time` milliseconds after the epoch, so that runs start at an instant of the test's
  // choosing.
  const agentriteAt = (time, ...args) => {
    const clock = encodeURIComponent(`Date.now = () => ${time};`);
    const env = { ...options.env, NODE_OPTIONS: `--import=data:text/javascript,${clock}` };
    return spawnSync(process.execPath, [script, ...args], { ...options, env, encoding: 'utf-8' });
  };
  // The command run with its standard error on a file of FAKE_DIR, which `printsOnOwnError` tells apart.
  const agentriteErrorToFile = (...args) => {
    const path = join(fakes, 'orchestrator.err');
    const file = openSync(path, 'w');
    const stdio = ['ignore', 'pipe', file];
    const { status, stdout } = spawnSync(process.execPath, [script, ...args], { ...options, stdio, encoding: 'utf-8' });
    closeSync(file);
    return { status, stdout, stderr: readFileSync(path, 'utf-8') };
  };
  // The command started and not waited on, with a promise of how it ended and what it printed, one of how it exited,
  // which does not wait for whatever process it left holding its output, and what it printed on standard output and on
  // standard error so far.
  const started = (...args) => {
    const child = spawn(process.execPath, [script, ...args], { ...options, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    const ended = new Promise((settle) =>
      child.on('close', (status, signal) => settle({ status, signal, stdout, stderr })),
    );
    const exited = new Promise((settle) => child.on('exit', (status, signal) => settle({ status, signal, stderr })));
    return { child, ended, exited, output: () => stdout, errorOutput: () => stderr };
  };
  // The command started under a pseudo-terminal, with a promise of how it ended and all that the terminal got, and
  // its process id. The shell writes its own id and then becomes the command, so that the id is the command's.
  const inTerminal = (...args) => {
    const quoted = (word) => `'${word.replaceAll("'", `'\\''`)}'`;
    const pidPath = join(fakes, 'terminal-pid');
    rmSync(pidPath, { force: true });
    const words = [process.execPath, script, ...args].map(quoted).join(' ');
    const command = `printf '%s\\n' "$$" > ${quoted(pidPath)}; exec ${words}`;
    const env = { ...options.env, SHELL: '/bin/sh' };
    const scriptArgs = ['--quiet', '--return', '--command', command, '/dev/null'];
    const child = spawn(UTIL_LINUX_SCRIPT, scriptArgs, { ...options, env });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    // A run that never ends fails the test rather than hanging it.
    const deadline = setTimeout(() => child.kill('SIGKILL'), 60000);
    // The input stays open until `script` has ended, since `script` would pass its end on to the terminal as an end
    // of input.
    const ended = new Promise((settle) =>
      child.on('close', (status, signal) => {
        clearTimeout(deadline);
        child.stdin.end();
        settle({ status, signal, output });
      }),
    );
    const pid = async () => {
      for (let tries = 0; tries < 500 && !existsSync(pidPath); tries += 1) await delay(20);
      return Number(readFileSync(pidPath, 'utf-8'));
    };
    return { ended, pid };
  };
  write('agentrite.json', SETTINGS);
  assert.equal(agentrite('refresh').status, 0);
  write(`changes/${UNIT}/record.md`, APPROVED);
  // What the fake prints, and the status it exits with, at its call `number`, counted from 1.
  const answer = (number, printed, status) => {
    writeFileSync(join(fakes, `out-${number}`), printed);
    if (status !== undefined) writeFileSync(join(fakes, `status-${number}`), `${status}\n`);
  };
  // What the fake prints on standard error at its call `number`, after what it prints on standard output.
  const complains = (number, printed) => writeFileSync(join(fakes, `err-${number}`), printed);
  // That the fake at its call `number` prints on standard error what it would print on standard output, when its
  // standard error is the command's own.
  const printsOnOwnError = (number) => writeFileSync(join(fakes, `own-err-${number}`), '');
  // That the fake waits `seconds` at its call `number`, after it printed, and ignores SIGTERM with `ignoreTerm`.
  const waits = (number, seconds, ignoreTerm = false) => {
    writeFileSync(join(fakes, `wait-${number}`), `${seconds}\n`);
    if (ignoreTerm) writeFileSync(join(fakes, `ignore-term-${number}`), '');
  };
  // That the fake leaves a sleep of `seconds` holding its output at its call `number`, and exits, both ignoring
  // SIGTERM with `ignoreTerm`.
  const lingers = (number, seconds, ignoreTerm = false) => {
    writeFileSync(join(fakes, `linger-${number}`), `${seconds}\n`);
    if (ignoreTerm) writeFileSync(join(fakes, `ignore-term-${number}`), '');
  };
  // That the fake at its call `number` records which followed files exist and whether they hold anything.
  const sees = (number) => writeFileSync(join(fakes, `seen-${number}`), '');
  // That the fake at its call `number` runs the commands of sh `commands` before it prints.
  const before = (number, commands) => writeFileSync(join(fakes, `before-${number}`), commands);
  // The process id of the fake at its call `number`, once it wrote it.
  const pidOf = async (number) => {
    const path = join(fakes, `pid-${number}`);
    for (let tries = 0; tries < 500 && !existsSync(path); tries += 1) await delay(20);
    return Number(readFileSync(path, 'utf-8'));
  };
  const calls = () =>
    readdirSync(fakes)
      .filter((name) => name.startsWith('call-'))
      .sort((first, second) => Number(first.slice(5)) - Number(second.slice(5)))
      .map((name) => callOf(readFileSync(join(fakes, name), 'utf-8')));
  return {
    base,
    state,
    home,
    write,
    read,
    agentrite,
    agentriteAt,
    agentriteErrorToFile,
    started,
    inTerminal,
    answer,
    complains,
    printsOnOwnError,
    waits,
    lingers,
    sees,
    before,
    pidOf,
    calls,
  };
}

// Checks out `branch` in the project at `base`, making it a git repository when it is none yet. The branch has no
// commit, which is all the command reads of it.
export function onBranch(base, branch) {
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: base, encoding: 'utf-8' });
    assert.equal(result.status, 0, result.stderr);
  };
  if (!existsSync(join(base, '.git'))) git('init', '--quiet');
  git('symbolic-ref', 'HEAD', `refs/heads/${branch}`);
}

// A call of the fake: its name, the arguments before the prompt, and the prompt, which is the last argument and may
// hold line breaks.
function callOf(text) {
  const lines = text.slice(0, -1).split('\n');
  const end = lines.indexOf('--');
  return { harness: lines[0], options: lines.slice(1, end), prompt: lines.slice(end + 1).join('\n') };
}

// What Claude Code prints headless with `stream-json` for a final response, an event a line, with the session's id
// when one is given.
export function claudePrinted(response, session) {
  const id = session === undefined ? {} : { session_id: session };
  return [
    { type: 'system', subtype: 'init', ...id },
    { type: 'assistant', message: { content: [{ type: 'text', text: response }] }, parent_tool_use_id: null, ...id },
    { type: 'result', subtype: 'success', is_error: false, result: response, ...id },
  ]
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

// What OpenCode prints headless for a final response: its text event and the step_finish of its message.
export function opencodePrinted(response) {
  const part = { messageID: 'msg_1', sessionID: 'ses_test' };
  return [
    { type: 'step_start', sessionID: 'ses_test', part: { ...part, id: 'prt_0', type: 'step-start' } },
    { type: 'text', sessionID: 'ses_test', part: { ...part, id: 'prt_1', type: 'text', text: response } },
    { type: 'step_finish', sessionID: 'ses_test', part: { ...part, id: 'prt_2', type: 'step-finish', reason: 'stop' } },
  ]
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

export const AGY_CONVERSATION = '5d1c2a7e-3b0f-4c55-9a53-0c1d2e3f4a5b';

// What `agy --print --output-format stream-json` prints: its init line, a tool step and a result.
export function agyPrinted(response, { init = true } = {}) {
  return [
    ...(init ? [{ event: 'init', conversation_id: AGY_CONVERSATION, init: {} }] : []),
    { event: 'step_update', step_update: { step_type: 'tool', state: 'DONE', tool_info: { name: 'read_file' } } },
    { event: 'result', result: { status: 'SUCCESS', response } },
  ]
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

export const CODEX_THREAD = '01a1b16f-df1e-7c02-9266-33d818a31172';

// What Codex prints for `exec --json` with a final response, after a message of its own on the way.
export function codexPrinted(response) {
  const message = (id, text) => ({ type: 'item.completed', item: { id, type: 'agent_message', text } });
  return [
    { type: 'thread.started', thread_id: CODEX_THREAD },
    { type: 'turn.started' },
    message('item_0', 'I read the unit.'),
    message('item_1', response),
    { type: 'turn.completed', usage: { input_tokens: 1, cached_input_tokens: 0, output_tokens: 1 } },
  ]
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

export const JUNIE_SESSION = '7f3c1a52-0b6e-4d0e-9a41-5c2d8e9b1a07';

// What Junie prints for `--output-format json-stream`: its session, a step, and a result.
export function juniePrinted(response, errors = []) {
  return [
    { type: 'session', sessionId: JUNIE_SESSION },
    { type: 'step', name: 'Read', output: 'I read the unit.' },
    { type: 'result', result: response, ...(errors.length > 0 ? { errors } : {}) },
  ]
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

// What `copilot --output-format json` prints for a final response: a message before the last, a shell command, a
// subagent and a `result` line, which names no session, so that the orchestrator keeps the one it gave the run.
export function copilotPrinted(response) {
  return [
    { type: 'assistant.message', data: { content: 'I read the unit.' } },
    { type: 'tool.execution_start', data: { toolName: 'bash', arguments: { command: 'npm test' } } },
    { type: 'subagent.started', data: { agentName: 'explore' } },
    { type: 'assistant.message', data: { content: response } },
    { type: 'result', exitCode: 0, usage: {} },
  ]
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}
