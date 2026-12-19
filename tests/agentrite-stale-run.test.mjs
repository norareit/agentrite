// The pure parts of `--resume --stale`: the refusals on the state of the latest run, the numbers of the steps of a
// group a stale run was at, and the words its reruns are told.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STALE_RESUMED } from '../scripts/agentrite-outcome.mjs';
import { resumeRefusal, staleGroupNumbers } from '../scripts/agentrite-runs.mjs';

test('the words of a stale resume are two sentences on one line', () => {
  assert.equal(
    STALE_RESUMED,
    "The human resumed the run of AgentRite's orchestrator after the run ended without an end of its own, at this " +
      'step or at a step of the same group. What the run did until then may stand in the tree.',
  );
  assert.ok(!STALE_RESUMED.includes('\n'));
});

const RUN = '.orchestrator/0029-x/2026-10-21T10:00:00Z';
const HEAD = 'step 2, round 1 of 3, reviewer, opencode, gpt';
const listed = (state, overrides = {}) => ({
  unit: '0029-x',
  variant: null,
  directory: RUN,
  state,
  head: HEAD,
  heartbeat: '2026-10-21T10:00:00Z',
  ended: null,
  ...overrides,
});

const RESUME_TAKES = 'A resume takes a run that ended with the status 3, which a run does when it stops for the human';
const STALE_TAKES =
  '--resume --stale takes a stale run, and a run is stale once it has had no sign of life for 60 seconds';
const STALE_HINT =
  'npx agentrite orchestrate 0029-x --resume --stale resumes it, once you have made sure that neither the command of ' +
  'that run nor the harness of a step of it still runs';
const noStep = (which) =>
  'It was at no step yet, so there is nothing of it to resume. Once its directory is removed, the run before it, ' +
  `when there is one, is the latest of the unit 0029-x ${which}`;
const ENDED_TAKES = '--resume --stale takes a stale run, and this one has ended';
const WITHOUT_STALE = 'npx agentrite orchestrate 0029-x --resume, without --stale, resumes it';

const refusal = (state, detail, ...lines) => [`the latest run, ${RUN}/, is ${state}: ${detail}`, ...lines].join('\n');
const SINCE = 'no sign of life since 2026-10-21T10:00:00Z';

test('the refusal of each state of the latest run, without --stale and with it', () => {
  for (const [variant, which] of [
    [null, 'without a variant'],
    ['opus', 'on the variant opus'],
  ]) {
    const run = (state, overrides) => listed(state, { variant, ...overrides });
    const atStep = run('stale');
    const atNone = run('stale', { head: null });
    const ended = (status) => run('ended', { ended: { status, line: 'It ended.', error: null } });
    const stale = refusal('stale', `${SINCE}, at ${HEAD}`);
    const none = refusal('stale', `${SINCE}, before its first step`);
    for (const [given, isStale, expected] of [
      [run('running'), false, refusal('running', HEAD, RESUME_TAKES)],
      [run('running'), true, refusal('running', HEAD, STALE_TAKES)],
      [atStep, false, `${stale}\n${RESUME_TAKES}\n${STALE_HINT}`],
      [atStep, true, undefined],
      [atNone, false, `${none}\n${noStep(which)}`],
      [atNone, true, `${none}\n${noStep(which)}`],
      [ended(3), false, undefined],
      [ended(3), true, refusal('ended', 'It ended.', ENDED_TAKES, WITHOUT_STALE)],
      [ended(0), false, refusal('ended', 'It ended.', RESUME_TAKES)],
      [ended(0), true, refusal('ended', 'It ended.', ENDED_TAKES)],
      [ended(1), false, refusal('ended', 'It ended.', RESUME_TAKES)],
      [ended(1), true, refusal('ended', 'It ended.', ENDED_TAKES)],
    ]) {
      assert.equal(resumeRefusal(given, isStale), expected, `${given.state} ${given.head} ${isStale} ${which}`);
    }
  }
});

