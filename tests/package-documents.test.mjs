import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { posix } from 'node:path';
import { test } from 'node:test';
import { parseDefinition } from '../scripts/agentrite-definition.mjs';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));

// npm packs the README whatever `files` says, and no other document, so the reference of the sandbox reaches a
// project only while the list names it.
test('the package ships the reference of the sandbox', () => {
  assert.ok(packageJson.files.includes('SANDBOX.md'), `files holds ${packageJson.files.join(', ')}`);
  assert.ok(existsSync(new URL('../SANDBOX.md', import.meta.url)), 'SANDBOX.md is a file at the root');
});

// R19 of unit 0094: the references the README sends a reader to reach a project only while the package holds them.
// R13 of unit 0126: so does the guide to the ways of using the kit. R8 of unit 0147: so does CONTRACTS.md.
// R9 of unit 0161: so does HARNESSES.md.
const SHIPPED_DOCUMENTS = [
  'COMMANDS.md',
  'CONTRACTS.md',
  'EXTENSIONS.md',
  'HARNESSES.md',
  'ORCHESTRATOR.md',
  'SETUP.md',
  'WORKFLOWS.md',
];
for (const document of SHIPPED_DOCUMENTS) {
  test(`the package ships ${document}, as a file at the root`, () => {
    assert.ok(packageJson.files.includes(document), `files holds ${packageJson.files.join(', ')}`);
    assert.ok(existsSync(new URL(`../${document}`, import.meta.url)), `${document} is a file at the root`);
  });
}

// R1 of unit 0052: the rules on how things are written reach a project only while the package holds them.
test('the package ships the standards, as a file at the root', () => {
  assert.ok(packageJson.files.includes('standards.md'), `files holds ${packageJson.files.join(', ')}`);
  assert.ok(existsSync(new URL('../standards.md', import.meta.url)), 'standards.md is a file at the root');
});

// Working on the kit is for whoever has the repository, and a project that installed the kit does not.
test('the package does not ship CONTRIBUTING.md', () => {
  assert.ok(!packageJson.files.includes('CONTRIBUTING.md'), `files holds ${packageJson.files.join(', ')}`);
});

// What the registry shows of the package, and what `npm publish` needs to accept it.
test('package.json names the package agentrite, with no private field', () => {
  assert.equal(packageJson.name, 'agentrite');
  assert.ok(!Object.hasOwn(packageJson, 'private'), 'package.json holds no key private');
});

test('package.json says what the package is, where it lives and under which license', () => {
  assert.equal(packageJson.license, 'MIT');
  assert.deepEqual(packageJson.repository, { type: 'git', url: 'git+https://github.com/norareit/agentrite.git' });
  assert.equal(packageJson.description, 'A kit for running coding agents by a fixed process');
  assert.deepEqual(packageJson.keywords, [
    'coding-agents',
    'ai-agents',
    'agentic-coding',
    'agentic-software-engineering',
    'software-engineering',
    'claude-code',
    'codex',
    'opencode',
    'junie',
    'antigravity',
    'copilot-cli',
    'spec-driven-development',
    'code-review',
    'sandbox',
    'developer-workflow',
    'llm',
  ]);
  assert.equal(packageJson.homepage, 'https://agentrite.dev');
  assert.deepEqual(packageJson.bugs, { url: 'https://github.com/norareit/agentrite/issues' });
});

