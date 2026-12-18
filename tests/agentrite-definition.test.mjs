import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  mergedReviewerSteps,
  overriddenDefinition,
  parseDefinition,
  stepNamesOf,
} from '../scripts/agentrite-definition.mjs';
import { parseSettings } from '../scripts/agentrite-settings.mjs';

const TEMPLATE = parseSettings(
  readFileSync(new URL('../templates/project/agentrite.json', import.meta.url), 'utf-8'),
);
const DEFAULT = readFileSync(new URL('../orchestrator.json', import.meta.url), 'utf-8');
const PATH = 'rules/orchestrator.json';
const CONTEXT = { path: PATH, roles: Object.keys(TEMPLATE.roles), harnesses: TEMPLATE.harnesses };

const ROLES_MUST =
  'a role that roles in agentrite.json names: ' +
  'specifier, planner, implementer, reviewer, review-merger and spec-reviewer';
const HARNESS_MUST = 'a harness that harnesses in agentrite.json names: claude and opencode';
const MODEL_MUST = "the harness's own id of a model, as a string that is not empty";
const OBJECT_MUST = 'It must hold a JSON object with one key, steps';
const STEP_KEYS =
  'A step holds role, harness and model, and may hold name, effort, prompt, stopWhen and timeoutMinutes';

function parse(definition, context = CONTEXT) {
  return parseDefinition(typeof definition === 'string' ? definition : JSON.stringify(definition), context);
}

function refuses(definition, message, context = CONTEXT) {
  assert.throws(() => parse(definition, context), { message: `${context.path}: ${message}` }, message);
}

const step = (overrides = {}) => ({ role: 'implementer', harness: 'claude', model: 'claude-sonnet-5-5', ...overrides });
const repeat = (overrides = {}) => ({ repeat: { name: 'review', times: 2, steps: [step()], ...overrides } });

// R4

test('the default definition is taken with the roles and harnesses of the default file, as typed', () => {
  assert.deepEqual(parse(DEFAULT), {
    steps: [
      { name: 'planner', role: 'planner', harness: 'claude', model: 'claude-opus-5-5', effort: 'medium' },
      {
        repeat: {
          name: 'review',
          times: 3,
          until: 'no-findings',
          steps: [
            {
              name: 'implementer',
              role: 'implementer',
              harness: 'claude',
              model: 'claude-sonnet-5-5',
              effort: 'medium',
              prompt:
                "From round 2, this definition accepts review findings you agree with. Propose declining others.",
            },
            { name: 'reviewer', role: 'reviewer', harness: 'opencode', model: 'openai/gpt-6.2-sol', effort: 'high' },
          ],
        },
      },
    ],
  });
});

// 0112 R6

test('a step with an effort is taken with it, inside a repeat and outside one, and one without has no key', () => {
  const efforts = step({ effort: 'high' });
  assert.deepEqual(parse({ steps: [efforts, repeat({ steps: [efforts] })] }), {
    steps: [efforts, { repeat: { name: 'review', times: 2, steps: [efforts] } }],
  });
  assert.equal(Object.hasOwn(parse({ steps: [step()] }).steps[0], 'effort'), false);
});

test('an effort that is not a string that is not empty is refused at its place', () => {
  for (const effort of ['', 3, true, null, [], {}]) {
    const must = 'a string that is not empty';
    refuses({ steps: [step({ effort })] }, `steps[0].effort is ${JSON.stringify(effort)}. It must hold ${must}`);
    refuses(
      { steps: [step(), repeat({ steps: [step(), step({ effort })] })] },
      `steps[1].repeat.steps[1].effort is ${JSON.stringify(effort)}. It must hold ${must}`,
    );
  }
});

// R5 to R8

test('a step with prompt and stopWhen is taken, inside a repeat and outside one', () => {
  const full = step({ prompt: 'Look closely.', stopWhen: 'blocking-findings' });
  assert.deepEqual(parse({ steps: [full, repeat({ steps: [full] })] }), {
    steps: [full, { repeat: { name: 'review', times: 2, steps: [full] } }],
  });
});

