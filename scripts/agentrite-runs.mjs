import { parseArgs } from 'node:util';
import {
  inWords,
  NAME_PATTERN,
  NAME_WORDS,
  overriddenDefinition,
  parseDefinition,
  stepNamesOf,
} from './agentrite-definition.mjs';
import { isObject, jsonFault, jsonKeyFault, jsonPath, shownValue } from './agentrite-json.mjs';
import {
  INSTANT_PATTERN,
  oneLine,
  ownDirectoryName,
  roundLimit,
  stepFileName,
  stepHead,
  stepKeys,
} from './agentrite-orchestrate.mjs';
import { readOutcomeText } from './agentrite-outcome.mjs';
import { optionError } from './agentrite-run.mjs';
import { SETTINGS_FILE } from './agentrite-settings.mjs';
import { DEFAULT_LIMIT, limitError, numberError } from './agentrite-units.mjs';

/** @typedef {import('./agentrite-orchestrate.mjs').Rounds} Rounds */
/** @typedef {{ unit: string, variant: string | null }} RunIdentity The unit of a run and its variant */

/** How `runs` is run, on one line. */
export const RUNS_FORM = 'usage: agentrite runs [<number>] [--limit <count>] [--json]';

/** How long after its last sign of life a run that has not ended is still taken to run, by unit 0079. */
export const STALE_MILLISECONDS = 60_000;

const RUNS_OPTIONS = /** @type {const} */ ({
  limit: { type: 'string' },
  json: { type: 'boolean' },
});

/** What `--limit` takes, as the line that says none was given names it. */
const OPTION_VALUES = { limit: 'a count' };

/**
 * @typedef {object} RunsArguments
 * @property {string | undefined} number
 * @property {number} limit
 * @property {boolean} json
 */

/** What is wrong with the files of one run, so that `runs` lists that run as faulty and goes on with the others. */
export class RunFault extends Error {}

/**
 * @typedef {import('./agentrite-orchestrate.mjs').StepEntry} StepEntry
 */

/**
 * @typedef {{ followed: string, outcome: string, response: string, error: string }} StepNames The names of the files
 *   a run may keep for a step
 */

/**
 * @typedef {StepEntry & {
 *   followed: string | null,
 *   outcome: import('./agentrite-outcome.mjs').Outcome | null,
 *   response: string | null,
 *   error: string | null,
 * }} ListedStep A step with the paths of its files that are there, and its outcome
 */

/**
 * A run as its directory holds it. `variant` is the one its directory's name gives, and `branch` the one its
 * `state.json` holds. `followedName` is the name of the file that holds the followed output of its step, which may
 * not be made yet, as the files `names` of each of its `steps` may not be.
 *
 * @typedef {object} Run
 * @property {string} number
 * @property {string} unit
 * @property {string | null} variant
 * @property {string | null} branch
 * @property {string} run
 * @property {string} directory
 * @property {string | null} heartbeat
 * @property {import('./agentrite-orchestrate.mjs').StepKeys | null} step
 * @property {string | null} followedName
 * @property {string | null} head
 * @property {{ status: number, line: string, error: string | null } | null} ended
 * @property {string | null} resumes
 * @property {(StepEntry & { names: StepNames })[] | null} steps
 */

/**
 * @typedef {Omit<Run, 'steps'> & {
 *   state: 'running' | 'stale' | 'ended',
 *   followed: string | null,
 *   steps: ListedStep[] | null,
 *   fault: null,
 * }} Sound A run with its state and what its directory holds of its steps, which are judged when the run is read
 */

/**
 * @typedef {Pick<Run, 'number' | 'unit' | 'variant' | 'run' | 'directory'> & {
 *   state: 'faulty',
 *   fault: string,
 *   branch: null,
 *   heartbeat: null,
 *   step: null,
 *   followed: null,
 *   ended: null,
 *   resumes: null,
 *   steps: null,
 * }} Faulty A run whose files are not of the form or cannot be read, of which its directory's name alone is given
 */

/**
 * @typedef {Sound | Faulty} Listed
 */

/**
 * The arguments of `runs`. What it throws is the line that names what is wrong, then the form.
 *
 * @param {string[]} args
 * @returns {RunsArguments}
 */
