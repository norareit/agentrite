import { parseArgs } from 'node:util';
import { mergedReviewerSteps, NAME_PATTERN, NAME_WORDS } from './agentrite-definition.mjs';
import { faultText, readOutcome, readOutcomeText } from './agentrite-outcome.mjs';
import { optionError } from './agentrite-run.mjs';
import { visibleText } from './agentrite-terminal.mjs';
import { isUnitDirectory } from './agentrite-units.mjs';

/**
 * @typedef {import('./agentrite-definition.mjs').Definition} Definition
 * @typedef {import('./agentrite-definition.mjs').Step} Step
 * @typedef {import('./agentrite-headless.mjs').Call} Call
 * @typedef {import('./agentrite-headless.mjs').Followed} Followed
 * @typedef {import('./agentrite-outcome.mjs').Finding} Finding
 * @typedef {import('./agentrite-outcome.mjs').Outcome} Outcome
 * @typedef {import('./agentrite-outcome.mjs').Reading} Reading
 * @typedef {{
 *   number: number,
 *   item: number,
 *   round: { at: number, of: number } | undefined,
 *   index: number | undefined,
 *   place: number | undefined,
 *   grouped: boolean,
 *   step: Step,
 *   session: string | undefined,
 *   asked: boolean,
 *   fault: string | undefined,
 *   rerun: boolean,
 *   opens: boolean,
 *   merged: boolean,
 * }} Planned A step about to run: its number in the order the steps start, its item of the definition, its round and
 *   its place among the items of a repeat, its place in a group and whether it is in one, the session it continues,
 *   whether it is an ask again, which asks the step before it, in its session, for the outcome its final response did
 *   not hold or held not of the form asked for, the fault of that block when it was not of the form and `undefined`
 *   for any other step, whether it is the rerun that a resume starts with, of the step that stopped the run it resumes,
 *   whether it is a step of the first item of the round a resume opens, and whether the review-merger merges its review
 * @typedef {{ numbers: number[], kept: Map<number, string> }} GroupResume The group a resume starts at: the number of
 *   each of its steps by place, and the text of the outcome block of each step it keeps by place, the others being
 *   rerun
 * @typedef {{
 *   item: number,
 *   round: { at: number, of: number } | undefined,
 *   index: number | undefined,
 *   number: number,
 *   sessions: Map<string, string>,
 *   group?: GroupResume,
 *   opens?: true,
 * }} Position Where a resume starts: the item, the round and the index of the step it reruns, the number that step
 *   takes, and the sessions of the run it resumes, by role, harness and model. At a group, the item, round and index
 *   are those of the group, `number` is the first number after those of the group, and `group` tells which steps are
 *   rerun under their own numbers. With `opens`, the resume reruns no step and starts the first item of a new round,
 *   as every step of a run does
 * @typedef {Record<string, number>} Rounds The round limits a run gives in the place of `times`, by the name of a
 *   repeat
 * @typedef {{
 *   status: number | null,
 *   signal: string | null,
 *   response: string | undefined,
 *   session: string | null | undefined,
 *   milliseconds: number,
 *   timedOut: boolean,
 *   refused: Call[],
 *   errors: string[],
 * }} Result How the harness of a step ended, its final response, the id of its session, or `null` when the session
 *   it gave is not to be kept and none of its role, harness and model is to be continued, whether the command ended
 *   it for running past its time limit, and the tool calls the harness refused for lack of permission, in the order
 *   it printed them, and the errors the harness reported that ended the step, in the order it printed them
 * @typedef {'timeout'
 *   | 'harness'
 *   | 'none'
 *   | 'several'
 *   | 'malformed'
 *   | 'needs-human'
 *   | 'failed'
 *   | 'questions'
 *   | 'declines'
 *   | 'stopWhen'} Stop
 * @typedef {{ planned: Planned, result: Result, reading: Reading, stop: Stop | undefined, kept?: boolean }} Ran A step
 *   that ran, or with `kept` a step of a group that a resume did not run, which stands with the outcome it had
 * @typedef {{ kind: 'complete' }
 *   | { kind: 'stopped', by: Stop, ran: Ran, stoppers: Ran[] }
 *   | { kind: 'ran-out', rounds: number, ran: Ran, unheld: Ran[] }} End How a run ended. `ran` is the step the end
 *   line names: the first step of a group that stops the run, in the order of the group, and for a repeat that ran
 *   out the first step whose outcome kept `until` from holding. `stoppers` is every step of the group that stops the
 *   run, one for a step outside a group, and `unheld` every step whose outcome kept `until` from holding
 * @typedef {{
 *   started: (planned: Planned) => void,
 *   run: (planned: Planned) => Promise<Result>,
 *   ended: (ran: Ran) => void,
 *   groupStarted?: (planned: Planned[]) => void,
 *   groupEnded?: (ran: Ran[]) => void,
 * }} Effects `groupStarted` is given the steps of a group before any of them starts, and `groupEnded` the steps of
 *   it once every one of them has ended, before any ask again
 */

/**
 * @param {Outcome} outcome
 * @returns {boolean}
 */
function blocks(outcome) {
  return outcome.findings.some((finding) => finding.blocking);
}

/**
 * The first case that holds for a step that ran, or `undefined` when none does and the run may go on: that it ran out
 * of time, by unit 0069, and then those of requirement 18 of unit 0065, with a done outcome that holds questions
 * after the outcome, by unit 0076. Running out of time is judged first, since the status of a harness the command
 * ended says nothing of the step. The outcome is read whatever the harness's status, so that the human sees what a
 * step that failed after it gave one said.
 *
 * @param {Step} step
 * @param {{ status: number | null, signal: string | null, timedOut: boolean, errors: string[] }} result
 * @param {Reading} reading
 * @returns {Stop | undefined}
 */
export function judgeStep(step, { status, signal, timedOut, errors }, reading) {
  if (timedOut) return 'timeout';
  // A harness that reported an error stops the run also when it exited 0, since asked again it would meet the same
  // error, by unit 0110.
  if (status !== 0 || signal !== null || errors.length > 0) return 'harness';
  if (reading.kind !== 'outcome') return reading.kind;
  const { outcome } = reading;
  if (outcome.outcome !== 'done') return outcome.outcome;
  if (outcome.questions.length > 0) return 'questions';
  if (outcome.declines.length > 0) return 'declines';
  if (step.stopWhen === 'blocking-findings' && blocks(outcome)) return 'stopWhen';
  return undefined;
}

/**
 * The key a session is kept by in a run: its role, its harness and its model. A session with no model, as a run from
 * before the model was kept has, gets a key that no step has, since the model of a step is a string.
 *
 * @param {string} role
 * @param {string} harness
 * @param {string | undefined} model
 * @returns {string}
 */
function sessionKey(role, harness, model) {
  return JSON.stringify([role, harness, model ?? null]);
}

/**
 * The steps of `definition` whose review the review-merger merges, each of its list of steps.
 *
 * @param {Definition} definition
 * @returns {Set<Step>}
 */
function mergedSteps(definition) {
  const repeats = definition.steps.flatMap((item) => ('repeat' in item ? [item.repeat.steps] : []));
  return new Set([definition.steps, ...repeats].flatMap((items) => mergedReviewerSteps(items)));
}

/**
 * The form of a session the command passes to a harness: a letter or a digit, then up to 127 letters, digits, `-`
 * and `_`. It admits the ids of the kit's harnesses, and its first character keeps a session from being taken for
 * an option.
 */
export const SESSION_FORM = /^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$/;

/** What `SESSION_FORM` says in words, for a refusal. */
export const SESSION_WORDS = 'a letter or a digit, followed by up to 127 letters, digits, - and _';

/**
 * Whether `session` is of the form of a session, and may be passed to a harness.
 *
 * @param {string} session
 * @returns {boolean}
 */
export function isSession(session) {
  return SESSION_FORM.test(session);
}