test('a repeat without until is taken, and times of 1 and of 3.0', () => {
  assert.deepEqual(parse({ steps: [repeat({ times: 1 })] }), {
    steps: [{ repeat: { name: 'review', times: 1, steps: [step()] } }],
  });
  const text = `{"steps": [{"repeat": {"name": "review", "times": 3.0, "steps": [${JSON.stringify(step())}]}}]}`;
  assert.equal(parse(text).steps[0].repeat.times, 3);
});

test('a repeat with until no-findings is taken, as typed', () => {
  assert.deepEqual(parse({ steps: [repeat({ until: 'no-findings' })] }), {
    steps: [{ repeat: { name: 'review', times: 2, steps: [step()], until: 'no-findings' } }],
  });
});

test('a role of the project own and a harness the project names alone are taken', () => {
  const context = { path: PATH, roles: ['planner', 'security-reviewer'], harnesses: ['opencode'] };
  const own = { role: 'security-reviewer', harness: 'opencode', model: 'x' };
  assert.deepEqual(parse({ steps: [own] }, context), { steps: [own] });
});

// R9: the faults, each with its whole message.

test('a text that is not JSON is refused with the parser own error', () => {
  let parserMessage;
  try {
    JSON.parse('{ "steps": ');
  } catch (error) {
    parserMessage = error.message;
  }
  assert.throws(() => parse('{ "steps": '), { message: `${PATH} is not JSON: ${parserMessage}. ${OBJECT_MUST}` });
});

test('JSON that is no object is refused, with what it holds', () => {
  for (const value of [[], null, 5, '"steps"', true]) {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    assert.throws(() => parse(text), {
      message: `${PATH} holds ${JSON.stringify(JSON.parse(text))}, which is no JSON object. ${OBJECT_MUST}`,
    });
  }
});

test('steps that is missing, empty or not a list is refused', () => {
  const must = 'It must hold a list of one or more items, each a step, a group or a repeat';
  refuses({}, `steps is missing. ${must}`);
  refuses({ steps: [] }, `steps is []. ${must}`);
  refuses({ steps: step() }, `steps is ${JSON.stringify(step())}. ${must}`);
  refuses({ steps: null }, `steps is null. ${must}`);
});

test('an item that is no object is refused', () => {
  for (const value of [5, 'planner', null, [step()]]) {
    const must = 'It must hold a step, a group or a repeat, as an object';
    refuses({ steps: [step(), value] }, `steps[1] is ${JSON.stringify(value)}. ${must}`);
  }
});

test('a role and a harness that the settings do not name are refused, toString among the roles', () => {
  for (const role of ['architect', 'toString', '', 5]) {
    refuses({ steps: [step({ role })] }, `steps[0].role is ${JSON.stringify(role)}. It must hold ${ROLES_MUST}`);
  }
  refuses({ steps: [step({ role: undefined })] }, `steps[0].role is missing. It must hold ${ROLES_MUST}`);
  for (const harness of ['codex', 'toString', '', null]) {
    refuses(
      { steps: [step({ harness })] },
      `steps[0].harness is ${JSON.stringify(harness)}. It must hold ${HARNESS_MUST}`,
    );
  }
  const context = { path: PATH, roles: ['planner'], harnesses: ['opencode'] };
  refuses(
    { steps: [step({ role: 'planner' })] },
    'steps[0].harness is "claude". It must hold a harness that harnesses in agentrite.json names: opencode',
    context,
  );
  refuses(
    { steps: [step({ harness: 'opencode' })] },
    'steps[0].role is "implementer". It must hold a role that roles in agentrite.json names: planner',
    context,
  );
});

test('a model that is missing, empty or no string, and a prompt that is empty or no string, are refused', () => {
  for (const model of ['', 5, null]) {
    refuses(
      { steps: [repeat({ steps: [step({ model })] })] },
      `steps[0].repeat.steps[0].model is ${JSON.stringify(model)}. It must hold ${MODEL_MUST}`,
    );
  }
  refuses({ steps: [step({ model: undefined })] }, `steps[0].model is missing. It must hold ${MODEL_MUST}`);
  for (const prompt of ['', 5, null, ['a']]) {
    refuses(
      { steps: [step({ prompt })] },
      `steps[0].prompt is ${JSON.stringify(prompt)}. It must hold a string that is not empty`,
    );
  }
});

