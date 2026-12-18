// The command: the prompts of the steps, the lines of requirement 14, the review-merger, the ask again and the refused
// calls in the end report.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { askAgainRequest, readOutcome } from '../scripts/agentrite-outcome.mjs';
import {
  BLOCKING,
  DONE,
  MINOR,
  UNIT,
  UUID,
  claudePrinted,
  opencodePrinted,
  project,
  responseOf,
} from './orchestrate-project.mjs';
import {
  NOT_JSON,
  LABEL_FOR_FINDING,
  LABEL_FAULT,
  claudeRefusing,
  answerDefault,
  runDirectoryOf,
  stepLines,
  REQUEST_LINE,
  IMPLEMENTER_PROMPT,
  NO_BLOCK,
  PLAN_DENIAL,
  NEEDS_HUMAN,
  RESUME_LINES,
  reportFromEnd,
} from './orchestrate-helpers.mjs';

const OPENCODE_REFUSAL =
  'This non-interactive run cannot ask the user for permission, so the request was rejected. ' +
  'Continue without this action.';

// What OpenCode prints for a call of `tool` that it refused for lack of permission.
function opencodeRefused(tool, input) {
  const state = { status: 'error', input, error: OPENCODE_REFUSAL };
  const part = { messageID: 'msg_1', sessionID: 'ses_test', id: 'prt_t', type: 'tool', tool, state };
  return `${JSON.stringify({ type: 'tool_use', sessionID: 'ses_test', part })}\n`;
}

