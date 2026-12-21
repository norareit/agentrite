// Usage: node delivered.mjs <folder of projects> <directory of the piece>
// Finds, for every unit on any local branch, the first log entry that sets the status to implemented, and writes
// data/delivered.json of the piece's directory. Run after extract.mjs, whose delivered.json it replaces.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
const [root, piece] = process.argv.slice(2);
if (!root || !piece) {
  console.error('usage: node delivered.mjs <folder of projects> <directory of the piece>');
  process.exit(2);
}
// A linked worktree's .git is a file, and its branches are those of the repository it belongs to, so it is left out
const isLinkedWorktree = (name) => { try { return fs.statSync(path.join(root, name, '.git')).isFile(); } catch { return false; } };
const projects = fs.readdirSync(root).filter((name) => !isLinkedWorktree(name) && fs.existsSync(path.join(root, name, 'agentrite.json')));
const git = (cwd, args, input) => spawnSync('git', args, { cwd, input, encoding: 'utf8', maxBuffer: 256 << 20 }).stdout;
const result = []; let fallback = 0;
for (const project of projects) {
  const cwd = path.join(root, project);
  const refs = git(cwd, ['for-each-ref', '--format=%(refname)', 'refs/heads']).split('\n').filter(Boolean);
  const best = new Map();
  for (const ref of refs) {
    const paths = git(cwd, ['ls-tree', '-r', '--name-only', ref, '--', 'changes/']).split('\n').filter((file) => file.endsWith('/record.md'));
    if (!paths.length) continue;
    const blob = git(cwd, ['cat-file', '--batch'], paths.map((file) => `${ref}:${file}`).join('\n') + '\n');
    let offset = 0; let index = 0;
    while (offset < blob.length) {
      const headerEnd = blob.indexOf('\n', offset); const size = +blob.slice(offset, headerEnd).split(' ')[2];
      const bytes = Buffer.from(blob.slice(headerEnd + 1)); const text = bytes.subarray(0, size).toString('utf8');
      offset = headerEnd + 1 + text.length + 1;
      const unit = paths[index++].split('/')[1];
      const log = text.split(/^## Log\s*$/m)[1]?.split(/^## /m)[0] ?? '';
      const entries = log.split(/\n(?=- \d{4}-\d\d-\d\dT)/).map((entry) => entry.replace(/\s+/g, ' '));
      let instant = entries.find((entry) => /status is `implemented`|set the unit to implemented/.test(entry))?.slice(2, 22);
      if (!instant && /^status: implemented/m.test(text)) { instant = entries.at(-1)?.slice(2, 22); if (instant) fallback++; }
      if (instant && /^\d{4}-/.test(instant) && (!best.has(unit) || instant < best.get(unit))) best.set(unit, instant);
    }
  }
  for (const [unit, instant] of best) result.push({ project, unit, instant });
}
fs.writeFileSync(path.join(piece, 'data', 'delivered.json'), JSON.stringify(result, null, 1));
console.log({ delivered: result.length, fallback, since1022: result.filter((row) => row.instant >= '2026-10-22').length });
