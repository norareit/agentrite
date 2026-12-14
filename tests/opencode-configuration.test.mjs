import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { opencode } from '../scripts/harnesses/opencode.mjs';

const kitDirectory = new URL('../container/harnesses/opencode/', import.meta.url);

// OpenCode asks for consent at its first web search, which a headless run cannot answer, and then fails the run. The
// kit's file stands above every other configuration, so the key keeps the tool off in every project, from OpenCode
// 2.0.29 on. This test guards the key in the kit's file and nothing of how a given release treats it.
test("the kit's configuration of OpenCode turns web search off", () => {
  const configuration = JSON.parse(readFileSync(new URL('opencode.json', kitDirectory), 'utf-8'));
  assert.equal(configuration.websearch, false);
});

test("the kit's configuration of OpenCode keeps web search off beside the host's local providers", () => {
  const home = '/home/developer';
  const hostFile = JSON.stringify({
    provider: { ollama: { options: { baseURL: 'http://localhost:11434/v1' }, models: { 'qwen3:8b': {} } } },
  });
  const read = (/** @type {string} */ path) =>
    path === '.config/opencode/opencode.json' ? { found: true, text: hostFile } : { found: false };
  const readKit = (/** @type {string} */ path) => ({
    found: true,
    text: readFileSync(new URL(path, kitDirectory), 'utf-8'),
  });
  const given = opencode.sandbox.host(home, read, { modelServer: true, readKit });
  assert.equal(given.files.length, 1);
  const configuration = JSON.parse(given.files[0].content);
  assert.equal(configuration.websearch, false);
  assert.deepEqual(Object.keys(configuration.provider), ['ollama']);
});