test('stopWhen and until of any other value are refused', () => {
  for (const stopWhen of ['blocking-finding', 'no-blocking-findings', true, null, '']) {
    refuses(
      { steps: [step({ stopWhen })] },
      `steps[0].stopWhen is ${JSON.stringify(stopWhen)}. It must hold "blocking-findings"`,
    );
  }
  for (const until of ['blocking-findings', 'no-blocking', false, null]) {
    refuses(
      { steps: [repeat({ until })] },
      `steps[0].repeat.until is ${JSON.stringify(until)}. It must hold "no-blocking-findings" or "no-findings"`,
    );
  }
});

// R1, R2 and R11 of unit 0069

test('a step with timeoutMinutes from 0.05 to 1440 is taken with the value, inside a repeat and outside one', () => {
  for (const timeoutMinutes of [0.05, 1, 30, 1440]) {
    const limited = step({ timeoutMinutes });
    assert.deepEqual(parse({ steps: [limited, repeat({ steps: [limited] })] }), {
      steps: [limited, { repeat: { name: 'review', times: 2, steps: [limited] } }],
    });
  }
  assert.ok(!Object.hasOwn(parse({ steps: [step()] }).steps[0], 'timeoutMinutes'));
});

test('timeoutMinutes that is no number greater than 0 and at most 1440 is refused, inside a repeat and outside', () => {
  const must = 'It must hold a number greater than 0 and at most 1440';
  for (const timeoutMinutes of [0, -1, 1440.5, 1441, '30', true, null, [], {}]) {
    const value = JSON.stringify(timeoutMinutes);
    refuses({ steps: [step({ timeoutMinutes })] }, `steps[0].timeoutMinutes is ${value}. ${must}`);
    refuses(
      { steps: [repeat({ steps: [step({ timeoutMinutes })] })] },
      `steps[0].repeat.steps[0].timeoutMinutes is ${value}. ${must}`,
    );
  }
});

test('times that is no whole number of one or more is refused', () => {
  const must = 'It must hold a whole number of one or more';
  for (const times of [0, -1, 1.5, '3', null]) {
    refuses({ steps: [repeat({ times })] }, `steps[0].repeat.times is ${JSON.stringify(times)}. ${must}`);
  }
  refuses({ steps: [{ repeat: { name: 'review', steps: [step()] } }] }, `steps[0].repeat.times is missing. ${must}`);
});

test('a repeat whose object or steps is not of the form is refused', () => {
  const objectMust = 'It must hold an object with name, times and steps, and optionally until';
  for (const value of [5, [], null, 'twice']) {
    refuses({ steps: [{ repeat: value }] }, `steps[0].repeat is ${JSON.stringify(value)}. ${objectMust}`);
  }
  const stepsMust = 'It must hold a list of one or more steps or groups';
  refuses({ steps: [repeat({ steps: [] })] }, `steps[0].repeat.steps is []. ${stepsMust}`);
  refuses({ steps: [repeat({ steps: undefined })] }, `steps[0].repeat.steps is missing. ${stepsMust}`);
  refuses({ steps: [repeat({ steps: 'all' })] }, `steps[0].repeat.steps is "all". ${stepsMust}`);
  refuses({ steps: [repeat({ steps: [5] })] }, 'steps[0].repeat.steps[0] is 5. It must hold a step or a group');
});

test('a repeat inside a repeat is refused, saying that a repeat holds no repeat', () => {
  const inner = repeat();
  refuses(
    { steps: [repeat({ steps: [step(), inner] })] },
    `steps[0].repeat.steps[1] is ${JSON.stringify(inner)}. It must hold a step or a group. A repeat holds no repeat`,
  );
});

