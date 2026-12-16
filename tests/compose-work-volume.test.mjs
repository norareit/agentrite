import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const compose = readFileSync(new URL('../container/compose.yml', import.meta.url), 'utf-8');

// The lines of the sandbox service's `volumes:` list, read by indentation since the kit has no YAML parser: the lines
// after `    volumes:` up to the first that is not blank, not a comment and not indented by more than four spaces. The
// top-level `volumes:` is not indented, so it ends the list rather than being taken for it.
function serviceVolumeLines(text) {
  const lines = text.split('\n');
  const start = lines.indexOf('    volumes:');
  assert.notEqual(start, -1, 'the sandbox service has a volumes list');
  const list = [];
  for (const line of lines.slice(start + 1)) {
    const trimmed = line.trim();
    if (trimmed !== '' && !trimmed.startsWith('#') && !line.startsWith('     ')) break;
    list.push(line);
  }
  return list;
}

// A long-form line whose target is `target`, quoted or not, followed by the end of the line or whitespace.
const longFormAt = (target) => new RegExp(`^(?:- )?target:\\s*(["']?)${target}\\1(?:\\s|$)`);
// A short-form entry, `- source:target[:mode]`, whose target is `target`: a colon and the target followed by the end
// of the line, a colon, a quote or whitespace, whatever the source before it holds.
const shortFormAt = (target) => new RegExp(`:${target}(?=$|[:\\s"'])`);

// Whether a line of the list mounts at `target`. Nothing is read as a quote or a comment, which YAML allows in more
// ways than a test should parse. So a reading can only take too much: a comment that holds `:/work` fails the test
// with its line named, where a volume taken for none would pass unseen.
function mountsAt(target, line) {
  const trimmed = line.trim();
  if (longFormAt(target).test(trimmed)) return true;
  return line.startsWith('      - ') && shortFormAt(target).test(trimmed);
}

// The lines of the sandbox service's volumes that mount at `target`, trimmed.
function volumesAt(target, text) {
  return serviceVolumeLines(text)
    .filter((line) => mountsAt(target, line))
    .map((line) => line.trim());
}

const workVolumes = (text) => volumesAt('/work', text);

// A compose file of the kit's shape, with `entries` as the lines of the sandbox service's volumes list, and a
// top-level volume named `work` that is no mount at /work.
function composeWith(entries) {
  const lines = ['services:', '  sandbox:', '    working_dir: /work', '    volumes:', ...entries];
  return [...lines, '', 'volumes:', '  work:', ''].join('\n');
}

// The wrapper passes its mount at /work as a `docker compose run --volume`. A Compose older than 2.35.0 mounts a
// volume the file declares at the same target in its place, and a unit run then works in the project root.
test('the base compose file declares no volume of the sandbox at /work', () => {
  const found = workVolumes(compose);
  assert.deepEqual(
    found,
    [],
    `container/compose.yml declares ${found.join(', ')} at /work. The wrapper passes the mount at /work for every ` +
      "run, and a Compose older than 2.35.0 mounts the file's volume instead, so a unit run would work in the " +
      'project root and not in its clone',
  );
});

// The wrapper passes the mount at the home directory too: the home volume, or for a variant the variant's own
// directory, which a volume of the file at the same target would displace as above.
test('the base compose file declares no volume of the sandbox at /home/agent', () => {
  assert.deepEqual(volumesAt('/home/agent', compose), []);
});

test('a short-form volume at /work is found, whatever its source and mode', () => {
  const text = composeWith([
    '      # The working directory.',
    '      - .:/work',
    '      # Read-only.',
    '      - ./source:/work:ro',
    '      - "${SOURCE:-.}:/work"',
    '      - agent-home:/home/agent',
  ]);
  assert.deepEqual(workVolumes(text), ['- .:/work', '- ./source:/work:ro', '- "${SOURCE:-.}:/work"']);
});

test('a long-form volume at /work is found, with the target on its first line or a later one', () => {
  const text = composeWith([
    '      - type: bind',
    '        source: .',
    '        target: /work',
    '      - target: "/work"',
    '        type: bind',
    '        source: ./other',
  ]);
  assert.deepEqual(workVolumes(text), ['target: /work', '- target: "/work"']);
});

test('a volume under /work, from /work or elsewhere is not one at /work', () => {
  const text = composeWith([
    '      - .:/work/.reviews',
    '      - agent-home:/home/agent',
    '      - ${HOME}/.gitconfig:/etc/gitconfig:ro',
    '      - /work:/elsewhere',
    '      - type: bind',
    '        source: ./reviews',
    '        target: /work/.reviews',
  ]);
  assert.deepEqual(workVolumes(text), []);
});

// Neither a trailing comment, a # in the source nor a quote escaped in a quoted source hides the volume.
test('a volume at /work is found whatever comment, # or quotes its line holds', () => {
  const text = composeWith([
    '      - .:/work # the checkout',
    '      - type: bind',
    '        source: .',
    '        target: /work # the checkout',
    '      - "./a #b:/work"',
    '      - ./a#b:/work',
    "      - ./it's:/work # the checkout",
    '      - .:/work # project: checkout',
    "      - './it''s #b:/work'",
    '      - "./a\\" #b:/work"',
    '      - "./a #b:/elsewhere"',
    "      - './it''s #b:/elsewhere'",
  ]);
  assert.deepEqual(workVolumes(text), [
    '- .:/work # the checkout',
    'target: /work # the checkout',
    '- "./a #b:/work"',
    '- ./a#b:/work',
    "- ./it's:/work # the checkout",
    '- .:/work # project: checkout',
    "- './it''s #b:/work'",
    '- "./a\\" #b:/work"',
  ]);
});
