import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { logEntries } from '../scripts/agentrite-log-forms.mjs';
import { sessionTraceFile } from '../scripts/agentrite-session-trace.mjs';
import {
  agentrite,
  assertChecksPass,
  assertRefused,
  BRANCH,
  buildAndReview,
  commitAll,
  FEATURE,
  fixture,
  headOf,
  lastEntry,
  logAs,
  recordOf,
  recordPath,
  settings,
  stateOf,
  succeed,
} from './delegation-project.mjs';
import { git, installHook, runAfterLock, write } from './record-command.mjs';

// Unit 0224: `decide`, by which a role of an extension that the project delegates it to decides a proposed decline.
// The module is loaded in each test of its own functions, so that the tests of the command run without it.
const decide = () => import('../scripts/agentrite-decide.mjs');

const INSTANT = '2026-12-31T11:22:32Z';
const SETTLER = 'OpenCode, openai/gpt-6.3-astra';
const SETTLER_FILE = 'node_modules/epics/roles/settler.md';
const BY_SETTLER = ['--role', 'settler', '--author', SETTLER];
const FORM =
  'usage: agentrite decide <unit> <label> (--declined | --to-be-fixed) --role <role> --author <author>';

const argumentsOf = (/** @type {string[]} */ ...args) => ['0010', 'S1', ...args];

test('parseDecideArgs takes the arguments in any order', async () => {
  const { parseDecideArgs } = await decide();
  const delegate = { role: 'settler', author: SETTLER };
  for (const args of [
    argumentsOf('--declined', ...BY_SETTLER),
    ['--author', SETTLER, '--declined', '0010', '--role', 'settler', 'S1'],
  ]) {
    assert.deepEqual(parseDecideArgs(args), { unit: '0010', label: 'S1', decision: 'declined', delegate });
  }
  assert.equal(parseDecideArgs(argumentsOf('--to-be-fixed', ...BY_SETTLER)).decision, 'to be fixed');
});

test('parseDecideArgs refuses wrong arguments, with what is wrong and its usage', async () => {
  const { parseDecideArgs } = await decide();
  const whole = ['--declined', ...BY_SETTLER];
  for (const [args, message] of [
    [[], /no unit given/],
    [['0010', ...whole], /no label given/],
    [argumentsOf('S2', ...whole), /unexpected argument: S2/],
    [argumentsOf(...whole, '--force'), /unknown option: --force/],
    [argumentsOf(...whole, '--declined'), /--declined was given twice/],
    [argumentsOf('--to-be-fixed', '--to-be-fixed', ...BY_SETTLER), /--to-be-fixed was given twice/],
    [argumentsOf(...whole, '--role', 'a'), /--role was given twice/],
    [argumentsOf(...whole, '--author', 'a'), /--author was given twice/],
    [argumentsOf('--declined', '--author', 'a', '--role'), /--role takes a role/],
    [argumentsOf('--declined', '--role', 'a', '--author'), /--author takes an author/],
    [argumentsOf('--declined=yes', ...BY_SETTLER), /--declined takes no value/],
    [argumentsOf('--to-be-fixed', ...whole), /both --declined and --to-be-fixed/],
    [argumentsOf(...BY_SETTLER), /neither --declined nor --to-be-fixed/],
    [argumentsOf('--declined', '--author', 'a'), /--role was not given/],
    [argumentsOf('--declined', '--role', 'a'), /--author was not given/],
    [argumentsOf('--declined'), /--role was not given/],
    [['0010', '', ...whole], /the label is empty/],
    [['0010', 'S 1', ...whole], /the label .*white space or a backtick/],
    [['0010', 'S\t1', ...whole], /white space or a backtick/],
    [['0010', 'S`1', ...whole], /white space or a backtick/],
    [argumentsOf('--declined', '--role', 'a\nb', '--author', 'a'), /--role holds a line break/],
    [argumentsOf('--declined', '--role', 'a', '--author', 'a\nb'), /--author holds a line break/],
    [argumentsOf('--declined', '--role', 'a', '--author', 'a]'), /--author holds a \]/],
    [argumentsOf('--declined', '--role', 'a', '--author', 'human'), /--author is human/],
  ]) {
    assert.throws(
      () => parseDecideArgs(args),
      (error) => {
        assert.match(error.message, message, args.join(' '));
        assert.ok(error.message.endsWith(`\n${FORM}`), error.message);
        return true;
      },
    );
  }
});

