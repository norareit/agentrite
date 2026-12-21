// Usage: node label-sheet.mjs <directory of the piece>
// Writes label-these-20.md: 14 proposed declines and 6 ran-out runs, spread evenly over time, for the human to label.
// Run after extract.mjs.
import fs from 'node:fs';
if (!process.argv[2]) {
  console.error('usage: node label-sheet.mjs <directory of the piece>');
  process.exit(2);
}
process.chdir(process.argv[2]);
if (fs.existsSync('label-these-20.md')) {
  console.error('label-these-20.md exists and may hold labels: move it away to write a new sheet.');
  process.exit(1);
}
const items = fs.readFileSync('data/items.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const declines = items.filter((item) => item.type === 'decline' && item.finding);
const ranOuts = items.filter((item) => item.type === 'ranOut');
const spread = (list, count) => {
  const sorted = [...list].sort((left, right) => left.run.localeCompare(right.run));
  return Array.from({ length: count }, (_, index) => sorted[Math.floor(index * sorted.length / count)]);
};
const sample = [...spread(declines, 14), ...spread(ranOuts, 6)];
let sheet = '# Label these 20 items\n\nFor each, put one letter after **Label:**\n\n'
  + '- **U**: an unlikely case, right to decline or skip\n'
  + '- **M**: real but out of scope or minor, fine to decline or skip\n'
  + '- **R**: a real correctness problem, wrong to decline\n\n'
  + 'For a ran-out item, label the findings of the last round as a whole, and add **C** if the rounds circle one issue.\n\n';
sample.forEach((item, index) => {
  const variant = item.variant ? ` (variant ${item.variant})` : '';
  const kind = item.type === 'decline' ? 'Proposed decline' : 'Ran out';
  sheet += `## ${index + 1}. ${kind}: ${item.project} ${item.unit}${variant}, ${item.run.slice(0, 10)}\n\n`;
  if (item.type === 'decline') {
    sheet += `- Finding ${item.label}${item.finding.blocking ? ' (blocking)' : ' (not blocking)'}: ${item.finding.summary}\n`
      + `- Implementer reason: ${item.reason}\n- Your decision then: ${item.decision ?? 'not found'}\n`;
  } else {
    item.rounds.forEach((round, number) => {
      sheet += `- Round ${number + 1}:\n`
        + round.map((finding) => `  - ${finding.id}${finding.blocking ? ' (blocking)' : ''}: ${finding.summary}`).join('\n') + '\n';
    });
  }
  sheet += '\n**Label:**\n\n';
});
fs.writeFileSync('label-these-20.md', sheet);
