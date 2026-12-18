// What the tests of the orchestrator share: the fake effects, the project and the readers of what a run prints.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { parseDefinition } from '../scripts/agentrite-definition.mjs';
import { endReport, judgeStep, orchestrate, ownDirectoryName, variantOf } from '../scripts/agentrite-orchestrate.mjs';
import { instantOf } from '../scripts/agentrite.mjs';
import { readOutcome } from '../scripts/agentrite-outcome.mjs';
import { recordDirectory, recordName, recordText } from '../scripts/agentrite-run-records.mjs';
import {
  APPROVED,
  BLOCKING,
  DONE,
  FENCE,
  MINOR,
  UNIT,
  claudePrinted,
  onBranch,
  opencodePrinted,
  project,
  responseOf,
} from './orchestrate-project.mjs';

const NAMES = { roles: ['specifier', 'planner', 'implementer', 'reviewer'], harnesses: ['claude', 'opencode'] };
export const KIT_DEFAULT = parseDefinition(readFileSync(new URL('../orchestrator.json', import.meta.url), 'utf-8'), {
  path: 'orchestrator.json',
  ...NAMES,
});
// The default definition without its efforts, so that the tests of the lines and the table of steps with no effort
// keep reading it. The tests of an effort name `KIT_DEFAULT`.
const withoutEffort = ({ effort, ...step }) => step;
export const DEFAULT = {
  steps: KIT_DEFAULT.steps.map((item) =>
    item.repeat === undefined
      ? withoutEffort(item)
      : { repeat: { ...item.repeat, steps: item.repeat.steps.map(withoutEffort) } },
  ),
};

export const HEARTBEAT_FORM = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\n$/;
export const done = (overrides = {}) => ({ response: responseOf({ ...DONE, ...overrides }) });
export const blocked = () => done({ findings: [BLOCKING, MINOR] });
export const clean = () => done({ findings: [MINOR] });
export const later = (...afterwards) => done({ afterwards });

// Runs `definition` with effects whose `run` gives the results listed, in turn, and records what it is given. With
// `from`, it starts at that position, as a resume does.
export async function runWith(definition, results, from, rounds) {
  const calls = [];
  const queue = [...results];
  const effects = {
    started: (planned) => calls.push(['started', planned]),
    run: async (planned) => {
      calls.push(['run', planned]);
      assert.ok(queue.length > 0, `step ${planned.number} ran, and no result was listed for it`);
      const result = { status: 0, signal: null, response: undefined, session: undefined, milliseconds: 1000 };
      return { ...result, timedOut: false, refused: [], errors: [], ...queue.shift() };
    },
    ended: (ran) => calls.push(['ended', ran]),
  };
  const outcome = await orchestrate(definition, effects, from, rounds);
  const planned = calls.filter(([kind]) => kind === 'run').map(([, step]) => step);
  return { ...outcome, calls, planned, left: queue.length };
}

export const summary = (planned) =>
  planned.map(({ number, round, step }) => [number, step.role, round === undefined ? '-' : `${round.at}/${round.of}`]);

export const roles = (run) => run.planned.map(({ step }) => step.role);

export const NOT_JSON = `${FENCE}json\n{not json\n${FENCE}`;
export const LABEL_FOR_FINDING = responseOf({ ...DONE, declines: [{ label: 'S1', reason: 'It holds.' }] });
export const LABEL_FAULT = 'declines[0].label is no key of a decline. A decline holds finding and reason';

export const REVIEWER_STEP = { role: 'reviewer', harness: 'claude', model: 'opus' };
export const OTHER_REVIEWER_STEP = { role: 'reviewer', harness: 'opencode', model: 'gpt' };
export const MERGER_STEP = { role: 'review-merger', harness: 'claude', model: 'opus' };

export const sessionKey = (role, harness, model) => JSON.stringify([role, harness, model]);

export const planner = {
  number: 0,
  item: 0,
  round: undefined,
  index: undefined,
  step: DEFAULT.steps[0],
  session: undefined,
  asked: false,
};
export const reviewer = {
  number: 2,
  item: 1,
  round: { at: 1, of: 3 },
  index: 1,
  step: DEFAULT.steps[1].repeat.steps[1],
  session: undefined,
  asked: false,
};

export function ended(planned, result) {
  const defaults = { status: 0, signal: null, response: undefined, session: undefined, milliseconds: 8000 };
  const full = { ...defaults, timedOut: false, errors: [], ...result };
  const reading = full.response === undefined || full.timedOut ? { kind: 'none' } : readOutcome(full.response);
  return { planned, result: full, reading, stop: judgeStep(planned.step, full, reading) };
}

