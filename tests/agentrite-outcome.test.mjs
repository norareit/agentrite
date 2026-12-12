import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { claude as claudeHarness } from '../scripts/harnesses/claude.mjs';
import { codex as codexHarness } from '../scripts/harnesses/codex.mjs';
import { agy as agyHarness } from '../scripts/harnesses/agy.mjs';
import { junie as junieHarness } from '../scripts/harnesses/junie.mjs';
import { copilot as copilotHarness } from '../scripts/harnesses/copilot.mjs';
import { opencode as opencodeHarness } from '../scripts/harnesses/opencode.mjs';
import {
  askAgainRequest,
  outcomeRequest,
  readOutcome,
  readOutcomeText,
  RESUMED,
  resumeWords,
} from '../scripts/agentrite-outcome.mjs';

// R15

const REQUEST_LIST = [
  '- "outcome": "done" when the step did its work, "needs-human" when it cannot go on without the human, or "failed" ' +
    'when it could not do its work',
  '- "summary": a string that says what the step did',
  '- "questions": a list of strings, each a thing the step needs from the human for the run to go on. It is empty ' +
    'when the step needs nothing of the human for the run to go on',
  '- "afterwards": a list of strings, each a thing the human needs to do, check or decide after the run, which the ' +
    'run can go on without. It is empty when the step leaves nothing for after the run',
  '- "findings": a list of objects, one for each finding the step made, each with "id", a string such as "S1", ' +
    '"blocking", true or false, and "summary", a string. It is empty for a step that reviewed nothing',
  '- "declines": a list of objects, one for each finding whose decline the step proposes, each with "finding", the ' +
    'id of the finding, and "reason", a string. It is empty for a step that proposed no decline',
];

const REQUEST_LISTS =
  'Give "needs-human" only when the step cannot go on without the human. A step that did its work and leaves items ' +
  'only in "afterwards" gives "done". An item belongs in "afterwards" when it is a check that only the human can ' +
  'make, as in a running application or on another operating system, an action only the human can take that the ' +
  'rest of the run does not need, or a decision for which the step built the answer it recommends. An item belongs ' +
  'in "questions", with "needs-human", when the step\'s work, or the steps after it, cannot do without it, as a spec ' +
  'that can be read in two ways, or a decision that the rest of the work depends on and that the step could not ' +
  'make. Every item of the list under the line **Needed from you** of your final response is also an item of ' +
  'exactly one of "questions" and "afterwards", and every item of these two is an item of that list.';

// R6 of unit 0088
const REQUEST_LAST =
  'Your final response is the last response of this step: end no turn after it. Before you give it, wait until ' +
  'every command you started in the background has ended, so that none of them reports its end after it.';

const REQUEST_RECORD =
  'Record a finding that the prompt of this step accepts in record.md as accepted by the definition of the ' +
  'orchestrator, and not as a decision of the human. Set the status of the unit to no status later than ' +
  'in-progress, since the human sets implemented after the run.';

function request(round) {
  return [
    `AgentRite's orchestrator runs this step${round}, and reads its outcome from your final response. Give the ` +
      'outcome there as one JSON object, in a fenced code block marked json. It is the only block marked json in ' +
      'your final response, and it stands before the line **Needed from you** when the response has one. Write no ' +
      'file for it. The object holds these keys, and no other:',
    '',
    ...REQUEST_LIST,
    '',
    REQUEST_LISTS,
    '',
    REQUEST_LAST,
    '',
    REQUEST_RECORD,
  ].join('\n');
}

// What a harness's follower makes of one line, for a step that starts a session and reads no file of the home.
const followed = (harness, line) => harness.headless.follower(undefined, () => undefined)(line);

test('the request of the outcome, outside a repeat, is the text of the plan', () => {
  assert.equal(outcomeRequest(undefined), request(''));
});

test('the request of the outcome, in a repeat, says the round and how many rounds the repeat has at most', () => {
  assert.equal(outcomeRequest({ at: 2, of: 3 }), request(', in round 2 of a repeat of at most 3 rounds'));
  assert.equal(outcomeRequest({ at: 1, of: 1 }), request(', in round 1 of a repeat of at most 1 rounds'));
});

// R2 of unit 0068

test('the request of the outcome, in a repeat and outside one, ends with how to record an accepted finding', () => {
  assert.ok(outcomeRequest(undefined).endsWith(`\n\n${REQUEST_RECORD}`));
  assert.ok(outcomeRequest({ at: 2, of: 3 }).endsWith(`\n\n${REQUEST_RECORD}`));
});

// R1 of unit 0088

const ASK_AGAIN =
  'Your last response held no block marked json, so AgentRite\'s orchestrator could not read the outcome of this ' +
  'step. Give the outcome of the step now, for its work as it stands.';

test('the request of an ask again is its paragraph followed by the request of the outcome, in a repeat too', () => {
  assert.equal(askAgainRequest(undefined), `${ASK_AGAIN}\n\n${request('')}`);
  const round = { at: 2, of: 3 };
  assert.equal(askAgainRequest(round), `${ASK_AGAIN}\n\n${request(', in round 2 of a repeat of at most 3 rounds')}`);
});

// Unit 0152, R2, R3, R9: the ask again of a block not of the form is given the fault.

const FORM_OPENING =
  "Your last response held a block marked json that is not an outcome of the form asked for, so AgentRite's " +
  'orchestrator could not read the outcome of this step. The fault it found follows.';
const CUT_SENTENCE = 'The fault was cut to its first 2000 characters.';

// `text` is the fault as the prompt gives it: with the full stop the line of a stop adds.
function formPrompt(text, round, cut = false) {
  const given = 'Give the outcome of the step now, for its work as it stands.';
  return [FORM_OPENING, '', text, ...(cut ? [CUT_SENTENCE] : []), '', given, '', outcomeRequest(round)].join('\n');
}

test('the request of an ask again for a block not of the form gives the fault, in a repeat and outside one', () => {
  const fault = 'declines[0].label is no key of a decline. A decline holds finding and reason';
  assert.equal(askAgainRequest({ at: 2, of: 3 }, fault), formPrompt(`${fault}.`, { at: 2, of: 3 }));
  assert.equal(askAgainRequest(undefined, fault), formPrompt(`${fault}.`, undefined));
});

test('the request of an ask again for a block that is not JSON gives the parse fault', () => {
  const fault = readOutcome('```json\n{not json\n```').fault;
  assert.match(fault, /\S/);
  assert.equal(askAgainRequest(undefined, fault), formPrompt(`${fault}.`, undefined));
});

test('the request of an ask again without a fault is the one of a response with no block', () => {
  assert.equal(askAgainRequest(undefined, undefined), `${ASK_AGAIN}\n\n${request('')}`);
});

test('the fault of an ask again has its control characters written out but the tab and the line feed', () => {
  assert.equal(askAgainRequest(undefined, 'a\x00b\x1bc\td\ne'), formPrompt('a\\x00b\\x1bc\td\ne.', undefined));
});

test('the fault of an ask again with its full stop is cut to its first 2000 code points, and 2000 are not cut', () => {
  assert.equal(askAgainRequest(undefined, 'x'.repeat(1999)), formPrompt(`${'x'.repeat(1999)}.`, undefined));
  assert.equal(askAgainRequest(undefined, 'x'.repeat(2000)), formPrompt('x'.repeat(2000), undefined, true));
  const emoji = '\u{1F600}';
  const prompt = askAgainRequest(undefined, emoji.repeat(2000));
  assert.equal(prompt, formPrompt(emoji.repeat(2000), undefined, true));
  assert.ok(prompt.isWellFormed());
});

test('the fault of an ask again is cut before its control characters are written out, at most 8000 bytes', () => {
  const prompt = askAgainRequest(undefined, '\x00'.repeat(2001));
  assert.equal(prompt, formPrompt('\\x00'.repeat(2000), undefined, true));
  assert.ok(Buffer.byteLength(prompt.split('\n')[2]) <= 8000);
});

// Unit 0089, R3

test('the sentence of a rerun says that the human resumed the run after it stopped at this step', () => {
  assert.equal(RESUMED, "The human resumed the run of AgentRite's orchestrator after it stopped at this step.");
});

test('resumeWords gives the words of the human when they are given, and the sentence of a rerun otherwise', () => {
  assert.equal(resumeWords('Take the second reading of R2.'), 'Take the second reading of R2.');
  assert.equal(resumeWords('First line.\nSecond line.'), 'First line.\nSecond line.');
  assert.equal(resumeWords(undefined), RESUMED);
});