export function parseRunsArgs(args) {
  // Not strict, so that an option `runs` does not take is named in the kit's words and not in node's.
  const { values, positionals, tokens } = parseArgs({
    args,
    options: RUNS_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const options = tokens.filter((token) => token.kind === 'option');
  const names = options.map((token) => token.name);
  const error =
    options.map((token) => optionError(RUNS_OPTIONS, OPTION_VALUES, token)).find(Boolean) ??
    (names.filter((name) => name === 'limit').length > 1 ? '--limit was given twice' : undefined) ??
    numberError(positionals) ??
    limitError(values.limit);
  if (error !== undefined) throw new Error(`${error}\n${RUNS_FORM}`);

  return {
    number: positionals[0],
    limit: values.limit === undefined ? DEFAULT_LIMIT : Number(values.limit),
    json: values.json === true,
  };
}

/**
 * Whether a directory of a run's own directory in `.orchestrator/` is a run: the instant it started.
 *
 * @param {string} name
 * @returns {boolean}
 */
export function isRunDirectory(name) {
  return new RegExp(`^${INSTANT_PATTERN}$`).test(name);
}

const isFilledString = (/** @type {unknown} */ value) => typeof value === 'string' && value !== '';
const isBoolean = (/** @type {unknown} */ value) => typeof value === 'boolean';
const isCountOf = (/** @type {number} */ least) => (/** @type {unknown} */ value) =>
  typeof value === 'number' && Number.isInteger(value) && value >= least;

/**
 * The fault of a value that `holds` does not hold, or `undefined`.
 *
 * @param {string} path
 * @param {unknown} value
 * @param {(value: unknown) => boolean} holds
 * @param {string} must
 * @returns {string | undefined}
 */
function valueFault(path, value, holds, must) {
  return holds(value) ? undefined : jsonFault(path, value, must);
}

/**
 * The first fault of an object at `path` that must hold `place.keys`, each as its check judges it, checked in the
 * order of `place.keys`, or `undefined`. A value that is no object is a fault of its own.
 *
 * @param {unknown} value
 * @param {string} path
 * @param {{ name: string, keys: string[], holds: string }} place
 * @param {Record<string, (value: unknown, path: string) => string | undefined>} checks
 * @returns {string | undefined}
 */
function objectFault(value, path, place, checks) {
  if (!isObject(value)) return jsonFault(path, value, `an object of ${place.keys.join(', ')}`);
  const extra = jsonKeyFault(value, path, place);
  if (extra !== undefined) return extra;
  for (const key of place.keys) {
    const fault = checks[key]?.(value[key], jsonPath(path, key));
    if (fault !== undefined) return fault;
  }
  return undefined;
}

const filledAt = (/** @type {unknown} */ value, /** @type {string} */ path) =>
  valueFault(path, value, isFilledString, 'a string that is not empty');

const nullableFilledAt = (/** @type {unknown} */ value, /** @type {string} */ path) =>
  value === undefined || value === null ? undefined : filledAt(value, path);

const countAt = (/** @type {number} */ least) => (/** @type {unknown} */ value, /** @type {string} */ path) =>
  valueFault(path, value, isCountOf(least), `a whole number of ${least} or more`);

const ROUND_PLACE = { name: 'a round', keys: ['at', 'of'], holds: 'A round holds at and of' };
const AT_PLACE = {
  name: 'at',
  keys: ['number', 'item', 'round', 'index', 'place', 'asked'],
  holds: 'at holds number, item, round, index, place and asked',
};
const SESSION_PLACE = {
  name: 'a session',
  keys: ['role', 'harness', 'model', 'session'],
  holds: 'A session holds role, harness and session, and may hold model',
};
const ENDED_PLACE = {
  name: 'ended',
  keys: ['status', 'line', 'error', 'ranOut'],
  holds: 'ended holds status, line, error and ranOut',
};
const STEP_PLACE = {
  name: 'a step of steps',
  keys: ['number', 'round', 'rounds', 'role', 'harness', 'model', 'effort', 'asked'],
  holds: 'A step of steps holds number, round, rounds, role, harness, model, effort and asked',
};
const STATE_PLACE = {
  name: 'state.json',
  keys: [
    'unit',
    'definition',
    'rounds',
    'overrides',
    'branch',
    'resumes',
    'at',
    'running',
    'steps',
    'warnings',
    'group',
    'sessions',
    'ended',
  ],
  holds:
    'state.json holds unit, definition, rounds, overrides, branch, resumes, at, running, steps, warnings, group, ' +
    'sessions and ended',
};

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function roundFault(value, path) {
  const fault = objectFault(value, path, ROUND_PLACE, { at: countAt(1), of: countAt(1) });
  if (fault !== undefined || !isObject(value)) return fault;
  return Number(value.at) <= Number(value.of) ? undefined : jsonFault(path, value, 'an at of at most of');
}

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function atFault(value, path) {
  if (value === null) return undefined;
  return objectFault(value, path, AT_PLACE, {
    number: countAt(0),
    item: countAt(0),
    round: (round, roundPath) => (round === null ? undefined : roundFault(round, roundPath)),
    index: (index, indexPath) => (index === null ? undefined : countAt(0)(index, indexPath)),
    place: (place, placePath) => (place === undefined || place === null ? undefined : countAt(0)(place, placePath)),
    asked: (asked, askedPath) =>
      asked === undefined ? undefined : valueFault(askedPath, asked, isBoolean, 'true or false'),
  });
}

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function runningFault(value, path) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) return jsonFault(path, value, 'a list of the places of the steps that run');
  for (const [index, entry] of value.entries()) {
    const fault = atFault(entry, jsonPath(path, index));
    if (fault !== undefined) return fault;
  }
  return undefined;
}

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function stepEntryFault(value, path) {
  const fault = objectFault(value, path, STEP_PLACE, {
    number: countAt(0),
    round: nullOr(countAt(1)),
    rounds: nullOr(countAt(1)),
    role: filledAt,
    harness: filledAt,
    model: filledAt,
    effort: nullOr(filledAt),
    asked: (asked, askedPath) => valueFault(askedPath, asked, isBoolean, 'true or false'),
  });
  if (fault !== undefined || !isObject(value)) return fault;
  const { round, rounds } = value;
  const paired = round === null ? rounds === null : rounds !== null && Number(round) <= Number(rounds);
  return paired
    ? undefined
    : jsonFault(path, value, 'a round and rounds that are both null, or a round of at most rounds');
}

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function stepsFault(value, path) {
  if (value === undefined) return undefined;
  return listOf(stepEntryFault, 'a list of the steps that started')(value, path);
}

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function resumesFault(value, path) {
  if (value === undefined || value === null) return undefined;
  const isRunName = (/** @type {unknown} */ given) => typeof given === 'string' && isRunDirectory(given);
  return valueFault(path, value, isRunName, 'null or the name of the directory of a run');
}