const entriesOf = (/** @type {string[]} */ ...texts) =>
  logEntries(`## Log\n\n${texts.map((text) => `- ${INSTANT} [a] as the settler, ${text}`).join('\n')}\n`);
const PROPOSAL = 'proposed to decline `S1`: a reason';
const BY_ROLE = 'decided the proposed decline of `S1` by the delegation of `epics`: declined';

test('labelRefusal tells a label with no proposal from one decided already', async () => {
  const { labelRefusal } = await decide();
  const run = "the unit's branch";
  const none = `the run of ${run} holds no proposed decline of S1`;
  const done = `the run of ${run} holds a decision on the proposed decline of S1 already`;
  const [human] = logEntries(`## Log\n\n- ${INSTANT} [human] decided the proposed decline of \`S1\`: declined\n`);

  assert.equal(labelRefusal(entriesOf(PROPOSAL), 'S1', run), undefined);
  assert.ok(labelRefusal(entriesOf(), 'S1', run).startsWith(none));
  assert.ok(labelRefusal(entriesOf('proposed to decline `S2`: a reason'), 'S1', run).startsWith(none));
  assert.ok(labelRefusal([...entriesOf(PROPOSAL), human], 'S1', run).startsWith(done));
  assert.ok(labelRefusal(entriesOf(PROPOSAL, BY_ROLE), 'S1', run).startsWith(done));
  assert.equal(labelRefusal(entriesOf(PROPOSAL, BY_ROLE, PROPOSAL), 'S1', run), undefined);
});

test('the entry and the subject of a decision name the author, the role, the variant and the extension', async () => {
  const { delegatedDecisionEntry } = await import('../scripts/agentrite-delegation.mjs');
  const { decideMessage } = await decide();
  for (const variant of [null, 'opus']) {
    const by = { author: SETTLER, role: 'run-settler', extension: 'agentrite-epic', variant };
    for (const decision of ['declined', 'to be fixed']) {
      const lines = delegatedDecisionEntry(INSTANT, by, { label: 'S1', decision }, 120);
      assert.ok(lines.length > 1);
      for (const line of lines) assert.ok(line.length <= 120, line);
      assert.equal(
        lines.map((line) => line.trim()).join(' '),
        `- ${INSTANT} [${SETTLER}] as the run-settler, ${variant ? `on the variant \`${variant}\`, ` : ''}decided ` +
          `the proposed decline of \`S1\` by the delegation of \`agentrite-epic\`: ${decision}`,
      );
    }
  }
  for (const [kind, prefix] of [
    ['feature', 'feature'],
    ['bug', 'bugfix'],
    ['task', 'task'],
  ]) {
    assert.equal(decideMessage(kind, FEATURE, 'S1'), `${prefix}-0010 Decide the proposed decline of S1 by delegation`);
  }
});

// The command, in the git project of the delegations, with `epics` asking for all three actions by one role file.

const ASKED = { approve: 'roles/settler.md', complete: 'roles/settler.md', decide: 'roles/settler.md' };
const ROLE_FILES = {
  'roles/settler.md': '# Settler\n',
  'roles/approver.md': '# Approver\n',
  'roles/lander.md': '# Lander\n',
};
const GRANT = { delegations: { decide: 'settler' }, roles: { settler: SETTLER_FILE } };