test('each line of the source of the outcome fits the line limit', () => {
  const source = readFileSync(new URL('../scripts/agentrite-outcome.mjs', import.meta.url), 'utf-8');
  for (const line of source.split('\n')) assert.ok(line.length <= 120, line);
});

// R15, R16

const EXAMPLE = {
  outcome: 'done',
  summary: 'Reviewed the unit against its spec and plan, and ran both suites.',
  questions: [],
  afterwards: [],
  findings: [
    { id: 'S1', blocking: true, summary: 'R25 is not met: a unit run does not mount .orchestrator' },
    { id: 'C1', blocking: false, summary: 'The usage of orchestrate does not name its exit statuses' },
  ],
  declines: [],
};

const EXAMPLE_BLOCK = `{
  "outcome": "done",
  "summary": "Reviewed the unit against its spec and plan, and ran both suites.",
  "questions": [],
  "afterwards": [],
  "findings": [
    { "id": "S1", "blocking": true, "summary": "R25 is not met: a unit run does not mount .orchestrator" },
    { "id": "C1", "blocking": false, "summary": "The usage of orchestrate does not name its exit statuses" }
  ],
  "declines": []
}`;

const FENCE = '```';

function block(text, open = `${FENCE}json`, close = FENCE) {
  return `${open}\n${text}\n${close}`;
}

const DONE = { outcome: 'done', summary: 'Did it.', questions: [], afterwards: [], findings: [], declines: [] };

test('the spec example of an outcome is read, with the text of its block', () => {
  assert.deepEqual(readOutcome(block(EXAMPLE_BLOCK)), { kind: 'outcome', outcome: EXAMPLE, text: EXAMPLE_BLOCK });
});

test('a block is found at the start, in the middle and at the end of a response', () => {
  const text = JSON.stringify(DONE);
  for (const response of [
    `${block(text)}\n\nThat is all.`,
    `I did the work.\n\n${block(text)}\n\nThat is all.`,
    `I did the work.\n\n${block(text)}`,
    `I did the work.\n\n${block(text)}\n`,
  ]) {
    assert.deepEqual(readOutcome(response), { kind: 'outcome', outcome: DONE, text }, response);
  }
});

test('a block before the list of what is needed from the human is read', () => {
  const outcome = { ...DONE, outcome: 'needs-human', questions: ['Which branch?'] };
  const text = JSON.stringify(outcome, null, 2);
  const response = `I stopped.\n\n${block(text)}\n\n**Needed from you**\n\n1. Which branch?\n`;
  assert.deepEqual(readOutcome(response), { kind: 'outcome', outcome, text });
});

test('a block among blocks marked otherwise, and unmarked ones, is read', () => {
  const text = JSON.stringify(DONE);
  const response = [
    block('npm test', `${FENCE}bash`),
    block('{"outcome": "failed"}', FENCE),
    block(text),
    block('{"a": 1}', `${FENCE}jsonc`),
    block('{"a": 1}', `${FENCE}JSON`),
  ].join('\n\n');
  assert.deepEqual(readOutcome(response), { kind: 'outcome', outcome: DONE, text });
});

test('a block opened by four backticks or by tildes, or with more after json, is read', () => {
  const text = JSON.stringify(DONE);
  for (const [open, close] of [
    ['````json', '````'],
    ['~~~json', '~~~'],
    ['~~~~ json', '~~~~~'],
    [`${FENCE}json title`, FENCE],
    [`   ${FENCE}json`, `  ${FENCE}`],
  ]) {
    assert.deepEqual(readOutcome(`Done.\n\n${block(text, open, close)}\n`), { kind: 'outcome', outcome: DONE, text });
  }
});

test('a block that is never closed runs to the end of the response', () => {
  const text = JSON.stringify(DONE);
  assert.deepEqual(readOutcome(`Done.\n\n${FENCE}json\n${text}\n`), { kind: 'outcome', outcome: DONE, text });
  assert.deepEqual(readOutcome(`Done.\n\n${FENCE}json\n${text}`), { kind: 'outcome', outcome: DONE, text });
});

test('no block is found in a response without one, with one marked JSON or jsonc, or inside another fence', () => {
  const text = JSON.stringify(DONE);
  for (const response of [
    '',
    'I did the work.',
    `Here:\n\n${text}`,
    block(text, `${FENCE}JSON`),
    block(text, `${FENCE}jsonc`),
    block(text, `${FENCE}bash`),
    `${FENCE}${FENCE.slice(1)}markdown\n${block(text)}\n${FENCE}${FENCE.slice(1)}`,
    `${FENCE}\n${block(text)}`,
    `> ${FENCE}bash\n> ${text}\n> ${FENCE}`,
    `> ${FENCE}${FENCE.slice(1)}markdown\n> ${FENCE}json\n> ${text}\n> ${FENCE}\n> ${FENCE}${FENCE.slice(1)}`,
  ]) {
    assert.deepEqual(readOutcome(response), { kind: 'none' }, response);
  }
});

// The review's finding S1: a block is read wherever it stands, in a Markdown container as well.
test('a block in a blockquote, a nested one or an indented list item is read, its text without markers', () => {
  const text = JSON.stringify(DONE, null, 2);
  const lines = [`${FENCE}json`, ...text.split('\n'), FENCE];
  for (const response of [
    lines.map((line) => `> ${line}`).join('\n'),
    `> Done.\n>\n${lines.map((line) => `> > ${line}`).join('\n')}`,
    `1.  Outcome:\n\n${lines.map((line) => `    ${line}`).join('\n')}\n`,
    `* Outcome:\n\n${lines.map((line) => `      ${line}`).join('\n')}\n\nThat is all.`,
    lines.map((line) => `    ${line}`).join('\n'),
  ]) {
    assert.deepEqual(readOutcome(response), { kind: 'outcome', outcome: DONE, text }, response);
  }
});

// The delta review's finding S2: a block left open in a blockquote ends with the blockquote.
test('a block left open in a blockquote ends with it, and the json block after it is read', () => {
  const text = JSON.stringify(DONE);
  for (const response of [
    `> ${FENCE}bash\n> npm test\n\n${FENCE}json\n${text}\n${FENCE}\n`,
    `> ${FENCE}bash\n> npm test\nNot quoted.\n\n${FENCE}json\n${text}\n${FENCE}`,
    `> > ${FENCE}bash\n> > npm test\n>\n> ${FENCE}json\n> ${text}\n> ${FENCE}`,
  ]) {
    assert.deepEqual(readOutcome(response), { kind: 'outcome', outcome: DONE, text }, response);
  }
  assert.deepEqual(readOutcome(`> ${FENCE}json\n> ${text}\n\nThat is all.`), { kind: 'outcome', outcome: DONE, text });
});

test('a block in a blockquote is closed by a fence in the blockquote, and two in containers are several', () => {
  const text = JSON.stringify(DONE);
  assert.deepEqual(readOutcome(`> ${FENCE}json\n> ${text}\n> ${FENCE}\n\nAfter.`), {
    kind: 'outcome',
    outcome: DONE,
    text,
  });
  assert.deepEqual(readOutcome(`> ${FENCE}json\n> ${text}\n> ${FENCE}\n\n    ${FENCE}json\n    {}\n    ${FENCE}`), {
    kind: 'several',
    count: 2,
  });
});

test('two or three blocks marked json are several, with their count', () => {
  const text = JSON.stringify(DONE);
  assert.deepEqual(readOutcome(`${block(text)}\n\n${block(text)}`), { kind: 'several', count: 2 });
  assert.deepEqual(readOutcome(`${block(text)}\n${block('x')}\n${block('{}', '~~~json', '~~~')}`), {
    kind: 'several',
    count: 3,
  });
});

function malformed(text, fault) {
  assert.deepEqual(readOutcome(block(text)), { kind: 'malformed', fault }, text);
}

test('a block that is not JSON is malformed, with the parser own error', () => {
  let parserMessage;
  try {
    JSON.parse('{ "outcome": ');
  } catch (error) {
    parserMessage = error.message;
  }
  malformed('{ "outcome": ', `the block is not JSON: ${parserMessage}`);
});

test('a block that is no object is malformed', () => {
  for (const value of [[], null, 5, 'done']) {
    malformed(JSON.stringify(value), `the block holds ${JSON.stringify(value)}, which is no JSON object`);
  }
});

const OUTCOME_MUST = 'It must hold "done", "needs-human" or "failed"';
const KEYS = 'An outcome holds outcome, summary, questions, afterwards, findings and declines';