const WARNING_PLACE = {
  name: 'a warning',
  keys: ['steps', 'commits', 'paths', 'more'],
  holds: 'A warning holds steps, commits, paths and more',
};

/**
 * @param {(item: unknown, path: string) => string | undefined} itemFault
 * @param {string} holds what the list is a list of, for the fault
 * @returns {(value: unknown, path: string) => string | undefined}
 */
const listOf = (itemFault, holds) => (value, path) => {
  if (!Array.isArray(value)) return jsonFault(path, value, holds);
  for (const [index, item] of value.entries()) {
    const fault = itemFault(item, jsonPath(path, index));
    if (fault !== undefined) return fault;
  }
  return undefined;
};

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function warningsFault(value, path) {
  if (value === undefined) return undefined;
  const warningFault = (/** @type {unknown} */ warning, /** @type {string} */ warningPath) =>
    objectFault(warning, warningPath, WARNING_PLACE, {
      steps: listOf(countAt(0), 'a list of step numbers'),
      commits: listOf(filledAt, 'a list of commits'),
      paths: listOf(filledAt, 'a list of paths'),
      more: countAt(0),
    });
  return listOf(warningFault, 'a list of the warnings of the run')(value, path);
}

const GROUP_PLACE = {
  name: 'group',
  keys: ['item', 'round', 'index', 'commit', 'steps'],
  holds: 'group holds item, round, index, commit and steps',
};
const GROUP_STEP_PLACE = {
  name: 'a step of group',
  keys: ['number', 'ran', 'stop', 'until', 'outcome'],
  holds: 'A step of group holds number, ran, stop, until and outcome',
};

/**
 * @param {(value: unknown, path: string) => string | undefined} check
 * @returns {(value: unknown, path: string) => string | undefined}
 */
const nullOr = (check) => (value, path) => (value === null ? undefined : check(value, path));

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function groupFault(value, path) {
  if (value === undefined || value === null) return undefined;
  return objectFault(value, path, GROUP_PLACE, {
    item: countAt(0),
    round: nullOr(roundFault),
    index: nullOr(countAt(0)),
    commit: nullOr(filledAt),
    steps: listOf(
      (step, stepPath) =>
        objectFault(step, stepPath, GROUP_STEP_PLACE, {
          number: countAt(0),
          ran: (ran, ranPath) => valueFault(ranPath, ran, isBoolean, 'true or false'),
          stop: nullOr(filledAt),
          until: nullOr((until, untilPath) => valueFault(untilPath, until, isBoolean, 'true or false')),
          outcome: nullOr(filledAt),
        }),
      'a list of the steps of the group',
    ),
  });
}

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function sessionsFault(value, path) {
  if (!Array.isArray(value)) return jsonFault(path, value, 'a list of sessions');
  for (const [index, session] of value.entries()) {
    const fault = objectFault(session, jsonPath(path, index), SESSION_PLACE, {
      role: filledAt,
      harness: filledAt,
      model: (model, modelPath) => (model === undefined ? undefined : filledAt(model, modelPath)),
      session: filledAt,
    });
    if (fault !== undefined) return fault;
  }
  return undefined;
}

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function endedFault(value, path) {
  if (value === null) return undefined;
  return objectFault(value, path, ENDED_PLACE, {
    status: (status, statusPath) => valueFault(statusPath, status, Number.isInteger, 'a whole number'),
    line: (line, linePath) => valueFault(linePath, line, (given) => typeof given === 'string', 'a string'),
    error: (error, errorPath) =>
      error === undefined
        ? undefined
        : valueFault(errorPath, error, (given) => given === null || typeof given === 'string', 'a string or null'),
    ranOut: (ranOut, ranOutPath) =>
      ranOut === undefined ? undefined : valueFault(ranOutPath, ranOut, isBoolean, 'true or false'),
  });
}

const NAME_FORM = new RegExp(`^${NAME_PATTERN}$`);

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function roundsFault(value, path) {
  if (value === undefined) return undefined;
  if (!isObject(value)) return jsonFault(path, value, 'an object from the name of a repeat to its rounds');
  for (const [name, count] of Object.entries(value)) {
    const countPath = jsonPath(path, name);
    if (!NAME_FORM.test(name)) return jsonFault(countPath, count, `a key of ${NAME_WORDS}, the name of a repeat`);
    const fault = countAt(1)(count, countPath);
    if (fault !== undefined) return fault;
  }
  return undefined;
}

