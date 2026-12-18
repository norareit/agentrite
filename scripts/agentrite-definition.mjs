import { SETTINGS_FILE } from './agentrite-settings.mjs';
import { isObject, jsonFault, jsonKeyFault, jsonPath, shownValue } from './agentrite-json.mjs';

/**
 * @typedef {{
 *   name?: string,
 *   role: string,
 *   harness: string,
 *   model: string,
 *   effort?: string,
 *   prompt?: string,
 *   stopWhen?: 'blocking-findings',
 *   timeoutMinutes?: number,
 * }} Step
 * @typedef {{ parallel: { steps: Step[] } }} Group Steps that run at the same time
 * @typedef {Step | Group} Member What a repeat holds
 * @typedef {{
 *   name?: string,
 *   times: number,
 *   until?: 'no-blocking-findings' | 'no-findings',
 *   steps: Member[],
 * }} Repeat `name` is missing only in a definition a run kept from before repeats had names
 * @typedef {Member | { repeat: Repeat }} Item
 * @typedef {{ steps: Item[] }} Definition
 * @typedef {{ harness: string, model: string, effort: string | null }} Override What `--role` gives a step, `effort`
 * `null` when it gives none
 * @typedef {Record<string, Override>} Overrides The overrides of a run, by the name of a step
 * @typedef {{
 *   roles?: string[],
 *   harnesses?: string[],
 *   roleOf?: (role: string) => { path: string, parallelizable: boolean },
 * }} Names What `agentrite.json` names, which a step must name. A definition read without them, as one a run kept,
 * takes any role and harness that is a string that is not empty. `roleOf` gives the file of a role and whether its
 * front matter says that it is parallelizable, and is called only for the steps of a group, which must be
 */

/** The source of the form a variant and the name of a repeat take. */
export const NAME_PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*';

/** The words that describe the form of `NAME_PATTERN`. */
export const NAME_WORDS =
  'one or more words of the lowercase letters a to z and the digits 0 to 9, joined by single hyphens';

const NAME_FORM = new RegExp(`^${NAME_PATTERN}$`);

const OBJECT_MUST = 'It must hold a JSON object with one key, steps';

/** The role of a step that merges the reviews of the reviewer steps directly before it. */
export const REVIEW_MERGER = 'review-merger';

/** The role of a step whose review the review-merger merges. */
const REVIEWER = 'reviewer';

const MERGER_MUST =
  `a role other than ${REVIEW_MERGER} here, since a step of the ${REVIEW_MERGER} directly follows a ${REVIEWER} step ` +
  'in the same list of steps';
const GROUP_MERGER_MUST =
  `a ${REVIEW_MERGER} step directly after it, since two or more of its steps are of the ${REVIEWER} role, and the ` +
  `reviews of its ${REVIEWER} steps need a ${REVIEW_MERGER} to merge them`;
const MERGED_STOP_MUST =
  `nothing here, since the ${REVIEW_MERGER} merges the review of this ${REVIEWER} step, and a ${REVIEWER} step ` +
  'whose review is merged holds no stopWhen';

/** The values `until` of a repeat takes. */
const UNTIL_VALUES = ['no-blocking-findings', 'no-findings'];

/**
 * The keys each kind of object takes, in the order they are judged in, and the sentence that says so.
 *
 * @type {Record<
 *   'definition' | 'step' | 'item' | 'group' | 'parallel' | 'repeat',
 *   { name: string, keys: string[], holds: string }
 * >}
 */
const PLACES = {
  definition: { name: 'a definition', keys: ['steps'], holds: 'A definition holds one key, steps' },
  step: {
    name: 'a step',
    keys: ['name', 'role', 'harness', 'model', 'effort', 'prompt', 'stopWhen', 'timeoutMinutes'],
    holds: 'A step holds role, harness and model, and may hold name, effort, prompt, stopWhen and timeoutMinutes',
  },
  item: { name: 'a repeat', keys: ['repeat'], holds: 'A repeat holds one key, repeat' },
  group: { name: 'a group', keys: ['parallel'], holds: 'A group holds one key, parallel' },
  parallel: {
    name: 'the object of parallel',
    keys: ['steps'],
    holds: 'The object of parallel holds one key, steps',
  },
  repeat: {
    name: 'the object of repeat',
    keys: ['name', 'times', 'steps', 'until'],
    holds: 'The object of repeat holds name, times and steps, and may hold until',
  },
};