function commitSettings(given, changed) {
  write(given.project, 'agentrite.json', settings({ ...GRANT, ...changed }));
  commitAll(given, 'Settings');
}

const propose = (given, label) =>
  logAs(given, '0010', 'c, d/e', 'implementer', `proposed to decline \`${label}\`: a reason`);
const settlerDecides = (given) => logAs(given, '0010', SETTLER, 'settler', 'read the finding and decided');
const decideArgs = (label = 'S1', option = '--declined') => ['decide', '0010', label, option, ...BY_SETTLER];

// The feature approved on `master`, with the grant committed there, and built, reviewed with `S1` blocking, the
// decline of it proposed and the settler's reasons logged on `branch`.
function ready(testContext, { branch = BRANCH, onMaster = {}, onBranch } = {}) {
  const given = fixture(testContext, { asked: ASKED, files: ROLE_FILES });
  commitSettings(given, onMaster);
  succeed(given, ['approve', '0010']);
  buildAndReview(given, { branch, blocking: '`S1`' });
  onBranch?.(given);
  propose(given, 'S1');
  settlerDecides(given);
  return given;
}

for (const [option, decision] of [
  ['--declined', 'declined'],
  ['--to-be-fixed', 'to be fixed'],
]) {
  for (const [on, branch] of [
    ["the unit's branch", BRANCH],
    ["a variant's branch", `${BRANCH}--opus`],
  ]) {
    test(`a proposed decline is ${decision} by delegation on ${on}, and the unit set to implemented`, (context) => {
      const given = ready(context, { branch });
      const before = headOf(given);

      const result = succeed(given, ['epic', ...decideArgs('S1', option)]);

      const hash = git(given.base, given.project, 'rev-parse', '--short', 'HEAD').trim();
      const message = 'feature-0010 Decide the proposed decline of S1 by delegation';
      assert.equal(result.stderr, '');
      assert.equal(
        result.stdout,
        `changes/${FEATURE}/: the proposed decline of S1 is decided on ${branch}: ${decision}, in ${hash} ${message}\n`,
      );
      assert.equal(git(given.base, given.project, 'log', '-1', '--format=%s').trim(), message);
      assert.equal(git(given.base, given.project, 'rev-parse', 'HEAD~1').trim(), before);
      assert.equal(
        git(given.base, given.project, 'show', '--name-only', '--format=').trim(),
        `changes/${FEATURE}/record.md`,
      );
      const entry = lastEntry(given);
      assert.deepEqual(
        [entry.author, entry.role, entry.variant, entry.text],
        [
          SETTLER,
          'settler',
          branch === BRANCH ? null : 'opus',
          `decided the proposed decline of \`S1\` by the delegation of \`epics\`: ${decision}`,
        ],
      );
      assert.match(recordOf(given), /\nstatus: in-progress\n/);
      assert.equal(git(given.base, given.project, 'status', '--porcelain'), '');

      const early = agentrite(given, ['complete', '0010']);
      assert.equal(early.status, 1, early.stdout);
      if (decision === 'to be fixed') write(given.project, 'tracked.txt', 'three\n');
      const reviewed = commitAll(given, 'Fix');
      logAs(given, '0010', 'a, b/c', 'reviewer', `reviewed the unit at \`${reviewed}\` as a delta review. ` +
        'Blocking findings: none.');
      succeed(given, ['complete', '0010']);
      assert.match(recordOf(given), /\nstatus: implemented\n/);
      assertChecksPass(given);
    });
  }
}

test('a role that logged its reasons once decides two declines one after the other', (context) => {
  const given = ready(context, { onBranch: (made) => propose(made, 'S2') });

  succeed(given, decideArgs('S1'));
  succeed(given, decideArgs('S2', '--to-be-fixed'));

  assert.match(lastEntry(given).text, /`S2` by the delegation of `epics`: to be fixed$/);
});

const NO_GRANT = /no extension is granted decide for the role settler\. .*on its default branch master/;

