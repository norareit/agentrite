import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sessionOf, sessionTraceFile, sessionTraceLine } from '../scripts/agentrite-session-trace.mjs';

const ALONE = [
  ['claude', { CLAUDE_CODE_SESSION_ID: 'a1' }, 'a1'],
  ['opencode', { OPENCODE_SESSION_ID: 'ses_1' }, 'ses_1'],
  ['codex', { CODEX_THREAD_ID: 't1' }, 't1'],
  ['agy', { ANTIGRAVITY_CONVERSATION_ID: 'c1' }, 'c1'],
  ['junie', { JUNIE_TMPDIR: '/tmp/junie-session-1' }, 'session-1'],
];

for (const [harness, environment, session] of ALONE) {
  test(`sessionOf finds the session of ${harness} alone`, () => {
    assert.deepEqual(sessionOf({ PATH: '/bin', ...environment }), { harness, session });
  });
}

test('sessionOf finds none without a variable of a session, and none with the sessions of two harnesses', () => {
  assert.equal(sessionOf({ PATH: '/bin' }), undefined);
  assert.equal(sessionOf({ CLAUDE_CODE_SESSION_ID: 'a1', CODEX_THREAD_ID: 't1' }), undefined);
});

const FIELDS = {
  time: '2026-12-13T02:08:11Z',
  project: '/work',
  unit: '0123-export-to-csv',
  variant: null,
  role: 'reviewer',
  author: 'OpenCode, openai/gpt-6.2',
  harness: 'opencode',
  session: 'ses_d930e9f23ffeyS1NAecHzZDAMJ',
};

test('sessionTraceLine is the line of the spec, with a line feed', () => {
  assert.equal(
    sessionTraceLine(FIELDS),
    '{"version":1,"time":"2026-12-13T02:08:11Z","project":"/work","unit":"0123-export-to-csv","variant":null,' +
      '"role":"reviewer","author":"OpenCode, openai/gpt-6.2","harness":"opencode",' +
      '"session":"ses_d930e9f23ffeyS1NAecHzZDAMJ"}\n',
  );
});

test('sessionTraceLine writes a variant and a role by name or as null, and an author unchanged', () => {
  const author = 'Zoë "Z"';
  const named = JSON.parse(sessionTraceLine({ ...FIELDS, variant: 'opus', role: undefined, author }));
  assert.equal(named.variant, 'opus');
  assert.equal(named.role, null);
  assert.equal(named.author, author);
});

test('sessionTraceFile is in .local/state of the home', () => {
  assert.equal(sessionTraceFile('/home/ada'), '/home/ada/.local/state/agentrite/.session-trace/trace.jsonl');
});
