import assert from 'node:assert/strict';
import { test } from 'node:test';
import { statusReport, titleSequence, visibleText } from '../scripts/agentrite-terminal.mjs';

// 0140 R2, R9, R11: the report of the status of a run, and the rule that keeps control characters from a terminal.

const base64 = (text) => Buffer.from(text, 'utf-8').toString('base64');
const REPORT_FORM =
  /^\x1b\]7501;state=[a-z]+:app=agentrite:title=[A-Za-z0-9+/=]*:msg=[A-Za-z0-9+/=]*\x1b\\$/;

test('a report gives the state, the app, and the title and the message in base64, in that order', () => {
  const message = 'step 0, planner, claude, claude-opus-5-5: x';

  assert.equal(
    statusReport('working', '0029-x', message),
    `\x1b]7501;state=working:app=agentrite:title=${base64('0029-x')}:msg=${base64(message)}\x1b\\`,
  );
});

test('a report holds no byte of its title and message but in base64', () => {
  const title = 'a:b;c\x1b\x07\x9cé';
  const message = 'msg=\x1b\\ :;\x07\x9c é';

  const report = statusReport('error', title, message);

  assert.match(report, REPORT_FORM);
  const [, encodedTitle, encodedMessage] = report.match(/:title=([^:]*):msg=([^\x1b]*)/);
  assert.equal(Buffer.from(encodedTitle, 'base64').toString('utf-8'), title);
  assert.equal(Buffer.from(encodedMessage, 'base64').toString('utf-8'), message);
});

test('each state is given as it is, and an empty message leaves its field empty', () => {
  for (const state of ['working', 'done', 'blocked', 'error', 'clear']) {
    const report = statusReport(state, '0029-x', '');

    assert.ok(report.startsWith(`\x1b]7501;state=${state}:`), state);
    assert.ok(report.endsWith(':msg=\x1b\\'), state);
  }
});

test('every control character but the line feed and the tab is written as \\x and two lowercase digits', () => {
  const codes = [...Array(0x20).keys(), 0x7f, ...Array.from({ length: 0x20 }, (_, index) => 0x80 + index)];
  for (const code of codes.filter((value) => value !== 0x09 && value !== 0x0a)) {
    const written = `\\x${code.toString(16).padStart(2, '0')}`;
    assert.equal(visibleText(`a${String.fromCodePoint(code)}b`), `a${written}b`, written);
  }
  assert.equal(visibleText('\x1b\x9b'), '\\x1b\\x9b');
});

test('the line feed, the tab and printable characters are kept, and escaped text is given back unchanged', () => {
  const kept = 'a\n\tb é   \u{1f600} \\x1b';
  assert.equal(visibleText(kept), kept);
  const escaped = visibleText('\x1b[31m\r\n');
  assert.equal(visibleText(escaped), escaped);
});

// 0151 R1, R3: the sequence that sets the title of the terminal, and the rule that keeps control characters from it.

test('the title sequence is OSC 2, the title and the string terminator', () => {
  assert.equal(titleSequence('0081-export--opus · reviewer'), '\x1b]2;0081-export--opus · reviewer\x1b\\');
});

test('each control character of the title is written out, and none stays between the opening and the closing', () => {
  const controls = [...Array(0x20).keys(), 0x7f, ...Array.from({ length: 0x20 }, (_unused, index) => 0x80 + index)];

  for (const code of controls) {
    const sequence = titleSequence(`a${String.fromCharCode(code)}b`);

    assert.equal(sequence, `\x1b]2;a\\x${code.toString(16).padStart(2, '0')}b\x1b\\`);
    assert.doesNotMatch(sequence.slice('\x1b]2;'.length, -'\x1b\\'.length), /[\x00-\x1f\x7f-\x9f]/);
  }
});

test('printable text of the title is kept as it is', () => {
  const title = '0081-export · reviewer é \u{1f600} \\x1b';

  assert.equal(titleSequence(title), `\x1b]2;${title}\x1b\\`);
});

test('every control character of a title with several of them is written out', () => {
  assert.equal(titleSequence('a\x1b\t\nb\x9c\x7fc'), '\x1b]2;a\\x1b\\x09\\x0ab\\x9c\\x7fc\x1b\\');
});