test('each key that is missing is named, in the order of the keys', () => {
  for (const [key, must] of [
    ['outcome', OUTCOME_MUST],
    ['summary', 'It must hold a string'],
    ['questions', 'It must hold a list of strings'],
    ['afterwards', 'It must hold a list of strings'],
    ['findings', 'It must hold a list of objects, each with id, blocking and summary'],
    ['declines', 'It must hold a list of objects, each with finding and reason'],
  ]) {
    const { [key]: _removed, ...rest } = DONE;
    malformed(JSON.stringify(rest), `${key} is missing. ${must}`);
  }
  malformed('{}', `outcome is missing. ${OUTCOME_MUST}`);
});

test('a key of another name is named, in the outcome, a finding or a decline, before a value of a wrong form', () => {
  malformed(JSON.stringify({ ...DONE, outcome: 'ok', severity: 'high' }), `severity is no key of an outcome. ${KEYS}`);
  malformed(
    JSON.stringify({ ...DONE, findings: [{ id: 'S1', blocking: true, summary: 'x', severity: 'high' }] }),
    'findings[0].severity is no key of a finding. A finding holds id, blocking and summary',
  );
  malformed(
    JSON.stringify({ ...DONE, declines: [{ finding: 'S1', reason: 'x', why: 'y' }] }),
    'declines[0].why is no key of a decline. A decline holds finding and reason',
  );
});

test('each other value of outcome is malformed', () => {
  for (const outcome of ['ok', 'Done', '', null, true]) {
    malformed(JSON.stringify({ ...DONE, outcome }), `outcome is ${JSON.stringify(outcome)}. ${OUTCOME_MUST}`);
  }
});

test('a value of the wrong type in each key is malformed, with its whole fault', () => {
  const finding = { id: 'S1', blocking: true, summary: 'x' };
  const decline = { finding: 'S1', reason: 'x' };
  for (const [changed, fault] of [
    [{ summary: 5 }, 'summary is 5. It must hold a string'],
    [{ summary: null }, 'summary is null. It must hold a string'],
    [{ questions: 'none' }, 'questions is "none". It must hold a list of strings'],
    [{ questions: ['a', 5] }, 'questions[1] is 5. It must hold a string'],
    [{ afterwards: 'none' }, 'afterwards is "none". It must hold a list of strings'],
    [{ afterwards: ['a', 5] }, 'afterwards[1] is 5. It must hold a string'],
    [{ findings: {} }, 'findings is {}. It must hold a list of objects, each with id, blocking and summary'],
    [{ findings: [5] }, 'findings[0] is 5. It must hold a finding, as an object with id, blocking and summary'],
    [{ findings: [{ ...finding, id: 1 }] }, 'findings[0].id is 1. It must hold a string'],
    [{ findings: [{ ...finding, blocking: 'yes' }] }, 'findings[0].blocking is "yes". It must hold true or false'],
    [{ findings: [{ id: 'S1', summary: 'x' }] }, 'findings[0].blocking is missing. It must hold true or false'],
    [{ findings: [finding, { ...finding, summary: [] }] }, 'findings[1].summary is []. It must hold a string'],
    [{ declines: null }, 'declines is null. It must hold a list of objects, each with finding and reason'],
    [{ declines: ['S1'] }, 'declines[0] is "S1". It must hold a decline, as an object with finding and reason'],
    [
      { declines: [{ ...decline, finding: 1 }] },
      'declines[0].finding is 1. It must hold the id of a finding, as a string',
    ],
    [{ declines: [{ finding: 'S1' }] }, 'declines[0].reason is missing. It must hold a string'],
  ]) {
    malformed(JSON.stringify({ ...DONE, ...changed }), fault);
  }
});

// R1 of unit 0076

test('the items of afterwards are read with the outcome', () => {
  const outcome = { ...DONE, afterwards: ['Check it on macOS.'] };
  const text = JSON.stringify(outcome);
  assert.deepEqual(readOutcome(block(text)), { kind: 'outcome', outcome, text });
});

test('a decline of a finding that is not among the findings is read, since it may be of an earlier review', () => {
  const outcome = { ...DONE, declines: [{ finding: 'S4', reason: 'It holds as it is.' }] };
  const text = JSON.stringify(outcome);
  assert.deepEqual(readOutcome(block(text)), { kind: 'outcome', outcome, text });
});

// R13, R15: what each harness prints headless, read for its final response and its session.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

test('claude: the first step is given a new session id, and a later one resumes the session given', () => {
  const first = claudeHarness.headless.arguments(undefined);
  assert.equal(first.args.length, 5);
  assert.deepEqual(first.args.slice(0, 4), ['--output-format', 'stream-json', '--verbose', '--session-id']);
  assert.match(first.args[4], UUID);
  assert.equal(first.session, first.args[4]);
  assert.notEqual(claudeHarness.headless.arguments(undefined).session, first.session);

  const later = claudeHarness.headless.arguments('4b0c6a62-0f43-4f3e-9d6c-1f6d3b1c9e2a');
  assert.deepEqual(later, {
    args: ['--output-format', 'stream-json', '--verbose', '--resume', '4b0c6a62-0f43-4f3e-9d6c-1f6d3b1c9e2a'],
    session: '4b0c6a62-0f43-4f3e-9d6c-1f6d3b1c9e2a',
  });
});

test('claude: the result and the session_id of the one object printed are read', () => {
  const printed = JSON.stringify({
    type: 'result',
    subtype: 'success',
    is_error: false,
    result: 'Done.\n\n```json\n{}\n```',
    session_id: 'abc',
  });
  assert.deepEqual(claudeHarness.headless.read(`${printed}\n`), {
    response: 'Done.\n\n```json\n{}\n```',
    session: 'abc',
  });
});

test('claude: of the events printed one per line, the result and the session_id of the result are read', () => {
  const printed = [
    JSON.stringify({ type: 'system', subtype: 'init', session_id: 'abc' }),
    'a warning',
    JSON.stringify({
      type: 'assistant',
      message: { content: [{ type: 'text', text: 'Not this.' }] },
      parent_tool_use_id: null,
      session_id: 'abc',
    }),
    JSON.stringify({ type: 'result', subtype: 'success', result: 'Done.', session_id: 'abc' }),
    '',
  ].join('\n');
  assert.deepEqual(claudeHarness.headless.read(printed), { response: 'Done.', session: 'abc' });
});

test('claude: no final response for output that is no JSON, without a string result, or empty', () => {
  for (const printed of ['not json', '', JSON.stringify({ type: 'result', session_id: 'abc' }), '{"result": 5}']) {
    assert.equal(claudeHarness.headless.read(printed).response, undefined, printed);
  }
  assert.equal(claudeHarness.headless.read('{"result": "x"}').session, undefined);
  assert.equal(claudeHarness.headless.read('{"result": "x", "session_id": 5}').session, undefined);
  assert.equal(claudeHarness.headless.read('[1]').response, undefined);
  assert.equal(claudeHarness.headless.read('null').response, undefined);
});

test('opencode: the arguments ask for JSON, and give the session when there is one', () => {
  assert.deepEqual(opencodeHarness.headless.arguments(undefined), { args: ['--format', 'json'], session: undefined });
  assert.deepEqual(opencodeHarness.headless.arguments('ses_1'), {
    args: ['--format', 'json', '--session', 'ses_1'],
    session: 'ses_1',
  });
});

function events(...list) {
  return list.map((event) => JSON.stringify(event)).join('\n');
}

const event = (type, part) => ({ type, timestamp: 1, sessionID: 'ses_abc', part });

test('opencode: the final response is the text of the message the last step_finish closes', () => {
  const printed = events(
    event('step_start', { id: 'prt_1', messageID: 'msg_1', type: 'step-start' }),
    event('text', { id: 'prt_2', messageID: 'msg_1', type: 'text', text: 'I will look first.' }),
    event('tool_use', { id: 'prt_3', messageID: 'msg_1', type: 'tool', tool: 'bash' }),
    event('step_finish', { id: 'prt_4', messageID: 'msg_1', type: 'step-finish', reason: 'tool-calls' }),
    event('step_start', { id: 'prt_5', messageID: 'msg_2', type: 'step-start' }),
    event('text', { id: 'prt_6', messageID: 'msg_2', type: 'text', text: 'PELICAN OSPREY' }),
    event('step_finish', { id: 'prt_7', messageID: 'msg_2', type: 'step-finish', reason: 'stop' }),
  );
  assert.deepEqual(opencodeHarness.headless.read(`${printed}\n`), { response: 'PELICAN OSPREY', session: 'ses_abc' });
});