/**
 * @param {unknown} value
 * @returns {value is string}
 */
function isFilledString(value) {
  return typeof value === 'string' && value !== '';
}

/**
 * True for a string that `names` holds.
 *
 * @param {unknown} value
 * @param {string[]} names
 * @returns {boolean}
 */
function isNamed(value, names) {
  return typeof value === 'string' && names.includes(value);
}

/**
 * @param {string[]} names
 * @returns {string} the names as a sentence lists them
 */
export function inWords(names) {
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/**
 * @param {Item | undefined} item
 * @returns {item is Step}
 */
function isStepOf(item) {
  return item !== undefined && 'role' in item;
}

/**
 * @param {Item | undefined} item
 * @returns {item is Group}
 */
function isGroupOf(item) {
  return item !== undefined && 'parallel' in item;
}

/**
 * The reviewer steps an item stands for in a round of reviews: itself when it is a reviewer step, its reviewer steps
 * when it is a group, and none for any other item, which breaks a run of reviewers.
 *
 * @param {Item | undefined} item
 * @returns {Step[]}
 */
function reviewerStepsOf(item) {
  if (isStepOf(item)) return item.role === REVIEWER ? [item] : [];
  return isGroupOf(item) ? item.parallel.steps.filter((step) => step.role === REVIEWER) : [];
}

/**
 * The reviewer steps of each unbroken run of them directly before a step of the review-merger in a list of items,
 * those of a group among them. A group counts as its reviewer steps and a run goes on past it, so that the reviewer
 * steps before a group are merged with those in it. A repeat among the items breaks a run, as a step of another role
 * does, and so does a group with no reviewer step.
 *
 * @param {Item[]} items
 * @returns {Step[]} the steps, in the order of the list
 */
export function mergedReviewerSteps(items) {
  const merged = new Set();
  for (const [place, item] of items.entries()) {
    if (!isStepOf(item) || item.role !== REVIEW_MERGER) continue;
    for (let before = place - 1; reviewerStepsOf(items[before]).length > 0; before -= 1) {
      for (const step of reviewerStepsOf(items[before])) merged.add(step);
    }
  }
  return items.flatMap((item) => (isGroupOf(item) ? item.parallel.steps : [item])).filter((step) => merged.has(step));
}

/**
 * Throws, naming where, for the first step of the list `items` at `path` that is of the review-merger with no
 * reviewer step directly before it, or is a reviewer step whose review is merged and holds `stopWhen`, and for the
 * first group of two or more reviewer steps that no step of the review-merger directly follows.
 *
 * @param {Item[]} items
 * @param {string} path
 */
function checkMerging(items, path) {
  const merged = new Set(mergedReviewerSteps(items));
  for (const [place, item] of items.entries()) {
    const itemPath = jsonPath(path, place);
    if (isGroupOf(item)) {
      checkGroupMerging(item, items[place + 1], itemPath, merged);
      continue;
    }
    if (!isStepOf(item)) continue;
    if (merged.has(item) && item.stopWhen !== undefined) {
      throw new Error(jsonFault(jsonPath(itemPath, 'stopWhen'), item.stopWhen, MERGED_STOP_MUST));
    }
    if (item.role === REVIEW_MERGER && reviewerStepsOf(items[place - 1]).length === 0) {
      throw new Error(jsonFault(jsonPath(itemPath, 'role'), item.role, MERGER_MUST));
    }
  }
}

/**
 * Throws, naming where, for a group with two or more reviewer steps that the step `after` is not of the
 * review-merger, and for a reviewer step of the group that is merged and holds `stopWhen`.
 *
 * @param {Group} group
 * @param {Item | undefined} after the item directly after the group
 * @param {string} groupPath the path of the group
 * @param {Set<Step>} merged the steps whose review is merged
 */
function checkGroupMerging(group, after, groupPath, merged) {
  const reviewers = group.parallel.steps.filter((step) => step.role === REVIEWER);
  const hasMerger = isStepOf(after) && after.role === REVIEW_MERGER;
  if (reviewers.length >= 2 && !hasMerger) throw new Error(jsonFault(groupPath, group, GROUP_MERGER_MUST));
  const stepsPath = jsonPath(jsonPath(groupPath, 'parallel'), 'steps');
  for (const [index, step] of group.parallel.steps.entries()) {
    if (merged.has(step) && step.stopWhen !== undefined) {
      const stopPath = jsonPath(jsonPath(stepsPath, index), 'stopWhen');
      throw new Error(jsonFault(stopPath, step.stopWhen, MERGED_STOP_MUST));
    }
  }
}

/**
 * Throws, naming where, for the first key of `object` that its kind of place does not take, in the order of the text.
 *
 * @param {Record<string, unknown>} object
 * @param {string} path
 * @param {(typeof PLACES)[keyof typeof PLACES]} place
 */
function checkKeys(object, path, place) {
  const fault = jsonKeyFault(object, path, place);
  if (fault !== undefined) throw new Error(fault);
}

/**
 * The value at `key` of `object`, or a throw of its fault when `holds` is false for it.
 *
 * @param {Record<string, unknown>} object
 * @param {string} path
 * @param {string} key
 * @param {(value: unknown) => boolean} holds
 * @param {string} must
 * @returns {unknown}
 */
function valueAt(object, path, key, holds, must) {
  const value = Object.hasOwn(object, key) ? object[key] : undefined;
  if (!holds(value)) throw new Error(jsonFault(jsonPath(path, key), value, must));
  return value;
}

/**
 * The name `object` holds at its key `name`, or a throw of its fault.
 *
 * @param {Record<string, unknown>} object
 * @param {string} path
 * @returns {string}
 */
function nameAt(object, path) {
  const isName = (/** @type {unknown} */ name) => typeof name === 'string' && NAME_FORM.test(name);
  return /** @type {string} */ (valueAt(object, path, 'name', isName, `a name of ${NAME_WORDS}`));
}

/**
 * The step `value` at `path` holds, with only the keys it was given.
 *
 * @param {Record<string, unknown>} value
 * @param {string} path
 * @param {Names} names
 * @returns {Step}
 */
function parseStep(value, path, { roles, harnesses }) {
  checkKeys(value, path, PLACES.step);
  const name = Object.hasOwn(value, 'name') ? nameAt(value, path) : undefined;
  const named = (/** @type {string[] | undefined} */ names, /** @type {string} */ key, /** @type {string} */ list) =>
    names === undefined
      ? { holds: isFilledString, must: 'a string that is not empty' }
      : {
          holds: (/** @type {unknown} */ given) => isNamed(given, names),
          must: `a ${key} that ${list} in ${SETTINGS_FILE} names: ${inWords(names)}`,
        };
  const [roleCheck, harnessCheck] = [named(roles, 'role', 'roles'), named(harnesses, 'harness', 'harnesses')];
  const modelMust = "the harness's own id of a model, as a string that is not empty";
  /** @type {Step} */ const step = {
    ...(name === undefined ? {} : { name }),
    role: /** @type {string} */ (valueAt(value, path, 'role', roleCheck.holds, roleCheck.must)),
    harness: /** @type {string} */ (valueAt(value, path, 'harness', harnessCheck.holds, harnessCheck.must)),
    model: /** @type {string} */ (valueAt(value, path, 'model', isFilledString, modelMust)),
  };
  if (Object.hasOwn(value, 'effort')) {
    const effortMust = 'a string that is not empty';
    step.effort = /** @type {string} */ (valueAt(value, path, 'effort', isFilledString, effortMust));
  }
  if (Object.hasOwn(value, 'prompt')) {
    step.prompt = /** @type {string} */ (valueAt(value, path, 'prompt', isFilledString, 'a string that is not empty'));
  }
  if (Object.hasOwn(value, 'stopWhen')) {
    valueAt(value, path, 'stopWhen', (stop) => stop === 'blocking-findings', '"blocking-findings"');
    step.stopWhen = 'blocking-findings';
  }
  if (Object.hasOwn(value, 'timeoutMinutes')) {
    // At most a day, far below the longest delay a timer of Node.js takes, past which it fires at once.
    const isLimit = (/** @type {unknown} */ minutes) => typeof minutes === 'number' && minutes > 0 && minutes <= 1440;
    const must = 'a number greater than 0 and at most 1440';
    step.timeoutMinutes = /** @type {number} */ (valueAt(value, path, 'timeoutMinutes', isLimit, must));
  }
  return step;
}

/**
 * Throws, naming where, when the step at `path` has a role whose file does not say that it is parallelizable. A
 * definition read without `roleOf` is not judged.
 *
 * @param {Step} step
 * @param {string} path
 * @param {Names} names
 */
function checkParallelizable(step, path, { roleOf }) {
  if (roleOf === undefined) return;
  const { path: file, parallelizable } = roleOf(step.role);
  if (parallelizable) return;
  const must =
    `a role that runs beside other steps, since this step is in a group. The front matter of ${file}, the file of ` +
    `the role ${step.role}, holds no parallelizable: true`;
  throw new Error(jsonFault(jsonPath(path, 'role'), step.role, must));
}

/** The fault of two steps that would share one session, with the names those of them that have one hold. */
export class SharedSessionFault extends Error {
  /**
   * @param {string} message
   * @param {Step[]} steps the two that would share the session
   */
  constructor(message, steps) {
    super(message);
    this.names = steps.flatMap(({ name }) => (name === undefined ? [] : [name]));
  }
}

/**
 * Throws, naming where, for the first step of a group that has the role, harness and model of an earlier step of it,
 * since the two would share one session.
 *
 * @param {Step[]} steps
 * @param {string} stepsPath
 */
function checkDistinct(steps, stepsPath) {
  for (const [index, step] of steps.entries()) {
    const earlier = steps.findIndex(
      (other) => other.role === step.role && other.harness === step.harness && other.model === step.model,
    );
    if (earlier === index) continue;
    const must =
      `a step that differs in role, harness or model from the step at ${jsonPath(stepsPath, earlier)}, since the two ` +
      'would share one session';
    throw new SharedSessionFault(jsonFault(jsonPath(stepsPath, index), step, must), [steps[earlier], step]);
  }
}

/**
 * The steps of the list `members` at `path`, those of a group among them, each with its path, in the order of the
 * text.
 *
 * @param {Item[]} members
 * @param {string} path
 * @param {number} [first] the place in its list of the first of `members`
 * @returns {Generator<[Step, string]>}
 */
function* placedSteps(members, path, first = 0) {
  for (const [place, member] of members.entries()) {
    const memberPath = jsonPath(path, first + place);
    if (isStepOf(member)) yield [member, memberPath];
    if (!isGroupOf(member)) continue;
    const stepsPath = jsonPath(jsonPath(memberPath, 'parallel'), 'steps');
    for (const [index, step] of member.parallel.steps.entries()) yield [step, jsonPath(stepsPath, index)];
  }
}

/**
 * The names the steps of the list `members` at `path` hold, each with the path of its key, in the order of the text.
 *
 * @param {Item[]} members
 * @param {string} path
 * @param {number} [first] the place in its list of the first of `members`
 * @returns {Generator<[string, string]>}
 */
function* namedSteps(members, path, first) {
  for (const [step, stepPath] of placedSteps(members, path, first)) {
    if (step.name !== undefined) yield [step.name, jsonPath(stepPath, 'name')];
  }
}

/**
 * Every name the items hold, of their steps and of their repeats, each with the path of its key, in the order of the
 * text.
 *
 * @param {Item[]} items
 * @returns {Generator<[string, string]>}
 */
function* namedPlaces(items) {
  for (const [place, item] of items.entries()) {
    if (!('repeat' in item)) {
      yield* namedSteps([item], 'steps', place);
      continue;
    }
    const repeatPath = jsonPath(jsonPath('steps', place), 'repeat');
    if (item.repeat.name !== undefined) yield [item.repeat.name, jsonPath(repeatPath, 'name')];
    yield* namedSteps(item.repeat.steps, jsonPath(repeatPath, 'steps'));
  }
}

/**
 * The steps of a definition, those of its repeats and groups among them, in the order of the text.
 *
 * @param {Definition} definition
 * @returns {Step[]}
 */
export function stepsOf({ steps }) {
  const members = steps.flatMap((item) => ('repeat' in item ? item.repeat.steps : [item]));
  return [...placedSteps(members, 'steps')].map(([step]) => step);
}

/**
 * The names of the steps of a definition, in the order of the text.
 *
 * @param {Definition} definition
 * @returns {string[]}
 */
export function stepNamesOf(definition) {
  return stepsOf(definition).flatMap(({ name }) => (name === undefined ? [] : [name]));
}

/**
 * The step as `overrides` gives it, or itself when they hold no override of its name.
 *
 * @param {Step} step
 * @param {Overrides} overrides
 * @returns {Step}
 */
function overriddenStep(step, overrides) {
  if (step.name === undefined || !Object.hasOwn(overrides, step.name)) return step;
  const { harness, model, effort } = overrides[step.name];
  const { effort: replaced, ...kept } = step;
  return { ...kept, harness, model, ...(effort === null ? {} : { effort }) };
}

/**
 * @param {Member} member
 * @param {Overrides} overrides
 * @returns {Member}
 */
function overriddenMember(member, overrides) {
  if (!isGroupOf(member)) return overriddenStep(/** @type {Step} */ (member), overrides);
  return { parallel: { steps: member.parallel.steps.map((step) => overriddenStep(step, overrides)) } };
}

/**
 * A copy of the definition in which each step `overrides` names runs on the harness and model they give, at their
 * effort or at none. Every other key, and every other step, is as the definition gives it.
 *
 * @param {Definition} definition
 * @param {Overrides} overrides
 * @returns {Definition}
 */
export function overriddenDefinition({ steps }, overrides) {
  return {
    steps: steps.map((item) =>
      'repeat' in item
        ? { repeat: { ...item.repeat, steps: item.repeat.steps.map((member) => overriddenMember(member, overrides)) } }
        : overriddenMember(item, overrides),
    ),
  };
}

/**
 * Throws, naming where, for the first name of the items that an earlier step or repeat holds.
 *
 * @param {Item[]} items
 */
function checkDistinctNames(items) {
  /** @type {Map<string, string>} */ const paths = new Map();
  for (const [name, path] of namedPlaces(items)) {
    const earlier = paths.get(name);
    if (earlier !== undefined) {
      const must = `a name that no other step or repeat of the definition holds, as ${earlier} does`;
      throw new Error(jsonFault(path, name, must));
    }
    paths.set(name, path);
  }
}

/**
 * The group that the object of `parallel` at `itemPath` holds.
 *
 * @param {Record<string, unknown>} item
 * @param {string} itemPath
 * @param {Names} names
 * @returns {Group}
 */
function parseGroup(item, itemPath, names) {
  checkKeys(item, itemPath, PLACES.group);
  const object = valueAt(item, itemPath, 'parallel', isObject, 'an object with steps');
  const path = jsonPath(itemPath, 'parallel');
  const value = /** @type {Record<string, unknown>} */ (object);
  checkKeys(value, path, PLACES.parallel);
  const stepsMust = 'a list of two or more steps';
  const list = /** @type {unknown[]} */ (
    valueAt(value, path, 'steps', (steps) => Array.isArray(steps) && steps.length >= 2, stepsMust)
  );
  const stepsPath = jsonPath(path, 'steps');
  const steps = list.map((entry, index) => {
    const entryPath = jsonPath(stepsPath, index);
    if (!isObject(entry)) throw new Error(jsonFault(entryPath, entry, 'a step'));
    if (Object.hasOwn(entry, 'repeat')) throw new Error(jsonFault(entryPath, entry, 'a step. A group holds no repeat'));
    if (Object.hasOwn(entry, 'parallel')) {
      throw new Error(jsonFault(entryPath, entry, 'a step. A group holds no group'));
    }
    const step = parseStep(entry, entryPath, names);
    checkParallelizable(step, entryPath, names);
    return step;
  });
  checkDistinct(steps, stepsPath);
  return { parallel: { steps } };
}

/**
 * The repeat that the object of `repeat` at `path` holds.
 *
 * @param {Record<string, unknown>} item
 * @param {string} itemPath
 * @param {Names} names
 * @param {boolean} kept whether the definition is one a run kept, which may hold a repeat without `name`
 * @returns {Repeat}
 */
function parseRepeat(item, itemPath, names, kept) {
  const must = 'an object with name, times and steps, and optionally until';
  const object = valueAt(item, itemPath, 'repeat', isObject, must);
  const value = /** @type {Record<string, unknown>} */ (object);
  const path = jsonPath(itemPath, 'repeat');
  checkKeys(value, path, PLACES.repeat);
  const name = kept && !Object.hasOwn(value, 'name') ? undefined : nameAt(value, path);
  const isCount = (/** @type {unknown} */ count) => Number.isInteger(count) && Number(count) >= 1;
  const times = /** @type {number} */ (valueAt(value, path, 'times', isCount, 'a whole number of one or more'));
  const list = /** @type {unknown[]} */ (
    valueAt(
      value,
      path,
      'steps',
      (steps) => Array.isArray(steps) && steps.length > 0,
      'a list of one or more steps or groups',
    )
  );
  const steps = list.map((entry, index) => {
    const entryPath = jsonPath(jsonPath(path, 'steps'), index);
    if (!isObject(entry)) throw new Error(jsonFault(entryPath, entry, 'a step or a group'));
    if (Object.hasOwn(entry, 'repeat')) {
      throw new Error(jsonFault(entryPath, entry, 'a step or a group. A repeat holds no repeat'));
    }
    if (Object.hasOwn(entry, 'parallel')) return parseGroup(entry, entryPath, names);
    return parseStep(entry, entryPath, names);
  });
  checkMerging(steps, jsonPath(path, 'steps'));
  /** @type {Repeat} */ const repeat = name === undefined ? { times, steps } : { name, times, steps };
  if (Object.hasOwn(value, 'until')) {
    const must = '"no-blocking-findings" or "no-findings"';
    repeat.until = /** @type {Repeat['until']} */ (
      valueAt(value, path, 'until', (until) => isNamed(until, UNTIL_VALUES), must)
    );
  }
  return repeat;
}

/**
 * The definition of an orchestrator that `text` holds, judged against the roles and harnesses that `agentrite.json`
 * names. Throws, opening with `path` and naming where in the definition the first fault is, what is wrong and what
 * must be there. The faults are judged in the order of the text, and in one object the keys it does not take first.
 * A definition a run kept, read with `kept`, may hold repeats without a name, as the runs made before repeats had names
 * did, and is judged by the form of a name and by the names being distinct where a repeat holds one.
 *
 * @param {string} text
 * @param {{ path: string, kept?: boolean } & Names} context
 * @returns {Definition}
 */
export function parseDefinition(text, { path, kept = false, ...names }) {
  /** @type {unknown} */ let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(`${path} is not JSON: ${error instanceof Error ? error.message : String(error)}. ${OBJECT_MUST}`);
  }
  if (!isObject(parsed)) {
    throw new Error(`${path} holds ${shownValue(parsed)}, which is no JSON object. ${OBJECT_MUST}`);
  }
  try {
    return parseItems(parsed, names, kept);
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

/**
 * @param {Record<string, unknown>} definition
 * @param {Names} names
 * @param {boolean} kept
 * @returns {Definition}
 */
function parseItems(definition, names, kept) {
  checkKeys(definition, '', PLACES.definition);
  const list = /** @type {unknown[]} */ (
    valueAt(
      definition,
      '',
      'steps',
      (steps) => Array.isArray(steps) && steps.length > 0,
      'a list of one or more items, each a step, a group or a repeat',
    )
  );
  const steps = list.map((item, index) => {
    const path = jsonPath('steps', index);
    if (!isObject(item)) throw new Error(jsonFault(path, item, 'a step, a group or a repeat, as an object'));
    if (Object.hasOwn(item, 'repeat')) {
      checkKeys(item, path, PLACES.item);
      return { repeat: parseRepeat(item, path, names, kept) };
    }
    return Object.hasOwn(item, 'parallel') ? parseGroup(item, path, names) : parseStep(item, path, names);
  });
  checkMerging(steps, 'steps');
  checkDistinctNames(steps);
  return { steps };
}