test('a run whose every item ends runs the default definition and exits 0', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answerDefault(answer, [{ summary: 'Planned.' }, { summary: 'Built.' }, { summary: 'Reviewed.' }]);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const lines = stepLines(result.stdout);
  assert.equal(lines.length, 6);
  assert.equal(lines[0], 'step 0, planner, claude, claude-opus-5-5, effort medium: started');
  assert.match(lines[1], /^step 0, planner, claude, claude-opus-5-5, effort medium: done after 0m 0\ds$/);
  assert.equal(lines[2], 'step 1, round 1 of 3, implementer, claude, claude-sonnet-5-5, effort medium: started');
  assert.equal(lines[4], 'step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high: started');
  assert.match(lines[5], /^step 2, round 1 of 3, reviewer, opencode, openai\/gpt-6\.2-sol, effort high: done after /);

  const run = runDirectoryOf(base);
  assert.ok(
    result.stdout.endsWith(
      '\nThe run ran every item of the definition to its end.\nSummary: Reviewed.\n\n' +
        `The run's directory: ${run.name}/\nThe reviewer's findings are under .reviews/${UNIT}/.\n`,
    ),
    result.stdout,
  );

  const [planner, implementer, reviewer] = calls();
  assert.equal(calls().length, 3);
  assert.equal(planner.harness, 'claude');
  assert.deepEqual(planner.options.slice(0, 8), [
    '--print',
    '--agent',
    'planner',
    '--model=claude-opus-5-5',
    '--effort=medium',
    '--output-format',
    'stream-json',
    '--verbose',
  ]);
  assert.equal(planner.options[8], '--session-id');
  assert.match(planner.options[9], UUID);
  assert.ok(implementer.options.includes('--model=claude-sonnet-5-5'));
  assert.equal(implementer.options[implementer.options.indexOf('--model=claude-sonnet-5-5') + 1], '--effort=medium');
  assert.ok(planner.prompt.startsWith(`The unit is changes/${UNIT}/.\n\n${REQUEST_LINE}, and reads`), planner.prompt);
  assert.ok(implementer.prompt.startsWith(`The unit is changes/${UNIT}/.\n\n${IMPLEMENTER_PROMPT}\n\n`));
  assert.ok(implementer.prompt.includes(`${REQUEST_LINE}, in round 1 of a repeat of at most 3 rounds, and reads`));
  assert.equal(reviewer.harness, 'opencode');
  assert.deepEqual(reviewer.options, [
    'run',
    '--standalone',
    '--agent',
    'reviewer',
    '--model=openai/gpt-6.2-sol#high',
    '--format',
    'json',
  ]);
  assert.ok(reviewer.prompt.includes(`${REQUEST_LINE}, in round 1 of a repeat of at most 3 rounds, and reads`));

  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-planner.followed.jsonl',
    '00-planner.outcome.json',
    '01-implementer.followed.jsonl',
    '01-implementer.outcome.json',
    '02-reviewer.followed.jsonl',
    '02-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  assert.equal(read(`${run.name}/definition.json`), read('node_modules/agentrite/orchestrator.json'));
  assert.deepEqual(JSON.parse(read(`${run.name}/00-planner.outcome.json`)), { ...DONE, summary: 'Planned.' });
  const state = JSON.parse(read(`${run.name}/state.json`));
  assert.equal(state.unit, UNIT);
  assert.equal(state.definition, 'node_modules/agentrite/orchestrator.json');
  assert.equal(state.branch, null);
  assert.deepEqual(state.at, { number: 2, item: 1, round: { at: 1, of: 3 }, index: 1, place: null, asked: false });
  assert.deepEqual(state.sessions, [
    { role: 'planner', harness: 'claude', model: 'claude-opus-5-5', session: planner.options[9] },
    { role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', session: implementer.options[9] },
    { role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.2-sol', session: 'ses_test' },
  ]);
  const line = 'The run ran every item of the definition to its end.';
  assert.deepEqual(state.ended, { status: 0, line, error: null, ranOut: false });
});

// 0125 R13: what the steps of a round with the review-merger are told.

const MERGED_SENTENCE =
  'The review-merger merges your review of this round, so make it a source review, a review made for merging, as ' +
  'your role file says.';
const FINDINGS_SENTENCE =
  'Give as "findings" the open findings of the merged review, each by its label in the merged review, with whether ' +
  'it blocks.';

test('the reviewers whose review is merged and the review-merger are told so in their prompts, no other step', (t) => {
  const { write, read, agentrite, answer, calls } = project(t);
  const settings = JSON.parse(read('agentrite.json'));
  settings.roles['review-merger'] ??= 'node_modules/agentrite/roles/review-merger.md';
  write('agentrite.json', JSON.stringify(settings, null, 2));
  assert.equal(agentrite('refresh').status, 0);
  const own = { prompt: 'Review it.' };
  write(
    'definitions/merging.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 1,
            steps: [
              { role: 'implementer', harness: 'claude', model: 'm' },
              { role: 'reviewer', harness: 'claude', model: 'opus', ...own },
              { role: 'reviewer', harness: 'opencode', model: 'gpt' },
              { role: 'review-merger', harness: 'claude', model: 'opus', prompt: 'Merge them.' },
            ],
          },
        },
        { role: 'planner', harness: 'claude', model: 'm' },
      ],
    }),
  );
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(responseOf(DONE)));
  answer(3, opencodePrinted(responseOf(DONE)));
  answer(4, claudePrinted(responseOf(DONE)));
  answer(5, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/merging.json');

  assert.equal(result.status, 0, result.stderr);
  const [implementer, first, second, merger, planner] = calls().map(({ prompt }) => prompt);
  assert.ok(
    first.includes(`Review it.\n\n${MERGED_SENTENCE}\n\n${REQUEST_LINE}`),
    `C25 of CONTRACTS.md: a reviewer whose review is merged is asked for a source review in its prompt: ${first}`,
  );
  assert.ok(
    second.includes(`\n\n${MERGED_SENTENCE}\n\n${REQUEST_LINE}`),
    `C25 of CONTRACTS.md: every reviewer whose review is merged is asked for a source review: ${second}`,
  );
  assert.ok(
    merger.includes(`Merge them.\n\n${FINDINGS_SENTENCE}\n\n${REQUEST_LINE}`),
    `C25 of CONTRACTS.md: the review-merger is given the request of its findings in its prompt: ${merger}`,
  );
  assert.ok(
    !merger.includes(MERGED_SENTENCE),
    `C25 of CONTRACTS.md: the review-merger is not asked for a source review: ${merger}`,
  );
  for (const prompt of [implementer, planner]) {
    assert.ok(
      !prompt.includes(MERGED_SENTENCE) && !prompt.includes(FINDINGS_SENTENCE),
      `C25 of CONTRACTS.md: no other step is given these requests: ${prompt}`,
    );
  }
});