test('a key that a place does not take is refused, at the root, in a step, in a repeat and in its object', () => {
  refuses({ steps: [step()], name: 'x' }, 'name is no key of a definition. A definition holds one key, steps');
  refuses({ steps: [step({ modle: 'x' })] }, `steps[0].modle is no key of a step. ${STEP_KEYS}`);
  refuses(
    { steps: [repeat({ steps: [step({ until: 'no-blocking-findings' })] })] },
    `steps[0].repeat.steps[0].until is no key of a step. ${STEP_KEYS}`,
  );
  refuses(
    { steps: [{ ...repeat(), stopWhen: 'blocking-findings' }] },
    'steps[0].stopWhen is no key of a repeat. A repeat holds one key, repeat',
  );
  refuses(
    { steps: [repeat({ stopWhen: 'blocking-findings' })] },
    'steps[0].repeat.stopWhen is no key of the object of repeat. ' +
      'The object of repeat holds name, times and steps, and may hold until',
  );
});

// R9: the order in which faults are found.

test('of two faults, the first in the text is named', () => {
  refuses({ steps: [step({ model: '' }), step({ role: 'x' })] }, `steps[0].model is "". It must hold ${MODEL_MUST}`);
  refuses({ steps: [step({ role: 'x' }), step({ model: '' })] }, `steps[0].role is "x". It must hold ${ROLES_MUST}`);
  refuses({ name: 'x', steps: [] }, 'name is no key of a definition. A definition holds one key, steps');
});

test('in one object, a key it does not take is named before a value of the wrong form', () => {
  refuses({ steps: [{ model: '', role: 'x', extra: 1 }] }, `steps[0].extra is no key of a step. ${STEP_KEYS}`);
  refuses({ steps: [step({ model: '', role: 'x' })] }, `steps[0].role is "x". It must hold ${ROLES_MUST}`);
});

test('a definition read with its path alone takes a role and a harness that are strings that are not empty', () => {
  const context = { path: PATH };
  const given = { steps: [step({ role: 'anything', harness: 'elsewhere' })] };

  assert.deepEqual(parse(given, context), given);
  refuses({ steps: [step({ role: '' })] }, 'steps[0].role is "". It must hold a string that is not empty', context);
  refuses({ steps: [step({ harness: 3 })] }, 'steps[0].harness is 3. It must hold a string that is not empty', context);
});

// 0125 R13, R14

const MERGE_CONTEXT = { ...CONTEXT, roles: [...CONTEXT.roles, 'review-merger'] };
const reviewer = (overrides = {}) => step({ role: 'reviewer', harness: 'opencode', model: 'm', ...overrides });
const merger = () => step({ role: 'review-merger', harness: 'opencode', model: 'm' });
const MERGER_MUST =
  'a role other than review-merger here, since a step of the review-merger directly follows a reviewer step in ' +
  'the same list of steps';
const STOP_MUST =
  'nothing here, since the review-merger merges the review of this reviewer step, and a reviewer step whose ' +
  'review is merged holds no stopWhen';

test('mergedReviewerSteps gives the unbroken run of reviewer steps directly before each review-merger step', () => {
  const [firstReviewer, secondReviewer, thirdReviewer] = ['a', 'b', 'c'].map((model) => reviewer({ model }));
  const merged = (items) => mergedReviewerSteps(items).map((found) => found.model);
  assert.deepEqual(merged([firstReviewer, secondReviewer, merger()]), ['a', 'b']);
  assert.deepEqual(merged([step(), firstReviewer, secondReviewer, merger(), thirdReviewer]), ['a', 'b']);
  assert.deepEqual(merged([firstReviewer, step(), secondReviewer, merger()]), ['b']);
  assert.deepEqual(merged([firstReviewer, merger(), secondReviewer, merger()]), ['a', 'b']);
  assert.deepEqual(merged([firstReviewer, secondReviewer]), []);
  assert.deepEqual(merged([firstReviewer, repeat(), merger()]), []);
});