test('package.json keeps the one command and the files the package holds', () => {
  assert.deepEqual(packageJson.bin, { agentrite: 'scripts/agentrite.mjs' });
  assert.deepEqual(packageJson.files, [
    'process.md',
    'standards.md',
    'orchestrator.json',
    'CHANGELOG.md',
    'SANDBOX.md',
    'HARNESSES.md',
    'COMMANDS.md',
    'CONTRACTS.md',
    'EXTENSIONS.md',
    'ORCHESTRATOR.md',
    'SETUP.md',
    'WORKFLOWS.md',
    'roles',
    'templates',
    'scripts/check-changes.mjs',
    'scripts/agentrite-json.mjs',
    'scripts/agentrite-definition.mjs',
    'scripts/agentrite-outcome.mjs',
    'scripts/agentrite-headless.mjs',
    'scripts/agentrite-orchestrate.mjs',
    'scripts/agentrite-terminal.mjs',
    'scripts/agentrite-instructions.mjs',
    'scripts/agentrite-roles.mjs',
    'scripts/agentrite-harness.mjs',
    'scripts/harnesses/claude.mjs',
    'scripts/harnesses/opencode.mjs',
    'scripts/harnesses/codex.mjs',
    'scripts/harnesses/junie.mjs',
    'scripts/harnesses/agy.mjs',
    'scripts/harnesses/copilot.mjs',
    'scripts/agentrite-units.mjs',
    'scripts/agentrite-approve.mjs',
    'scripts/agentrite-record.mjs',
    'scripts/agentrite-wrap.mjs',
    'scripts/agentrite-wrap-command.mjs',
    'scripts/agentrite-wrap-files.mjs',
    'scripts/agentrite-cancel.mjs',
    'scripts/agentrite-log-forms.mjs',
    'scripts/agentrite-log.mjs',
    'scripts/agentrite-record-lock.mjs',
    'scripts/agentrite-session-trace.mjs',
    'scripts/agentrite-tree-check.mjs',
    'scripts/agentrite-complete.mjs',
    'scripts/agentrite-runs.mjs',
    'scripts/agentrite-run-records.mjs',
    'scripts/agentrite-run.mjs',
    'scripts/agentrite-settings.mjs',
    'scripts/agentrite-extensions.mjs',
    'scripts/agentrite-cleanup-period.mjs',
    'scripts/agentrite-opencode-providers.mjs',
    'scripts/agentrite-sandbox.mjs',
    'scripts/agentrite-token-file.mjs',
    'scripts/agentrite-hook.mjs',
    'scripts/agentrite.mjs',
    'container',
  ]);
});

// A script of the package that imports a file the package does not hold fails in a project and passes here.
test('every file that a listed script imports by a relative path is itself listed', () => {
  const scripts = packageJson.files.filter((path) => path.startsWith('scripts/'));
  /** @type {string[]} */ const found = [];
  for (const script of scripts) {
    const source = readFileSync(new URL(`../${script}`, import.meta.url), 'utf-8');
    const imported = [...source.matchAll(/\bfrom '(\.[^']+)'/g)].map((match) => match[1]);
    for (const specifier of imported) {
      const path = posix.join(posix.dirname(script), specifier);
      const listed = packageJson.files.some((entry) => path === entry || path.startsWith(`${entry}/`));
      assert.ok(listed, `${script} imports ${path}, which files does not list`);
      found.push(path);
    }
  }
  // The imports are found at all, so that the loop above does not pass on nothing.
  assert.ok(found.includes('scripts/agentrite-roles.mjs'), `found ${found.join(', ')}`);
});

test('the package ships the default agentrite.json, as a template', () => {
  assert.ok(packageJson.files.includes('templates'), `files holds ${packageJson.files.join(', ')}`);
  assert.ok(existsSync(new URL('../templates/project/agentrite.json', import.meta.url)));
});

// R4 of unit 0065: the default definition, as the spec writes it.
const DEFAULT_DEFINITION = `{
  "steps": [
    { "name": "planner", "role": "planner", "harness": "claude", "model": "claude-opus-5-6", "effort": "medium" },
    {
      "repeat": {
        "name": "review",
        "times": 3,
        "until": "no-findings",
        "steps": [
          {
            "name": "implementer",
            "role": "implementer",
            "harness": "claude",
            "model": "claude-sonnet-5-6",
            "effort": "medium",
            "prompt": "From round 2, this definition accepts review findings you agree with."
          },
          {
            "name": "reviewer",
            "role": "reviewer",
            "harness": "opencode",
            "model": "openai/gpt-6.2-sol",
            "effort": "high"
          }
        ]
      }
    }
  ]
}
`;

test('the package ships the default definition of the orchestrator, as the spec writes it', () => {
  assert.ok(packageJson.files.includes('orchestrator.json'), `files holds ${packageJson.files.join(', ')}`);
  assert.equal(readDocument('orchestrator.json'), DEFAULT_DEFINITION);
});