test('two reviewers on one harness and two models keep their sessions apart, with the model in state.json', (t) => {
  const { write, agentrite, answer, calls, read, base } = project(t);
  write(
    'definitions/two.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 2,
            steps: [
              { role: 'reviewer', harness: 'claude', model: 'opus' },
              { role: 'reviewer', harness: 'claude', model: 'sonnet' },
            ],
          },
        },
      ],
    }),
  );
  for (const number of [1, 2, 3, 4]) answer(number, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/two.json');

  assert.equal(result.status, 0, result.stderr);
  const ids = calls().map(({ options }) => options[options.indexOf('--session-id') + 1]);
  assert.equal(new Set(ids.slice(0, 2)).size, 2);
  const resumed = calls().map(({ options }) => options[options.indexOf('--resume') + 1]);
  assert.deepEqual(resumed.slice(2), ids.slice(0, 2));
  const state = JSON.parse(read(`${runDirectoryOf(base).name}/state.json`));
  assert.deepEqual(
    state.sessions.map((session) => Object.keys(session)),
    [
      ['role', 'harness', 'model', 'session'],
      ['role', 'harness', 'model', 'session'],
    ],
  );
  assert.deepEqual(
    state.sessions.map(({ model }) => model),
    ['opus', 'sonnet'],
  );
});

// R7, R10, R11, R14, R17 of unit 0076

test('a run whose steps leave items for after the run exits 0, and gives them grouped by step', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  const built = ['Check the new action in a running IDE', 'Check it on Windows'];
  answerDefault(answer, [{}, { afterwards: built }, { afterwards: ['Check the dialog on macOS'] }]);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 3);
  const run = runDirectoryOf(base);
  assert.ok(
    result.stdout.endsWith(
      '\nThe run ran every item of the definition to its end.\nSummary: Did it.\nAfter the run:\n' +
        '  step 1, round 1 of 3, implementer:\n    - Check the new action in a running IDE\n' +
        '    - Check it on Windows\n  step 2, round 1 of 3, reviewer:\n    - Check the dialog on macOS\n\n' +
        `The run's directory: ${run.name}/\nThe reviewer's findings are under .reviews/${UNIT}/.\n`,
    ),
    result.stdout,
  );
  assert.deepEqual(JSON.parse(read(`${run.name}/01-implementer.outcome.json`)).afterwards, built);
  assert.deepEqual(JSON.parse(read(`${run.name}/02-reviewer.outcome.json`)).afterwards, ['Check the dialog on macOS']);
  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-planner.followed.jsonl',
    '00-planner.outcome.json',
    '01-implementer.followed.jsonl',
    '01-implementer.outcome.json',
    '02-reviewer.followed.jsonl',
    '02-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
});

test('a run whose repeat ends at its first round goes on with the item after the repeat', (testContext) => {
  const { base, write, agentrite, answer, calls } = project(testContext);
  write(
    'definitions/after.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 3,
            until: 'no-blocking-findings',
            steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }],
          },
        },
        { role: 'planner', harness: 'claude', model: 'claude-opus-5-5' },
      ],
    }),
  );
  answer(1, opencodePrinted(responseOf({ ...DONE, findings: [MINOR] })));
  answer(2, claudePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/after.json');

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(
    calls().map((call) => [call.harness, call.options[call.harness === 'opencode' ? 3 : 2]]),
    [
      ['opencode', 'reviewer'],
      ['claude', 'planner'],
    ],
  );
  assert.equal(stepLines(result.stdout)[2], 'step 1, planner, claude, claude-opus-5-5: started');
  assert.ok(readdirSync(runDirectoryOf(base).path).includes('01-planner.outcome.json'));
});

// Unit 0087, R11
test('a run whose repeat with until no-findings ends on non-blocking findings exits 0, listing them', (testContext) => {
  const { write, agentrite, answer, calls } = project(testContext);
  write(
    'definitions/until.json',
    JSON.stringify({
      steps: [
        {
          repeat: {
            name: 'review',
            times: 2,
            until: 'no-findings',
            steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }],
          },
        },
      ],
    }),
  );
  for (const number of [1, 2]) answer(number, opencodePrinted(responseOf({ ...DONE, findings: [MINOR] })));

  const result = agentrite('orchestrate', '0029', '--definition', 'definitions/until.json');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 2);
  assert.ok(
    result.stdout.includes('\nNon-blocking findings still open after step 1:\n  C1: A name could be clearer\n'),
    result.stdout,
  );
});