test('two reviewers and the review-merger are taken in a repeat and at the top level', () => {
  const steps = [reviewer(), reviewer({ harness: 'claude' }), merger()];
  assert.equal(parse({ steps: [repeat({ steps })] }, MERGE_CONTEXT).steps[0].repeat.steps.length, 3);
  assert.equal(parse({ steps }, MERGE_CONTEXT).steps.length, 3);
  assert.ok(parse({ steps: [reviewer({ stopWhen: 'blocking-findings' })] }, MERGE_CONTEXT));
});

test('a review-merger step that no reviewer step directly precedes is refused at its role', () => {
  const must = `It must hold ${MERGER_MUST}`;
  refuses({ steps: [merger()] }, `steps[0].role is "review-merger". ${must}`, MERGE_CONTEXT);
  refuses({ steps: [step(), merger()] }, `steps[1].role is "review-merger". ${must}`, MERGE_CONTEXT);
  refuses(
    { steps: [step(), repeat({ steps: [step(), step(), merger()] })] },
    `steps[1].repeat.steps[2].role is "review-merger". ${must}`,
    MERGE_CONTEXT,
  );
  refuses(
    { steps: [reviewer(), repeat({ steps: [merger()] })] },
    `steps[1].repeat.steps[0].role is "review-merger". ${must}`,
    MERGE_CONTEXT,
  );
  refuses(
    { steps: [repeat({ steps: [reviewer()] }), merger()] },
    `steps[1].role is "review-merger". ${must}`,
    MERGE_CONTEXT,
  );
});

test('a reviewer step whose review is merged with stopWhen is refused at its stopWhen', () => {
  const stop = reviewer({ stopWhen: 'blocking-findings' });
  const must = `It must hold ${STOP_MUST}`;
  refuses(
    { steps: [repeat({ steps: [reviewer(), stop, merger()] })] },
    `steps[0].repeat.steps[1].stopWhen is "blocking-findings". ${must}`,
    MERGE_CONTEXT,
  );
  refuses({ steps: [stop, merger()] }, `steps[0].stopWhen is "blocking-findings". ${must}`, MERGE_CONTEXT);
  const unmerged = [stop, step(), reviewer(), merger()];
  assert.equal(parse({ steps: unmerged }, MERGE_CONTEXT).steps.length, 4);
});

// 0127 R11, R12

const PARALLEL_ROLES = { reviewer: true, 'review-merger': false, implementer: false, 'qa-checker': true };
const GROUP_CONTEXT = {
  ...CONTEXT,
  roles: [...CONTEXT.roles, 'qa-checker'],
  roleOf: (role) => ({ path: `rules/${role}.md`, parallelizable: PARALLEL_ROLES[role] ?? false }),
};
const group = (...steps) => ({ parallel: { steps } });
const qa = (overrides = {}) => step({ role: 'qa-checker', harness: 'claude', model: 'm', ...overrides });
const reviewerBy = (model) => reviewer({ model });

test('a group of two or more steps is taken in steps of the definition and of a repeat', () => {
  const steps = [group(reviewerBy('a'), reviewerBy('b'), qa()), merger()];
  assert.deepEqual(parse({ steps }, GROUP_CONTEXT), { steps });
  assert.deepEqual(parse({ steps: [repeat({ steps })] }, GROUP_CONTEXT).steps[0].repeat.steps, steps);
  assert.ok(parse({ steps: [group(reviewerBy('a'), qa())] }, GROUP_CONTEXT));
});