test('opencode: two text parts of one message are joined by an empty line, a part given twice as its last', () => {
  const printed = events(
    event('text', { id: 'prt_1', messageID: 'msg_1', text: 'First, partly' }),
    event('text', { id: 'prt_2', messageID: 'msg_1', text: 'Second.' }),
    event('text', { id: 'prt_1', messageID: 'msg_1', text: 'First.' }),
    event('step_finish', { id: 'prt_3', messageID: 'msg_1', reason: 'stop' }),
  );
  assert.equal(opencodeHarness.headless.read(printed).response, 'First.\n\nSecond.');
});

test('opencode: a line that is not JSON is skipped, and the session is the first sessionID', () => {
  const printed = [
    'a warning',
    events(
      { type: 'step_start', part: { messageID: 'msg_1' } },
      event('text', { id: 'prt_1', messageID: 'msg_1', text: 'Done.' }),
      { ...event('step_finish', { id: 'prt_2', messageID: 'msg_1' }), sessionID: 'ses_other' },
    ),
    '',
    '{ broken',
  ].join('\n');
  assert.deepEqual(opencodeHarness.headless.read(printed), { response: 'Done.', session: 'ses_abc' });
});

test('opencode: no final response without a step_finish, or with none of its message text', () => {
  const text = event('text', { id: 'prt_1', messageID: 'msg_1', text: 'Done.' });
  assert.deepEqual(opencodeHarness.headless.read(events(text)), { response: undefined, session: 'ses_abc' });
  const otherMessage = events(text, event('step_finish', { id: 'prt_2', messageID: 'msg_2', reason: 'stop' }));
  assert.equal(opencodeHarness.headless.read(otherMessage).response, undefined);
  assert.deepEqual(opencodeHarness.headless.read(''), { response: undefined, session: undefined });
});

// Unit 0075, R4, R8, R9: what each harness makes known of a step as it runs, one line of its output at a time.

const NO_CALL = { description: undefined, path: undefined, pattern: undefined, command: undefined };
const AT = '2026-10-22T14:03:27.900Z';

const assistant = (content, extra = {}) =>
  JSON.stringify({ type: 'assistant', message: { content }, parent_tool_use_id: null, timestamp: AT, ...extra });
const toolUse = (name, input) => ({ type: 'tool_use', id: 'toolu_1', name, input });

test('claude: an assistant event gives its text and its tool calls, in order, at its timestamp', () => {
  const line = assistant([
    { type: 'text', text: 'I will run the tests.\n' },
    { type: 'thinking', thinking: '', signature: 'x' },
    { type: 'redacted_thinking', data: 'x' },
    toolUse('Bash', { command: 'npm test', description: 'Run the tests' }),
  ]);
  assert.deepEqual(followed(claudeHarness, line), [
    { kind: 'text', time: Date.parse(AT), text: 'I will run the tests.\n' },
    {
      kind: 'call',
      time: Date.parse(AT),
      tool: 'Bash',
      ...NO_CALL,
      description: 'Run the tests',
      command: 'npm test',
    },
  ]);
});

test('claude: a call gives the path of the file it acts on and the pattern it searches for', () => {
  const calls = (block) => followed(claudeHarness, assistant([block]));
  const call = (tool, fields) => [{ kind: 'call', time: Date.parse(AT), tool, ...NO_CALL, ...fields }];
  assert.deepEqual(calls(toolUse('Read', { file_path: '/work/a.mjs' })), call('Read', { path: '/work/a.mjs' }));
  assert.deepEqual(
    calls(toolUse('NotebookEdit', { notebook_path: '/work/a.ipynb' })),
    call('NotebookEdit', { path: '/work/a.ipynb' }),
  );
  assert.deepEqual(calls(toolUse('Grep', { pattern: 'follow', path: '/work' })), call('Grep', { pattern: 'follow' }));
  assert.deepEqual(calls(toolUse('Agent', { description: 'Look around', prompt: 'Look.' })), call('Agent', {}));
  assert.deepEqual(calls(toolUse('Read', { file_path: 5, command: 7 })), call('Read', {}));
});

test('claude: a subagent, system, user and result events, empty text and lines of no JSON object give nothing', () => {
  for (const line of [
    assistant([{ type: 'text', text: 'From a subagent.' }], { parent_tool_use_id: 'toolu_1' }),
    JSON.stringify({ type: 'system', subtype: 'init', session_id: 'abc' }),
    JSON.stringify({
      type: 'user',
      message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'passed' }] },
      parent_tool_use_id: null,
    }),
    JSON.stringify({ type: 'result', subtype: 'success', result: 'Done.', session_id: 'abc' }),
    assistant([{ type: 'text', text: '' }]),
    assistant([{ type: 'text', text: '\n\n' }]),
    assistant([{ type: 'text', text: 5 }]),
    'not json',
    '[1]',
    '',
  ]) {
    assert.deepEqual(followed(claudeHarness, line), [], line);
  }
});

test('claude: an event with no timestamp, or one that does not parse, gives no time', () => {
  for (const timestamp of [undefined, 'yesterday', 5]) {
    const [text] = followed(claudeHarness, assistant([{ type: 'text', text: 'Hello.' }], { timestamp }));
    assert.equal(text.time, undefined, String(timestamp));
  }
});

const opencodeLine = (type, part, timestamp = 1792687180271) =>
  JSON.stringify({ type, timestamp, sessionID: 'ses_abc', part: { id: 'prt_1', messageID: 'msg_1', ...part } });
const opencodeCall = (tool, input) =>
  opencodeLine('tool_use', { type: 'tool', tool, state: { status: 'completed', input } });

test('opencode: a text event gives its text, and a tool_use event its call, at the event timestamp', () => {
  assert.deepEqual(followed(opencodeHarness, opencodeLine('text', { type: 'text', text: 'Done.' })), [
    { kind: 'text', time: 1792687180271, text: 'Done.' },
  ]);
  const call = (tool, fields) => [{ kind: 'call', time: 1792687180271, tool, ...NO_CALL, ...fields }];
  assert.deepEqual(
    followed(opencodeHarness, opencodeCall('shell', { command: 'npm test', description: 'Run the tests' })),
    call('shell', { description: 'Run the tests', command: 'npm test' }),
  );
  assert.deepEqual(
    followed(opencodeHarness, opencodeCall('read', { path: '/work/a.mjs' })),
    call('read', { path: '/work/a.mjs' }),
  );
  assert.deepEqual(
    followed(opencodeHarness, opencodeCall('grep', { pattern: 'follow', path: '/work' })),
    call('grep', { pattern: 'follow', path: '/work' }),
  );
  assert.deepEqual(
    followed(opencodeHarness, opencodeCall('task', { description: 'Look around' })),
    call('task', {}),
  );
});

test('opencode: reasoning, step events, a text event with no text and a line of no JSON object give nothing', () => {
  for (const line of [
    opencodeLine('reasoning', { type: 'reasoning', text: 'Thinking.' }),
    opencodeLine('step_start', { type: 'step-start' }),
    opencodeLine('step_finish', { type: 'step-finish', reason: 'stop' }),
    opencodeLine('text', { type: 'text' }),
    opencodeLine('text', { type: 'text', text: '\n' }),
    'not json',
    '',
  ]) {
    assert.deepEqual(followed(opencodeHarness, line), [], line);
  }
});

// Unit 0090, R1 and R6: the tool calls each harness refused for lack of permission, read from what a step printed.

const refusedCall = (tool, fields) => ({ kind: 'call', time: undefined, tool, ...NO_CALL, ...fields });