for (const [name, onMaster, message] of [
  ['no grant', { delegations: {} }, NO_GRANT],
  [
    'the two other actions granted to the role and not decide',
    { delegations: { approve: 'settler', complete: 'settler' } },
    /no extension is granted decide for the role settler\..*is granted approve, which does not delegate decide/,
  ],
  ['an extension at fault', { extensions: { gone: {} } }, /is not installed/],
]) {
  test(`decide refuses ${name}`, (context) => {
    const given = ready(context, { onMaster });

    assertRefused(given, decideArgs(), message);
  });
}

test('decide refuses a role that roles lacks', (context) => {
  const given = ready(context);

  assertRefused(
    given,
    ['decide', '0010', 'S1', '--declined', '--role', 'other', '--author', 'a'],
    /on the default branch master holds no role other/,
  );
});

test('decide refuses a grant that the working tree alone holds', (context) => {
  const given = ready(context, { onMaster: { delegations: {} } });
  write(given.project, 'agentrite.json', settings(GRANT));

  assertRefused(given, decideArgs(), NO_GRANT);
});

test('decide refuses a grant committed on the unit branch alone', (context) => {
  const given = ready(context, { onMaster: { delegations: {} }, onBranch: (made) => commitSettings(made) });

  assertRefused(given, decideArgs(), NO_GRANT);
});

// Commits a change on `master` and returns to the unit's branch.
function changeMaster(given, change) {
  git(given.base, given.project, 'checkout', '--quiet', 'master');
  change();
  commitAll(given, 'Change master');
  git(given.base, given.project, 'checkout', '--quiet', BRANCH);
}

for (const [name, arrange, message] of [
  [
    'a repository without a local default branch',
    (given) => git(given.base, given.project, 'branch', '--quiet', '-D', 'master'),
    /holds no local branch master/,
  ],
  [
    'a default branch whose head has no agentrite.json',
    (given) => changeMaster(given, () => git(given.base, given.project, 'rm', '--quiet', 'agentrite.json')),
    /the head of the default branch master holds no agentrite\.json/,
  ],
  [
    'a default branch whose agentrite.json is not valid',
    (given) => changeMaster(given, () => write(given.project, 'agentrite.json', '{')),
    /the head of the default branch master holds no valid agentrite\.json/,
  ],
  [
    'a role that the working tree lacks',
    (given) => write(given.project, 'agentrite.json', settings({ delegations: {} })),
    /roles of agentrite\.json in the working tree holds no role settler/,
  ],
  [
    'a role that the working tree gives another file',
    (given) => {
      write(given.project, 'own.md', '# Settler\n');
      write(given.project, 'agentrite.json', settings({ ...GRANT, roles: { settler: 'own.md' } }));
    },
    /roles\.settler .* in the working tree is "own\.md", and on the default branch master/,
  ],
]) {
  test(`decide refuses ${name}`, (context) => {
    const given = ready(context);
    arrange(given);

    assertRefused(given, decideArgs(), message);
  });
}

for (const [name, args, message] of [
  ['the default branch', ['master'], /the branch checked out is master.*on its branch feature-0010-a-feature/],
  ["another unit's branch", ['-b', 'task-0011-a-task'], /the branch checked out is task-0011-a-task/],
  ['no branch', ['--detach'], /no branch is checked out/],
]) {
  test(`decide refuses ${name} checked out`, (context) => {
    const given = ready(context);
    git(given.base, given.project, 'checkout', '--quiet', ...args);

    assertRefused(given, decideArgs(), message);
  });
}

for (const status of ['draft', 'approved', 'implemented', 'cancelled']) {
  test(`decide refuses a unit that is ${status}`, (context) => {
    const given = ready(context);
    writeFileSync(recordPath(given), recordOf(given).replace('status: in-progress', `status: ${status}`));
    commitAll(given, 'Status');

    assertRefused(given, decideArgs(), new RegExp(`is ${status}, and a proposed decline is decided .* in-progress`));
  });
}