/**
 * Where a resume of a stopped run starts, from the `at` and the `sessions` of its `state.json`: at the step `at`
 * names, with its number, and for an ask again at the step it asked, whose number is the one before it. At a group
 * it is at the group, as `group` gives.
 *
 * @param {{
 *   number: number,
 *   item: number,
 *   round: { at: number, of: number } | null,
 *   index: number | null,
 *   asked?: boolean,
 * }} at
 * @param {{ role: string, harness: string, model?: string, session: string }[]} sessions
 * @param {GroupResume} [group] for a resume at a group, which steps of it are rerun, and under which numbers
 * @returns {Position}
 */
export function resumePosition(at, sessions, group) {
  return {
    item: at.item,
    round: at.round ?? undefined,
    index: at.index ?? undefined,
    // An ask again always takes the number after the step it asks, and the steps after a group those after the group.
    number: group === undefined ? (at.asked === true ? at.number - 1 : at.number) : Math.max(...group.numbers) + 1,
    sessions: new Map(
      sessions.map(({ role, harness, model, session }) => [sessionKey(role, harness, model), session]),
    ),
    ...(group === undefined ? {} : { group }),
  };
}

/**
 * The position of a resume that opens the round after the one `at` is in, from the first item of its repeat, with the
 * limit the resume gives the repeat. The number is the one after the highest the run gave, of `at` and of the steps
 * of `group`, since `at` is the step last started and a step of a group a resume kept did not start.
 *
 * @param {{ number: number, item: number, round: { at: number, of: number } | null, index: number | null }} at
 * @param {{ role: string, harness: string, model?: string, session: string }[]} sessions
 * @param {GroupResume | undefined} group
 * @param {number} limit
 * @returns {Position}
 */
export function nextRoundPosition(at, sessions, group, limit) {
  const round = /** @type {{ at: number, of: number }} */ (at.round);
  return {
    item: at.item,
    round: { at: round.at + 1, of: limit },
    index: 0,
    number: Math.max(at.number, ...(group?.numbers ?? [])) + 1,
    sessions: resumePosition(at, sessions, group).sessions,
    opens: true,
  };
}

/**
 * The round limit of a repeat: what `rounds` gives for its name, or its `times`.
 *
 * @param {import('./agentrite-definition.mjs').Repeat} repeat
 * @param {Rounds} rounds
 * @returns {number}
 */
export function roundLimit({ name, times }, rounds) {
  return name !== undefined && Object.hasOwn(rounds, name) ? rounds[name] : times;
}

/**
 * @typedef {{
 *   number: number,
 *   ran: boolean,
 *   stop: Stop | null,
 *   until: boolean | null,
 *   outcome: string | null,
 * }} GroupStep
 * @typedef {{
 *   item: number,
 *   round: { at: number, of: number } | null,
 *   index: number | null,
 *   commit: string | null,
 *   steps: GroupStep[],
 * }} GroupState What a run keeps of the last group it ran, in its `state.json`
 */

/**
 * Which steps of a group a resume reruns and which it keeps. After a stop by steps, it reruns those that stopped the
 * run, after a repeat that ran out those whose outcome kept `until` from holding, and every step when the code
 * changed, when a step to keep has no outcome to keep, or when no step is one to rerun. The numbers are those the group
 * has in the run that first ran it.
 *
 * @param {GroupStep[]} steps
 * @param {boolean} treeChanged whether the code outside the unit's directory changed since the group started
 * @returns {GroupResume}
 */
export function groupResume(steps, treeChanged) {
  const numbers = steps.map(({ number }) => number);
  const stoppers = steps.filter(({ stop }) => stop !== null);
  const rerun = new Set(
    (stoppers.length > 0 ? stoppers : steps.filter(({ until }) => until === false)).map(({ number }) => number),
  );
  const kept = new Map();
  if (!treeChanged && rerun.size > 0) {
    for (const [place, { number, outcome }] of steps.entries()) {
      if (!rerun.has(number) && outcome !== null) kept.set(place, outcome);
    }
  }
  return { numbers, kept };
}

/**
 * What a run keeps of the last group it ran, or `null` when it ran none: each place's number, whether this run ran the
 * step, the case that stopped the run, whether `until` held for it when a repeat ran out, and its outcome block.
 *
 * @param {Ran[]} ran every step that ran or was kept
 * @param {End} end
 * @param {string | null} commit the commit checked out when the group started
 * @returns {GroupState | null}
 */
export function groupState(ran, end, commit) {
  const grouped = ran.filter(({ planned }) => planned.grouped);
  const last = grouped.at(-1)?.planned;
  if (last === undefined) return null;
  const ofGroup = grouped.filter(
    ({ planned }) =>
      planned.item === last.item && planned.round?.at === last.round?.at && planned.index === last.index,
  );
  const places = [...new Set(ofGroup.map(({ planned }) => /** @type {number} */ (planned.place)))].sort(
    (first, second) => first - second,
  );
  const steps = places.map((place) => {
    const own = ofGroup.filter(({ planned }) => planned.place === place);
    const final = /** @type {Ran} */ (own.at(-1));
    const first = /** @type {Ran} */ (own.find(({ planned }) => !planned.asked));
    return {
      number: first.planned.number,
      ran: final.kept !== true,
      stop: final.stop ?? null,
      until: end.kind === 'ran-out' ? !end.unheld.includes(final) : null,
      outcome: final.reading.kind === 'outcome' ? final.reading.text : null,
    };
  });
  return {
    item: last.item,
    round: last.round ?? null,
    index: last.index ?? null,
    commit,
    steps,
  };
}

/**
 * Runs the items of `definition` in order, and a repeat's items round after round, until every item has run or a step
 * or a repeat stops the run. The steps of a group run at the same time, and any other step alone. A step of a role, a
 * harness and a model that already ran continues the session the last of them gave. The running of a step, and what
 * is said before and after it, are the caller's. A step judged `none` or `malformed` whose session is known, and that
 * is not itself an ask again, is followed by an ask again of the same step in that session, whose `Ran` stands for
 * the step's in how the run goes on and ends. The asks again of a group run once every step of the group has ended.
 * `unfixed` holds, in the order the repeats ran, the steps of each repeat that let the run go on with findings
 * still open.
 * With `from`, the run is a resume: it starts at the step of that position, numbered by it, as its rerun, with the
 * sessions it holds, and goes on from there as any run does.
 *
 * @param {Definition} definition
 * @param {Effects} effects
 * @param {Position} [from]
 * @param {Rounds} [rounds] the round limits that stand in the place of the `times` of the repeats they name
 * @returns {Promise<{ ran: Ran[], end: End, unfixed: Ran[] }>}
 */