test('claude: the refused calls are those of permission_denials of every result event, in order', () => {
  const denial = (tool_name, tool_input) => ({ tool_name, tool_use_id: 'toolu_1', tool_input });
  const printed = [
    JSON.stringify({ type: 'system', subtype: 'init', session_id: 'abc' }),
    assistant([toolUse('Write', { file_path: '/work/plan.md', content: 'Plan.' })]),
    JSON.stringify({
      type: 'user',
      message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_1', content: 'refused' }] },
      parent_tool_use_id: null,
    }),
    'not json',
    JSON.stringify({
      type: 'result',
      result: 'First.',
      permission_denials: [
        denial('Write', { file_path: '/work/plan.md', content: 'Plan.' }),
        denial('Bash', { command: 'npm test', description: 'Run the tests' }),
      ],
    }),
    JSON.stringify({ type: 'result', result: 'Second.', permission_denials: { tool_name: 'Edit' } }),
    JSON.stringify({ type: 'result', result: 'Third.' }),
    JSON.stringify({
      type: 'result',
      result: 'Last.',
      permission_denials: [denial('Read', 'no record'), { tool_use_id: 'toolu_2', tool_input: {} }],
    }),
  ].join('\n');
  assert.deepEqual(claudeHarness.headless.refused(`${printed}\n`), [
    refusedCall('Write', { path: '/work/plan.md' }),
    refusedCall('Bash', { description: 'Run the tests', command: 'npm test' }),
    refusedCall('Read', {}),
  ]);
  assert.deepEqual(claudeHarness.headless.refused(printed.split('\n').slice(0, 4).join('\n')), []);
  assert.deepEqual(claudeHarness.headless.refused(''), []);
});

test('opencode: the refused calls are the tool_use events that failed with the error of a rejected permission', () => {
  const rejected =
    'This non-interactive run cannot ask the user for permission, so the request was rejected. ' +
  'Continue without this action.';
  const used = (tool, state) => opencodeLine('tool_use', { type: 'tool', tool, state });
  const printed = [
    opencodeLine('step_start', { type: 'step-start' }),
    opencodeLine('text', { type: 'text', text: 'I will write it.' }),
    'not json',
    used('edit', { status: 'error', input: { path: '/work/hello.txt' }, error: rejected }),
    used('read', { status: 'completed', input: { path: '/work/a.mjs' } }),
    used('read', { status: 'error', input: { path: '/work/b.mjs' }, error: 'File not found: /work/b.mjs' }),
    used('read', {
      status: 'error',
      input: { path: '/work/c.mjs' },
      error: 'The user rejected permission to use this specific tool call.',
    }),
    used('shell', { status: 'error', input: { command: 'npm test', description: 'Run the tests' }, error: rejected }),
    opencodeLine('step_finish', { type: 'step-finish', reason: 'stop' }),
  ].join('\n');
  assert.deepEqual(opencodeHarness.headless.refused(printed), [
    refusedCall('edit', { path: '/work/hello.txt' }),
    refusedCall('shell', { description: 'Run the tests', command: 'npm test' }),
  ]);
  assert.deepEqual(opencodeHarness.headless.refused(''), []);
});

// Unit 0100, R7, R8: what Codex 0.167.0 printed for `codex exec --json`, and the shapes of a response

const THREAD = '01a1b16f-df1e-7c02-9266-33d818a31172';
const CODEX_LINES = {
  started: `{"type":"thread.started","thread_id":"${THREAD}"}`,
  turn: '{"type":"turn.started"}',
  error: '{"type":"error","message":"Reconnecting... 2/5 (unexpected status 401 Unauthorized: ...)"}',
  errorItem:
    '{"type":"item.completed","item":{"id":"item_0","type":"error","message":"Falling back from WebSockets to ..."}}',
  message: (id, text) => JSON.stringify({ type: 'item.completed', item: { id, type: 'agent_message', text } }),
  completed: '{"type":"turn.completed","usage":{"input_tokens":1,"cached_input_tokens":0,"output_tokens":1}}',
  failed: '{"type":"turn.failed","error":{"message":"unexpected status 401 Unauthorized: ..."}}',
};
const FAILED_RUN = [
  CODEX_LINES.started,
  CODEX_LINES.turn,
  CODEX_LINES.error,
  CODEX_LINES.errorItem,
  CODEX_LINES.failed,
];
const ANSWERED_RUN = [
  CODEX_LINES.started,
  CODEX_LINES.turn,
  CODEX_LINES.message('item_0', 'First, I read the unit.'),
  CODEX_LINES.message('item_1', 'Done.\n\n```json\n{}\n```'),
  CODEX_LINES.completed,
];

test('codex: the arguments ask for JSON, choose no session, and resume the session given', () => {
  assert.deepEqual(codexHarness.headless.arguments(undefined), { args: ['--json'], session: undefined });
  assert.deepEqual(codexHarness.headless.arguments(THREAD), { args: ['--json', 'resume', THREAD], session: THREAD });
});

test('codex: the session is the thread_id of thread.started, and the response the last agent_message', () => {
  assert.deepEqual(codexHarness.headless.read(`${ANSWERED_RUN.join('\n')}\n`), {
    response: 'Done.\n\n```json\n{}\n```',
    session: THREAD,
  });
});

test('codex: no response with only error items, and no session without thread.started', () => {
  assert.deepEqual(codexHarness.headless.read(`${FAILED_RUN.join('\n')}\n`), { response: undefined, session: THREAD });
  assert.deepEqual(codexHarness.headless.read(ANSWERED_RUN.slice(1).join('\n')), {
    response: 'Done.\n\n```json\n{}\n```',
    session: undefined,
  });
  assert.deepEqual(codexHarness.headless.read(''), { response: undefined, session: undefined });
  assert.deepEqual(codexHarness.headless.read('Reading prompt from stdin...\nnot json\n'), {
    response: undefined,
    session: undefined,
  });
});

test('codex: follow gives the text of an agent_message with no time, and nothing for any other line', () => {
  assert.deepEqual(followed(codexHarness, CODEX_LINES.message('item_1', 'I read the unit.')), [
    { kind: 'text', time: undefined, text: 'I read the unit.' },
  ]);
  for (const line of [...FAILED_RUN, CODEX_LINES.completed, CODEX_LINES.message('item_2', '\n'), 'not json', '']) {
    assert.deepEqual(followed(codexHarness, line), [], line);
  }
});

test('codex: nothing is refused of any run', () => {
  for (const run of [FAILED_RUN, ANSWERED_RUN, []]) {
    assert.deepEqual(codexHarness.headless.refused(run.join('\n')), []);
  }
});

// Unit 0110, R1 and R13: the errors that ended a step, as Claude Code 2.1.327, OpenCode 2.4.2 and Codex 0.167.0
// printed them on 2026-11-18, each pointed at a local server that answered with a status of 500 or 429, or with 500
// before a valid answer. The fields the readers do not use are left out.

const lines = (...events) =>
  events.map((event) => (typeof event === 'string' ? event : JSON.stringify(event))).join('\n');
const CLAUDE_SESSION = 'a3e1b8e1-1542-4c0f-bf7c-d0ab4dae15cd';
const CLAUDE_500 =
  'API Error: 500 stub: Internal server error. This is a server-side issue, usually temporary — try again in a ' +
  'moment. If it persists, check your inference gateway (127.0.0.1:18500).';
const CLAUDE_FAILED_RUN = lines(
  { type: 'system', subtype: 'init', session_id: CLAUDE_SESSION },
  { type: 'system', subtype: 'api_retry', attempt: 1, max_retries: 10, error_status: 500, session_id: CLAUDE_SESSION },
  {
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'text', text: CLAUDE_500 }] },
    is_api_error_message: true,
    api_error_status: 500,
  },
  { type: 'result', subtype: 'success', is_error: true, result: CLAUDE_500, session_id: CLAUDE_SESSION },
);

test('claude: the result of the last result event is the error that ended the step, once', () => {
  assert.deepEqual(claudeHarness.headless.errors(`${CLAUDE_FAILED_RUN}\n`), [CLAUDE_500]);
});

test('claude: a session that cannot be resumed gives the string of errors of its result', () => {
  const printed = lines({
    type: 'result',
    subtype: 'error_during_execution',
    is_error: true,
    num_turns: 0,
    errors: ['No conversation found with session ID: 11111111-1111-4111-8111-111111111111'],
  });
  assert.deepEqual(claudeHarness.headless.errors(printed), [
    'No conversation found with session ID: 11111111-1111-4111-8111-111111111111',
  ]);
});

test('claude: an error it recovered from, one of an earlier turn and one of a tool call are not read', () => {
  const recovered = lines(
    { type: 'system', subtype: 'api_retry', attempt: 1, error_status: 500 },
    { type: 'result', subtype: 'success', is_error: false, result: 'hi' },
  );
  const earlierTurn = lines(
    { type: 'result', is_error: true, result: 'an error of an earlier turn' },
    { type: 'result', is_error: false, result: 'hi' },
  );
  const toolError = lines(
    { type: 'user', message: { content: [{ type: 'tool_result', is_error: true, content: 'No such file' }] } },
    { type: 'result', is_error: false, result: 'hi' },
  );
  const emptyError = lines({ type: 'result', is_error: true, result: '' });
  for (const printed of [recovered, earlierTurn, toolError, emptyError, '']) {
    assert.deepEqual(claudeHarness.headless.errors(printed), [], printed);
  }
});