export const WHERE = {
  runDirectory: '.orchestrator/0029-x/2026-10-21T10:00:00Z',
  unitDirectory: '0029-x',
  ownDirectory: '0029-x',
  responsePath: undefined,
  skipPermissions: false,
};
export const WHERE_LINES = [
  '',
  "The run's directory: .orchestrator/0029-x/2026-10-21T10:00:00Z/",
  "The reviewer's findings are under .reviews/0029-x/.",
];

export async function reportOf(results, definition = DEFAULT, where = WHERE) {
  const run = await runWith(definition, results);
  return endReport(run.ran, run.end, run.unfixed, where).split('\n');
}

export const TIMED_OUT = { status: null, signal: 'SIGTERM', timedOut: true };

export const dim = (text) => `\x1b[2m${text}\x1b[22m`;
export const NO_LABEL = { description: undefined, path: undefined, pattern: undefined, command: undefined };
export const call = (fields, time = Date.UTC(2026, 9, 22, 14, 3, 31)) => ({
  kind: 'call',
  time,
  tool: 'Bash',
  ...NO_LABEL,
  ...fields,
});

// What a harness's follower makes of one line, for a step that starts a session and reads no file of the home.
export const followed = (harness, line) => harness.headless.follower(undefined, () => undefined)(line);

export const NO_ERROR_LINE =
  'The harness reported no error on its standard output. What it printed on its standard error stood on the terminal.';
export const resumeLine = (skipPermissions) =>
  'Once the cause of the failure has been dealt with or has passed, resume the run: ' +
  `npx agentrite orchestrate 0029-x --resume${skipPermissions ? ' --skip-permissions' : ''}`;

export const USAGE_FORM =
  'usage: agentrite orchestrate <unit> [--definition <file>] [--resume [--prompt <text>]] ' +
  '[--rounds <name>=<count>] [--skip-permissions] [--follow]';

// What Claude Code prints for a final response in a turn in which it refused the calls of `denials`, which its result
// event lists in permission_denials.
export function claudeRefusing(response, denials) {
  return claudePrinted(response)
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => JSON.parse(line))
    .map((event) => (event.type === 'result' ? { ...event, permission_denials: denials } : event))
    .map((event) => `${JSON.stringify(event)}\n`)
    .join('');
}

const PRINTED = { claude: claudePrinted, opencode: opencodePrinted };
// The harness of each call of the default definition, from 1: the planner, then the implementer and the reviewer in
// turn.
const DEFAULT_HARNESSES = ['claude', 'claude', 'opencode', 'claude', 'opencode', 'claude', 'opencode'];

// Answers the calls of the default definition, from 1, with the outcomes given, each as its harness prints it.
export function answerDefault(answer, outcomes) {
  outcomes.forEach((outcome, index) => {
    const harness = DEFAULT_HARNESSES[index];
    answer(index + 1, PRINTED[harness](responseOf({ ...DONE, ...outcome })));
  });
}

export function runDirectoryOf(base) {
  const unitDirectory = join(base, '.orchestrator', UNIT);
  const runs = readdirSync(unitDirectory);
  assert.equal(runs.length, 1, runs.join(', '));
  assert.match(runs[0], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
  return { name: `.orchestrator/${UNIT}/${runs[0]}`, path: join(unitDirectory, runs[0]) };
}

// The lines of requirement 14, before and after each step, as the command printed them.
export function stepLines(stdout) {
  return stdout.split('\n').filter((line) => line.startsWith('step '));
}

export const REQUEST_LINE = "AgentRite's orchestrator runs this step";
export const IMPLEMENTER_PROMPT =
  "From round 2, this definition accepts review findings you agree with. Propose declining others.";

export const NO_BLOCK = 'I did the work, and give no block.';

export const PLAN_DENIAL = {
  tool_name: 'Write',
  tool_use_id: 'toolu_1',
  tool_input: { file_path: 'plan.md', content: 'x' },
};
export const NEEDS_HUMAN = responseOf({ ...DONE, outcome: 'needs-human', summary: 'The write was refused.' });
export const RESUME_LINES = (unit) => [
  'The run was started without --skip-permissions, so a headless step had nobody to ask.',
  `In the sandbox, resume the run with the option: npx agentrite orchestrate ${unit} --resume --skip-permissions`,
  "On the host, allow the refused calls in the harness's settings instead.",
];

// The end report from the line that says how the run ended, without the line of the run's directory, whose name is
// the instant the run started.
export function reportFromEnd(stdout) {
  const lines = stdout.split('\n');
  const at = lines.findIndex((line) => /^(Step \d+ stopped the run|The run ran every item)/.test(line));
  assert.notEqual(at, -1, stdout);
  return lines.slice(at).filter((line) => !line.startsWith("The run's directory: "));
}

export function refused(testContext, prepare, args, message) {
  const { base, agentrite, calls, write } = project(testContext);
  prepare({ base, write });

  const result = agentrite('orchestrate', ...args);

  assert.equal(result.status, 1, `${message}: ${result.stdout}`);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, `agentrite: ${message}\n`);
  assert.equal(calls().length, 0);
  assert.ok(!existsSync(join(base, '.orchestrator')), message);
}