export async function orchestrate(definition, effects, from, rounds = {}) {
  /** @type {Ran[]} */ const ran = [];
  /** @type {Ran[]} */ const unfixed = [];
  /** @type {Map<string, string>} */ const sessions = new Map(from?.sessions);
  const merged = mergedSteps(definition);
  // The number of the next step to start, so that steps that start together are numbered in their order.
  let counter = from?.number ?? 0;
  let started = 0;
  // The group a resume starts at, until the run reaches it.
  let resuming = from?.group;

  /**
   * @param {Step} step
   * @param {number} item
   * @param {{ at: number, of: number } | undefined} round
   * @param {number | undefined} index
   * @param {number | undefined} place
   * @param {Ran | undefined} asking the step this one asks again for its outcome, for an ask again
   * @param {number} [own] the number a rerun step of a group has, which is not the next
   * @returns {Planned}
   */
  const plan = (step, item, round, index, place, asking, own) => {
    const asked = asking !== undefined;
    /** @type {Planned} */ const planned = {
      number: own ?? counter,
      item,
      round,
      index,
      place,
      grouped: place !== undefined,
      step,
      session: sessions.get(sessionKey(step.role, step.harness, step.model)),
      asked,
      fault: asking?.reading.kind === 'malformed' ? asking.reading.fault : undefined,
      rerun:
        own !== undefined || (from !== undefined && from.group === undefined && from.opens !== true && started === 0),
      opens:
        from?.opens === true &&
        !asked &&
        item === from.item &&
        round?.at === from.round?.at &&
        index === from.index,
      merged: merged.has(step),
    };
    if (own === undefined) counter += 1;
    started += 1;
    return planned;
  };

  /**
   * Runs one planned step, and says whether it is to be asked again for its outcome.
   *
   * @param {Planned} planned
   * @returns {Promise<{ entry: Ran, askAgain: boolean }>}
   */
  const execute = async (planned) => {
    const { step } = planned;
    const key = sessionKey(step.role, step.harness, step.model);
    effects.started(planned);
    const result = await effects.run(planned);
    if (result.session === null) sessions.delete(key);
    else if (result.session !== undefined) sessions.set(key, result.session);
    // A step the command ended did not finish, so what it printed is not its outcome, and is kept as its response.
    /** @type {Reading} */ const reading =
      result.response === undefined || result.timedOut ? { kind: 'none' } : readOutcome(result.response);
    const stop = judgeStep(step, result, reading);
    // `none` and `malformed` are judged only of a harness that exited 0 by itself, within its time limit, and reported
    // no error, with no block marked json, no final response or a block not of the form: a step that finished, whose
    // outcome alone is missing or wrong.
    const askAgain = (stop === 'none' || stop === 'malformed') && !planned.asked && sessions.has(key);
    /** @type {Ran} */ const entry = { planned, result, reading, stop: askAgain ? undefined : stop };
    ran.push(entry);
    effects.ended(entry);
    return { entry, askAgain };
  };

  /**
   * @param {Step} step
   * @param {number} item
   * @param {{ at: number, of: number } | undefined} round
   * @param {number | undefined} index
   * @returns {Promise<Ran>}
   */
  const runStep = async (step, item, round, index) => {
    const first = await execute(plan(step, item, round, index, undefined, undefined));
    if (!first.askAgain) return first.entry;
    return (await execute(plan(step, item, round, index, undefined, first.entry))).entry;
  };

  /**
   * @param {import('./agentrite-definition.mjs').Group} group
   * @param {number} item
   * @param {{ at: number, of: number } | undefined} round
   * @param {number | undefined} index
   * @returns {Promise<Ran[]>} the step each place of the group ends with, in the order of the group
   */
  const runGroup = async ({ parallel: { steps } }, item, round, index) => {
    const resume = resuming;
    resuming = undefined;
    const kept = steps.map((step, place) => keptStep(step, place, item, round, index, resume));
    const planned = steps.flatMap((step, place) =>
      kept[place] === undefined ? [plan(step, item, round, index, place, undefined, resume?.numbers[place])] : [],
    );
    effects.groupStarted?.(planned);
    const first = await Promise.all(planned.map(execute));
    effects.groupEnded?.(first.map(({ entry }) => entry));
    /** @type {Ran[]} */ const finals = [];
    for (const [place, step] of steps.entries()) {
      const keptRan = kept[place];
      if (keptRan !== undefined) {
        finals.push(keptRan);
        continue;
      }
      const { entry, askAgain } = /** @type {{ entry: Ran, askAgain: boolean }} */ (
        first[planned.findIndex((one) => one.place === place)]
      );
      finals.push(askAgain ? (await execute(plan(step, item, round, index, place, entry))).entry : entry);
    }
    return finals;
  };

  /**
   * The step of a place of the group a resume starts at that the resume keeps, which runs nothing and stands with the
   * outcome it had, or `undefined` for a step that runs.
   *
   * @param {Step} step
   * @param {number} place
   * @param {number} item
   * @param {{ at: number, of: number } | undefined} round
   * @param {number | undefined} index
   * @param {GroupResume | undefined} resume
   * @returns {Ran | undefined}
   */
  const keptStep = (step, place, item, round, index, resume) => {
    const text = resume?.kept.get(place);
    if (resume === undefined || text === undefined) return undefined;
    /** @type {Planned} */ const planned = {
      number: resume.numbers[place],
      item,
      round,
      index,
      place,
      grouped: true,
      step,
      session: undefined,
      asked: false,
      fault: undefined,
      rerun: false,
      opens: false,
      merged: merged.has(step),
    };
    /** @type {Ran} */ const entry = {
      planned,
      result: KEPT_RESULT,
      reading: readOutcomeText(text),
      stop: undefined,
      kept: true,
    };
    ran.push(entry);
    return entry;
  };

  /**
   * @param {import('./agentrite-definition.mjs').Member} member
   * @param {number} item
   * @param {{ at: number, of: number } | undefined} round
   * @param {number | undefined} index
   * @returns {Promise<{ finals: Ran[], end: End | undefined }>}
   */
  const runMember = async (member, item, round, index) => {
    const finals =
      'parallel' in member
        ? await runGroup(member, item, round, index)
        : [await runStep(member, item, round, index)];
    return { finals, end: stoppedBy(finals) };
  };

  for (const [item, entry] of definition.steps.entries()) {
    if (from !== undefined && item < from.item) continue;
    // Only the repeat a resume starts in starts past its first step.
    const start = from !== undefined && item === from.item ? from : undefined;
    /** @type {{ end: End | undefined, unfixed?: Ran[] }} */ const ended =
      'repeat' in entry
        ? await runRepeat(entry.repeat, roundLimit(entry.repeat, rounds), item, runMember, {
            at: start?.round?.at ?? 1,
            index: start?.index ?? 0,
          })
        : { end: (await runMember(entry, item, undefined, undefined)).end };
    if (ended.unfixed !== undefined) unfixed.push(...ended.unfixed);
    if (ended.end !== undefined) return { ran: byNumber(ran), end: ended.end, unfixed };
  }
  return { ran: byNumber(ran), end: { kind: 'complete' }, unfixed };
}

/** What a step a resume kept has for a result: nothing ran. */
const KEPT_RESULT = {
  status: 0,
  signal: null,
  response: undefined,
  session: undefined,
  milliseconds: 0,
  timedOut: false,
  refused: [],
  errors: [],
};

/**
 * The steps in the order of their numbers, which the steps of a group that end at different times are not in.
 *
 * @param {Ran[]} ran
 * @returns {Ran[]}
 */
function byNumber(ran) {
  return [...ran].sort((first, second) => first.planned.number - second.planned.number);
}
/**
 * How the run ends when a step, or a step of a group, stops it, or `undefined` when none does. Of a group, `ran` is the
 * first step in the order of the group that stops the run, and `stoppers` all of them.
 *
 * @param {Ran[]} finals the step each place of an item ends with, in the order of the item
 * @returns {End | undefined}
 */
function stoppedBy(finals) {
  const stoppers = finals.filter((entry) => entry.stop !== undefined);
  if (stoppers.length === 0) return undefined;
  return { kind: 'stopped', by: /** @type {Stop} */ (stoppers[0].stop), ran: stoppers[0], stoppers };
}

/**
 * True when `until` holds for the outcome of a step.
 *
 * @param {NonNullable<import('./agentrite-definition.mjs').Repeat['until']>} until
 * @param {Outcome} outcome
 * @returns {boolean}
 */
function untilHolds(until, outcome) {
  return until === 'no-findings' ? outcome.findings.length === 0 : !blocks(outcome);
}

/**
 * Runs the rounds of a repeat from the item `start` names, and gives in `end` how it stopped the run, or `undefined`
 * when the run goes on after it. An item is judged first, and the repeat's `until` only on the last item of a round
 * that let the run go on, and for a group it holds only when it holds for every step of it. When `until` does not hold
 * after the last round and no finding of the steps it did not hold for blocks, as under `"no-findings"`, the run goes
 * on, and `unfixed` is those steps, whose findings are still open.
 *
 * @param {import('./agentrite-definition.mjs').Repeat} repeat
 * @param {number} times how many rounds the repeat runs at most, its `times` or the limit of the run
 * @param {number} item
 * @param {(
 *   member: import('./agentrite-definition.mjs').Member,
 *   item: number,
 *   round: { at: number, of: number },
 *   index: number,
 * ) => Promise<{ finals: Ran[], end: End | undefined }>} runMember
 * @param {{ at: number, index: number }} start the round and the index of the item to start at
 * @returns {Promise<{ end: End | undefined, unfixed?: Ran[] }>}
 */