for (const [name, definition, message] of [
  [
    'a group of one step',
    { steps: [group(qa())] },
    'steps[0].parallel.steps is [' + JSON.stringify(qa()) + ']. It must hold a list of two or more steps',
  ],
  [
    'a group with a key beside parallel',
    { steps: [{ ...group(qa(), reviewerBy('a')), times: 2 }] },
    'steps[0].times is no key of a group. A group holds one key, parallel',
  ],
  [
    'a group with a key beside steps',
    { steps: [{ parallel: { steps: [qa(), reviewerBy('a')], times: 2 } }] },
    'steps[0].parallel.times is no key of the object of parallel. The object of parallel holds one key, steps',
  ],
  [
    'a repeat in a group',
    { steps: [group(qa(), repeat())] },
    `steps[0].parallel.steps[1] is ${JSON.stringify(repeat())}. It must hold a step. A group holds no repeat`,
  ],
  [
    'a group in a group',
    { steps: [group(qa(), group(qa(), reviewerBy('a')))] },
    `steps[0].parallel.steps[1] is ${JSON.stringify(group(qa(), reviewerBy('a')))}. ` +
      'It must hold a step. A group holds no group',
  ],
  [
    'a step whose role is not parallelizable',
    { steps: [group(qa(), step())] },
    'steps[0].parallel.steps[1].role is "implementer". It must hold a role that runs beside other steps, since this ' +
      'step is in a group. The front matter of rules/implementer.md, the file of the role implementer, holds no ' +
      'parallelizable: true',
  ],
  [
    'two steps of the same role, harness and model',
    { steps: [group(qa(), reviewerBy('a'), qa())] },
    `steps[0].parallel.steps[2] is ${JSON.stringify(qa())}. It must hold a step that differs in role, harness or ` +
      'model from the step at steps[0].parallel.steps[0], since the two would share one session',
  ],
  [
    'a group of two reviewers with no merger',
    { steps: [group(reviewerBy('a'), reviewerBy('b'))] },
    `steps[0] is ${JSON.stringify(group(reviewerBy('a'), reviewerBy('b')))}. It must hold a review-merger step ` +
      'directly after it, since two or more of its steps are of the reviewer role, and the reviews of its reviewer ' +
      'steps need a review-merger to merge them',
  ],
  [
    'a merged reviewer step of a group with stopWhen',
    { steps: [group(reviewerBy('a'), reviewer({ model: 'b', stopWhen: 'blocking-findings' })), merger()] },
    'steps[0].parallel.steps[1].stopWhen is "blocking-findings". It must hold ' + STOP_MUST,
  ],
  [
    'a reviewer step before a group that holds stopWhen',
    { steps: [reviewer({ model: 'z', stopWhen: 'blocking-findings' }), group(reviewerBy('a'), qa()), merger()] },
    'steps[0].stopWhen is "blocking-findings". It must hold ' + STOP_MUST,
  ],
]) {
  test(`${name} is refused, before anything runs and naming where`, () => {
    refuses(definition, message, GROUP_CONTEXT);
  });
}

test('a review-merger directly after a group with a reviewer step is taken, with a reviewer step before it', () => {
  const steps = [reviewerBy('z'), group(reviewerBy('a'), qa()), merger()];
  assert.equal(parse({ steps }, GROUP_CONTEXT).steps.length, 3);
});

test('a review-merger that only a group with no reviewer step precedes is refused at its role', () => {
  refuses(
    { steps: [group(qa(), qa({ harness: 'opencode' })), merger()] },
    `steps[1].role is "review-merger". It must hold ${MERGER_MUST}`,
    GROUP_CONTEXT,
  );
});

test('mergedReviewerSteps counts a group as its reviewer steps and goes on past it', () => {
  const [before, first, second, other] = ['z', 'a', 'b', 'c'].map(reviewerBy);
  const merged = (items) => mergedReviewerSteps(items).map((found) => found.model);
  assert.deepEqual(merged([before, group(first, qa()), merger()]), ['z', 'a']);
  assert.deepEqual(merged([group(first, second), merger()]), ['a', 'b']);
  assert.deepEqual(merged([other, group(first, second), step(), merger()]), []);
  assert.deepEqual(merged([other, group(qa(), qa({ harness: 'opencode' })), merger()]), []);
  assert.deepEqual(merged([group(first, qa()), group(second, qa({ harness: 'opencode' })), merger()]), ['a', 'b']);
});

test('a group of steps of other roles, and a group with one reviewer beside them, need no merger', () => {
  assert.ok(parse({ steps: [group(qa(), qa({ harness: 'opencode' }))] }, GROUP_CONTEXT));
  assert.ok(parse({ steps: [group(reviewerBy('a'), qa())] }, GROUP_CONTEXT));
});