export const OPTED_OUT =
  'the project opted out of the orchestrator: orchestrator in agentrite.json is false. ' +
  'To use it, set orchestrator to the path of a definition, as node_modules/agentrite/orchestrator.json';

export const TRY_BRANCH = 'feature-0029-try-the-orchestrator';
export const STARTED_AT = '2026-10-21T10:00:00Z';

export function implemented() {
  return claudePrinted(responseOf({ ...DONE, summary: 'Built.' }));
}

// Every file of the project with its content, but those under .orchestrator and the fakes' own.
export function snapshot(base, relative = '') {
  return readdirSync(join(base, relative), { withFileTypes: true })
    .filter((entry) => !['.orchestrator', 'fakes'].includes(join(relative, entry.name)))
    .flatMap((entry) => {
      const path = join(relative, entry.name);
      if (entry.isDirectory()) return [[path, null], ...snapshot(base, path)];
      return [[path, readFileSync(join(base, path), 'utf-8')]];
    });
}

// True once the process `pid` is gone: there is none, or on Linux it is a zombie not yet reaped by whatever adopted
// it. Polls for up to 5 seconds, since the reaping is not instant.
export async function gone(pid) {
  for (let tries = 0; tries < 250; tries += 1) {
    try {
      process.kill(pid, 0);
      if (process.platform === 'linux' && zombie(pid)) return true;
    } catch (error) {
      if (error.code === 'ESRCH') return true;
      throw error;
    }
    await delay(20);
  }
  return false;
}

// True when /proc gives the process `pid` the state Z, or no longer has it, as when it went after the look before.
function zombie(pid) {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf-8');
    return stat.slice(stat.lastIndexOf(')') + 2).startsWith('Z');
  } catch (error) {
    if (error.code === 'ENOENT') return true;
    throw error;
  }
}