async function runRepeat({ until, steps }, times, item, runMember, start) {
  for (let at = start.at; at <= times; at += 1) {
    /** @type {Ran[] | undefined} */ let last;
    for (const [index, member] of steps.entries()) {
      if (at === start.at && index < start.index) continue;
      const done = await runMember(member, item, { at, of: times }, index);
      if (done.end !== undefined) return { end: done.end };
      last = done.finals;
    }
    if (until === undefined || last === undefined) continue;
    const unheld = unheldBy(until, last);
    if (unheld === undefined) continue;
    if (unheld.length === 0) return { end: undefined };
    if (at < times) continue;
    if (unheld.some(({ reading }) => reading.kind === 'outcome' && blocks(reading.outcome))) {
      return { end: { kind: 'ran-out', rounds: times, ran: unheld[0], unheld } };
    }
    return { end: undefined, unfixed: unheld };
  }
  return { end: undefined };
}

/**
 * The steps whose outcome `until` does not hold for, or `undefined` when a step has no outcome of the form, which a
 * step that did not stop the run always has.
 *
 * @param {NonNullable<import('./agentrite-definition.mjs').Repeat['until']>} until
 * @param {Ran[]} finals
 * @returns {Ran[] | undefined}
 */
function unheldBy(until, finals) {
  if (finals.some(({ reading }) => reading.kind !== 'outcome')) return undefined;
  return finals.filter(({ reading }) => reading.kind === 'outcome' && !untilHolds(until, reading.outcome));
}

/**
 * The exit status of a run: 0 for one that ran every item, and 3, the command's own, for one that stopped for the
 * human.
 *
 * @param {End} end
 * @returns {number}
 */
export function exitStatus(end) {
  return end.kind === 'complete' ? 0 : 3;
}

/**
 * The state a run reports to its terminal when it ends: `error` for a stop for a reason outside the step's judgement
 * of its work, and `blocked` for a stop that waits for the human's judgement.
 *
 * @param {End} end
 * @returns {'done' | 'blocked' | 'error'}
 */
export function endState(end) {
  if (end.kind === 'complete') return 'done';
  if (end.kind === 'ran-out') return 'blocked';
  /** @type {Record<Stop, 'blocked' | 'error'>} */ const states = {
    timeout: 'error',
    harness: 'error',
    none: 'error',
    several: 'error',
    malformed: 'error',
    'needs-human': 'blocked',
    failed: 'blocked',
    questions: 'blocked',
    declines: 'blocked',
    stopWhen: 'blocked',
  };
  return states[end.by];
}

/** What a run says in its report when an error of the command ends it. */
export const OWN_ERROR_MESSAGE = 'The orchestrator ended by an error of its own.';

/**
 * What the report that clears the status of a run says when a signal ends it. A terminal removes the status, and so
 * shows it nowhere.
 *
 * @param {string} signal
 * @returns {string}
 */
export function signalMessage(signal) {
  return `The run was ended by ${signal}.`;
}

/**
 * How long a step took, in whole seconds: `12m 04s`, and from an hour on `1h 02m 03s`.
 *
 * @param {number} milliseconds
 * @returns {string}
 */
export function duration(milliseconds) {
  const seconds = Math.round(milliseconds / 1000);
  const two = (/** @type {number} */ value) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours === 0) return `${minutes}m ${two(seconds % 60)}s`;
  return `${hours}h ${two(minutes)}m ${two(seconds % 60)}s`;
}

/**
 * What became of a step, in the line after it: that it ran out of time, how its harness ended when it did not end
 * well, and otherwise its outcome or what is wrong with it.
 *
 * @param {Ran} ran
 * @returns {string}
 */
function stepResult({ result, reading }) {
  if (result.timedOut) return 'ran out of time';
  if (result.signal !== null) return `the harness was ended by ${result.signal}`;
  if (result.status !== 0) return `the harness exited with ${result.status}`;
  if (result.errors.length > 0) return 'the harness reported an error';
  if (reading.kind === 'outcome') return reading.outcome.outcome;
  if (reading.kind === 'none') return 'no outcome';
  if (reading.kind === 'several') return `${reading.count} outcomes`;
  return 'an outcome not of the form asked for';
}

/**
 * The round of a step in a repeat, as it follows the step's number, or nothing for a step outside one.
 *
 * @param {{ at: number, of: number } | undefined} round
 * @returns {string}
 */
function inRound(round) {
  return round === undefined ? '' : `, round ${round.at} of ${round.of}`;
}

/** The source of the form a variant takes: the one `./sandbox.sh --variant` takes. */
export const VARIANT_PATTERN = NAME_PATTERN;

/** The source of the instant a run's directory is named by, as `instantOf` writes it. */
export const INSTANT_PATTERN = '\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z';

/**
 * The variant of a run, by the rule of `process.md`: what follows the last `--` in the name of its branch, or `null`
 * for a run without a branch and for a branch with no `--`. A variant of another form is refused, since it would
 * name the run's directory.
 *
 * @param {string | null} branch
 * @returns {string | null}
 */
export function variantOf(branch) {
  if (branch === null || !branch.includes('--')) return null;
  const variant = branch.slice(branch.lastIndexOf('--') + 2);
  if (!new RegExp(`^${VARIANT_PATTERN}$`).test(variant)) {
    throw new Error(
      `the branch ${branch} gives the variant "${variant}", and a variant is ${NAME_WORDS}`,
    );
  }
  return variant;
}

/**
 * The name that is both the title of a run's reports and the name of its directories in `.reviews` and
 * `.orchestrator`: the unit's directory, and for a run on a variant `--` and the variant.
 *
 * @param {string} directory
 * @param {string | null} variant
 * @returns {string}
 */
export function ownDirectoryName(directory, variant) {
  return variant === null ? directory : `${directory}--${variant}`;
}

/**
 * The unit and the variant of the runs in the directory of `.orchestrator` named `name`, the inverse of
 * `ownDirectoryName`, or `null` for a name that is no run's own directory.
 *
 * @param {string} name
 * @returns {{ unit: string, variant: string | null } | null}
 */
export function runOfDirectory(name) {
  const end = name.lastIndexOf('--');
  const unit = end === -1 ? name : name.slice(0, end);
  const variant = end === -1 ? null : name.slice(end + 2);
  if (variant !== null && !new RegExp(`^${VARIANT_PATTERN}$`).test(variant)) return null;
  return isUnitDirectory(unit) ? { unit, variant } : null;
}

/**
 * The title of the terminal while a step runs: the title of a run's reports and the role of the step.
 *
 * @param {string} title
 * @param {string} role
 * @returns {string}
 */
export function terminalTitle(title, role) {
  return `${title} · ${role}`;
}

/**
 * The model of a step, and after it, for a step that has one, its effort.
 *
 * @param {Pick<Step, 'model' | 'effort'>} step
 * @returns {string}
 */
export function modelText({ model, effort }) {
  return effort === undefined ? model : `${model}, effort ${effort}`;
}

/**
 * What names a step in the lines about it: its number, round, role, harness, model and effort.
 *
 * @param {Pick<Planned, 'number' | 'round' | 'step'>} planned
 * @returns {string}
 */
export function stepHead({ number, round, step }) {
  return `step ${number}${inRound(round)}, ${step.role}, ${step.harness}, ${modelText(step)}`;
}

/**
 * @typedef {object} StepKeys What the JSON of a run gives of a step. `round` and `rounds` are `null` for a step
 *   outside a repeat, and `effort` for a step without one.
 * @property {number} number
 * @property {number | null} round
 * @property {number | null} rounds
 * @property {string} role
 * @property {string} harness
 * @property {string} model
 * @property {string | null} effort
 */

/**
 * @param {Pick<Planned, 'number' | 'round' | 'step'>} planned
 * @returns {StepKeys}
 */
export function stepKeys({ number, round, step }) {
  return {
    number,
    round: round?.at ?? null,
    rounds: round?.of ?? null,
    role: step.role,
    harness: step.harness,
    model: step.model,
    effort: step.effort ?? null,
  };
}

/**
 * @typedef {StepKeys & { asked: boolean }} StepEntry A step that started, as `steps` of `state.json` holds it. `asked`
 *   is true for an ask again.
 */

/**
 * @param {Pick<Planned, 'number' | 'round' | 'step' | 'asked'>} planned
 * @returns {StepEntry}
 */