const OVERRIDE_PLACE = {
  name: 'an override',
  keys: ['harness', 'model', 'effort'],
  holds: 'An override holds harness, model and effort',
};

/**
 * @param {unknown} value
 * @param {string} path
 * @returns {string | undefined}
 */
function overridesFault(value, path) {
  if (value === undefined) return undefined;
  if (!isObject(value)) {
    return jsonFault(path, value, 'an object from the name of a step to its harness, model and effort');
  }
  for (const [name, override] of Object.entries(value)) {
    const overridePath = jsonPath(path, name);
    if (!NAME_FORM.test(name)) return jsonFault(overridePath, override, `a key of ${NAME_WORDS}, the name of a step`);
    const fault = objectFault(override, overridePath, OVERRIDE_PLACE, {
      harness: filledAt,
      model: filledAt,
      effort: (effort, effortPath) => (effort === null ? undefined : filledAt(effort, effortPath)),
    });
    if (fault !== undefined) return fault;
  }
  return undefined;
}

/**
 * The first fault of the `state.json` the orchestrator writes, in the order of its keys, or `undefined`. A `branch`
 * that is missing is no fault, since a run from before unit 0081 has none, and neither is a `resumes` or an `asked` of
 * `at` that is missing, since a run from before unit 0089 has neither, nor an `error` of `ended`, since an end from
 * before unit 0110 has none, nor a `running`, a `warnings`, a `group` or a `place` of `at`, since a run from before
 * groups has none, nor a `steps`, since a run from before unit 0142 has none, nor a `rounds` or a `ranOut` of
 * `ended`, since a run from before unit 0149 has neither, nor an `overrides`, since a run from before unit 0198 has
 * none.
 *
 * @param {unknown} state
 * @returns {string | undefined}
 */
function stateFault(state) {
  return objectFault(state, '', STATE_PLACE, {
    unit: filledAt,
    definition: filledAt,
    rounds: roundsFault,
    overrides: overridesFault,
    branch: nullableFilledAt,
    resumes: resumesFault,
    at: atFault,
    running: runningFault,
    steps: stepsFault,
    warnings: warningsFault,
    group: groupFault,
    sessions: sessionsFault,
    ended: endedFault,
  });
}

/**
 * The value of the JSON `text` of the file `file`, judged by `fault`. Throws a `RunFault` naming the file when the
 * text is not JSON or has a fault.
 *
 * @param {string} text
 * @param {string} file
 * @returns {unknown}
 */
