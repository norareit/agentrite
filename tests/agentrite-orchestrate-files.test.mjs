// The files under `.orchestrator`: `createFile`, `writeWhole`, the heartbeat and followed files.
import assert from 'node:assert/strict';
import {
  closeSync,
  existsSync,
  ftruncateSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  writeSync,
} from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createFile, followedFile, heartbeatText, startHeartbeat, writeWhole } from '../scripts/agentrite.mjs';
import { DONE, claudePrinted, project, responseOf } from './orchestrate-project.mjs';
import { temporaryDirectory } from './temporary-directory.mjs';
import { HEARTBEAT_FORM, runDirectoryOf, ONE_STEP } from './orchestrate-helpers.mjs';

const REAL_FILES = { openSync, writeFileSync, closeSync, renameSync, rmSync };

// R5, R16 of unit 0103: every file under `.orchestrator` is created anew, and a link at its name is replaced.

test('createFile creates a file that is not there, open to write', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const path = join(directory, 'state.json');

  const descriptor = createFile(path, REAL_FILES);
  writeSync(descriptor, 'made');
  closeSync(descriptor);

  assert.equal(readFileSync(path, 'utf-8'), 'made');
});

test('createFile removes a link at the name and leaves the file it named as it was', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const elsewhere = temporaryDirectory(testContext, 'agentrite-elsewhere-');
  writeFileSync(join(elsewhere, 'target'), 'kept');
  const path = join(directory, 'state.json');
  symlinkSync(join(elsewhere, 'target'), path);

  closeSync(createFile(path, REAL_FILES));

  assert.ok(lstatSync(path).isFile());
  assert.equal(readFileSync(path, 'utf-8'), '');
  assert.equal(readFileSync(join(elsewhere, 'target'), 'utf-8'), 'kept');
});

test('createFile removes a file or a directory at the name, and creates the file', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const file = join(directory, 'file');
  writeFileSync(file, 'old');
  const held = join(directory, 'held');
  mkdirSync(held);
  writeFileSync(join(held, 'inside'), 'x');

  closeSync(createFile(file, REAL_FILES));
  closeSync(createFile(held, REAL_FILES));

  assert.equal(readFileSync(file, 'utf-8'), '');
  assert.ok(lstatSync(held).isFile());
});

test('createFile throws when the second creation fails too', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-create-');
  const path = join(directory, 'state.json');
  writeFileSync(path, 'old');
  const opens = [];
  const failing = (...args) => {
    opens.push(args[0]);
    const error = new Error('exists');
    error.code = 'EEXIST';
    throw error;
  };

  assert.throws(() => createFile(path, { ...REAL_FILES, openSync: failing }), /exists/);
  assert.deepEqual(opens, [path, path]);
});

test('writeWhole creates its temporary file, writes it, renames it over the file, removing nothing', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  const calls = [];
  const recording = (name) => (...args) => {
    calls.push([name, ...args.filter((argument) => typeof argument === 'string')]);
    return REAL_FILES[name](...args);
  };

  writeWhole(join(directory, 'state.json'), '{}', {
    openSync: recording('openSync'),
    writeFileSync: recording('writeFileSync'),
    closeSync: recording('closeSync'),
    renameSync: recording('renameSync'),
    rmSync: recording('rmSync'),
  });

  assert.deepEqual(calls, [
    ['openSync', join(directory, '.state.json')],
    ['writeFileSync', '{}'],
    ['closeSync'],
    ['renameSync', join(directory, '.state.json'), join(directory, 'state.json')],
  ]);
  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), '{}');
});

test('writeWhole replaces a file and leaves the file alone in its directory', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  writeFileSync(join(directory, 'state.json'), 'first');

  writeWhole(join(directory, 'state.json'), 'second', REAL_FILES);

  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), 'second');
  assert.deepEqual(readdirSync(directory), ['state.json']);
});

test('writeWhole writes in place of a link at its temporary name and at its name, leaving what each named', (t) => {
  const directory = temporaryDirectory(t, 'agentrite-whole-');
  const elsewhere = temporaryDirectory(t, 'agentrite-elsewhere-');
  writeFileSync(join(elsewhere, 'first'), 'kept');
  writeFileSync(join(elsewhere, 'second'), 'kept too');
  symlinkSync(join(elsewhere, 'first'), join(directory, '.state.json'));
  symlinkSync(join(elsewhere, 'second'), join(directory, 'state.json'));

  writeWhole(join(directory, 'state.json'), 'written', REAL_FILES);

  assert.ok(lstatSync(join(directory, 'state.json')).isFile());
  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), 'written');
  assert.deepEqual(readdirSync(directory), ['state.json']);
  assert.equal(readFileSync(join(elsewhere, 'first'), 'utf-8'), 'kept');
  assert.equal(readFileSync(join(elsewhere, 'second'), 'utf-8'), 'kept too');
});