export function stepEntry(planned) {
  return { ...stepKeys(planned), asked: planned.asked };
}

/**
 * The line a resume prints first, before its first step: the directory of the run it resumes and the step it reruns,
 * or each step of a group it reruns, apart by `; `.
 *
 * @param {string} resumed the directory of the run resumed, from the project root
 * @param {Pick<Planned, 'number' | 'round' | 'step'> | Pick<Planned, 'number' | 'round' | 'step'>[]} rerun
 * @returns {string}
 */
export function openingLine(resumed, rerun) {
  return `Resuming the run ${resumed}/ at ${[rerun].flat().map(stepHead).join('; ')}`;
}

/**
 * How many digits the number of a step's files takes: those of the highest number the definition can reach, with an
 * ask again after every step, and two at least, so that the names sort in the order the steps ran.
 *
 * @param {Definition} definition
 * @param {Rounds} rounds
 * @returns {number}
 */
export function numberWidth(definition, rounds) {
  const stepsIn = (/** @type {import('./agentrite-definition.mjs').Member} */ member) =>
    'parallel' in member ? member.parallel.steps.length : 1;
  const stepsOfRepeat = (/** @type {import('./agentrite-definition.mjs').Repeat} */ repeat) =>
    roundLimit(repeat, rounds) * repeat.steps.reduce((sum, member) => sum + stepsIn(member), 0);
  const count = definition.steps.reduce(
    (total, item) => total + ('repeat' in item ? stepsOfRepeat(item.repeat) : stepsIn(item)),
    0,
  );
  return Math.max(2, String(2 * count - 1).length);
}

/**
 * The name of the file of kind `kind` that a run keeps for a step, such as `02-reviewer.followed.jsonl`.
 *
 * @param {Definition} definition
 * @param {Rounds} rounds
 * @param {number} number
 * @param {string} role
 * @param {string} kind
 * @returns {string}
 */
export function stepFileName(definition, rounds, number, role, kind) {
  return `${String(number).padStart(numberWidth(definition, rounds), '0')}-${role}.${kind}`;
}

/**
 * What names a step that starts: its head, and for an ask again that it is one.
 *
 * @param {Planned} planned
 * @returns {string}
 */
export function startedMessage(planned) {
  return `${stepHead(planned)}${planned.asked ? ', asked again for its outcome' : ''}`;
}

/**
 * The line before a step, and with `ended` the line after it, each saying of an ask again that it is one.
 *
 * @param {Planned} planned
 * @param {Ran} [ended]
 * @returns {string}
 */
export function stepLine(planned, ended) {
  const head = startedMessage(planned);
  if (ended === undefined) return `${head}: started`;
  return `${head}: ${stepResult(ended)} after ${duration(ended.result.milliseconds)}`;
}

/**
 * The list of every step that ran, one line each: its number, role, harness, model and effort, how long it took and,
 * for an ask again, `asked again`, and `kept` in place of the duration for a step of a group that a resume did not
 * run, each column as wide as its widest entry and two spaces apart, the duration aligned
 * right, and no line ending in a space.
 *
 * @param {Ran[]} ran
 * @returns {string}
 */
export function ranTable(ran) {
  const rows = ran.map(({ planned, result, kept }) => [
    String(planned.number),
    planned.step.role,
    planned.step.harness,
    modelText(planned.step),
    kept === true ? 'kept' : duration(result.milliseconds),
    planned.asked ? 'asked again' : '',
  ]);
  const widths = rows[0].map((_cell, column) => Math.max(...rows.map((row) => row[column].length)));
  const durationColumn = 4;
  const aligned = (/** @type {string} */ cell, /** @type {number} */ column) =>
    column === durationColumn ? cell.padStart(widths[column]) : cell.padEnd(widths[column]);
  return rows.map((row) => row.map(aligned).join('  ').trimEnd()).join('\n');
}

/**
 * The line that says how a run ended.
 *
 * @param {End} end
 * @returns {string}
 */
export function endLine(end) {
  if (end.kind === 'complete') return 'The run ran every item of the definition to its end.';
  const opening = `Step ${end.ran.planned.number} stopped the run: `;
  if (end.kind === 'ran-out') {
    return `${opening}the repeat ran its ${end.rounds} rounds, and its until did not hold after the last.`;
  }
  const { planned, result, reading } = end.ran;
  const limit = planned.step.timeoutMinutes;
  /** @type {Record<Stop, () => string>} */ const cases = {
    timeout: () => `it ran past its time limit of ${limit} ${limit === 1 ? 'minute' : 'minutes'}.`,
    harness: () => {
      if (result.signal !== null) return `its harness was ended by ${result.signal}.`;
      return result.status === 0 ? 'its harness reported an error.' : `its harness exited with ${result.status}.`;
    },
    none: () =>
      result.response === undefined
        ? 'the harness gave no final response.'
        : 'its final response holds no block marked json.',
    several: () =>
      `its final response holds ${reading.kind === 'several' ? reading.count : 0} blocks marked json, not one.`,
    malformed: () =>
      `its outcome is not of the form asked for. ${reading.kind === 'malformed' ? faultText(reading.fault) : '.'}`,
    'needs-human': () => 'its outcome is needs-human.',
    failed: () => 'its outcome is failed.',
    questions: () => 'its outcome is done, but holds questions, which the human answers.',
    declines: () => 'it proposes declines of findings, which the human decides.',
    stopWhen: () => 'it holds stopWhen "blocking-findings", and a finding of its outcome blocks.',
  };
  return opening + cases[end.by]();
}

/**
 * What the outcome of a step that the report is about holds that the human needs, or where its final response is when
 * it has none of the form. Nothing is taken from an outcome not of the form, and nothing but the items for after the
 * run, which `afterwardsLines` gives, and the findings a repeat left open, which `unfixedLines` gives, from an earlier
 * step. `listBlocking` says whether its blocking findings are given, which is when the step stopped the run by its
 * `stopWhen` or kept the `until` of a repeat that ran out from holding.
 *
 * @param {Ran} last
 * @param {boolean} listBlocking
 * @param {string | undefined} responsePath
 * @returns {string[]}
 */
function stepLines(last, listBlocking, responsePath) {
  const { number } = last.planned;
  if (last.reading.kind !== 'outcome') {
    if (last.result.response === undefined) return [`The harness gave step ${number} no final response.`];
    return [`The final response of step ${number} is at ${responsePath}.`];
  }
  const { summary, findings, questions, declines } = last.reading.outcome;
  const lines = [`Summary: ${summary}`];
  const open = findings.filter((finding) => finding.blocking);
  if (listBlocking && open.length > 0) lines.push('Blocking findings still open:', ...open.map(findingLine));
  if (questions.length > 0) lines.push('Questions:', ...questions.map((question) => `  - ${question}`));
  if (declines.length > 0) {
    lines.push('Proposed declines:', ...declines.map((decline) => `  ${decline.finding}: ${decline.reason}`));
  }
  return lines;
}

/**
 * What the step that ran last holds that the human needs, or, for a run that a step of a group stopped, what every step
 * of the group that stops the run holds, and for a repeat that ran out after a group, the blocking findings of every
 * step whose outcome kept its `until` from holding, each after a line that names its step.
 *
 * @param {Ran} last
 * @param {End} end
 * @param {(number: number) => string | undefined} responsePathOf
 * @returns {string[]}
 */
function lastStepLines(last, end, responsePathOf) {
  if (end.kind === 'stopped' && end.ran.planned.grouped) {
    return end.stoppers.flatMap((stopper) => [
      `Step ${stopper.planned.number}:`,
      ...stepLines(stopper, true, responsePathOf(stopper.planned.number)),
    ]);
  }
  if (end.kind === 'ran-out' && end.ran.planned.grouped) {
    return end.unheld.flatMap((unheld) => {
      if (unheld.reading.kind !== 'outcome') return [];
      const open = unheld.reading.outcome.findings.filter((finding) => finding.blocking);
      if (open.length === 0) return [];
      return [`Step ${unheld.planned.number}:`, 'Blocking findings still open:', ...open.map(findingLine)];
    });
  }
  const listBlocking = end.kind === 'ran-out' || (end.kind === 'stopped' && end.by === 'stopWhen');
  return stepLines(last, listBlocking, responsePathOf(last.planned.number));
}

