import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokenFileGiven } from '../scripts/agentrite-token-file.mjs';

// Unit 0160, R12: the reading of a token from a file of the developer's, whatever harness it is for.

const TOKEN = { title: 'Some Harness', file: 'agentrite/some-token', variable: 'SOME_TOKEN' };
const PATH = '/home/developer/.config/agentrite/some-token';
const NOTHING = { environment: [], mounts: [], files: [], secrets: [], notes: [] };

/** @param {import('../scripts/agentrite-harness.mjs').Private} read */
function given(read) {
  const asked = [];
  const result = tokenFileGiven(TOKEN, {
    config: '/home/developer/.config',
    readPrivate: (path) => {
      asked.push(path);
      return read;
    },
  });
  assert.deepEqual(asked, [PATH]);
  return result;
}

test('the token is the text of the file without the white space around it, given as the variable', () => {
  assert.deepEqual(given({ found: true, text: ' \t the-token \n\n', shared: false }), {
    ...NOTHING,
    secrets: [{ name: 'SOME_TOKEN', value: 'the-token' }],
  });
});

test('no file, an empty one and one of white space, whoever can read it, give the note and nothing else', () => {
  const note =
    `Some Harness will not be logged in: there is no token in ${PATH}. ` +
    'HARNESSES.md says how to make one and put it there';
  for (const read of [
    { found: false },
    { found: true, text: '', shared: false },
    { found: true, text: ' \n\t\n', shared: false },
    { found: true, text: ' \n', shared: true },
  ]) {
    assert.deepEqual(given(read), { ...NOTHING, notes: [note] }, JSON.stringify(read));
  }
});

test('a file that cannot be read is refused', () => {
  assert.throws(() => given({ found: true, error: 'permission denied' }), {
    message: `${PATH} cannot be read: permission denied. Some Harness's token is read from it`,
  });
});

test('a file that others can read is refused, and the token is not in the message', () => {
  assert.throws(() => given({ found: true, text: 'the-token\n', shared: true }), {
    message:
      `${PATH} can be read by users other than you, and it holds Some Harness's token. ` +
      `Make it yours alone with: chmod 600 '${PATH}'`,
  });
});

test('a token with a tab or a line break inside it is refused, and is not in the message', () => {
  for (const text of ['one\ttwo', 'one\ntwo', 'one\r\ntwo']) {
    assert.throws(() => given({ found: true, text, shared: false }), {
      message: `${PATH} holds a token with a tab or a line break inside it. It must be one line`,
    });
  }
});