// R2 of unit 0198: this repository's own definition gets no names.
test('orchestrator.project.json parses and names no step', () => {
  const { steps } = parseDefinition(readDocument('orchestrator.project.json'), { path: 'orchestrator.project.json' });
  const members = steps.flatMap((item) => ('repeat' in item ? item.repeat.steps : [item]));
  const all = members.flatMap((item) => ('parallel' in item ? item.parallel.steps : [item]));
  assert.deepEqual(all.filter((step) => Object.hasOwn(step, 'name')), []);
});

// R26 of unit 0065: the reference of the orchestrator gives the default definition as its example, as it ships. It
// moved from the README by R13 of unit 0094.
test('ORCHESTRATOR.md holds the default definition of the orchestrator in a block marked json', () => {
  assert.ok(readDocument('ORCHESTRATOR.md').includes(`\n\`\`\`json\n${DEFAULT_DEFINITION}\`\`\`\n`));
});

test('LICENSE is the MIT License at the root, with the copyright holder', () => {
  const license = new URL('../LICENSE', import.meta.url);
  assert.ok(existsSync(license), 'LICENSE is a file at the root');
  const lines = readFileSync(license, 'utf-8').split('\n');
  assert.equal(lines[0], 'MIT License');
  assert.ok(lines.includes('Copyright (c) 2026 Stef Klaassen'), 'LICENSE holds the copyright line');
});

// npm runs `prepublishOnly` on `npm publish` alone. Every other lifecycle script named here runs on an install or
// a pack as well, in this repository or in a project that installs the kit.
test('package.json checks a release in prepublishOnly, and holds no script that an install or a pack runs', () => {
  assert.equal(packageJson.scripts.prepublishOnly, 'node publish-check.mjs && npm test');
  for (const name of [
    'preinstall',
    'install',
    'postinstall',
    'prepublish',
    'preprepare',
    'prepare',
    'postprepare',
    'prepack',
    'postpack',
  ]) {
    assert.ok(!Object.hasOwn(packageJson.scripts, name), `scripts holds no ${name}`);
  }
});

// R1 of unit 0055: the package is named agentrite, so in this repository `npx agentrite` runs the working tree's
// command. The script runs the installed release's.
test('package.json runs the installed release of the kit as the script kit', () => {
  assert.equal(packageJson.scripts.kit, 'node node_modules/agentrite/scripts/agentrite.mjs');
});

test('the package does not ship the check of npm publish', () => {
  assert.ok(!packageJson.files.includes('publish-check.mjs'), `files holds ${packageJson.files.join(', ')}`);
});

// R11 of unit 0048, R17 of unit 0052 and R17 of unit 0054: the harness loads process.md and the project's
// standards, and the instruction to read them stays for what the loading misses. The standards are the file the
// list names, which may be the project's own.
test('each of the four role files says first to read process.md and the standards the list names', () => {
  for (const role of ['specifier', 'planner', 'implementer', 'reviewer']) {
    const text = readDocument(`roles/${role}.md`);
    const firstRead = text.split('\n\n').find((paragraph) => paragraph.startsWith('Read '));
    assert.ok(firstRead.startsWith("Read [process.md](../process.md) and the project's standards first"), role);
    assert.ok(firstRead.includes('`.agentrite/instructions.md`'), `roles/${role}.md: ${firstRead}`);
    const rules = /rules on how text,\s+documentation,\s+commits,\s+code\s+and\s+tests\s+are\s+written/;
    assert.match(firstRead, rules, role);
    assert.ok(!text.includes('../standards.md'), `roles/${role}.md links ../standards.md`);
  }
});

// R17 of unit 0054
test('no text of process.md or of a role file links standards.md or names it as the rules that hold', () => {
  const roleFiles = ['specifier', 'planner', 'implementer', 'reviewer'].map((role) => `roles/${role}.md`);
  for (const path of ['process.md', ...roleFiles]) {
    const text = readDocument(path);
    assert.doesNotMatch(text, /\]\((?:\.\.\/)?standards\.md\)/, path);
    assert.doesNotMatch(text, /(?:in|and|or) `standards\.md`/, path);
  }
  const process = readDocument('process.md');
  assert.match(process, /\* A rule in `process\.md` or in the project's standards is broken/);
  assert.ok(process.split('\n\n').slice(0, 3).join('\n\n').includes('`.agentrite/instructions.md`'));
});