test(
  'a run whose repeat runs out exits 3, with the open findings and the rounds, the sessions continued',
  (testContext) => {
    const { agentrite, answer, calls } = project(testContext);
    const blocking = { findings: [BLOCKING, MINOR] };
    answerDefault(answer, [{}, {}, blocking, {}, blocking, {}, { ...blocking, summary: 'Still blocked.' }]);

    const result = agentrite('orchestrate', '0029');

    assert.equal(result.status, 3, result.stderr);
    assert.equal(stepLines(result.stdout).length, 14);
    assert.ok(
      result.stdout.includes(
        '\nStep 6 stopped the run: the repeat ran its 3 rounds, and its until did not hold after the last.\n' +
          'Summary: Still blocked.\nBlocking findings still open:\n  S1: R1 is not met\n\n',
      ),
      result.stdout,
    );
    const made = calls();
    assert.equal(made.length, 7);
    const session = made[1].options.at(-1);
    assert.equal(made[1].options.at(-2), '--session-id');
    for (const later of [made[3], made[5]]) assert.deepEqual(later.options.slice(-2), ['--resume', session]);
    assert.deepEqual(made[2].options.slice(-2), ['--format', 'json']);
    for (const later of [made[4], made[6]]) assert.deepEqual(later.options.slice(-2), ['--session', 'ses_test']);
    assert.ok(made[3].prompt.includes('in round 2 of a repeat of at most 3 rounds'));
    assert.ok(made[6].prompt.includes('in round 3 of a repeat of at most 3 rounds'));
  },
);

test('a Claude Code session that prints another id is resumed by the id it printed', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  const blocking = responseOf({ ...DONE, findings: [BLOCKING] });
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(responseOf(DONE), 'printed-by-the-second'));
  answer(3, opencodePrinted(blocking));
  answer(4, claudePrinted(responseOf(DONE), 'printed-by-the-fourth'));
  answer(5, opencodePrinted(blocking));
  answer(6, claudePrinted(responseOf(DONE)));
  answer(7, opencodePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.deepEqual(made[3].options.slice(-2), ['--resume', 'printed-by-the-second']);
  assert.deepEqual(made[5].options.slice(-2), ['--resume', 'printed-by-the-fourth']);
});

test('a repeat without until runs all its rounds, and the run then ends', (testContext) => {
  const { write, agentrite, answer, calls } = project(testContext);
  write(
    'other.json',
    JSON.stringify({
      steps: [{ repeat: { name: 'review', times: 2, steps: [{ role: 'reviewer', harness: 'opencode', model: 'm' }] } }],
    }),
  );
  answer(1, opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] })));
  answer(2, opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] })));

  const result = agentrite('orchestrate', '0029', '--definition=other.json');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(calls().length, 2);
  assert.ok(result.stdout.includes('\nThe run ran every item of the definition to its end.\n'));
});