for (const [name, change, state] of [
  ['a changed file', (given) => write(given.project, `changes/${FEATURE}/plan.md`, '- [x] other\n'), 'changed'],
  ['an untracked file', (given) => write(given.project, `changes/${FEATURE}/new.md`, 'new\n'), 'not tracked'],
]) {
  test(`decide refuses ${name} of the unit's directory`, (context) => {
    const given = ready(context);
    change(given);

    assertRefused(given, decideArgs(), new RegExp(`: ${state}\\nA decision is made on what is committed`));
  });
}

test('decide refuses a label with no proposal, one of another run and one decided already', (context) => {
  const given = ready(context);
  assertRefused(given, decideArgs('S7'), /holds no proposed decline of S7/);
  writeFileSync(
    recordPath(given),
    `${recordOf(given)}- ${INSTANT} [a] as the implementer, on the variant \`opus\`, proposed to decline \`S9\`: r\n`,
  );
  commitAll(given, 'An entry of a variant');
  settlerDecides(given);
  assertRefused(given, decideArgs('S9'), /holds no proposed decline of S9/);
  succeed(given, decideArgs());
  assertRefused(given, decideArgs('S1', '--to-be-fixed'), /holds a decision on the proposed decline of S1 already/);
});

for (const [name, author, role] of [
  ['another role', SETTLER, 'reviewer'],
  ['another author', 'other', 'settler'],
]) {
  test(`decide refuses a last entry of ${name}`, (context) => {
    const given = ready(context);
    logAs(given, '0010', author, role, 'noted');

    assertRefused(given, decideArgs(), /the last entry of ## Log for the run of the unit's branch is not one of/);
  });
}

test('a wrong argument exits 2 with the usage of decide, and writes nothing', (context) => {
  const given = ready(context);
  const before = stateOf(given);

  const result = agentrite(given, ['decide', '0010', 'S1', '--declined', '--to-be-fixed', ...BY_SETTLER]);

  assert.equal(result.status, 2, result.stderr);
  assert.equal(result.stdout, '');
  assert.ok(result.stderr.includes(FORM), result.stderr);
  assert.deepEqual(stateOf(given), before);
});

test('decide waits for the lock of the records', async (context) => {
  const given = ready(context);

  const { status, output } = await runAfterLock(given, decideArgs());

  assert.equal(status, 0, output);
});

test('a commit-msg hook that refuses leaves the record as it was', (context) => {
  const given = ready(context);
  installHook(given, 'exit 1');

  assertRefused(given, decideArgs(), /the commit failed, and changes\/0010-a-feature\/record\.md is as it was/);
});

test('decide writes no line of the session trace', (context) => {
  const given = ready(context);

  succeed(given, decideArgs(), { CLAUDE_CODE_SESSION_ID: 'a1' });

  assert.equal(existsSync(sessionTraceFile(join(given.base, 'home'))), false);
});

const humanDecides = (given, decision) =>
  succeed(given, [
    'log',
    '0010',
    '--author',
    'human',
    '--text',
    `decided the proposed decline of \`S1\`: ${decision}`,
    '--message',
    'Decide',
  ]);
const reviewClean = (given) =>
  logAs(given, '0010', 'a, b/c', 'reviewer', `reviewed the unit at \`${commitAll(given, 'Review')}\` in full. ` +
    'Blocking findings: none.');

test('with the grant in place an entry of the human still decides a proposed decline', (context) => {
  const given = ready(context);
  humanDecides(given, 'declined');
  reviewClean(given);

  succeed(given, ['complete', '0010']);
});

test("the human overrules the role's decision by a later entry", (context) => {
  const given = ready(context);
  succeed(given, decideArgs());
  reviewClean(given);
  humanDecides(given, 'to be fixed');

  assertRefused(given, ['complete', '0010'], /the human decided S1 to be fixed after the last review/);
});