// R18 of unit 0054
test('roles/reviewer.md sends to the role files the list names, and links none of the kit three', () => {
  const text = readDocument('roles/reviewer.md');
  for (const role of ['specifier', 'planner', 'implementer']) {
    assert.doesNotMatch(text, new RegExp(`\\]\\(${role}\\.md\\)`), role);
  }
  const firstRead = text.split('\n\n').find((paragraph) => paragraph.startsWith('Read '));
  const list = /the specifier, the planner and the implementer that\s+`\.agentrite\/instructions\.md`\s+names/;
  assert.match(firstRead, list);
  assert.match(firstRead, /instructions the work was produced\s+under/);
});

// R10 of unit 0056
test('roles/reviewer.md reads the file of each other role with an entry in the record, and of none without', () => {
  const firstRead = readDocument('roles/reviewer.md')
    .split('\n\n')
    .find((paragraph) => paragraph.startsWith('Read '));
  const flat = firstRead.replace(/\s+/g, ' ');
  for (const sentence of [
    "Read also the file of each role besides the four that has an entry in the unit's `record.md`, written as " +
      '`as the <name>`, by the path `.agentrite/instructions.md` names for it',
    'judge the work against it as against the three',
    'A role besides the four with no entry in `record.md` did not work on the unit, and its file is not read',
  ]) {
    assert.ok(flat.includes(sentence), sentence);
  }
});

const ROLE_NAMES = /specifier|planner|implementer|reviewer/i;

function readDocument(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');
}

/** @param {string} directory */
function filesUnder(directory) {
  const root = new URL(`../${directory}/`, import.meta.url);
  return readdirSync(root, { recursive: true, encoding: 'utf-8' })
    .filter((path) => statSync(new URL(path, root)).isFile())
    .map((path) => `${directory}/${path}`);
}

// R6 and R7 of unit 0052: the process depends on no role, and its example of the log format shows one.
test('process.md names no role but in its example log entry, which names the implementer alone', () => {
  const text = readDocument('process.md');
  const example = text.match(/```markdown\n[\s\S]*?```\n/);
  assert.ok(example, 'process.md holds a fenced markdown block');
  assert.doesNotMatch(text.replace(example[0], ''), ROLE_NAMES);
  assert.ok(example[0].includes('as the implementer'), example[0]);
  assert.doesNotMatch(example[0].replaceAll('as the implementer', ''), ROLE_NAMES);
});