/**
 * The line of one finding in a list of findings of the end report.
 *
 * @param {Finding} finding
 * @returns {string}
 */
function findingLine(finding) {
  return `  ${finding.id}: ${finding.summary}`;
}

/**
 * The findings still open of each repeat that let the run go on with them, in the order the repeats ran, each after
 * a line that names the step whose outcome holds them.
 *
 * @param {Ran[]} unfixed
 * @returns {string[]}
 */
function unfixedLines(unfixed) {
  return unfixed.flatMap(({ planned, reading }) => [
    `Non-blocking findings still open after step ${planned.number}:`,
    ...(reading.kind === 'outcome' ? reading.outcome.findings.map(findingLine) : []),
  ]);
}

/**
 * The items for after the run of every step that gave an outcome of the form, grouped by step in the order the steps
 * ran, each as the step gave it. A step that left none is left out, and so is the whole part when no step left one.
 *
 * @param {Ran[]} ran
 * @returns {string[]}
 */
function afterwardsLines(ran) {
  /** @type {string[]} */ const lines = [];
  for (const { planned, reading } of ran) {
    if (reading.kind !== 'outcome' || reading.outcome.afterwards.length === 0) continue;
    lines.push(`  step ${planned.number}${inRound(planned.round)}, ${planned.step.role}:`);
    lines.push(...reading.outcome.afterwards.map((item) => `    - ${item}`));
  }
  return lines.length === 0 ? [] : ['After the run:', ...lines];
}

/**
 * The command that resumes a run of the unit, with `--skip-permissions` when the run is to go on with it.
 *
 * @param {string} unitDirectory
 * @param {boolean} skipPermissions
 * @returns {string}
 */
function resumeCommand(unitDirectory, skipPermissions) {
  return `npx agentrite orchestrate ${unitDirectory} --resume${skipPermissions ? ' --skip-permissions' : ''}`;
}

/** The most lines of the error a harness reported that the end report gives. */
const ERROR_LINES = 20;

/**
 * The lines of the errors a harness reported, as they are printed: the errors joined by a line feed and split at each,
 * with the line feeds at the end left out. A carriage return stays on its line, to be printed written out.
 *
 * @param {string[]} errors
 * @returns {string[]}
 */
function errorLines(errors) {
  return errors.join('\n').replace(/\n+$/, '').split('\n');
}

/**
 * How a failure of the harness of the step that stopped the run is reported: the error it reported, at most
 * `ERROR_LINES` lines of it, with the count of the lines left out and the file that holds all of it, or that it
 * reported none, and how to resume the run once its cause has passed. A stop by any other case gives none.
 *
 * @param {End} end
 * @param {{ unitDirectory: string, errorPath: string | undefined, skipPermissions: boolean }} where
 * @returns {string[]}
 */
function harnessLines(end, { unitDirectory, errorPath, skipPermissions }) {
  if (end.kind !== 'stopped' || end.by !== 'harness') return [];
  const resume =
    'Once the cause of the failure has been dealt with or has passed, resume the run: ' +
    resumeCommand(unitDirectory, skipPermissions);
  const { errors } = end.ran.result;
  if (errors.length === 0) {
    return [
      'The harness reported no error on its standard output. What it printed on its standard error stood on the ' +
        'terminal.',
      resume,
    ];
  }
  const all = errorLines(errors);
  const left = all.length - ERROR_LINES;
  const rest =
    left <= 0
      ? []
      : [
          left === 1
            ? `The other line of the error is in ${errorPath}.`
            : `The other ${left} lines of the error are in ${errorPath}.`,
        ];
  return [
    'The harness reported this error:',
    ...all.slice(0, ERROR_LINES).map((line) => `  ${line}`),
    ...rest,
    resume,
  ];
}

/**
 * The first line of the error a run that a failure of its harness stopped holds, cut to `COMMAND_LENGTH` code
 * points, or `null` for any other end and for a harness that reported no error.
 *
 * @param {End} end
 * @returns {string | null}
 */
export function endError(end) {
  if (end.kind !== 'stopped' || end.by !== 'harness' || end.ran.result.errors.length === 0) return null;
  // The run keeps its first line without the carriage return that ends it, which `agentrite runs` prints.
  const first = errorLines(end.ran.result.errors)[0].replace(/\r$/, '');
  return Array.from(first).slice(0, COMMAND_LENGTH).join('');
}

/**
 * The step an ask again asks: the one of its item, round, index and place that is no ask again, and the latest before
 * it, which is not the step numbered one lower when the ask again is that of a step of a group.
 *
 * @param {Ran[]} ran
 * @param {Planned} asking
 * @returns {Ran | undefined}
 */
function askedStep(ran, asking) {
  return ran.findLast(
    ({ planned }) =>
      !planned.asked &&
      planned.number < asking.number &&
      planned.item === asking.item &&
      planned.round?.at === asking.round?.at &&
      planned.index === asking.index &&
      planned.place === asking.place,
  );
}

/**
 * The tool calls the harness refused for lack of permission of the step that stopped the run, and of an ask again
 * the calls of the step it follows before its own, since its outcome stands for that step's. Each is given on a line
 * of its own, under a line that counts them, and for a run without `--skip-permissions` followed by what to do. A
 * run that ran every item, or whose stopping step had no call refused, gives none.
 *
 * @param {Ran[]} ran
 * @param {End} end
 * @param {string} unitDirectory
 * @param {boolean} skipPermissions
 * @returns {string[]}
 */
function refusedLines(ran, end, unitDirectory, skipPermissions) {
  if (end.kind === 'complete') return [];
  const followed = end.ran.planned.asked ? askedStep(ran, end.ran.planned) : undefined;
  const refused = [...(followed?.result.refused ?? []), ...end.ran.result.refused];
  if (refused.length === 0) return [];
  const count = `${refused.length} tool ${refused.length === 1 ? 'call' : 'calls'}`;
  const lines = [
    `The harness refused ${count} for lack of permission:`,
    ...refused.map((call) => `  ${callText(call)}`),
  ];
  if (skipPermissions) return lines;
  return [
    ...lines,
    'The run was started without --skip-permissions, so a headless step had nobody to ask.',
    `In the sandbox, resume the run with the option: ${resumeCommand(unitDirectory, true)}`,
    "On the host, allow the refused calls in the harness's settings instead.",
  ];
}

/**
 * What the command prints last, when a run ends: the steps that ran, how the run ended, the tool calls the harness
 * refused for lack of permission that stopped it, what the last step's outcome holds, the findings each repeat left
 * open, the items for after the run of every step, and where the run and the reviewer's findings are.
 *
 * @param {Ran[]} ran
 * @param {End} end
 * @param {Ran[]} unfixed
 * @param {{
 *   runDirectory: string,
 *   unitDirectory: string,
 *   ownDirectory: string,
 *   responsePath: string | undefined,
 *   errorPath: string | undefined,
 *   responsePaths?: Map<number, string>,
 *   skipPermissions: boolean,
 * }} where `responsePath` is the file of the final response of the step that ran last, and `responsePaths` that of
 *   each step of a group, by its number
 * @returns {string}
 */
export function endReport(
  ran,
  end,
  unfixed,
  { runDirectory, unitDirectory, ownDirectory, responsePath, errorPath, responsePaths, skipPermissions },
) {
  const responsePathOf = (/** @type {number} */ number) => responsePaths?.get(number) ?? responsePath;
  const report = [
    ranTable(ran),
    '',
    endLine(end),
    ...harnessLines(end, { unitDirectory, errorPath, skipPermissions }),
    ...refusedLines(ran, end, unitDirectory, skipPermissions),
    ...lastStepLines(/** @type {Ran} */ (ran.at(-1)), end, responsePathOf),
    ...unfixedLines(unfixed),
    ...afterwardsLines(ran),
    '',
    `The run's directory: ${runDirectory}/`,
    `The reviewer's findings are under .reviews/${ownDirectory}/.`,
    '',
  ].join('\n');
  // Escaped as a whole, so that no part taken from a step or its harness can be left out.
  return visibleText(report);
}