test('stopWhen stops a run outside a repeat, and inside it on the review, exiting 3', (testContext) => {
  for (const definition of [
    {
      steps: [
        { role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' },
        { role: 'planner', harness: 'claude', model: 'm' },
      ],
    },
    {
      steps: [
        {
          repeat: {
            name: 'review',
            times: 3,
            until: 'no-blocking-findings',
            steps: [{ role: 'reviewer', harness: 'opencode', model: 'm', stopWhen: 'blocking-findings' }],
          },
        },
      ],
    },
  ]) {
    const { write, agentrite, answer, calls } = project(testContext);
    write('stop.json', JSON.stringify(definition));
    answer(1, opencodePrinted(responseOf({ ...DONE, findings: [BLOCKING] })));

    const result = agentrite('orchestrate', '0029', '--definition', 'stop.json');

    assert.equal(result.status, 3, result.stderr);
    assert.equal(calls().length, 1);
    assert.ok(
      result.stdout.includes(
        'Step 0 stopped the run: it holds stopWhen "blocking-findings", and a finding of its outcome blocks.\n' +
          'Summary: Did it.\nBlocking findings still open:\n  S1: R1 is not met\n',
      ),
      result.stdout,
    );
  }
});

// Unit 0088, R1 to R5, R7: a step whose final response holds no block marked json is asked again for its outcome.

const ASK_AGAIN_LINE = 'Your last response held no block marked json';

test('a step without a block is asked again in its session, and the run goes on by the answer', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answer(1, claudePrinted(responseOf({ ...DONE, summary: 'Planned.' })));
  answer(2, claudePrinted(NO_BLOCK, 'implementer-session'));
  answer(3, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  answer(4, opencodePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.equal(made.length, 4);
  const asked = made[2];
  assert.equal(asked.harness, 'claude');
  assert.deepEqual(asked.options.slice(-2), ['--resume', 'implementer-session']);
  assert.ok(asked.options.includes('--effort=medium'), asked.options.join(' '));
  assert.ok(made[1].options.includes('--effort=medium'), made[1].options.join(' '));
  assert.equal(asked.prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 })}`);
  assert.ok(asked.prompt.includes(`\n\n${ASK_AGAIN_LINE}`));
  assert.ok(!asked.prompt.includes(IMPLEMENTER_PROMPT));
  assert.equal(made[3].harness, 'opencode');

  const lines = stepLines(result.stdout);
  assert.equal(lines.length, 8);
  const implementer = 'implementer, claude, claude-sonnet-5-5, effort medium';
  assert.match(lines[3], new RegExp(`^step 1, round 1 of 3, ${implementer}: no outcome after `));
  const head = `step 2, round 1 of 3, ${implementer}, asked again for its outcome`;
  assert.equal(lines[4], `${head}: started`);
  assert.match(lines[5], new RegExp(`^${head}: done after 0m 0\\ds$`));
  assert.equal(lines[6], 'step 3, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high: started');
  const rows = result.stdout.split('\n').filter((line) => /^\d  /.test(line));
  assert.equal(rows.length, 4);
  assert.match(rows[2], /^2  implementer  claude {4}claude-sonnet-5-5, effort medium {2}0m 0\ds {2}asked again$/);
  for (const row of [rows[0], rows[1], rows[3]]) assert.ok(!row.endsWith(' ') && !row.includes('asked'), row);

  const run = runDirectoryOf(base);
  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-planner.followed.jsonl',
    '00-planner.outcome.json',
    '01-implementer.followed.jsonl',
    '01-implementer.response.md',
    '02-implementer.followed.jsonl',
    '02-implementer.outcome.json',
    '03-reviewer.followed.jsonl',
    '03-reviewer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  assert.equal(read(`${run.name}/01-implementer.response.md`), NO_BLOCK);
  assert.deepEqual(JSON.parse(read(`${run.name}/02-implementer.outcome.json`)), { ...DONE, summary: 'Built.' });
  assert.deepEqual(JSON.parse(read(`${run.name}/state.json`)).at, {
    number: 3,
    item: 1,
    round: { at: 1, of: 3 },
    index: 1,
    place: null,
    asked: false,
  });
});

test('an ask again without a block stops the run, and both responses are kept', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(NO_BLOCK, 'implementer-session'));
  answer(3, claudePrinted('I still give no block.'));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(calls().length, 3);
  const run = runDirectoryOf(base);
  const report = result.stdout.split('\n');
  const at = report.indexOf('Step 2 stopped the run: its final response holds no block marked json.');
  assert.notEqual(at, -1, result.stdout);
  assert.equal(report[at + 1], `The final response of step 2 is at ${run.name}/02-implementer.response.md.`);
  assert.equal(read(`${run.name}/01-implementer.response.md`), NO_BLOCK);
  assert.equal(read(`${run.name}/02-implementer.response.md`), 'I still give no block.');
});

// Unit 0152, R1, R2, R7, R10: a step whose block is not of the form is asked again with its fault.

test('a step with a block not of the form is asked again with its fault in a run, and it goes on', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  answer(1, claudePrinted(responseOf({ ...DONE, summary: 'Planned.' })));
  answer(2, claudePrinted(LABEL_FOR_FINDING, 'implementer-session'));
  answer(3, claudePrinted(responseOf({ ...DONE, summary: 'Built.' })));
  answer(4, opencodePrinted(responseOf({ ...DONE, summary: 'Reviewed.' })));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.equal(made.length, 4);
  const asked = made[2];
  assert.deepEqual(asked.options.slice(-2), ['--resume', 'implementer-session']);
  assert.equal(asked.prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 }, LABEL_FAULT)}`);
  assert.ok(asked.prompt.includes(`${LABEL_FAULT}.`));
  assert.ok(!asked.prompt.includes(IMPLEMENTER_PROMPT));

  const lines = stepLines(result.stdout);
  const implementer = 'implementer, claude, claude-sonnet-5-5, effort medium';
  const form = new RegExp(`^step 1, round 1 of 3, ${implementer}: an outcome not of the form asked for after `);
  assert.match(lines[3], form);
  const head = `step 2, round 1 of 3, ${implementer}, asked again for its outcome`;
  assert.equal(lines[4], `${head}: started`);
  assert.match(lines[5], new RegExp(`^${head}: done after 0m 0\\ds$`));
  const rows = result.stdout.split('\n').filter((line) => /^\d  /.test(line));
  assert.match(rows[2], /^2  implementer  claude {4}claude-sonnet-5-5, effort medium {2}0m 0\ds {2}asked again$/);

  const run = runDirectoryOf(base);
  assert.equal(read(`${run.name}/01-implementer.response.md`), LABEL_FOR_FINDING);
  assert.deepEqual(JSON.parse(read(`${run.name}/02-implementer.outcome.json`)), { ...DONE, summary: 'Built.' });
});