// R8 of unit 0052: the project's AGENTS.md names the role files, so that a role can be replaced or added. Since unit
// 0054 it does so by pointing to the list, which names them.
test('the section Roles of process.md names no role file and points to AGENTS.md and the list', () => {
  const section = readDocument('process.md').split(/^## Roles$/m)[1];
  assert.ok(section, 'process.md has a section Roles');
  const body = section.split(/^## /m)[0];
  assert.doesNotMatch(body, /roles\//);
  assert.ok(body.includes('`AGENTS.md`'), body);
  assert.ok(body.includes('`.agentrite/instructions.md`'), body);
  const flat = body.replace(/\s+/g, ' ');
  assert.match(flat, /this document, the project's standards and the project's `AGENTS\.md` alone/);
});

// R10 and R13 of unit 0052, and R10 of unit 0074: the kit's text names no status planned, and the template gives the
// five statuses.
test('no text of the kit names the status planned, and the record template gives the five statuses', () => {
  const paths = [
    'process.md',
    'standards.md',
    'README.md',
    'COMMANDS.md',
    'ORCHESTRATOR.md',
    'SETUP.md',
    ...filesUnder('roles'),
    ...filesUnder('templates'),
  ];
  assert.ok(paths.includes('roles/planner.md') && paths.includes('templates/changes/record.md'), paths.join(', '));
  for (const path of paths) {
    const text = readDocument(path);
    assert.ok(!text.includes('`planned`') && !text.includes('| planned'), `${path} names the status planned`);
  }
  const lines = readDocument('templates/changes/record.md').split('\n');
  assert.ok(
    lines.includes('status: [draft | approved | in-progress | implemented | cancelled]'),
    lines.slice(0, 6).join('\n'),
  );
});

// R14 of unit 0052: a bug that needs no plan is found by these words in its record.
test('roles/planner.md gives the words a record holds for a unit that needs no plan', () => {
  assert.ok(readDocument('roles/planner.md').includes('needs no plan'));
});

// R14 of unit 0094: each diagram is its Mermaid source and the SVG generated from it, and nothing else.
const DIAGRAMS = ['components', 'workflow'];

test('diagrams/ holds, for each Mermaid source, its SVG, and no other file', () => {
  const files = readdirSync(new URL('../diagrams/', import.meta.url)).sort();
  const sources = files.filter((file) => file.endsWith('.mmd'));
  assert.deepEqual(sources, DIAGRAMS.map((name) => `${name}.mmd`));
  assert.deepEqual(files, DIAGRAMS.flatMap((name) => [`${name}.mmd`, `${name}.svg`]).sort());
});

// R16 of unit 0094: a solid background reads the same in a light and a dark theme.
test('the root element of each SVG has a white background', () => {
  for (const name of DIAGRAMS) {
    const root = /<svg\b[^>]*>/.exec(readDocument(`diagrams/${name}.svg`))[0];
    const style = /\sstyle="([^"]*)"/.exec(root)?.[1] ?? '';
    assert.match(style, /(^|;)\s*background-color:\s*white\s*(;|$)/, `${name}.svg: ${root}`);
  }
});

// R15 of unit 0094: npmjs.com resolves no relative image path, so each SVG is addressed on the default branch.
test('README.md shows each diagram by its address on the default branch, with alternative text', () => {
  const readme = readDocument('README.md');
  for (const name of DIAGRAMS) {
    const address = `https://raw.githubusercontent.com/norareit/agentrite/master/diagrams/${name}.svg`;
    const image = new RegExp(`!\\[([^\\]]*)\\]\\(${address.replaceAll('.', '\\.')}\\)`).exec(readme);
    assert.ok(image, `README.md shows no image of ${address}`);
    assert.ok(image[1].trim() !== '', `the image of ${name}.svg has no alternative text`);
  }
});

// R17 of unit 0094: the Mermaid command line runs through npx at a pinned version, so that npm ci installs no browser.
// The loop is in a file of its own, since a line of package.json cannot be wrapped at the line limit.
test('npm run diagrams runs a pinned Mermaid command line through npx, which is not a dependency', () => {
  assert.equal(packageJson.scripts.diagrams, './generate-diagrams.sh');
  assert.ok(statSync(new URL('../generate-diagrams.sh', import.meta.url)).mode & 0o100, 'the script is executable');
  assert.match(readDocument('generate-diagrams.sh'), /\bnpx (--yes )?@mermaid-js\/mermaid-cli@\d+\.\d+\.\d+ /);
  assert.ok(!('@mermaid-js/mermaid-cli' in packageJson.devDependencies), 'the Mermaid command line is a dependency');
});

// R18 of unit 0094: the diagrams are the repository's, and the README reaches them by their address.
test('the package does not ship diagrams/', () => {
  const listed = packageJson.files.filter((path) => path.startsWith('diagrams'));
  assert.deepEqual(listed, [], `files holds ${packageJson.files.join(', ')}`);
});

// Unit 0134: the tests judge the wrapping of Markdown by markdown-it, which is a development dependency and no part of
// the package, as the kit has no dependency.
test('markdown-it is a pinned devDependency of the tests and is not shipped', () => {
  assert.match(packageJson.devDependencies['markdown-it'], /^\d+\.\d+\.\d+$/);
  assert.equal(packageJson.dependencies, undefined);
  assert.deepEqual(packageJson.files.filter((path) => /markdown-it|judge|node_modules|tests/.test(path)), []);
});

// Unit 0212: this repository's Markdown is wrapped by rumdl, at a pinned version and a configuration and a hook of
// its own, none of which is part of the package.
test('rumdl is a devDependency at exactly 0.4.4, and neither its configuration nor the hook is shipped', () => {
  assert.equal(packageJson.devDependencies.rumdl, '0.4.4');
  assert.deepEqual(packageJson.files.filter((path) => /rumdl|pre-commit\.sh/.test(path)), []);
});

// R2 of unit 0149: every repeat the documents show is named, and the definitions and fragments they show are valid.
function jsonBlocks(document) {
  const blocks = [];
  let open = null;
  for (const line of readDocument(document).split('\n')) {
    const fence = /^(\s*)```(\w*)\s*$/.exec(line);
    if (open === null && fence !== null && fence[2] === 'json') {
      open = { indent: fence[1].length, lines: [] };
    } else if (open !== null && fence !== null && fence[2] === '') {
      blocks.push(open.lines.join('\n'));
      open = null;
    } else if (open !== null) {
      open.lines.push(line.slice(open.indent));
    }
  }
  return blocks;
}

for (const document of ['ORCHESTRATOR.md', 'WORKFLOWS.md']) {
  test(`every repeat that ${document} shows holds a name, and each definition or fragment is valid`, () => {
    const blocks = jsonBlocks(document).filter((block) => /"(steps|repeat)":/.test(block));
    assert.ok(blocks.length > 0, `${document} holds blocks marked json that hold steps or a repeat`);
    for (const block of blocks) {
      const parsed = JSON.parse(block);
      const whole = Object.hasOwn(parsed, 'steps') ? parsed : { steps: [parsed] };
      if (!Object.hasOwn(parsed, 'steps') && !Object.hasOwn(parsed, 'repeat')) continue;
      assert.ok(parseDefinition(JSON.stringify(whole), { path: document }), block);
    }
  });
}

// R9 and R10 of unit 0157: a unit is reviewed in another harness than the one that implemented it.
function stepsOf(items) {
  return items.flatMap((item) => {
    if ('repeat' in item) return stepsOf(item.repeat.steps);
    if ('parallel' in item) return stepsOf(item.parallel.steps);
    return [item];
  });
}

for (const document of ['ORCHESTRATOR.md', 'WORKFLOWS.md']) {
  test(`no reviewer that ${document} shows runs on the harness of an implementer of its definition`, () => {
    const blocks = jsonBlocks(document).filter((block) => /"(steps|repeat)":/.test(block));
    let withBoth = 0;
    for (const block of blocks) {
      const parsed = JSON.parse(block);
      const steps = stepsOf(Object.hasOwn(parsed, 'steps') ? parsed.steps : [parsed]);
      const implementerHarnesses = steps.filter((step) => step.role === 'implementer').map((step) => step.harness);
      const reviewers = steps.filter((step) => step.role === 'reviewer');
      if (implementerHarnesses.length > 0 && reviewers.length > 0) withBoth += 1;
      for (const step of reviewers) {
        assert.ok(!implementerHarnesses.includes(step.harness), `${document}: ${JSON.stringify(step)}`);
      }
    }
    assert.ok(withBoth > 0, `${document} shows a definition with an implementer and a reviewer`);
  });
}

test('the repeat of orchestrator.project.json is named review, and the definition is of the form', () => {
  const definition = parseDefinition(readDocument('orchestrator.project.json'), { path: 'orchestrator.project.json' });
  const repeats = definition.steps.filter((item) => 'repeat' in item).map((item) => item.repeat.name);
  assert.deepEqual(repeats, ['review']);
});

// R5 of unit 0156: the statistics of the spec reviews are for this repository's own units, so the package does not
// hold the command.
test('package.json has the script spec-review-stats, and the package does not ship its file', () => {
  assert.equal(packageJson.scripts['spec-review-stats'], 'node spec-review-stats.mjs');
  assert.ok(!packageJson.files.includes('spec-review-stats.mjs'), `files holds ${packageJson.files.join(', ')}`);
});

// R1 of unit 0150: the start-up counts are for this repository's own releases, so the package does not hold the
// command.
test('package.json has the script startup-context, and the package does not ship its file', () => {
  assert.equal(packageJson.scripts['startup-context'], 'node startup-context.mjs');
  assert.ok(!packageJson.files.includes('startup-context.mjs'), `files holds ${packageJson.files.join(', ')}`);
});