/**
 * The time of a followed item, in UTC, as `14:03:27`.
 *
 * @param {number} time milliseconds since the epoch
 * @returns {string}
 */
export function clockTime(time) {
  return new Date(time).toISOString().slice(11, 19);
}

/** The most of a command's first line a call's label holds, in code points. */
const COMMAND_LENGTH = 100;

/**
 * The text a tool call is labelled by, as the harness gave it: the first of its description, the path it acts on, the
 * pattern it searches for and the first line of its command, cut to `COMMAND_LENGTH` code points, that is not empty,
 * or `undefined` for none.
 *
 * @param {Extract<Followed, { kind: 'call' }>} call
 * @returns {string | undefined}
 */
function labelSource({ description, path, pattern, command }) {
  const firstLine = command === undefined ? undefined : Array.from(command.split('\n')[0]).slice(0, COMMAND_LENGTH);
  return [description, path, pattern, firstLine?.join('')].find((text) => text !== undefined && text !== '');
}

/**
 * `text` on one line, a line feed written as `\n` and a carriage return as `\r`.
 *
 * @param {string} text
 * @returns {string}
 */
export function oneLine(text) {
  return text.replaceAll('\n', '\\n').replaceAll('\r', '\\r');
}

/**
 * The label of a tool call as the followed file holds it: its text on one line, as `oneLine` writes it.
 *
 * @param {Extract<Followed, { kind: 'call' }>} call
 * @returns {string | undefined}
 */
export function callLabel(call) {
  const source = labelSource(call);
  return source === undefined ? undefined : oneLine(source);
}

/**
 * A tool call as one line of text to print: the tool's name, and its label after a space, or the name alone for a
 * call without a label. A carriage return is written as every other control character is, and not as in `callLabel`.
 *
 * @param {Extract<Followed, { kind: 'call' }>} call
 * @returns {string}
 */
export function callText(call) {
  const label = labelSource(call)?.replaceAll('\n', '\\n');
  return visibleText(`${call.tool}${label === undefined ? '' : ` ${label}`}`);
}

/**
 * A followed item as it is printed, with no line break after it: a text message in full after its time, and a tool
 * call as one dimmed line, so that the messages stand out.
 *
 * @param {Followed} item
 * @param {string} time the item's time, as `clockTime` gives it
 * @param {number} [number] the number of the step, of a step of a group, which the item then names so that the items
 *   of steps that run at the same time can be told apart
 * @returns {string}
 */
export function followedText(item, time, number) {
  const label = number === undefined ? '' : `step ${number} `;
  if (item.kind === 'text') return `${label}${time} ${visibleText(item.text.replace(/\n+$/, ''))}`;
  return `\x1b[2m${label}${time} → ${callText(item)}\x1b[22m`;
}

/**
 * The line of the followed file for one item: a JSON object and a line break. The label is of the same text as the
 * one the terminal prints, so that the two cannot drift apart, and `JSON.stringify` writes a line break of a text as
 * `\n`, so the line holds none but its last.
 *
 * @param {Followed} item
 * @param {string} instant the item's time, as `instantOf` gives it
 * @returns {string}
 */
export function followedLine(item, instant) {
  const object =
    item.kind === 'text'
      ? { time: instant, kind: 'text', text: item.text }
      : { time: instant, kind: 'call', tool: item.tool, label: callLabel(item) ?? null };
  return `${JSON.stringify(object)}\n`;
}

/**
 * A followed item with its time known.
 *
 * @typedef {import('./agentrite-headless.mjs').Followed & { time: number }} Timed
 */

/**
 * The items with the time each is followed at: the time the harness gave, or what `now` gives for an item it gave
 * none for. The terminal and the followed file take the same instant of an item because it is set once, here.
 *
 * @param {Followed[]} items
 * @param {() => number} now
 * @returns {Timed[]}
 */
export function timedItems(items, now) {
  return items.map((item) => ({ ...item, time: item.time ?? now() }));
}

/**
 * The printer of one step: it writes the items followed of the step as they are made known, each text message
 * between blank lines, one blank line between two of them, and the calls on consecutive lines. The first item has no
 * blank line before it, as the frame it follows ends in one.
 *
 * @param {(text: string) => void} write
 * @returns {(items: Timed[], number?: number) => void} the printer, given the number of the step for a step of a
 *   group
 */
export function followPrinter(write) {
  // The printer starts as though a blank line was just written: the frame the step's first item follows ends in one.
  let afterBlank = true;
  return (items, number) => {
    for (const item of items) {
      const text = followedText(item, clockTime(item.time), number);
      if (item.kind === 'call') write(`${text}\n`);
      else write(`${afterBlank ? '' : '\n'}${text}\n\n`);
      afterBlank = item.kind === 'text';
    }
  };
}

/**
 * What the command prints on standard output while it runs a definition: the opening line of a resume, the line
 * before a step, the items followed of the step, the line after it, and the end report.
 *
 * @typedef {object} RunOutput
 * @property {(line: string) => void} opening
 * @property {(line: string, grouped?: boolean) => void} started `grouped` is true for a step of a group
 * @property {(items: Timed[], number?: number) => void} items `number` is that of a step of a group
 * @property {(line: string, grouped?: boolean) => void} ended
 * @property {(text: string) => void} report
 */

/**
 * The output without `--follow`: the lines of the steps, a blank line and the end report, and nothing of the items.
 *
 * @param {(text: string) => void} write
 * @returns {RunOutput}
 */
export function plainOutput(write) {
  return {
    opening: (line) => write(`${line}\n`),
    started: (line) => write(`${line}\n`),
    items: () => {},
    ended: (line) => write(`${line}\n`),
    report: (text) => write(`\n${text}`),
  };
}

const RULE_WIDTH = 80;

/** The rule that opens a frame of the command's own output. */
export const OPENING_RULE = '==== agentrite '.padEnd(RULE_WIDTH, '=');

/** The rule that closes a frame of the command's own output. */
export const CLOSING_RULE = '='.repeat(RULE_WIDTH);

/**
 * The output with `--follow`: as `plainOutput`, with the items of each step printed between its two lines, and the
 * command's own lines in frames. The line a step starts with has a frame of its own when it is the first step, which
 * the opening line of a resume shares, the line a step ends with shares one with the line the next step starts with,
 * and the line the last step ends with shares one with the end report. The line a step of a group starts with and the
 * line it ends with each have a frame of their own, since steps that run at the same time end in any order. No frame
 * is open while a step runs, so what the harness prints on standard error then stands outside one.
 *
 * @param {(text: string) => void} write
 * @returns {RunOutput}
 */
export function framedOutput(write) {
  let tail = '';
  let open = false;
  const put = (/** @type {string} */ text) => {
    write(text);
    tail = (tail + text).slice(-2);
  };
  const openFrame = () => {
    if (open) return;
    if (tail !== '' && tail !== '\n\n') put('\n');
    put(`${OPENING_RULE}\n`);
    open = true;
  };
  let print = followPrinter(put);
  // The items of the steps of a group share one printer, so that no two of them stand without a blank line between.
  let groupPrint = followPrinter(put);
  const closeFrame = () => {
    put(`${CLOSING_RULE}\n\n`);
    open = false;
    print = followPrinter(put);
    groupPrint = followPrinter(put);
  };
  return {
    opening: (line) => {
      openFrame();
      put(`${line}\n`);
    },
    started: (line) => {
      openFrame();
      put(`${line}\n`);
      closeFrame();
    },
    items: (items, number) => (number === undefined ? print(items) : groupPrint(items, number)),
    ended: (line, grouped = false) => {
      openFrame();
      put(`${line}\n`);
      if (grouped) closeFrame();
    },
    report: (text) => {
      openFrame();
      put(`\n${text}${CLOSING_RULE}\n`);
      open = false;
    },
  };
}

/** How `orchestrate` is run. */
export const ORCHESTRATE_FORM =
  'usage: agentrite orchestrate <unit> [--definition <file>] [--resume [--stale] [--prompt <text>]] ' +
  '[--role <name>=<harness>/<model>[,<effort>]] [--rounds <name>=<count>] [--skip-permissions] [--follow]';