export const ONE_STEP = { steps: [{ role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' }] };

const FIRST_RUN = Date.parse(STARTED_AT);
export const minutesLater = (minutes) => FIRST_RUN + minutes * 60_000;

// The run that started `minutes` after the first, on `variant`: its directory's name and its path from the root.
export function runOf(minutes, variant = null) {
  const name = instantOf(minutesLater(minutes));
  return { name, directory: `.orchestrator/${ownDirectoryName(UNIT, variant)}/${name}` };
}

// A project on `branch` with `files` written, and a run of `args` that stopped, its calls answered from 1 with what
// `printed` lists: what the fake prints, or that and the status it exits with.
export function stoppedRun(testContext, printed, { args = [], branch = TRY_BRANCH, files = {} } = {}) {
  const context = project(testContext);
  for (const [path, content] of Object.entries(files)) context.write(path, content);
  onBranch(context.base, branch);
  printed.forEach((entry, index) =>
    typeof entry === 'string' ? context.answer(index + 1, entry) : context.answer(index + 1, ...entry),
  );
  const result = context.agentriteAt(minutesLater(0), 'orchestrate', '0029', ...args);
  assert.equal(result.status, 3, `${result.stdout}${result.stderr}`);
  return { ...context, stopped: runOf(0, variantOf(branch)) };
}

// The resume of the project's latest run, `minutes` after the first run.
export function resume(context, minutes, ...args) {
  return context.agentriteAt(minutesLater(minutes), 'orchestrate', '0029', '--resume', ...args);
}

export const stateOf = (context, run) => JSON.parse(context.read(`${run.directory}/state.json`));
export const filesOf = (context, run) => readdirSync(join(context.base, run.directory)).sort();
export const firstLine = (stdout) => stdout.split('\n')[0];
export const startedLines = (stdout) => stepLines(stdout).filter((line) => line.endsWith(': started'));

// A run stopped at the ask again of its implementer, which gave no outcome either.
export const NO_OUTCOME = () => [
  claudePrinted(responseOf({ ...DONE, summary: 'Planned.' })),
  claudePrinted(NO_BLOCK, 'implementer-session'),
  claudePrinted('I still give no block.'),
];
export const IMPLEMENTER_ROUND_1 = 'step 1, round 1 of 3, implementer, claude, claude-sonnet-5-5, effort medium';
export const REVIEWER_ROUND_1 = 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high';
export const rerunPrompt = (...parts) => [`The unit is changes/${UNIT}/.`, ...parts].join('\n\n');

const STOPPED_END = { status: 3, line: 'Step 2 stopped the run: its outcome is needs-human.' };
export const REVIEWER_AT = { number: 2, item: 1, round: { at: 1, of: 3 }, index: 1, asked: false };

// Writes the run that started `minutes` after the first, as the orchestrator leaves one that stopped at the review
// of round 1 on the unit's branch, with the keys of `state` replaced, or removed when `undefined`, and with the text
// of a file given in `texts` in the place of the orchestrator's.
export function writeRun(
  { base, state: stateHome, write, read },
  minutes,
  { state = {}, texts = {}, variant = null } = {},
) {
  const run = runOf(minutes, variant);
  const full = {
    unit: UNIT,
    definition: 'node_modules/agentrite/orchestrator.json',
    branch: TRY_BRANCH,
    resumes: null,
    at: REVIEWER_AT,
    sessions: [],
    ended: STOPPED_END,
    ...state,
  };
  for (const [key, value] of Object.entries(state)) if (value === undefined) delete full[key];
  const stateText = texts.state ?? `${JSON.stringify(full, null, 2)}\n`;
  const definitionText = texts.definition ?? read('node_modules/agentrite/orchestrator.json');
  write(`${run.directory}/state.json`, stateText);
  write(`${run.directory}/definition.json`, definitionText);
  if (texts.heartbeat !== undefined) write(`${run.directory}/heartbeat`, texts.heartbeat);
  writeRecord(stateHome, join(base, run.directory), definitionText, stateText);
  return run;
}

// Writes the record of the run at `runPath` in the state directory `stateHome`, as the command would have written it
// with the texts given.
export function writeRecord(stateHome, runPath, definitionText, stateText) {
  const records = recordDirectory({ XDG_STATE_HOME: stateHome }, '');
  mkdirSync(records, { recursive: true });
  writeFileSync(
    join(records, recordName(runPath)),
    recordText(Buffer.from(definitionText), Buffer.from(stateText)),
  );
}

export function resumeRefused(testContext, prepare, args, message, branch = TRY_BRANCH) {
  const context = project(testContext);
  onBranch(context.base, branch);
  prepare(context);
  const orchestrator = () =>
    existsSync(join(context.base, '.orchestrator')) ? snapshot(context.base, '.orchestrator') : null;
  const before = orchestrator();

  const result = resume(context, 1, ...args);

  assert.equal(result.status, 1, `${message}: ${result.stdout}${result.stderr}`);
  assert.equal(result.stdout, '');
  if (message instanceof RegExp) assert.match(result.stderr, message);
  else assert.equal(result.stderr, `agentrite: ${message}\n`);
  assert.equal(context.calls().length, 0);
  assert.deepEqual(orchestrator(), before);
}

export const STARTED_RUN = `.orchestrator/${UNIT}/${STARTED_AT}`;

export const NOT_MADE = (path, found, kind) =>
  `agentrite: ${path} is ${found}, which is not what the command makes there: a ${kind}. ` +
  'Remove it, and run the command again\n';

export const TWO_STEPS = {
  steps: [
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5' },
    { role: 'reviewer', harness: 'claude', model: 'claude-sonnet-5-5' },
  ],
};

export const BLOCK_PRINTED = () => opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] }));
export const BUILT_PRINTED = () => claudePrinted(responseOf(DONE));
export const roundsOfRepeat = (rounds) => [
  claudePrinted(responseOf(DONE)),
  ...Array.from({ length: rounds }, () => [BUILT_PRINTED(), BLOCK_PRINTED()]).flat(),
];

// A run of the default definition that ran out at its third round, at step 6, with the unit in progress.
export function ranOut(testContext) {
  const context = stoppedRun(testContext, roundsOfRepeat(3));
  context.write(`changes/${UNIT}/record.md`, APPROVED.replace('approved', 'in-progress'));
  return context;
}
