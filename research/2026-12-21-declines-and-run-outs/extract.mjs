// Usage: node extract.mjs <folder of projects> <directory of the piece>
// Reads the orchestrator runs and unit records of every project on the kit in the folder, and writes into data/ of the
// piece's directory:
//   runs.json     one row per run: unit, variant, start, end line, stop kind, review setup, review rounds, findings
//   delivered.json one row per unit set to implemented, on any local branch, with the instant
//   items.jsonl   step 2 material: each proposed decline and each ran-out chain, with the finding texts
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const [root, piece] = process.argv.slice(2);
if (!root || !piece) {
  console.error('usage: node extract.mjs <folder of projects> <directory of the piece>');
  process.exit(2);
}
const out = path.join(piece, 'data');
fs.mkdirSync(out, { recursive: true });
// A linked worktree's .git is a file, and its branches are those of the repository it belongs to, so it is left out
const isLinkedWorktree = (name) => { try { return fs.statSync(path.join(root, name, '.git')).isFile(); } catch { return false; } };
const projects = fs.readdirSync(root)
  .filter((name) => !isLinkedWorktree(name) && fs.existsSync(path.join(root, name, 'agentrite.json')));

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };

function reviewSetup(definition) {
  const reviewers = [];
  const walk = (items) => {
    for (const item of items ?? []) {
      if (item.repeat) { walk(item.repeat.steps); continue; }
      if (item.parallel) {
        const group = item.parallel.steps.filter((step) => step.role === 'reviewer');
        if (group.length) reviewers.push(group.map((step) => step.model));
        continue;
      }
      if (item.role === 'reviewer') reviewers.push([item.model]);
    }
  };
  walk(definition?.steps);
  const repeat = (definition?.steps ?? []).find((item) => item.repeat)?.repeat;
  const widest = reviewers.reduce((max, group) => (group.length > max.length ? group : max), []);
  return { reviewers: widest.length, reviewerModels: widest, times: repeat?.times ?? null, until: repeat?.until ?? null };
}

function stopKind(line) {
  if (/proposes declines/.test(line)) return 'decline';
  if (/repeat ran its \d+ rounds/.test(line)) return 'ranOut';
  if (/ran every item/.test(line)) return 'completed';
  if (/needs-human/.test(line)) return 'needsHuman';
  if (!line) return 'unfinished';
  return 'other';
}

const runs = [];
const items = [];
for (const project of projects) {
  const orchestrator = path.join(root, project, '.orchestrator');
  if (!fs.existsSync(orchestrator)) continue;
  for (const unitEntry of fs.readdirSync(orchestrator)) {
    const unitDir = path.join(orchestrator, unitEntry);
    if (!fs.statSync(unitDir).isDirectory()) continue;
    const cut = unitEntry.lastIndexOf('--');
    const unit = cut < 0 ? unitEntry : unitEntry.slice(0, cut);
    const variant = cut < 0 ? '' : unitEntry.slice(cut + 2);
    for (const run of fs.readdirSync(unitDir).sort()) {
      const runDir = path.join(unitDir, run);
      const state = readJson(path.join(runDir, 'state.json'));
      if (!state) continue;
      const setup = reviewSetup(readJson(path.join(runDir, 'definition.json')));
      const files = fs.readdirSync(runDir).filter((file) => file.endsWith('.outcome.json')).sort();
      const outcomes = files.map((file) => ({ file, role: file.replace(/^\d+-|\.outcome\.json$/g, ''), ...readJson(path.join(runDir, file)) }));
      const merged = outcomes.some((outcome) => outcome.role === 'review-merger');
      const finalReviews = outcomes.filter((outcome) => outcome.role === (merged ? 'review-merger' : 'reviewer'));
      const line = state.ended?.line ?? '';
      const kind = stopKind(line);
      runs.push({
        project, unit, variant, run, kind, line: line.slice(0, 160), ...setup,
        reviewRounds: finalReviews.length,
        findings: finalReviews.map((review) => (review.findings ?? []).length),
        blocking: finalReviews.map((review) => (review.findings ?? []).filter((finding) => finding.blocking).length),
      });
      // Step 2 material
      let lastFindings = [];
      for (const outcome of outcomes) {
        if (outcome.role === (merged ? 'review-merger' : 'reviewer')) lastFindings = outcome.findings ?? [];
        for (const decline of outcome.declines ?? []) {
          const finding = lastFindings.find((candidate) => candidate.id === decline.finding);
          items.push({ type: 'decline', project, unit, variant, run, step: outcome.file, label: decline.finding,
            finding: finding ?? null, reason: decline.reason });
        }
      }
      if (kind === 'ranOut') {
        items.push({ type: 'ranOut', project, unit, variant, run,
          rounds: finalReviews.map((review) => review.findings ?? []) });
      }
    }
  }
}

// Units set to implemented and human decisions on declines, from every local branch
const delivered = [];
const decisions = [];
for (const project of projects) {
  const cwd = path.join(root, project);
  let refs;
  try { refs = execFileSync('git', ['for-each-ref', '--format=%(refname)', 'refs/heads'], { cwd, encoding: 'utf8' }).split('\n').filter(Boolean); } catch { continue; }
  const seen = new Set();
  for (const pattern of ['set the unit to implemented', 'decided the proposed decline of']) {
    let output = '';
    try { output = execFileSync('git', ['grep', '-F', pattern, ...refs, '--', 'changes/*/record.md'], { cwd, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch { continue; }
    for (const row of output.split('\n').filter(Boolean)) {
      const match = row.match(/^[^:]+:changes\/([^/]+)\/record\.md:- (\S+) (.*)$/);
      if (!match) continue;
      const [, unit, instant, text] = match;
      const key = `${unit}|${instant}|${text.slice(0, 80)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (pattern.startsWith('set')) delivered.push({ project, unit, instant });
      else {
        const decision = text.match(/decided the proposed decline of `([^`]+)`: (declined|to be fixed)/);
        const variant = text.match(/on the variant `([^`]+)`/)?.[1] ?? '';
        if (decision) decisions.push({ project, unit, variant, instant, label: decision[1], decision: decision[2] });
      }
    }
  }
}

// Join decisions onto declines: the first decision on that label after the run started
for (const item of items.filter((candidate) => candidate.type === 'decline')) {
  const decision = decisions
    .filter((candidate) => candidate.project === item.project && candidate.unit === item.unit
      && candidate.variant === item.variant && candidate.label === item.label && candidate.instant >= item.run)
    .sort((left, right) => left.instant.localeCompare(right.instant))[0];
  item.decision = decision?.decision ?? null;
}

fs.writeFileSync(path.join(out, 'runs.json'), JSON.stringify(runs, null, 1));
fs.writeFileSync(path.join(out, 'delivered.json'), JSON.stringify(delivered, null, 1));
fs.writeFileSync(path.join(out, 'items.jsonl'), items.map((item) => JSON.stringify(item)).join('\n') + '\n');
console.log({ runs: runs.length, delivered: delivered.length, decisions: decisions.length,
  declines: items.filter((item) => item.type === 'decline').length,
  declinesWithFinding: items.filter((item) => item.type === 'decline' && item.finding).length,
  declinesWithDecision: items.filter((item) => item.type === 'decline' && item.decision).length,
  ranOut: items.filter((item) => item.type === 'ranOut').length });