test('a group read without the roles of the project is not judged by their front matter', () => {
  const context = { path: PATH };
  assert.ok(parse({ steps: [group(step(), step({ harness: 'opencode' }))] }, context));
});

// 0149 R1, R12

const NAME_MUST =
  'It must hold a name of one or more words of the lowercase letters a to z and the digits 0 to 9, joined by single ' +
  'hyphens';

test('a repeat without name is refused at steps[1].repeat.name, saying what it must hold', () => {
  refuses(
    { steps: [step(), { repeat: { times: 2, steps: [step()] } }] },
    `steps[1].repeat.name is missing. ${NAME_MUST}`,
  );
});

test('a name that is not a string or not of the form is refused', () => {
  for (const name of [5, null, [], '', 'Review', 'a_b', 'a b', '-a', 'a-', 'a--b', 'é']) {
    refuses({ steps: [repeat({ name })] }, `steps[0].repeat.name is ${JSON.stringify(name)}. ${NAME_MUST}`);
  }
});

test('names of one word, of several words and with digits are taken, each as typed', () => {
  for (const name of ['review', 'second-pass', 'r2', '3', 'a-1-b']) {
    assert.equal(parse({ steps: [repeat({ name })] }).steps[0].repeat.name, name);
  }
});

test('the key name is judged first among the keys of repeat, in the order of the object', () => {
  refuses(
    { steps: [{ repeat: { times: 2, steps: [step()], extra: 1 } }] },
    'steps[0].repeat.extra is no key of the object of repeat. The object of repeat holds name, times and steps, and ' +
      'may hold until',
  );
  refuses(
    { steps: [{ repeat: { name: 'Bad', times: 'x', steps: [step()] } }] },
    `steps[0].repeat.name is "Bad". ${NAME_MUST}`,
  );
});

test('a second repeat with the name of the first is refused, naming its place and the first', () => {
  refuses(
    { steps: [repeat(), step(), repeat()] },
    'steps[2].repeat.name is "review". It must hold a name that no other step or repeat of the definition holds, ' +
      'as steps[0].repeat.name does',
  );
  assert.ok(parse({ steps: [repeat(), step(), repeat({ name: 'again' })] }));
});

test('a definition a run kept reads a repeat without name, and still refuses a bad or doubled name', () => {
  const kept = { ...CONTEXT, kept: true };
  const bare = { repeat: { times: 2, steps: [step()] } };
  assert.deepEqual(parse({ steps: [bare, bare] }, kept), { steps: [bare, bare] });
  refuses({ steps: [repeat({ name: 'Bad' })] }, `steps[0].repeat.name is "Bad". ${NAME_MUST}`, kept);
  refuses(
    { steps: [repeat(), repeat()] },
    'steps[1].repeat.name is "review". It must hold a name that no other step or repeat of the definition holds, ' +
      'as steps[0].repeat.name does',
    kept,
  );
  refuses(
    { steps: [bare, repeat(), repeat()] },
    'steps[2].repeat.name is "review". It must hold a name that no other step or repeat of the definition holds, ' +
      'as steps[1].repeat.name does',
    kept,
  );
});

// 0198 R1

test('a step with a name is taken with it, at the top level, in a group and in a repeat and its group', () => {
  const named = (name, overrides = {}) => step({ name, ...overrides });
  const steps = [
    named('top'),
    group(named('grouped', { role: 'qa-checker' }), reviewerBy('a')),
    repeat({ steps: [named('repeated'), group(named('deep', { role: 'qa-checker' }), reviewerBy('b'))] }),
  ];
  assert.deepEqual(parse({ steps }, GROUP_CONTEXT), { steps });
  assert.equal(Object.hasOwn(parse({ steps: [step()] }).steps[0], 'name'), false);
});