test('writeWhole replaces a directory at its name', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  mkdirSync(join(directory, 'heartbeat'));
  writeFileSync(join(directory, 'heartbeat', 'held'), 'x');

  writeWhole(join(directory, 'heartbeat'), 'text', REAL_FILES);

  assert.equal(readFileSync(join(directory, 'heartbeat'), 'utf-8'), 'text');
  assert.deepEqual(readdirSync(directory), ['heartbeat']);
});

test('writeWhole that fails while writing throws the error and leaves the file as it was', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  writeFileSync(join(directory, 'state.json'), 'first');
  const failure = new Error('disk full');
  const failing = (descriptor) => {
    writeFileSync(descriptor, 'par');
    throw failure;
  };

  assert.throws(
    () => writeWhole(join(directory, 'state.json'), 'second', { ...REAL_FILES, writeFileSync: failing }),
    failure,
  );

  assert.equal(readFileSync(join(directory, 'state.json'), 'utf-8'), 'first');
  assert.deepEqual(readdirSync(directory), ['state.json']);
});

test('writeWhole that fails while renaming throws and leaves no temporary file', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-whole-');
  const failing = () => {
    throw new Error('read-only');
  };

  assert.throws(() => writeWhole(join(directory, 'heartbeat'), 'text', { ...REAL_FILES, renameSync: failing }));

  assert.deepEqual(readdirSync(directory), []);
});

test('heartbeatText is one instant followed by a line break, and nothing else', () => {
  const text = heartbeatText(Date.UTC(2026, 9, 23, 10, 0, 5, 900));

  assert.equal(text, '2026-10-23T10:00:05Z\n');
  assert.match(text, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z\n$/);
});

test('startHeartbeat writes at once and then every 10 seconds', (testContext) => {
  testContext.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.UTC(2026, 9, 23, 10, 0, 5) });
  const written = [];

  const stop = startHeartbeat((text) => written.push(text));
  testContext.after(stop);

  assert.deepEqual(written, ['2026-10-23T10:00:05Z\n']);
  testContext.mock.timers.tick(9_999);
  assert.equal(written.length, 1);
  testContext.mock.timers.tick(1);
  assert.deepEqual(written.slice(1), ['2026-10-23T10:00:15Z\n']);
  testContext.mock.timers.tick(10_000);
  assert.deepEqual(written.slice(2), ['2026-10-23T10:00:25Z\n']);
});

test('the function startHeartbeat returns stops the writes, and can be called again', (testContext) => {
  testContext.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.UTC(2026, 9, 23, 10, 0, 5) });
  const written = [];
  const stop = startHeartbeat((text) => written.push(text));

  stop();
  testContext.mock.timers.tick(60_000);

  assert.equal(written.length, 1);
  assert.doesNotThrow(stop);
});

test('a write of the heartbeat that fails does not stop it, and the next is made at its time', (testContext) => {
  testContext.mock.timers.enable({ apis: ['setInterval', 'Date'], now: Date.UTC(2026, 9, 23, 10, 0, 5) });
  const written = [];
  let calls = 0;
  const write = (text) => {
    calls += 1;
    if (calls <= 2) throw new Error('disk full');
    written.push(text);
  };

  let stop;
  assert.doesNotThrow(() => {
    stop = startHeartbeat(write);
  });
  testContext.after(() => stop());
  assert.doesNotThrow(() => testContext.mock.timers.tick(10_000));
  testContext.mock.timers.tick(10_000);

  assert.deepEqual(written, ['2026-10-23T10:00:25Z\n']);
});

test('a run keeps a heartbeat that moves on while a step runs and is left at its last instant', async (testContext) => {
  const { base, write, read, started, answer, waits, pidOf } = project(testContext);
  write('one.json', JSON.stringify(ONE_STEP));
  answer(1, claudePrinted(responseOf(DONE)));
  waits(1, 12);
  const { ended } = started('orchestrate', '0029', '--definition', 'one.json');
  const harness = await pidOf(1);

  const run = runDirectoryOf(base);
  const first = read(`${run.name}/heartbeat`);
  assert.match(first, HEARTBEAT_FORM);
  assert.ok(Math.abs(Date.now() - Date.parse(first.trim())) <= 5_000, first);
  assert.equal(JSON.parse(read(`${run.name}/state.json`)).ended, null);
  let moved = first;
  for (let tries = 0; tries < 150 && moved === first; tries += 1) {
    await delay(100);
    moved = read(`${run.name}/heartbeat`);
  }
  assert.ok(moved > first, `${first} then ${moved}`);
  assert.doesNotThrow(() => process.kill(harness, 0), 'the harness ended before the heartbeat moved on');

  const result = await ended;
  assert.equal(result.status, 0, result.stderr);
  assert.ok(read(`${run.name}/heartbeat`) >= moved);
  assert.deepEqual(readdirSync(run.path).sort(), [
    '00-implementer.followed.jsonl',
    '00-implementer.outcome.json',
    'definition.json',
    'heartbeat',
    'state.json',
  ]);
  assert.equal(JSON.parse(read(`${run.name}/state.json`)).ended.status, 0);
});

