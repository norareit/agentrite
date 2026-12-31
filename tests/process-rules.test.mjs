import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repositoryRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const processDocument = join(repositoryRoot, 'process.md');

function markdownFilesIn(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => join(directory, entry.name));
}

// The sentence of the rule rather than the command alone, since the command may be mentioned elsewhere in
// process.md, and with its whitespace folded, since the sentence is wrapped at any of its spaces.
const timestampRule =
  "The timestamp of an entry, and the `timestamp` of a record's frontmatter, is the output of " +
  '`date -u +%Y-%m-%dT%H:%M:%SZ` run when the entry or the record is written.';

// R3 and R5 of unit 0108: an agent that is told only the format of a timestamp writes the time it estimates.
test('process.md states where the timestamp of an entry comes from', () => {
  assert.ok(
    readFileSync(processDocument, 'utf-8').replace(/\s+/g, ' ').includes(timestampRule),
    'process.md no longer states where the timestamp of an entry in record.md comes from',
  );
});

// R2 and R5 of unit 0108: a role that reads its input `changes/<number>-<kebab-name>/` into a place under `.reviews`
// saves findings where the other roles do not look for them.
test('no document of the process or the roles names a place under .reviews/changes/', () => {
  const documents = [
    processDocument,
    ...markdownFilesIn(join(repositoryRoot, 'roles')),
    ...markdownFilesIn(join(repositoryRoot, 'extra-roles')),
  ];
  const offenders = documents
    .filter((file) => readFileSync(file, 'utf-8').includes('.reviews/changes/'))
    .map((file) => relative(repositoryRoot, file));
  assert.deepEqual(
    offenders,
    [],
    `${offenders.join(', ')} name a place under .reviews/changes/. A place under .reviews takes the name of the ` +
      "unit's directory without changes/",
  );
});

// 0125 R11, R12: the form of every file of a review, in the one document every session reads.
test('process.md gives the frontmatter and the name of the file of a review, and the last review of a run', () => {
  const text = readFileSync(processDocument, 'utf-8').replace(/\s+/g, ' ');
  for (const key of ['harness', 'model', 'variant', 'commit', 'kind', 'from', 'merging: true', 'sources']) {
    assert.ok(text.includes(`\`${key}\``), `process.md does not name the frontmatter key ${key} of a review's file`);
  }
  assert.ok(text.includes('`<prefix>-<instant>-<model>.md`'), 'process.md does not give the name of a review file');
  assert.ok(text.includes('that is not a source review'), 'process.md does not define the last review as no source');
});

// R6 and R7 of unit 0127: every entry of `## Log` is written with the command, so no role file says how.
test('process.md says that every entry of the log is written with npx agentrite log', () => {
  const text = readFileSync(processDocument, 'utf-8').replace(/\s+/g, ' ');
  assert.ok(text.includes('Every entry of `## Log` is written with `npx agentrite log <unit>'), 'the rule is missing');
});

const HAND_WRITING = /git commit --only|git status --porcelain|append (one|the) entry/;

test('no role file says to append an entry by hand, or how to commit one with git', () => {
  const files = [
    ...markdownFilesIn(join(repositoryRoot, 'roles')),
    ...markdownFilesIn(join(repositoryRoot, 'extra-roles')),
  ];
  const offenders = files
    .filter((file) => HAND_WRITING.test(readFileSync(file, 'utf-8')))
    .map((file) => relative(repositoryRoot, file));
  assert.deepEqual(offenders, []);
});

test('## Log of the template of a record holds no entry', () => {
  const template = readFileSync(join(repositoryRoot, 'templates', 'changes', 'record.md'), 'utf-8');
  const log = template.slice(template.indexOf('## Log'), template.indexOf('## Amendments'));
  assert.equal(log.trim(), '## Log');
});

// 0216 R9: the rule on delegation stands once, with the commands kept for the human.
test('process.md names --role and --author in the paragraph on approve, cancel and complete, and in no other', () => {
  const paragraphs = readFileSync(processDocument, 'utf-8').split('\n\n');
  const naming = paragraphs.filter((paragraph) => paragraph.includes('--author'));
  assert.equal(naming.length, 2, 'the paragraph on the commands and the one on log name --author');
  const [commands] = naming;
  for (const part of ['npx agentrite approve', 'npx agentrite complete', '`--role`', '`agentrite.json`']) {
    assert.ok(commands.includes(part), `the paragraph on the commands does not name ${part}`);
  }
  assert.equal(paragraphs.filter((paragraph) => paragraph.includes('delegates')).length, 1);
});

// 0224 R6, R7: a delegated role may decide a proposed decline, and no instruction says only the human does.
test('process.md names decide in the paragraph on the commands, and no instruction keeps the decision to the human', () => {
  const [commands] = readFileSync(processDocument, 'utf-8')
    .split('\n\n')
    .filter((paragraph) => paragraph.includes('--author'));
  assert.ok(commands.includes('npx agentrite decide'), 'the paragraph on the commands does not name decide');

  const roles = readdirSync(join(repositoryRoot, 'roles')).map((name) => join(repositoryRoot, 'roles', name));
  for (const file of [processDocument, ...roles]) {
    const text = readFileSync(file, 'utf-8').replaceAll(/\s+/g, ' ');
    for (const phrase of ['Only the human turns', 'the human decides a proposed decline']) {
      assert.ok(!text.includes(phrase), `${file} says: ${phrase}`);
    }
  }
});