function parseState(text, file) {
  /** @type {unknown} */ let state;
  try {
    state = JSON.parse(text);
  } catch (error) {
    throw new RunFault(`${file} is not JSON: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (!isObject(state)) throw new RunFault(`${file} holds ${shownValue(state)}, which is no JSON object`);
  const fault = stateFault(state);
  if (fault !== undefined) throw new RunFault(`${file}: ${fault}`);
  return state;
}

/**
 * The step of `definition` that `at` names, or `undefined` when it names none: an item of the definition, for a repeat
 * a round of its times and an item of its steps, and for a group the place of a step in it. A run from before groups
 * has no `place`, which is read as `null`.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {Rounds} rounds the round limits of the run, which stand in the place of the `times` of the repeats they name
 * @param {{ item: number, round: { at: number, of: number } | null, index: number | null, place?: number | null }} at
 * @returns {import('./agentrite-definition.mjs').Step | undefined}
 */
function stepNamedBy(definition, rounds, { item, round, index, place = null }) {
  const entry = definition.steps[item];
  if (entry === undefined) return undefined;
  if ('repeat' in entry) {
    if (round === null || index === null || round.of !== roundLimit(entry.repeat, rounds)) return undefined;
    return stepOfItem(entry.repeat.steps[index], place);
  }
  return round === null && index === null ? stepOfItem(entry, place) : undefined;
}

/**
 * The step that `place` names in `item`: the item itself for `null`, and for a group the step at `place`.
 *
 * @param {import('./agentrite-definition.mjs').Member | undefined} item
 * @param {number | null} place
 * @returns {import('./agentrite-definition.mjs').Step | undefined}
 */
function stepOfItem(item, place) {
  if (item === undefined) return undefined;
  if ('parallel' in item) return place === null ? undefined : item.parallel.steps[place];
  return place === null ? item : undefined;
}

/**
 * The instant a `heartbeat` holds, or `null` when its text is not an instant and a line break alone.
 *
 * @param {string | undefined} text
 * @returns {string | null}
 */
function heartbeatInstant(text) {
  return text?.match(new RegExp(`^(${INSTANT_PATTERN})\\n$`))?.[1] ?? null;
}

/**
 * The `state.json` of a run, with every key the orchestrator reads of it. `branch` is missing in a run from before
 * unit 0081, `resumes` and `asked` of `at` in a run from before unit 0089, `steps` in one from before unit 0142,
 * `rounds` and `ranOut` of `ended` in one from before unit 0149, and `overrides` in one from before unit 0198.
 *
 * @typedef {{
 *   unit: string,
 *   definition: string,
 *   rounds?: Rounds,
 *   overrides?: import('./agentrite-definition.mjs').Overrides,
 *   branch?: string | null,
 *   resumes?: string | null,
 *   at: {
 *     number: number,
 *     item: number,
 *     round: { at: number, of: number } | null,
 *     index: number | null,
 *     place?: number | null,
 *     asked?: boolean,
 *   } | null,
 *   steps?: StepEntry[],
 *   group?: import('./agentrite-orchestrate.mjs').GroupState | null,
 *   sessions: { role: string, harness: string, model?: string, session: string }[],
 *   ended: { status: number, line: string, error?: string | null, ranOut?: boolean } | null,
 * }} RunState
 */

/**
 * The definition of a run, as `parseDefinition` reads it, whose error is thrown as a `RunFault`.
 *
 * @param {string} text
 * @param {Parameters<typeof parseDefinition>[1]} options
 * @returns {import('./agentrite-definition.mjs').Definition}
 */
function parseRunDefinition(text, options) {
  try {
    return parseDefinition(text, options);
  } catch (error) {
    throw new RunFault(error instanceof Error ? error.message : String(error), { cause: error });
  }
}

/**
 * Throws a `RunFault` for an override of a harness that `harnesses` does not name, when they are given.
 *
 * @param {import('./agentrite-definition.mjs').Overrides} overrides
 * @param {string} stateFile
 * @param {string[] | undefined} harnesses
 */
function checkOverrideHarnesses(overrides, stateFile, harnesses) {
  if (harnesses === undefined) return;
  for (const [name, { harness }] of Object.entries(overrides)) {
    if (harnesses.includes(harness)) continue;
    const path = jsonPath(jsonPath('overrides', name), 'harness');
    const must = `a harness that harnesses in ${SETTINGS_FILE} names: ${inWords(harnesses)}`;
    throw new RunFault(`${stateFile}: ${jsonFault(path, harness, must)}`);
  }
}

/**
 * Throws a `RunFault` for an override of a step the definition does not name.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {import('./agentrite-definition.mjs').Overrides} overrides
 * @param {{ state: string, definition: string }} files
 */
function checkOverrideNames(definition, overrides, files) {
  const names = stepNamesOf(definition);
  const unknown = Object.keys(overrides).find((name) => !names.includes(name));
  if (unknown === undefined) return;
  throw new RunFault(`${files.state}: overrides names the step ${unknown}, which ${files.definition} does not have`);
}

/**
 * What the directory `name` of the unit directory `unit` holds, from the text of its `state.json` and of its
 * `definition.json`: the state, the definition with the run's overrides applied, the overrides, and the step of the
 * definition that `at` names, or `null` for a run before its first step. Throws a `RunFault`, naming the file by its
 * path from the project root, when a file is not of the form the orchestrator writes, or `at` or `overrides` names a
 * step the definition does not have.
 *
 * @param {RunIdentity} identity
 * @param {string} name
 * @param {{ state: string, definition: string }} texts
 * @param {import('./agentrite-definition.mjs').Names} [names] the project's roles and harnesses, which a step of
 *   the definition must then name, as a step of a definition a run reads must
 * @returns {{
 *   state: RunState,
 *   definition: import('./agentrite-definition.mjs').Definition,
 *   rounds: Rounds,
 *   overrides: import('./agentrite-definition.mjs').Overrides,
 *   step: import('./agentrite-definition.mjs').Step | null,
 * }}
 */
export function parseRun(identity, name, texts, names = {}) {
  const directory = runDirectory(identity, name);
  const [stateFile, definitionFile] = [`${directory}/state.json`, `${directory}/definition.json`];
  const state = /** @type {RunState} */ (parseState(texts.state, stateFile));
  const overrides = state.overrides ?? {};
  // Before the definition is judged against the project, whose fault would name neither `state.json` nor the step.
  checkOverrideHarnesses(overrides, stateFile, names.harnesses);
  const read = parseRunDefinition(texts.definition, { path: definitionFile, kept: true, ...names });
  checkOverrideNames(read, overrides, { state: stateFile, definition: definitionFile });
  const definition = overriddenDefinition(read, overrides);
  const rounds = state.rounds ?? {};
  const step = state.at === null ? null : (stepNamedBy(definition, rounds, state.at) ?? null);
  if (state.at !== null && step === null) {
    throw new RunFault(`${stateFile}: at names a step that ${definitionFile} does not have`);
  }
  return { state, definition, rounds, overrides, step };
}

/**
 * Whether the step `at` names, of the role `role`, is an ask again, in a run of `definition` whose directory holds the
 * files `names`. A run from unit 0089 on says so in `asked`. A run from before it says nothing, and may still have
 * stopped at an ask again, since unit 0088 writes them: the step before an ask again is the only step that a run goes
 * on after without an outcome file, so the step at `at` is an ask again when the step numbered one lower is of its
 * role, ran in the run and has no outcome file.
 *
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {Rounds} rounds the round limits of the run
 * @param {{ number: number, asked?: boolean }} at
 * @param {string} role
 * @param {string[]} names
 * @returns {boolean}
 */
export function isAskAgain(definition, rounds, { number, asked }, role, names) {
  if (asked !== undefined) return asked;
  if (number === 0) return false;
  const fileOf = (/** @type {string} */ kind) => stepFileName(definition, rounds, number - 1, role, kind);
  return names.includes(fileOf('followed.jsonl')) && !names.includes(fileOf('outcome.json'));
}

/**
 * The run that the directory `name` of the unit and variant holds, from the text of its `state.json`, of its
 * `definition.json` and of its `heartbeat`, which is `undefined` when it is missing. Throws a `RunFault`, naming the
 * file by its path from the directory `runs` runs in, when a file is not of the form the orchestrator writes.
 *
 * @param {RunIdentity} identity
 * @param {string} name
 * @param {{ state: string, definition: string, heartbeat: string | undefined }} texts
 * @returns {Run}
 */
export function runFrom(identity, name, texts) {
  const { state, definition, rounds, step: found } = parseRun(identity, name, texts);
  const { at } = state;
  const planned =
    at === null || found === null ? null : { number: at.number, round: at.round ?? undefined, step: found };
  const step = planned === null ? null : stepKeys(planned);

  return {
    ...namedBy(identity, name),
    branch: state.branch ?? null,
    heartbeat: heartbeatInstant(texts.heartbeat),
    step,
    followedName: step === null ? null : stepFileName(definition, rounds, step.number, step.role, 'followed.jsonl'),
    head: planned === null ? null : stepHead(planned),
    ended:
      state.ended === null
        ? null
        : { status: state.ended.status, line: state.ended.line, error: state.ended.error ?? null },
    resumes: state.resumes ? runDirectory(identity, state.resumes) : null,
    steps: state.steps?.map((entry) => ({ ...entry, names: stepNames(definition, rounds, entry) })) ?? null,
  };
}

/**
 * @param {import('./agentrite-definition.mjs').Definition} definition
 * @param {Rounds} rounds
 * @param {StepEntry} entry
 * @returns {StepNames}
 */
function stepNames(definition, rounds, { number, role }) {
  const nameOf = (/** @type {string} */ kind) => stepFileName(definition, rounds, number, role, kind);
  return {
    followed: nameOf('followed.jsonl'),
    outcome: nameOf('outcome.json'),
    response: nameOf('response.md'),
    error: nameOf('error.txt'),
  };
}

/**
 * The outcome that the text of the outcome file at `path` holds.
 *
 * @param {string} path
 * @param {string} text
 * @returns {import('./agentrite-outcome.mjs').Outcome}
 */
function outcomeOfFile(path, text) {
  const reading = readOutcomeText(text);
  if (reading.kind === 'malformed') throw new RunFault(`${path}: ${reading.fault}`);
  return reading.outcome;
}

/**
 * The steps of the run at `directory` as the JSON document gives them, from what its directory holds of their files.
 * Throws a `RunFault` for an outcome file that holds no outcome of the form.
 *
 * @param {string} directory
 * @param {NonNullable<Run['steps']>} steps
 * @param {Map<string, string>} found the text of each file that is there, by its name, empty for a file other than
 *   an outcome file, whose text is not read
 * @returns {ListedStep[]}
 */
export function listedSteps(directory, steps, found) {
  const pathOf = (/** @type {string} */ name) => (found.has(name) ? `${directory}/${name}` : null);
  return steps.map(({ names, ...entry }) => {
    const text = found.get(names.outcome);
    // In the order of the keys of a step, whatever order `state.json` holds them in.
    const keys = /** @type {StepEntry} */ (
      Object.fromEntries(STEP_PLACE.keys.map((key) => [key, entry[/** @type {keyof StepEntry} */ (key)]]))
    );
    return {
      ...keys,
      followed: pathOf(names.followed),
      outcome: text === undefined ? null : outcomeOfFile(`${directory}/${names.outcome}`, text),
      response: pathOf(names.response),
      error: pathOf(names.error),
    };
  });
}

/**
 * The run of the directory `name` of the unit and variant whose files have the fault `message`.
 *
 * @param {RunIdentity} identity
 * @param {string} name
 * @param {string} message
 * @returns {Faulty}
 */
export function faultyRun(identity, name, message) {
  return {
    ...namedBy(identity, name),
    state: 'faulty',
    fault: oneLine(message),
    branch: null,
    heartbeat: null,
    step: null,
    followed: null,
    ended: null,
    resumes: null,
    steps: null,
  };
}

/**
 * The directory of the run `name` of the unit and variant, from the project root.
 *
 * @param {RunIdentity} identity
 * @param {string} name
 * @returns {string}
 */
function runDirectory({ unit, variant }, name) {
  return `.orchestrator/${ownDirectoryName(unit, variant)}/${name}`;
}

/**
 * What the unit, the variant and the name of a run's directory give of the run.
 *
 * @param {RunIdentity} identity
 * @param {string} name
 * @returns {Pick<Run, 'number' | 'unit' | 'variant' | 'run' | 'directory'>}
 */
function namedBy(identity, name) {
  const { unit, variant } = identity;
  return { number: unit.slice(0, 4), unit, variant, run: name, directory: runDirectory(identity, name) };
}

/**
 * The state of a run at the instant `now`, in milliseconds since the epoch, by the rule of unit 0079: `ended` when
 * it holds an end, `running` when its heartbeat is at most a minute old, and `stale` otherwise.
 *
 * @param {Pick<Run, 'ended' | 'heartbeat'>} run
 * @param {number} now
 * @returns {'running' | 'stale' | 'ended'}
 */
export function runStateOf({ ended, heartbeat }, now) {
  if (ended !== null) return 'ended';
  // A heartbeat of the form that no instant reads gives NaN, for which the comparison is false.
  return heartbeat !== null && now - Date.parse(heartbeat) <= STALE_MILLISECONDS ? 'running' : 'stale';
}

/**
 * @param {string} first
 * @param {string} second
 * @returns {number}
 */
function compared(first, second) {
  return first.localeCompare(second);
}

/**
 * The runs to show: the latest first, runs of one instant in the order of their unit directories, and those of one
 * unit with that of the unit's branch first and then by their variants, cut to `limit` unless it is 0. `total` is how
 * many there are before the cut.
 *
 * @template {Pick<Run, 'run' | 'unit' | 'variant'>} Kind
 * @param {Kind[]} runs
 * @param {number} limit
 * @returns {{ runs: Kind[], total: number }}
 */
export function selectRuns(runs, limit) {
  const ordered = [...runs].sort(
    (earlier, later) =>
      compared(later.run, earlier.run) ||
      compared(earlier.unit, later.unit) ||
      compared(earlier.variant ?? '', later.variant ?? ''),
  );
  return { runs: limit === 0 ? ordered : ordered.slice(0, limit), total: ordered.length };
}

/**
 * What the state of a run gives on its line.
 *
 * @param {Pick<Sound, 'state' | 'head' | 'heartbeat' | 'ended'> | Faulty} listed
 * @returns {string}
 */
export function detailOf(listed) {
  if (listed.state === 'faulty') return listed.fault;
  const { state, head, heartbeat, ended } = listed;
  if (state === 'ended') {
    const { line, error } = /** @type {{ line: string, error: string | null }} */ (ended);
    return error === null ? line : `${line} The harness reported: ${error}`;
  }
  const at = head ?? 'before its first step';
  if (state === 'running') return at;
  const since = heartbeat === null ? 'no sign of life' : `no sign of life since ${heartbeat}`;
  return `${since}, ${head === null ? at : `at ${at}`}`;
}

const RESUME_TAKES = 'A resume takes a run that ended with the status 3, which a run does when it stops for the human';
const STALE_TAKES =
  '--resume --stale takes a stale run, and a run is stale once it has had no sign of life for 60 seconds';
const ENDED_TAKES = '--resume --stale takes a stale run, and this one has ended';

/**
 * Why a resume does not take the latest run by the state it is in, or `undefined` for a run it takes: without
 * `--stale` one that ended with the status 3, and with it a stale one that was at a step.
 *
 * @param {Pick<Run, 'directory' | 'unit' | 'variant' | 'head' | 'heartbeat' | 'ended'> &
 *   { state: 'running' | 'stale' | 'ended' }} listed
 * @param {boolean} stale whether `--stale` was given
 * @returns {string | undefined}
 */
export function resumeRefusal(listed, stale) {
  const { state, head, ended, directory } = listed;
  const taken = stale ? state === 'stale' && head !== null : state === 'ended' && ended?.status === 3;
  if (taken) return undefined;
  const refused = `the latest run, ${directory}/, is ${state}: ${detailOf(listed)}`;
  return [refused, ...resumeAdvice(listed, stale)].join('\n');
}

/**
 * The lines of a refusal of `resumeRefusal` that say what a resume takes and what to do.
 *
 * @param {Parameters<typeof resumeRefusal>[0]} listed
 * @param {boolean} stale
 * @returns {string[]}
 */
function resumeAdvice({ state, head, ended, unit, variant }, stale) {
  if (state === 'stale' && head === null) {
    const which = variant === null ? 'without a variant' : `on the variant ${variant}`;
    return [
      'It was at no step yet, so there is nothing of it to resume. Once its directory is removed, the run before it, ' +
        `when there is one, is the latest of the unit ${unit} ${which}`,
    ];
  }
  const command = `npx agentrite orchestrate ${unit} --resume`;
  if (!stale) {
    const hint =
      `${command} --stale resumes it, once you have made sure that neither the command of that run nor the harness ` +
      'of a step of it still runs';
    return state === 'stale' ? [RESUME_TAKES, hint] : [RESUME_TAKES];
  }
  if (state === 'running') return [STALE_TAKES];
  return ended?.status === 3 ? [ENDED_TAKES, `${command}, without --stale, resumes it`] : [ENDED_TAKES];
}

/**
 * The numbers of the steps of the group a stale run was at, in the order of the group. Such a run holds no `group`,
 * and the steps of a group have consecutive numbers in every run and resume, so the number of the first gives all.
 *
 * @param {Pick<RunState, 'at' | 'steps'>} state of a run whose `at` is at a step of a group
 * @param {import('./agentrite-definition.mjs').Step[]} steps the steps of that group
 * @param {string[]} names the names of the files in the run's directory
 * @returns {number[]}
 */
export function staleGroupNumbers(state, steps, names) {
  const at = /** @type {{ number: number, item: number, place: number, asked?: boolean }} */ (state.at);
  const first = at.asked === true ? firstNumberAtAskAgain(at, state.steps, steps, names) : at.number - at.place;
  return steps.map((step, place) => first + place);
}

/**
 * The number of the first step of the group, for a run that was at an ask again, whose number follows the group and
 * the asks again before it. The step asked is the last of `entries` before it that is no ask again and is of the
 * role, harness and model of its place, which no other step of the group has. A run of 9.0.0 holds no steps, and its
 * number is read from the names of its files.
 *
 * @param {{ number: number, item: number, place: number }} at
 * @param {import('./agentrite-orchestrate.mjs').StepEntry[] | undefined} entries
 * @param {import('./agentrite-definition.mjs').Step[]} steps
 * @param {string[]} names
 * @returns {number}
 */
function firstNumberAtAskAgain(at, entries, steps, names) {
  if (entries === undefined) return firstNumberByNames(at, steps, names);
  const { number, place } = at;
  const { role, harness, model } = steps[place];
  const asked = entries.findLast(
    (entry) =>
      !entry.asked &&
      entry.number < number &&
      entry.role === role &&
      entry.harness === harness &&
      entry.model === model,
  );
  return /** @type {import('./agentrite-orchestrate.mjs').StepEntry} */ (asked).number - place;
}

/**
 * The first number of the group by the count of places asked again before the one asked: the greatest count for which
 * the numbers of the group hold no file of another role than that of their place, the step asked has a followed file
 * and no outcome file, and at least that many of the places before it do. Each item of the definition before the group
 * took a number, so the first is at least `item`. A step that failed has no outcome file and was not asked, so there
 * may be more such places than asks. The files of a group with a failed step can then fit two counts, and no file says
 * which holds.
 *
 * @param {{ number: number, item: number, place: number }} at
 * @param {import('./agentrite-definition.mjs').Step[]} steps
 * @param {string[]} names
 * @returns {number}
 */
function firstNumberByNames({ number, item, place }, steps, names) {
  const rolesOf = (/** @type {string} */ kind) => {
    const form = new RegExp(`^(\\d+)-(.*)\\.${kind}$`);
    const found = names.map((name) => form.exec(name)).filter((match) => match !== null);
    return new Map(found.map(([, digits, role]) => [Number(digits), role]));
  };
  const [followed, outcomes] = [rolesOf('followed\\.jsonl'), rolesOf('outcome\\.json')];
  const firstAfter = (/** @type {number} */ asks) => number - steps.length - asks;
  const fits = (/** @type {number} */ asks) => {
    const first = firstAfter(asks);
    const ofItsRole = steps.every(({ role }, index) => (followed.get(first + index) ?? role) === role);
    const isUnanswered = (/** @type {number} */ index) => followed.has(first + index) && !outcomes.has(first + index);
    const unanswered = steps.slice(0, place).filter((_, index) => isUnanswered(index));
    return first >= item && ofItsRole && isUnanswered(place) && unanswered.length >= asks;
  };
  const most = Array.from({ length: place + 1 }, (_, index) => place - index).find(fits);
  return firstAfter(most ?? 0);
}

/**
 * The unit of a run as its line names it: its four digits, and for a run on a variant `--` and the variant.
 *
 * @param {Pick<Run, 'number' | 'variant'>} run
 * @returns {string}
 */
function unitCell({ number, variant }) {
  return variant === null ? number : `${number}--${variant}`;
}

/**
 * What `agentrite runs` prints: a line a run, and a closing line when the limit left runs out. With no run, the line
 * that says so, naming `number` when one was given.
 *
 * @param {{ runs: Listed[], total: number }} selection
 * @param {string | undefined} number
 * @returns {string}
 */
export function runsListing({ runs, total }, number) {
  if (runs.length === 0) return `${number === undefined ? 'no runs' : `no runs of ${number}`}\n`;
  const widest = (/** @type {(listed: Listed) => string} */ cell) =>
    Math.max(...runs.map((listed) => cell(listed).length));
  const [unitWidth, stateWidth] = [widest(unitCell), widest((listed) => listed.state)];
  const lines = runs.map((listed) =>
    [
      listed.run.padEnd(20),
      unitCell(listed).padEnd(unitWidth),
      listed.state.padEnd(stateWidth),
      detailOf(listed),
    ]
      .join('  ')
      .trimEnd(),
  );
  if (runs.length < total) lines.push(`showing ${runs.length} of ${total} runs, --limit 0 shows them all`);
  return `${lines.join('\n')}\n`;
}

/**
 * What `agentrite runs --json` prints, for a script.
 *
 * @param {{ runs: Listed[], total: number }} selection
 * @returns {string}
 */
export function runsJson({ runs, total }) {
  const listed = runs.map((run) => ({
    number: run.number,
    unit: run.unit,
    variant: run.variant,
    branch: run.branch,
    run: run.run,
    directory: run.directory,
    state: run.state,
    heartbeat: run.heartbeat,
    step: run.step,
    followed: run.followed,
    ended: run.ended,
    resumes: run.resumes,
    steps: run.steps,
    fault: run.fault,
  }));
  return `${JSON.stringify({ runs: listed, total }, null, 2)}\n`;
}