const OPENCODE_500 = {
  type: 'error',
  sessionID: 'ses_e106f0531ffespk7j7A10c4abU',
  error: { type: 'provider.no-route', message: 'stub: Internal server error' },
};
const OPENCODE_429 = {
  type: 'error',
  sessionID: 'ses_e106ee3f1ffeD3vtznaVSYRh2Z',
  error: { type: 'provider.rate-limit', message: 'stub: usage limit reached' },
};

test('opencode: every error event is read, in order, as the message of its error', () => {
  assert.deepEqual(opencodeHarness.headless.errors(lines(OPENCODE_500, OPENCODE_429)), [
    'stub: Internal server error',
    'stub: usage limit reached',
  ]);
});

test('opencode: an error that holds no message gives its type, and one with neither gives its JSON', () => {
  const typed = { type: 'error', error: { type: 'provider.no-route' } };
  const bare = { type: 'error', error: { code: 7 } };
  assert.deepEqual(opencodeHarness.headless.errors(lines(typed, bare)), ['provider.no-route', '{"code":7}']);
});

test('opencode: an error of OpenCode 1 shape, with a name and the message in its data, gives its JSON', () => {
  const error = { name: 'APIError', data: { message: 'stub: Internal server error' } };
  assert.deepEqual(opencodeHarness.headless.errors(lines({ type: 'error', error })), [JSON.stringify(error)]);
});

test('opencode: a tool call that failed, the refused one among them, is not an error that ended the step', () => {
  const printed = lines(
    { type: 'tool_use', part: { tool: 'edit', state: { status: 'error', error: 'The user rejected permission' } } },
    { type: 'tool_use', part: { tool: 'read', state: { status: 'error', error: 'No such file' } } },
  );
  assert.deepEqual(opencodeHarness.headless.errors(printed), []);
  assert.deepEqual(opencodeHarness.headless.errors(''), []);
});

const CODEX_429 = 'exceeded retry limit, last status: 429 Too Many Requests';

test('codex: the turn.failed of the run of the 429 gives its message once, and not the events before it', () => {
  const printed = lines(
    CODEX_LINES.started,
    CODEX_LINES.errorItem,
    CODEX_LINES.turn,
    { type: 'error', message: `Reconnecting... 1/1 (${CODEX_429})` },
    { type: 'error', message: CODEX_429 },
    { type: 'turn.failed', error: { message: CODEX_429 } },
  );
  assert.deepEqual(codexHarness.headless.errors(printed), [CODEX_429]);
});

test('codex: a retry it recovered from gives no error, and the failed run of the tests gives its message', () => {
  const recovered = lines(
    CODEX_LINES.started,
    CODEX_LINES.turn,
    { type: 'error', message: 'Reconnecting... 1/1 (We’re currently experiencing high demand)' },
    CODEX_LINES.message('item_1', 'hi'),
    CODEX_LINES.completed,
  );
  assert.deepEqual(codexHarness.headless.errors(recovered), []);
  assert.deepEqual(codexHarness.headless.errors(FAILED_RUN.join('\n')), ['unexpected status 401 Unauthorized: ...']);
  assert.deepEqual(codexHarness.headless.errors(''), []);
});

test('the text of an outcome block reads as the block does, and a text that is not of the form says why', () => {
  assert.deepEqual(readOutcomeText(EXAMPLE_BLOCK), { kind: 'outcome', outcome: EXAMPLE, text: EXAMPLE_BLOCK });
  const malformed = readOutcomeText('{');
  assert.equal(malformed.kind, 'malformed');
  assert.match(malformed.fault, /^the block is not JSON: /);
  assert.equal(readOutcomeText('[]').kind, 'malformed');
});

// 0129 R6, R7, R8: what `junie --output-format json-stream` prints, as the unit records it: a session line first,
// then a line for each step, and a result line last, and for a run without a login an error line and a failed result
// line.

const JUNIE_SESSION = 'e6a1c1f2-3b8d-4c5e-9f7a-1d2e3f4a5b6c';
const JUNIE_RUN = [
  `{"type":"session","sessionId":"${JUNIE_SESSION}"}`,
  '{"type":"step","name":"Run command","details":"npm test","output":"ok 1 - passes"}',
  '{"type":"step","name":"Read file","details":"README.md"}',
  '{"type":"result","status":"success","result":"The unit is done.","errors":[]}',
];
const JUNIE_NO_LOGIN = [
  '{"type":"error","message":"Cannot find authorization. Please authenticate before running Junie."}',
  '{"type":"result","status":"failure","result":"","errors":["Cannot find authorization. Please authenticate ' +
    'before running Junie."]}',
];
const junieOf = (run) => `${run.join('\n')}\n`;

test('junie: a new run chooses no session, and a resumed run continues the one it is given', () => {
  assert.deepEqual(junieHarness.headless.arguments(undefined), {
    args: ['--output-format', 'json-stream'],
    session: undefined,
  });
  assert.deepEqual(junieHarness.headless.arguments(JUNIE_SESSION), {
    args: ['--output-format', 'json-stream', '--session-id', JUNIE_SESSION, '--resume'],
    session: JUNIE_SESSION,
  });
});

test('junie: the session is the first line\'s and the response is the result of the last result line', () => {
  assert.deepEqual(junieHarness.headless.read(junieOf(JUNIE_RUN)), {
    response: 'The unit is done.',
    session: JUNIE_SESSION,
  });
  const later = [...JUNIE_RUN, '{"type":"result","status":"success","result":"Later.","errors":[]}'];
  assert.equal(junieHarness.headless.read(junieOf(later)).response, 'Later.');
});

test('junie: a run that printed no session line has no session, and a failed run has no response', () => {
  assert.deepEqual(junieHarness.headless.read(junieOf(JUNIE_NO_LOGIN)), { response: undefined, session: undefined });
  const notFirst = [JUNIE_RUN[1], ...JUNIE_RUN.slice(0, 1), JUNIE_RUN[3]];
  assert.deepEqual(junieHarness.headless.read(junieOf(notFirst)), {
    response: 'The unit is done.',
    session: undefined,
  });
  assert.deepEqual(junieHarness.headless.read(JUNIE_RUN.slice(1).join('\n')), {
    response: 'The unit is done.',
    session: undefined,
  });
});

test('junie: nothing is read of no output, of text that is no JSON and of a session line with no id', () => {
  assert.deepEqual(junieHarness.headless.read(''), { response: undefined, session: undefined });
  const nothing = { response: undefined, session: undefined };
  assert.deepEqual(junieHarness.headless.read('Loading...\nnot json\n'), nothing);
  assert.deepEqual(junieHarness.headless.read('{"type":"session"}\n'), nothing);
  assert.deepEqual(junieHarness.headless.errors(''), []);
  assert.deepEqual(junieHarness.headless.errors('Loading...\nnot json\n'), []);
});

test('junie: the errors are the message of each error line and each entry of the errors of each result line', () => {
  const MESSAGE = 'Cannot find authorization. Please authenticate before running Junie.';
  assert.deepEqual(junieHarness.headless.errors(junieOf(JUNIE_RUN)), []);
  assert.deepEqual(junieHarness.headless.errors(junieOf(JUNIE_NO_LOGIN)), [MESSAGE, MESSAGE]);
  const several = [
    '{"type":"error","message":"First."}',
    '{"type":"error","message":""}',
    '{"type":"result","status":"failure","result":"","errors":["Second.","", 3, "Third."]}',
  ];
  assert.deepEqual(junieHarness.headless.errors(junieOf(several)), ['First.', 'Second.', 'Third.']);
  const unknownAgent = ['{"type":"result","status":"failure","result":"","errors":["Unknown custom agent \'x\'."]}'];
  assert.deepEqual(junieHarness.headless.errors(junieOf(unknownAgent)), ["Unknown custom agent 'x'."]);
});