test('a step name that is not a string or not of the form is refused at its place, naming the definition', () => {
  for (const name of [5, null, [], '', 'Implementer', 'a_b', 'a b', '-a', 'a-', 'a--b']) {
    refuses(
      { steps: [step(), repeat({ steps: [step({ name })] })] },
      `steps[1].repeat.steps[0].name is ${JSON.stringify(name)}. ${NAME_MUST}`,
    );
  }
});

test('the name of a step is judged first among its values', () => {
  refuses({ steps: [step({ role: 'x', name: 'Bad' })] }, `steps[0].name is "Bad". ${NAME_MUST}`);
});

test('a group takes no name', () => {
  refuses(
    { steps: [{ ...group(qa(), reviewerBy('a')), name: 'x' }] },
    'steps[0].name is no key of a group. A group holds one key, parallel',
    GROUP_CONTEXT,
  );
});

const doubled = (path, earlier, name) =>
  `${path} is "${name}". It must hold a name that no other step or repeat of the definition holds, as ${earlier} does`;

test('two steps of one name are refused at the later one, naming the earlier', () => {
  const one = step({ name: 'one' });
  refuses(
    { steps: [repeat({ steps: [one] }), one] },
    doubled('steps[1].name', 'steps[0].repeat.steps[0].name', 'one'),
  );
  refuses(
    { steps: [group(qa({ name: 'one' }), qa({ name: 'one', model: 'n' }))] },
    doubled('steps[0].parallel.steps[1].name', 'steps[0].parallel.steps[0].name', 'one'),
    GROUP_CONTEXT,
  );
});

test('a step of the name of a repeat is refused at the later of the two', () => {
  const taken = step({ name: 'review' });
  refuses({ steps: [taken, repeat()] }, doubled('steps[1].repeat.name', 'steps[0].name', 'review'));
  refuses(
    { steps: [repeat({ steps: [taken] })] },
    doubled('steps[0].repeat.steps[0].name', 'steps[0].repeat.name', 'review'),
  );
});

test('a definition a run kept refuses a bad or doubled name of a step', () => {
  const kept = { ...CONTEXT, kept: true };
  refuses({ steps: [step({ name: 'Bad' })] }, `steps[0].name is "Bad". ${NAME_MUST}`, kept);
  refuses(
    { steps: [step({ name: 'one' }), step({ name: 'one' })] },
    doubled('steps[1].name', 'steps[0].name', 'one'),
    kept,
  );
});

// 0198 R3

const full = (name) =>
  step({ name, effort: 'high', prompt: 'Look.', stopWhen: 'blocking-findings', timeoutMinutes: 5 });
const elsewhere = { harness: 'opencode', model: 'x', effort: 'low' };
const overriddenTree = () => ({
  steps: [
    full('top'),
    group(full('grouped'), reviewerBy('a')),
    repeat({ steps: [full('repeated'), step({ model: 'other' })] }),
  ],
});

test('overriddenDefinition replaces harness, model and effort of the named steps alone, and mutates nothing', () => {
  const definition = overriddenTree();
  const overrides = { top: elsewhere, grouped: elsewhere, repeated: elsewhere };

  const result = overriddenDefinition(definition, overrides);

  const replaced = (name) => ({ ...full(name), ...elsewhere });
  assert.deepEqual(result, {
    steps: [
      replaced('top'),
      group(replaced('grouped'), reviewerBy('a')),
      repeat({ steps: [replaced('repeated'), step({ model: 'other' })] }),
    ],
  });
  assert.deepEqual(definition, overriddenTree());
});

test('overriddenDefinition gives a step no effort key for an override without an effort', () => {
  const definition = { steps: [full('one'), full('two')] };
  const none = { harness: 'claude', model: 'm', effort: null };

  const [one, two] = overriddenDefinition(definition, { one: none }).steps;

  assert.equal(Object.hasOwn(one, 'effort'), false);
  assert.deepEqual(two, full('two'));
});

test('stepNamesOf gives the names of the steps in the order of the text, never the name of a repeat', () => {
  assert.deepEqual(stepNamesOf(overriddenTree()), ['top', 'grouped', 'repeated']);
  assert.deepEqual(stepNamesOf({ steps: [step(), repeat()] }), []);
});