/**
 * @returns {string}
 */
export function orchestrateUsage() {
  return [
    ORCHESTRATE_FORM,
    '',
    '  <unit>               a unit, a directory of changes/, by its name or by the four digits its name opens',
    '                       with. It is approved, and with --resume approved or in progress',
    '  --definition <file>  the definition to run, in the place of the one orchestrator in agentrite.json names:',
    '                       a path relative to the project root, or absolute',
    '  --resume             resume the latest run of the unit on the branch checked out, which stopped for the',
    '                       human, by running again the step that stopped it, or, with --rounds for a repeat that',
    '                       ran out, by going on with its next round and rerunning no step',
    '  --stale              with --resume, resume the latest run when it is stale, one that ended without writing',
    '                       its end, by running again the step it was at, or every step of its group. Make sure',
    '                       first that neither the command of that run nor the harness of a step of it still runs',
    '  --prompt <text>      with --resume, the words of the human to every step the resume starts with: the steps',
    '                       it reruns, or the steps of the first item of the new round, when it reruns none',
    '  --role <name>=<harness>/<model>[,<effort>]',
    '                       for this run, the step of that name runs on that harness and model, at that effort or',
    '                       at none, in the place of its own. Once for each step, with a new run, not with',
    '                       --resume. The resumes of the run keep it',
    '  --rounds <name>=<count>',
    '                       for this run, the repeat of that name runs <count> rounds at most in the place of its',
    '                       times. <count> is greater than its limit. Once for each repeat, with a new run and with',
    '                       --resume, and kept by the resumes of the run',
    '  --skip-permissions   given to the agentrite run of every step, so that no harness asks permission.',
    '                       Meant for the sandbox',
    "  --follow             print each step's messages and tool calls while it runs",
  ].join('\n');
}

const ORCHESTRATE_OPTIONS = /** @type {const} */ ({
  definition: { type: 'string' },
  resume: { type: 'boolean' },
  stale: { type: 'boolean' },
  prompt: { type: 'string' },
  role: { type: 'string', multiple: true },
  rounds: { type: 'string', multiple: true },
  'skip-permissions': { type: 'boolean' },
  follow: { type: 'boolean' },
});

const ORCHESTRATE_VALUES = {
  definition: 'a file',
  prompt: 'a text',
  role: 'a name, a harness and a model',
  rounds: 'a name and a count',
};

/**
 * The arguments of `orchestrate`. What it throws holds the usage: alone when there is no argument at all, and
 * otherwise after a line that names the first argument the command does not take. It takes no `--`, since it passes
 * nothing on to a harness. `--stale` and `--prompt` are taken only with `--resume`.
 *
 * @param {string[]} args
 * @returns {{
 *   unit: string,
 *   definition: string | undefined,
 *   skipPermissions: boolean,
 *   follow: boolean,
 *   resume: boolean,
 *   stale: boolean,
 *   prompt: string | undefined,
 *   overrides: import('./agentrite-definition.mjs').Overrides,
 *   rounds: Rounds,
 * }}
 */
export function parseOrchestrateArgs(args) {
  if (args.length === 0) throw new Error(orchestrateUsage());
  // Not strict, so that an option the command does not take is named in the kit's words and not in node's.
  const { values, positionals, tokens } = parseArgs({
    args,
    options: ORCHESTRATE_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const error =
    tokensError(tokens) ??
    (positionals.length === 0 ? 'no unit given' : undefined) ??
    (values.stale !== undefined && values.resume !== true ? '--stale is taken only with --resume' : undefined) ??
    (values.prompt !== undefined && values.resume !== true ? '--prompt is taken only with --resume' : undefined);
  if (error !== undefined) throw new Error(`${error}\n${orchestrateUsage()}`);
  const overrides = overridesOf(/** @type {string[] | undefined} */ (values.role) ?? []);
  if (typeof overrides === 'string') throw new Error(`${overrides}\n${orchestrateUsage()}`);
  const rounds = roundsOf(/** @type {string[] | undefined} */ (values.rounds) ?? []);
  if (typeof rounds === 'string') throw new Error(`${rounds}\n${orchestrateUsage()}`);
  return {
    unit: positionals[0],
    definition: /** @type {string | undefined} */ (values.definition),
    skipPermissions: values['skip-permissions'] === true,
    follow: values.follow === true,
    resume: values.resume === true,
    stale: values.stale === true,
    prompt: /** @type {string | undefined} */ (values.prompt),
    overrides,
    rounds,
  };
}

const NAME_FORM = new RegExp(`^${NAME_PATTERN}$`);

/**
 * The override one value of `--role` gives, with the name of its step, or `undefined` when the value is not of the
 * form. The first `=` and the first `/` after it split it, since a model's id may hold either, and the effort follows
 * the last `,`.
 *
 * @param {string} value
 * @returns {[string, import('./agentrite-definition.mjs').Override] | undefined}
 */
function overrideOf(value) {
  const equals = value.indexOf('=');
  const slash = value.indexOf('/', equals + 1);
  if (equals === -1 || slash === -1) return undefined;
  const [name, harness, rest] = [value.slice(0, equals), value.slice(equals + 1, slash), value.slice(slash + 1)];
  const comma = rest.lastIndexOf(',');
  const model = comma === -1 ? rest : rest.slice(0, comma);
  const effort = comma === -1 ? null : rest.slice(comma + 1);
  if (!NAME_FORM.test(name) || harness === '' || model === '' || effort === '') return undefined;
  return [name, { harness, model, effort }];
}

/**
 * The overrides the values of `--role` give, by the name of a step, in the order given, or what is wrong with the
 * first of them: a value not of the form, or a name given twice.
 *
 * @param {string[]} values
 * @returns {import('./agentrite-definition.mjs').Overrides | string}
 */
function overridesOf(values) {
  /** @type {import('./agentrite-definition.mjs').Overrides} */ const overrides = {};
  for (const value of values) {
    const given = overrideOf(value);
    if (given === undefined) {
      return (
        `--role takes <name>=<harness>/<model>[,<effort>], a name of ${NAME_WORDS}, then =, a harness, /, a model, ` +
        `and optionally , and an effort, none of them empty, and was given ${value}`
      );
    }
    const [name, override] = given;
    if (Object.hasOwn(overrides, name)) return `--role is given twice for the step ${name}`;
    overrides[name] = override;
  }
  return overrides;
}

const ROUNDS_VALUE = new RegExp(`^(${NAME_PATTERN})=(\\d+)$`);

/**
 * The round limits the values of `--rounds` give, by the name of a repeat, or what is wrong with the first of them: a
 * value that is not a name, `=` and a whole number of one or more in decimal digits, or a name given twice.
 *
 * @param {string[]} values
 * @returns {Rounds | string}
 */
function roundsOf(values) {
  /** @type {Rounds} */ const rounds = {};
  for (const value of values) {
    const match = ROUNDS_VALUE.exec(value);
    if (match === null || Number(match[2]) < 1) {
      return (
        `--rounds takes <name>=<count>, a name of ${NAME_WORDS}, then =, then a whole number of one or more ` +
        `in decimal digits, and was given ${value}`
      );
    }
    if (Object.hasOwn(rounds, match[1])) return `--rounds is given twice for the repeat ${match[1]}`;
    rounds[match[1]] = Number(match[2]);
  }
  return rounds;
}

/**
 * What is wrong with the first token of the arguments that the command does not take, or `undefined`: an option it
 * does not take, or one given wrongly, a `--`, or a word after the unit.
 *
 * @param {ReturnType<typeof parseArgs>['tokens']} tokens
 * @returns {string | undefined}
 */
function tokensError(tokens) {
  let units = 0;
  for (const token of tokens ?? []) {
    if (token.kind === 'option') {
      const error = optionError(ORCHESTRATE_OPTIONS, ORCHESTRATE_VALUES, token);
      if (error !== undefined) return error;
    } else if (token.kind === 'option-terminator') {
      return 'unexpected argument: --';
    } else {
      units += 1;
      if (units > 1) return `unexpected argument: ${token.value}`;
    }
  }
  return undefined;
}