test('junie: a step is followed as a call of the tool it names, with its output, and the result as a text', () => {
  const call = (tool) => ({
    kind: 'call',
    time: undefined,
    tool,
    description: undefined,
    path: undefined,
    pattern: undefined,
    command: undefined,
  });
  const text = (words) => ({ kind: 'text', time: undefined, text: words });
  assert.deepEqual(followed(junieHarness, JUNIE_RUN[0]), []);
  assert.deepEqual(followed(junieHarness, JUNIE_RUN[1]), [call('Run command'), text('ok 1 - passes')]);
  assert.deepEqual(followed(junieHarness, JUNIE_RUN[2]), [call('Read file')]);
  assert.deepEqual(followed(junieHarness, JUNIE_RUN[3]), [text('The unit is done.')]);
  assert.deepEqual(followed(junieHarness, '{"type":"step","name":"Run command","output":"\\n\\n"}'), [
    call('Run command'),
  ]);
  assert.deepEqual(followed(junieHarness, JUNIE_NO_LOGIN[1]), []);
  for (const line of ['', 'not json', '[]', '{"type":"step"}', '{"type":"other","name":"x"}', JUNIE_NO_LOGIN[0]]) {
    assert.deepEqual(followed(junieHarness, line), [], line);
  }
});

// 0158 R1, R4: Junie prints the instant of each line in milliseconds since the epoch.

const junieFollowed = (lines, session, readHome) => {
  const follow = junieHarness.headless.follower(session, readHome);
  return lines.flatMap((line) => follow(line));
};
const junieLine = (printed) => JSON.stringify(printed);

test('junie: each event has the instant of its line, and none when the line gives none or gives it as text', () => {
  const instant = 1797023403020;
  const stepWith = (extra) => junieLine({ type: 'step', name: 'Run command', output: 'ok', ...extra });
  const [stepCall, stepText] = junieFollowed([stepWith({ timestamp: instant })], undefined, () => undefined);
  assert.equal(stepCall.time, instant);
  assert.equal(stepText.time, instant);
  const resultLine = junieLine({ type: 'result', result: 'Done.', timestamp: 1797023414914 });
  assert.deepEqual(junieFollowed([resultLine], undefined, () => undefined), [
    { kind: 'text', time: 1797023414914, text: 'Done.' },
  ]);
  for (const line of [stepWith({}), stepWith({ timestamp: String(instant) })]) {
    const times = junieFollowed([line], undefined, () => undefined).map((event) => event.time);
    assert.deepEqual(times, [undefined, undefined], line);
  }
});

// 0158 R2, R4: a resumed run of Junie prints the lines of the session's earlier tasks before those of its own, each
// earlier task ending in a TASK RESULT step, or in a system line when it was interrupted.

const TASKS_FILE = `.junie/sessions/${JUNIE_SESSION}/tasks.json`;
const RESUMED_RUN = [
  { type: 'session', sessionId: JUNIE_SESSION, timestamp: 1000 },
  { type: 'step', name: 'cat a.txt', output: 'hello', timestamp: 1001 },
  { type: 'step', name: 'TASK RESULT', details: 'one', timestamp: 1002 },
  { type: 'system', message: 'Task was interrupted', timestamp: 1003 },
  { type: 'step', name: 'wc -c a.txt', output: '6 a.txt', timestamp: 2000 },
  { type: 'step', name: 'TASK RESULT', details: 'two', timestamp: 2001 },
  { type: 'result', result: 'two', timestamp: 2002 },
].map(junieLine);

function readingTasks(contents) {
  const asked = [];
  const readHome = (path) => {
    asked.push(path);
    return path === TASKS_FILE ? contents : undefined;
  };
  return { asked, readHome };
}

test('junie: a step that continues a session follows its own task alone, past the tasks tasks.json lists', () => {
  const { asked, readHome } = readingTasks('[{"id":1},{"id":2}]');
  const own = junieFollowed(RESUMED_RUN, JUNIE_SESSION, readHome).map((event) =>
    event.kind === 'call' ? [event.tool, event.time] : [event.text, event.time],
  );
  assert.deepEqual(own, [
    ['wc -c a.txt', 2000],
    ['6 a.txt', 2000],
    ['TASK RESULT', 2001],
    ['two', 2002],
  ]);
  assert.deepEqual(asked, [TASKS_FILE]);
});

test('junie: every line is followed when no task is known, and a count too high still follows the result', () => {
  const everything = junieFollowed(RESUMED_RUN, undefined, () => assert.fail('no file is read')).length;
  assert.equal(everything, 7);
  for (const contents of [undefined, 'not json', '{}', '[]']) {
    const { readHome } = readingTasks(contents);
    assert.equal(junieFollowed(RESUMED_RUN, JUNIE_SESSION, readHome).length, everything, String(contents));
  }
  const { readHome } = readingTasks('[{},{},{},{}]');
  assert.deepEqual(junieFollowed(RESUMED_RUN, JUNIE_SESSION, readHome), [
    { kind: 'text', time: 2002, text: 'two' },
  ]);
});

test('junie: nothing is refused of any run', () => {
  for (const run of [JUNIE_RUN, JUNIE_NO_LOGIN, []]) {
    assert.deepEqual(junieHarness.headless.refused(junieOf(run)), []);
  }
});

// 0130 R5, R6, R7: what `agy --print --output-format stream-json` prints, as the unit records it: an init line first,
// step updates, and a result line last.

const AGY_CONVERSATION = '5d1c2a7e-3b0f-4c55-9a53-0c1d2e3f4a5b';
const agyLine = (value) => JSON.stringify(value);
const agyStep = (step) => agyLine({ event: 'step_update', step_update: step });
const AGY_TOOL_ERROR = {
  step_type: 'tool',
  state: 'DONE',
  tool_info: { name: 'read_file' },
  error: { type: 'NOT_FOUND', message: 'no such file' },
};
const AGY_SUBAGENT = {
  step_type: 'subagent',
  state: 'DONE',
  subagent_info: { subagents: [{ type_name: 'research' }, { type_name: 'self' }] },
};
const AGY_RUN = [
  agyLine({ event: 'init', conversation_id: AGY_CONVERSATION, init: {} }),
  agyStep({ step_type: 'tool', state: 'ACTIVE', tool_info: { name: 'run_command' } }),
  agyStep({ step_type: 'tool', state: 'DONE', tool_info: { name: 'run_command' } }),
  agyStep(AGY_TOOL_ERROR),
  agyStep(AGY_SUBAGENT),
  agyStep({ step_type: 'agent_response', state: 'DONE' }),
  agyLine({ event: 'result', result: { status: 'SUCCESS', response: 'The final response.' } }),
];
const AGY_NO_LOGIN = [
  agyLine({ event: 'result', result: { status: 'ERROR', response: '', error: 'authentication failed or timed out' } }),
];
const agyOf = (run) => `${run.join('\n')}\n`;
const NOTHING_READ = { response: undefined, session: undefined };

test('agy: a new run chooses no conversation, and a resumed run continues the one it is given', () => {
  assert.deepEqual(agyHarness.headless.arguments(undefined), {
    args: ['--output-format', 'stream-json'],
    session: undefined,
  });
  assert.deepEqual(agyHarness.headless.arguments(AGY_CONVERSATION), {
    args: ['--output-format', 'stream-json', '--conversation', AGY_CONVERSATION],
    session: AGY_CONVERSATION,
  });
});

test("agy: the conversation is the init line's, the response the result's, and a tool's error is no error", () => {
  assert.deepEqual(agyHarness.headless.read(agyOf(AGY_RUN)), {
    response: 'The final response.',
    session: AGY_CONVERSATION,
  });
  assert.deepEqual(agyHarness.headless.errors(agyOf(AGY_RUN)), []);
});

test('agy: a run that is not logged in has no conversation and no response, and the error says how to log in', () => {
  assert.deepEqual(agyHarness.headless.read(agyOf(AGY_NO_LOGIN)), NOTHING_READ);
  const [error, ...more] = agyHarness.headless.errors(agyOf(AGY_NO_LOGIN));
  assert.deepEqual(more, []);
  assert.match(error, /^Antigravity CLI is not logged in\. Log it in from a session of agy, in the sandbox with /);
});

test('agy: the error of a result is read as a string or as an object, with its status when that is not SUCCESS', () => {
  const result = (fields) => agyOf([agyLine({ event: 'result', result: fields })]);
  assert.deepEqual(agyHarness.headless.errors(result({ status: 'ERROR', error: 'it broke' })), ['ERROR: it broke']);
  assert.deepEqual(
    agyHarness.headless.errors(result({ status: 'ERROR', error: { type: 'X', message: 'it broke' } })),
    ['ERROR: it broke'],
  );
  assert.deepEqual(agyHarness.headless.errors(result({ status: 'CANCELLED' })), ['CANCELLED']);
  assert.deepEqual(agyHarness.headless.errors(result({ status: 'SUCCESS', error: 'warned' })), ['warned']);
  assert.deepEqual(agyHarness.headless.errors(result({ status: 'SUCCESS', response: 'x' })), []);
});