const member = (model) => ({ role: 'reviewer', harness: 'opencode', model });
const GROUP = [member('a'), member('b'), member('c')];
const entry = (number, model, asked = false) => ({ number, role: 'reviewer', harness: 'opencode', model, asked });
const FIRST = [entry(4, 'a'), entry(5, 'b'), entry(6, 'c')];
const state = (number, place, asked, steps) => ({ at: { number, place, asked }, steps });

test('the numbers of a group are worked out from the step a stale run was at', () => {
  for (const [name, given] of [
    ['at the first step', state(4, 0, false, FIRST.slice(0, 1))],
    ['at the last step', state(6, 2, false, FIRST)],
    ['at an ask again, the first asked too', state(8, 1, true, [...FIRST, entry(7, 'a', true), entry(8, 'b', true)])],
    ['at an ask again, the first not asked', state(7, 1, true, [...FIRST, entry(7, 'b', true)])],
    [
      'with the same step in an earlier round',
      state(7, 1, true, [entry(0, 'a'), entry(1, 'b'), entry(2, 'c'), ...FIRST, entry(7, 'b', true)]),
    ],
    ['with the first step kept by a resume', state(5, 1, false, [entry(5, 'b')])],
    ['at an ask again with the first step kept', state(7, 1, true, [entry(5, 'b'), entry(7, 'b', true)])],
  ]) {
    assert.deepEqual(staleGroupNumbers(given, GROUP, []), [4, 5, 6], name);
  }
});

const files = (withoutOutcome, numbers) =>
  numbers.flatMap((number) => [
    `0${number}-reviewer.followed.jsonl`,
    ...(withoutOutcome.includes(number) ? [] : [`0${number}-reviewer.outcome.json`]),
  ]);

test('the numbers of a group of a run that holds no steps are read from the names of its files', () => {
  for (const [name, number, names] of [
    ['no place before asked', 7, files([6, 7], [4, 5, 6, 7])],
    ['one of them asked', 8, files([4, 6, 8], [4, 5, 6, 7, 8])],
    ['both asked', 9, files([4, 5, 6, 9], [4, 5, 6, 7, 8, 9])],
  ]) {
    const given = { at: { number, item: 1, place: 2, asked: true } };
    assert.deepEqual(staleGroupNumbers(given, GROUP, names), [4, 5, 6], name);
  }
});

test('a step of a group that failed with no outcome, and was not asked again, does not shift its numbers', () => {
  for (const [name, number, names] of [
    ['the first failed, the group at the start of the run', 4, files([0, 1, 2, 4], [0, 1, 2, 3, 4])],
    ['the second failed, after a step with an outcome', 8, files([4, 5, 6, 8], [3, 4, 5, 6, 7, 8])],
  ]) {
    const first = name.startsWith('the first') ? 0 : 4;
    const given = { at: { number, item: first === 0 ? 0 : 1, place: 2, asked: true } };
    assert.deepEqual(staleGroupNumbers(given, GROUP, names), [first, first + 1, first + 2], name);
  }
});

test('a step before the group of another role is not counted among its steps', () => {
  const names = ['00-planner.followed.jsonl', '00-planner.outcome.json', ...files([1, 2, 3, 4], [1, 2, 3, 4])];

  assert.deepEqual(staleGroupNumbers({ at: { number: 4, item: 1, place: 2, asked: true } }, GROUP, names), [1, 2, 3]);
});

test('the step a stale run asked again is one with no outcome, so a step with one does not shift the group', () => {
  const given = { at: { number: 4, item: 1, place: 2, asked: true } };

  assert.deepEqual(staleGroupNumbers(given, GROUP, files([1, 3, 4], [0, 1, 2, 3, 4])), [1, 2, 3]);
});

test('the numbers of a group leave one for each item of the definition before it', () => {
  const given = { at: { number: 4, item: 1, place: 2, asked: true } };

  assert.deepEqual(staleGroupNumbers(given, GROUP, files([1, 2, 3, 4], [0, 1, 2, 3, 4])), [1, 2, 3]);
});