const FOLLOWED_FILES = { openSync, writeSync, ftruncateSync, closeSync, rmSync };

// The functions of `files` that are given a path, which a followed file calls only while it is made.
const byPath = (files, calls) =>
  Object.fromEntries(
    Object.entries(files).map(([name, call]) => [
      name,
      (...args) => {
        if (typeof args[0] === 'string') calls.push(name);
        return call(...args);
      },
    ]),
  );

test('followedFile makes the file empty and adds each line whole, in order, leaving no other file', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, '00-implementer.followed.jsonl');
  const calls = [];

  const { add, close } = followedFile(path, byPath(FOLLOWED_FILES, calls));
  assert.equal(readFileSync(path, 'utf-8'), '');
  const made = calls.length;
  add('{"a":1}\n');
  add('{"é":2}\n');
  close();

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"é":2}\n');
  assert.deepEqual(readdirSync(directory), ['00-implementer.followed.jsonl']);
  assert.equal(calls.length, made, `calls by path after the file was made: ${calls.slice(made).join(', ')}`);
});

test('followedFile replaces a link at its name and leaves what the link named as it was', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const elsewhere = temporaryDirectory(testContext, 'agentrite-elsewhere-');
  writeFileSync(join(elsewhere, 'target'), 'kept');
  const path = join(directory, 'followed.jsonl');
  symlinkSync(join(elsewhere, 'target'), path);

  const { add, close } = followedFile(path, FOLLOWED_FILES);
  add('{"a":1}\n');
  close();

  assert.ok(lstatSync(path).isFile());
  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n');
  assert.equal(readFileSync(join(elsewhere, 'target'), 'utf-8'), 'kept');
});

test('followedFile whose making throws does not throw, and adds no line after it', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  const failing = () => {
    throw new Error('read-only');
  };

  const { add, close } = followedFile(path, { ...FOLLOWED_FILES, openSync: failing });
  assert.doesNotThrow(() => add('{"a":1}\n'));
  assert.doesNotThrow(close);

  assert.ok(!existsSync(path));
});

test('followedFile whose write wrote part of a line cuts the file back, and the next line is whole', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  let failNext = false;
  const partial = (descriptor, line, position) => {
    if (!failNext) return writeSync(descriptor, line, position);
    failNext = false;
    writeSync(descriptor, line.slice(0, 3), position);
    throw new Error('disk full');
  };

  const { add } = followedFile(path, { ...FOLLOWED_FILES, writeSync: partial });
  add('{"a":1}\n');
  failNext = true;
  assert.doesNotThrow(() => add('{"é":2}\n'));
  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n');
  add('{"c":3}\n');

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"c":3}\n');
});

test('followedFile whose write returns fewer bytes than the line cuts it back', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  let short = false;
  const shortened = (descriptor, line, position) =>
    short ? writeSync(descriptor, line.slice(0, 3), position) : writeSync(descriptor, line, position);

  const { add } = followedFile(path, { ...FOLLOWED_FILES, writeSync: shortened });
  add('{"a":1}\n');
  short = true;
  add('{"b":2}\n');
  short = false;
  add('{"c":3}\n');

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"c":3}\n');
});

test('followedFile whose write and cut back fail does not throw, and adds no line behind a part', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const path = join(directory, 'followed.jsonl');
  let broken = false;
  const failing = () => {
    throw new Error('gone');
  };
  const partial = (descriptor, line, position) => {
    if (!broken) return writeSync(descriptor, line, position);
    writeSync(descriptor, line.slice(0, 3), position);
    return failing();
  };

  const { add } = followedFile(path, {
    ...FOLLOWED_FILES,
    writeSync: partial,
    ftruncateSync: (descriptor, length) => (broken ? failing() : ftruncateSync(descriptor, length)),
  });
  add('{"a":1}\n');
  broken = true;
  assert.doesNotThrow(() => add('{"b":2}\n'));
  assert.doesNotThrow(() => add('{"c":3}\n'));
  broken = false;
  add('{"d":4}\n');

  assert.equal(readFileSync(path, 'utf-8'), '{"a":1}\n{"d":4}\n');
});

test('closing a followed file closes its descriptor', (testContext) => {
  const directory = temporaryDirectory(testContext, 'agentrite-followed-');
  const closed = [];

  const { close } = followedFile(join(directory, 'followed.jsonl'), {
    ...FOLLOWED_FILES,
    closeSync: (descriptor) => {
      closed.push(descriptor);
      closeSync(descriptor);
    },
  });
  close();

  assert.equal(closed.length, 1);
  assert.equal(typeof closed[0], 'number');
});