test('a step whose block is not JSON is asked again with the parse fault in the prompt', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(NOT_JSON, 'implementer-session'));
  answer(3, claudePrinted(responseOf(DONE)));
  answer(4, opencodePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const fault = readOutcome(NOT_JSON).fault;
  assert.match(fault, /\S/);
  const asked = calls()[2];
  assert.equal(asked.prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 }, fault)}`);
  assert.ok(asked.prompt.includes(`${fault}.`));
});

test('an ask again whose block is again not of the form ends the run, and both responses are kept', (testContext) => {
  const { base, agentrite, answer, calls, read } = project(testContext);
  const again = responseOf({ ...DONE, declines: [{ reason: 'No key.' }] });
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(LABEL_FOR_FINDING, 'implementer-session'));
  answer(3, claudePrinted(again));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(calls().length, 3);
  const run = runDirectoryOf(base);
  const fault = readOutcome(again).fault;
  const report = result.stdout.split('\n');
  const at = report.indexOf(`Step 2 stopped the run: its outcome is not of the form asked for. ${fault}.`);
  assert.notEqual(at, -1, result.stdout);
  assert.equal(report[at + 1], `The final response of step 2 is at ${run.name}/02-implementer.response.md.`);
  assert.equal(read(`${run.name}/01-implementer.response.md`), LABEL_FOR_FINDING);
  assert.equal(read(`${run.name}/02-implementer.response.md`), again);
  assert.equal(JSON.parse(read(`${run.name}/state.json`)).at.asked, true);
});

test('a step of OpenCode without a block is asked again in its session', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudePrinted(responseOf(DONE)));
  answer(3, opencodePrinted('No block.'));
  answer(4, opencodePrinted(responseOf(DONE)));

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  const made = calls();
  assert.equal(made.length, 4);
  assert.equal(made[3].harness, 'opencode');
  assert.deepEqual(made[3].options.slice(-2), ['--session', 'ses_test']);
  assert.equal(made[3].prompt, `The unit is changes/${UNIT}/.\n\n${askAgainRequest({ at: 1, of: 3 })}`);
});

test('each stop of a step exits 3, starts nothing after the step and says what the human needs', (testContext) => {
  for (const [printed, status, lines, file] of [
    [
      claudePrinted(responseOf({ ...DONE, outcome: 'needs-human', questions: ['Which branch?'] })),
      undefined,
      ['Step 1 stopped the run: its outcome is needs-human.', 'Summary: Did it.', 'Questions:', '  - Which branch?'],
      'outcome.json',
    ],
    [
      claudePrinted(responseOf({ ...DONE, questions: ['Which branch?'] })),
      undefined,
      [
        'Step 1 stopped the run: its outcome is done, but holds questions, which the human answers.',
        'Summary: Did it.',
        'Questions:',
        '  - Which branch?',
      ],
      'outcome.json',
    ],
    [
      claudePrinted(responseOf({ ...DONE, declines: [{ finding: 'S1', reason: 'It holds.' }] })),
      undefined,
      [
        'Step 1 stopped the run: it proposes declines of findings, which the human decides.',
        'Summary: Did it.',
        'Proposed declines:',
        '  S1: It holds.',
      ],
      'outcome.json',
    ],
    [
      claudePrinted(`${responseOf(DONE)}\n${responseOf(DONE)}`),
      undefined,
      ['Step 1 stopped the run: its final response holds 2 blocks marked json, not one.'],
      'response.md',
    ],
    [
      '',
      1,
      [
        'Step 1 stopped the run: its harness exited with 1.',
        'The harness reported no error on its standard output.',
        'Once the cause of the failure has been dealt with or has passed, resume the run: npx agentrite orchestrate',
        'The harness gave step 1 no final response.',
      ],
      null,
    ],
  ]) {
    const { base, agentrite, answer, calls, read } = project(testContext);
    answer(1, claudePrinted(responseOf(DONE)));
    answer(2, printed, status);

    const result = agentrite('orchestrate', '0029');

    assert.equal(result.status, 3, `${lines[0]}: ${result.stderr}`);
    assert.equal(calls().length, 2, lines[0]);
    assert.equal(stepLines(result.stdout).length, 4, lines[0]);
    const report = result.stdout.split('\n');
    const at = report.indexOf(lines[0]);
    assert.notEqual(at, -1, result.stdout);
    for (const [offset, line] of lines.entries()) assert.ok(report[at + offset].startsWith(line), report[at + offset]);
    const run = runDirectoryOf(base);
    const names = readdirSync(run.path).filter((name) => !name.endsWith('.followed.jsonl'));
    if (file === null) {
      assert.ok(!names.some((name) => name.startsWith('01-')), names.join(', '));
    } else {
      assert.ok(names.includes(`01-implementer.${file}`), names.join(', '));
    }
    if (file === 'response.md') {
      const path = `${run.name}/01-implementer.response.md`;
      assert.ok(result.stdout.includes(`The final response of step 1 is at ${path}.`));
      assert.ok(read(path).length > 0);
    }
    assert.equal(JSON.parse(read(`${run.name}/state.json`)).ended.status, 3);
  }
});

// Unit 0090, R1 to R6: the tool calls the harness refused for lack of permission, in the end report of the command.

test('a stop with a call Claude Code refused names it and how to resume, and changes nothing else', (testContext) => {
  const refusing = project(testContext);
  refusing.answer(1, claudePrinted(responseOf(DONE)));
  refusing.answer(2, claudeRefusing(NEEDS_HUMAN, [PLAN_DENIAL]));
  const plain = project(testContext);
  plain.answer(1, claudePrinted(responseOf(DONE)));
  plain.answer(2, claudePrinted(NEEDS_HUMAN));

  const result = refusing.agentrite('orchestrate', '0029');
  const without = plain.agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(without.status, 3, without.stderr);
  assert.deepEqual(reportFromEnd(result.stdout).slice(0, 7), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'The harness refused 1 tool call for lack of permission:',
    '  Write plan.md',
    ...RESUME_LINES(UNIT),
    'Summary: The write was refused.',
  ]);
  assert.deepEqual(reportFromEnd(without.stdout).slice(0, 2), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'Summary: The write was refused.',
  ]);
  const [run, other] = [runDirectoryOf(refusing.base), runDirectoryOf(plain.base)];
  const state = (context, directory) => JSON.parse(context.read(`${directory.name}/state.json`));
  assert.deepEqual(state(refusing, run).ended, state(plain, other).ended);
  assert.deepEqual(readdirSync(run.path).sort(), readdirSync(other.path).sort());
});

test('a stop with a refused call of a run with --skip-permissions names it, without how to resume', (testContext) => {
  const { agentrite, answer } = project(testContext);
  answer(1, claudePrinted(responseOf(DONE)));
  answer(2, claudeRefusing(NEEDS_HUMAN, [PLAN_DENIAL]));

  const result = agentrite('orchestrate', '0029', '--skip-permissions');

  assert.equal(result.status, 3, result.stderr);
  assert.deepEqual(reportFromEnd(result.stdout).slice(0, 4), [
    'Step 1 stopped the run: its outcome is needs-human.',
    'The harness refused 1 tool call for lack of permission:',
    '  Write plan.md',
    'Summary: The write was refused.',
  ]);
});

test('a stopping ask again of OpenCode names the call refused before it, then its own', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answerDefault(answer, [{}, {}]);
  const start = { type: 'step_start', sessionID: 'ses_test', part: { messageID: 'msg_1', id: 'prt_0' } };
  answer(3, `${JSON.stringify(start)}\n${opencodeRefused('edit', { path: 'review.md' })}`);
  answer(4, `${opencodeRefused('shell', { command: 'npm test' })}${opencodePrinted(NEEDS_HUMAN)}`);

  const result = agentrite('orchestrate', '0029');

  assert.equal(result.status, 3, result.stderr);
  assert.equal(calls().length, 4);
  assert.deepEqual(reportFromEnd(result.stdout).slice(0, 4), [
    'Step 3 stopped the run: its outcome is needs-human.',
    'The harness refused 2 tool calls for lack of permission:',
    '  edit review.md',
    '  shell npm test',
  ]);
});

test('a call refused of a step that went on is not named in the report of a run that ends', (testContext) => {
  const outcomes = [{ summary: 'Planned.' }, { summary: 'Built.' }, { summary: 'Reviewed.' }];
  const refusing = project(testContext);
  answerDefault(refusing.answer, outcomes);
  refusing.answer(1, claudeRefusing(responseOf({ ...DONE, summary: 'Planned.' }), [PLAN_DENIAL]));
  const plain = project(testContext);
  answerDefault(plain.answer, outcomes);

  const result = refusing.agentrite('orchestrate', '0029');
  const without = plain.agentrite('orchestrate', '0029');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(without.status, 0, without.stderr);
  assert.deepEqual(reportFromEnd(result.stdout), reportFromEnd(without.stdout));
  assert.ok(!result.stdout.includes('refused'), result.stdout);
});

test('--skip-permissions gives every call the flag of its harness', (testContext) => {
  const { agentrite, answer, calls } = project(testContext);
  answerDefault(answer, [{}, {}, {}]);

  const result = agentrite('orchestrate', '--skip-permissions', '0029');

  assert.equal(result.status, 0, result.stderr);
  const [planner, implementer, reviewer] = calls();
  assert.ok(planner.options.includes('--dangerously-skip-permissions'));
  assert.ok(implementer.options.includes('--dangerously-skip-permissions'));
  assert.ok(reviewer.options.includes('--auto'));
});

test(
  'a definition given with --definition, relative or absolute, is run and copied into the run directory',
  (testContext) => {
    for (const absolute of [false, true]) {
      const { base, write, read, agentrite, answer, calls } = project(testContext);
      const definition = { steps: [{ role: 'reviewer', harness: 'opencode', model: 'theirs' }] };
      const text = `${JSON.stringify(definition, null, 2)}\n`;
      write('trial/one.json', text);
      answer(1, opencodePrinted(responseOf(DONE)));
      const given = absolute ? join(base, 'trial/one.json') : 'trial/one.json';

      const result = agentrite('orchestrate', '0029', '--definition', given);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(calls().length, 1);
      assert.equal(calls()[0].options[4], '--model=theirs');
      const run = runDirectoryOf(base);
      assert.equal(read(`${run.name}/definition.json`), text);
      assert.equal(JSON.parse(read(`${run.name}/state.json`)).definition, given);
      assert.match(read('agentrite.json'), /"orchestrator": "node_modules\/agentrite\/orchestrator\.json"/);
    }
  },
);