test('agy: a stream with no init first has no conversation, and an output with no result gives nothing', () => {
  const notFirst = [AGY_RUN[1], ...AGY_RUN.filter((line, index) => index !== 1)];
  assert.equal(agyHarness.headless.read(agyOf(notFirst)).session, undefined);
  assert.deepEqual(agyHarness.headless.read(''), NOTHING_READ);
  assert.deepEqual(agyHarness.headless.read('Loading...\nnot json\n'), NOTHING_READ);
  assert.deepEqual(agyHarness.headless.errors(''), []);
  assert.deepEqual(agyHarness.headless.errors('Loading...\nnot json\n'), []);
  assert.deepEqual(agyHarness.headless.errors(agyOf(AGY_RUN.slice(0, 3))), []);
  const withoutResult = agyOf(AGY_RUN.slice(0, 3));
  assert.deepEqual(agyHarness.headless.read(withoutResult), { response: undefined, session: AGY_CONVERSATION });
});

test('agy: follow shows each DONE tool step by its name, each subagent by its type and the final response', () => {
  const events = AGY_RUN.flatMap((line) => followed(agyHarness, line));
  assert.deepEqual(
    events.map((entry) => (entry.kind === 'call' ? `call ${entry.tool}` : `text ${entry.text}`)),
    ['call run_command', 'call read_file', 'call research', 'call self', 'text The final response.'],
  );
  assert.deepEqual(followed(agyHarness, AGY_RUN[1]), []);
  assert.deepEqual(followed(agyHarness, AGY_RUN[5]), []);
  assert.deepEqual(followed(agyHarness, AGY_RUN[0]), []);
  assert.deepEqual(followed(agyHarness, 'not json'), []);
  assert.deepEqual(followed(agyHarness, agyStep({ step_type: 'checkpoint', state: 'DONE' })), []);
});

test('agy: refused is empty for every run', () => {
  for (const run of [AGY_RUN, AGY_NO_LOGIN]) assert.deepEqual(agyHarness.headless.refused(agyOf(run)), []);
});

// 0160 R5, R6, R7: what `copilot --output-format json` prints, as the unit records it: one object per line, the fields
// of an event under `data`, a subagent's line with an `agentId` beside its `type`, and a `result` line last.

const COPILOT_SESSION = '0f8d2a4e-5b1c-4c7e-8a90-3d5f7b9c1e2a';
const COPILOT_AT = '2026-12-12T11:00:00.000Z';
const copilotLine = (type, data, extra = {}) => JSON.stringify({ type, data, timestamp: COPILOT_AT, ...extra });
const copilotMessage = (content, extra) => copilotLine('assistant.message', { content }, extra);
const copilotCall = (toolName, args, extra) =>
  copilotLine('tool.execution_start', { toolName, arguments: args }, extra);
const copilotResult = (exitCode) =>
  JSON.stringify({ type: 'result', sessionId: COPILOT_SESSION, exitCode, usage: {} });
const copilotOf = (run) => run.map((line) => `${line}\n`).join('');
const SUBAGENT = { agentId: 'a-1' };
const COPILOT_WORK = [
  copilotLine('session.start', { sessionId: COPILOT_SESSION }),
  copilotMessage(''),
  copilotMessage('I read the unit.'),
  copilotCall('bash', { command: 'npm test', description: 'Run the tests' }),
  copilotCall('view', { path: 'README.md', command: 'view' }),
  copilotCall('task', { agent_type: 'explore' }),
  copilotLine('subagent.started', { agentName: 'explore' }),
  copilotMessage('From the subagent.', SUBAGENT),
  copilotCall('grep', { pattern: 'x' }, SUBAGENT),
  copilotMessage('The unit is done.'),
  copilotMessage(''),
  copilotMessage('Also from the subagent.', SUBAGENT),
];
const COPILOT_RUN = [...COPILOT_WORK, copilotResult(0)];
const COPILOT_RECOVERED = [
  copilotLine('session.error', { message: 'Retried.' }),
  ...COPILOT_WORK,
  copilotResult(0),
];
const COPILOT_FAILED = [
  copilotLine('session.error', { message: 'First.' }),
  copilotLine('session.error', { message: 'Second.' }),
  copilotResult(1),
];
const COPILOT_CUT_OFF = [copilotLine('session.error', { message: 'Lost.' })];
const COPILOT_NO_LOGIN = [copilotResult(1)];

test('copilot: a new run is given its session as --session-id, and a later one resumes it', () => {
  const first = copilotHarness.headless.arguments(undefined);
  assert.deepEqual(first.args.slice(0, 2), ['--output-format', 'json']);
  assert.equal(first.args.length, 3);
  assert.equal(first.args[2], `--session-id=${first.session}`);
  assert.match(first.session, UUID);
  assert.notEqual(copilotHarness.headless.arguments(undefined).session, first.session);
  assert.deepEqual(copilotHarness.headless.arguments(COPILOT_SESSION), {
    args: ['--output-format', 'json', `--resume=${COPILOT_SESSION}`],
    session: COPILOT_SESSION,
  });
});

test('copilot: a message of line breaks alone is followed, as it is the response', () => {
  const blank = copilotMessage('\n');

  const { response } = copilotHarness.headless.read(copilotOf([copilotMessage('Done.'), blank, copilotResult(0)]));

  assert.equal(response, '\n');
  assert.deepEqual(copilotHarness.headless.follower()(blank), [
    { kind: 'text', time: Date.parse(COPILOT_AT), text: '\n' },
  ]);
});

test('copilot: the response is the last message of the main agent, and the session that of the result line', () => {
  for (const run of [COPILOT_RUN, COPILOT_RECOVERED]) {
    assert.deepEqual(copilotHarness.headless.read(copilotOf(run)), {
      response: 'The unit is done.',
      session: COPILOT_SESSION,
    });
  }
  for (const run of [COPILOT_FAILED, COPILOT_NO_LOGIN]) {
    assert.deepEqual(copilotHarness.headless.read(copilotOf(run)), { response: undefined, session: COPILOT_SESSION });
  }
  const nothing = { response: undefined, session: undefined };
  for (const output of ['', 'Loading...\n', copilotOf(COPILOT_CUT_OFF)]) {
    assert.deepEqual(copilotHarness.headless.read(output), nothing, output);
  }
});

test('copilot: the errors are those of a run whose result is not 0, or that printed no result, and none else', () => {
  const errors = (run) => copilotHarness.headless.errors(copilotOf(run));
  assert.deepEqual(errors(COPILOT_RUN), []);
  assert.deepEqual(errors(COPILOT_RECOVERED), []);
  assert.deepEqual(errors(COPILOT_FAILED), ['First.', 'Second.']);
  assert.deepEqual(errors(COPILOT_CUT_OFF), ['Lost.']);
  assert.deepEqual(errors(COPILOT_NO_LOGIN), []);
  assert.deepEqual(copilotHarness.headless.errors(''), []);
  for (const run of [COPILOT_RUN, COPILOT_FAILED, COPILOT_NO_LOGIN]) {
    assert.deepEqual(copilotHarness.headless.refused(copilotOf(run)), []);
  }
});

test('copilot: follow shows the calls, the subagent and the messages of the main agent, in their order', () => {
  const time = Date.parse(COPILOT_AT);
  const text = (words) => ({ kind: 'text', time, text: words });
  const call = (tool, command) => ({
    kind: 'call',
    time,
    tool,
    description: undefined,
    path: undefined,
    pattern: undefined,
    command,
  });
  const follow = copilotHarness.headless.follower(undefined, () => undefined);
  assert.deepEqual(COPILOT_RUN.flatMap((line) => follow(line)), [
    text('I read the unit.'),
    call('bash', 'npm test'),
    call('view', undefined),
    call('task', undefined),
    call('explore', undefined),
    call('grep', undefined),
    text('The unit is done.'),
  ]);
  for (const line of ['', 'not json', '{"type":"other"}', '{"type":"tool.execution_start","data":{}}']) {
    assert.deepEqual(followed(copilotHarness, line), [], line);
  }
  const untimed = JSON.stringify({ type: 'assistant.message', data: { content: 'x' }, timestamp: 'no instant' });
  assert.deepEqual(followed(copilotHarness, untimed), [{ kind: 'text', time: undefined, text: 'x' }]);
});
