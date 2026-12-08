import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formattedLike, jsonFault, jsonKeyFault, jsonPath, parseJsonc } from '../scripts/agentrite-json.mjs';

// R4, R10

test('the indentation of two spaces is kept', () => {
  const original = '{\n  "name": "my-app"\n}\n';
  const laidOut = formattedLike(original, { name: 'my-app', added: [1] });
  assert.equal(laidOut, '{\n  "name": "my-app",\n  "added": [\n    1\n  ]\n}\n');
});

test('the indentation of a tab is kept', () => {
  const original = '{\n\t"name": "my-app"\n}\n';
  const laidOut = formattedLike(original, { name: 'my-app', added: true });
  assert.equal(laidOut, '{\n\t"name": "my-app",\n\t"added": true\n}\n');
});

test('the indentation of four spaces is kept', () => {
  const original = '{\n    "name": "my-app"\n}';
  assert.equal(formattedLike(original, { name: 'my-app' }), '{\n    "name": "my-app"\n}');
});

test('a final line break is kept, and its absence is kept', () => {
  assert.ok(formattedLike('{\n  "a": 1\n}\n', { a: 1 }).endsWith('}\n'));
  assert.ok(formattedLike('{\n  "a": 1\n}', { a: 1 }).endsWith('}'));
  assert.ok(!formattedLike('{\n  "a": 1\n}', { a: 1 }).endsWith('\n'));
});

test('the keys come in the order the value gives them', () => {
  const laidOut = formattedLike('{\n  "a": 1,\n  "b": 2\n}\n', { b: 2, c: 3, a: 1 });
  assert.equal(laidOut, '{\n  "b": 2,\n  "c": 3,\n  "a": 1\n}\n');
});

test('an original with no indented line is laid out with two spaces', () => {
  assert.equal(formattedLike('{}\n', { a: 1 }), '{\n  "a": 1\n}\n');
  assert.equal(formattedLike('{"a": 1}', { a: 1 }), '{\n  "a": 1\n}');
});

// Unit 0065, R9, R16: where a fault of a JSON value is, and how it is said.

test('jsonPath names a key from the root and below, and an index below', () => {
  assert.equal(jsonPath('', 'steps'), 'steps');
  assert.equal(jsonPath('steps', 1), 'steps[1]');
  assert.equal(jsonPath('steps[1]', 'repeat'), 'steps[1].repeat');
  assert.equal(jsonPath('steps[1].repeat.steps', 0), 'steps[1].repeat.steps[0]');
  assert.equal(jsonPath('', 0), '[0]');
});

test('jsonFault says what the place holds, or that it is missing, and what it must hold', () => {
  assert.equal(jsonFault('steps', undefined, 'a list'), 'steps is missing. It must hold a list');
  assert.equal(jsonFault('steps[0].model', '', 'a string'), 'steps[0].model is "". It must hold a string');
  assert.equal(jsonFault('times', null, 'a number'), 'times is null. It must hold a number');
  assert.equal(jsonFault('a', { b: [1] }, 'c'), 'a is {"b":[1]}. It must hold c');
});

test('jsonKeyFault names the first key in the order of the object that the place does not take', () => {
  const place = { name: 'a finding', keys: ['id', 'blocking', 'summary'], holds: 'A finding holds id' };
  assert.equal(jsonKeyFault({ id: 'S1', blocking: true }, 'findings[0]', place), undefined);
  assert.equal(
    jsonKeyFault({ why: 1, id: 'S1', severity: 2 }, 'findings[0]', place),
    'findings[0].why is no key of a finding. A finding holds id',
  );
  assert.equal(jsonKeyFault({ x: 1 }, '', place), 'x is no key of a finding. A finding holds id');
});

// Unit 0106, R3, R16: JSON with the comments and the trailing commas that OpenCode accepts.

test('parseJsonc reads plain JSON as JSON.parse does', () => {
  assert.deepEqual(parseJsonc('{"a": [1, {"b": null}], "c": "d"}'), { a: [1, { b: null }], c: 'd' });
  assert.equal(parseJsonc('"text"'), 'text');
});

test('parseJsonc takes out a line comment and a block comment over lines', () => {
  const text = '{\n  // the first\n  "a": 1, // after a value\n  /* over\n     lines */ "b": /* inline */ 2\n}\n';
  assert.deepEqual(parseJsonc(text), { a: 1, b: 2 });
});

test('parseJsonc takes out a trailing comma before } and before ], also with a comment between', () => {
  assert.deepEqual(parseJsonc('{"a": [1, 2,], "b": 3,}'), { a: [1, 2], b: 3 });
  assert.deepEqual(parseJsonc('{"a": [1, /* last */ ], "b": 3, // end\n}'), { a: [1], b: 3 });
  assert.deepEqual(parseJsonc('[1,\n  /* x */\n  // y\n]'), [1]);
});

test('parseJsonc ends a line comment at a carriage return as at a line feed', () => {
  assert.deepEqual(parseJsonc('{\r// the first\r"a": 1, // after a value\r\n"b": 2\r}'), { a: 1, b: 2 });
});

test('parseJsonc leaves //, /* and ,} inside a string as they are, and an escaped quote', () => {
  const text =
    '{"url": "http://localhost:11434/v1", "a": "/* not */", "b": "x,}", "c": "say \\"hi\\" // no", "d": "\\\\"}';
  assert.deepEqual(parseJsonc(text), {
    url: 'http://localhost:11434/v1',
    a: '/* not */',
    b: 'x,}',
    c: 'say "hi" // no',
    d: '\\',
  });
});

test('parseJsonc throws the error of JSON.parse for a text that is still not JSON', () => {
  assert.throws(() => parseJsonc('{"a": 1 "b": 2}'), SyntaxError);
  assert.throws(() => parseJsonc('{"a": }'), SyntaxError);
  assert.throws(() => parseJsonc('[,1]'), SyntaxError);
});

test('parseJsonc refuses a comma with no value before it, also one before a closing } or ]', () => {
  for (const text of ['[,]', '{,}', '[ /* x */ , ]', '[1,,]', '{"a": 1,,}', '{"a": [,],}']) {
    assert.throws(() => parseJsonc(text), SyntaxError, text);
  }
});

// Unit 0142, review finding S2
test('jsonFault gives a fault for a value that cannot be serialized', () => {
  const itself = [];
  itself.push(itself);

  assert.equal(jsonFault('unit', itself, 'a string'), 'unit is a value that cannot be shown. It must hold a string');
});
