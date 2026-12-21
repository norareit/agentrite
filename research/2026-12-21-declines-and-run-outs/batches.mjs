// Usage: node batches.mjs <directory of the piece>
// Gives every item an id, writes data/items-with-ids.jsonl, and splits the items over batches/batch-<n>.md for a model
// to label against rubric.md, one subagent per batch writing labels/batch-<n>.jsonl. Run after extract.mjs.
import fs from 'node:fs';
if (!process.argv[2]) {
  console.error('usage: node batches.mjs <directory of the piece>');
  process.exit(2);
}
process.chdir(process.argv[2]);
const batchCount = 4;
const items = fs.readFileSync('data/items.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
items.forEach((item, index) => { item.id = 'I' + String(index + 1).padStart(3, '0'); });
fs.writeFileSync('data/items-with-ids.jsonl', items.map((item) => JSON.stringify(item)).join('\n') + '\n');
const render = (item) => {
  const kind = item.type === 'decline' ? 'proposed decline' : 'ran out of rounds';
  let text = `### ${item.id} | ${kind} | ${item.project} ${item.unit} | ${item.run.slice(0, 10)}\n`;
  if (item.type === 'decline') {
    text += item.finding
      ? `- Finding ${item.label} (${item.finding.blocking ? 'blocking' : 'not blocking'}): ${item.finding.summary}\n`
      : `- Finding ${item.label}: (text not found)\n`;
    text += `- Implementer reason for declining: ${item.reason}\n`;
  } else {
    if (!item.rounds.length) text += '- (no review outcome in this run)\n';
    item.rounds.forEach((round, number) => {
      const findings = round.length
        ? round.map((finding) => `  - ${finding.id}${finding.blocking ? ' (blocking)' : ''}: ${finding.summary}`).join('\n')
        : '  - (no findings)';
      text += `- Round ${number + 1} of this run:\n${findings}\n`;
    });
  }
  return text + '\n';
};
fs.mkdirSync('batches', { recursive: true });
for (let batch = 0; batch < batchCount; batch++) {
  const part = items.filter((_, index) => index % batchCount === batch);
  fs.writeFileSync(`batches/batch-${batch + 1}.md`, part.map(render).join(''));
}
