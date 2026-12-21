// Usage: node analyse.mjs <directory of the piece>
// Joins the labels of labels/ to the items, prints how they agree with the human's labels of label-these-20.md and how
// they divide, and writes data/labelled-items.jsonl and data/weekly-labels.json. Run once the labelling is done.
import fs from 'node:fs';
if (!process.argv[2]) {
  console.error('usage: node analyse.mjs <directory of the piece>');
  process.exit(2);
}
process.chdir(process.argv[2]);
const items = fs.readFileSync('data/items-with-ids.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const labels = new Map(fs.readdirSync('labels').flatMap((file) => fs.readFileSync(`labels/${file}`, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse)).map((row) => [row.id, row]));
const missing = items.filter((item) => !labels.has(item.id)).map((item) => item.id);
console.log('labelled', labels.size, 'of', items.length, missing.length ? `missing ${missing.join(',')}` : '');
// The user's 20, by matching the sheet's headings to items
const sheet = fs.readFileSync('label-these-20.md', 'utf8').split(/^## /m).slice(1);
const agreement = [];
for (const section of sheet) {
  const head = section.match(/^\d+\. (Proposed decline|Ran out): (\S+) (\S+)(?: \(variant ([^)]+)\))?, (\S+)/);
  const human = section.match(/\*\*Label:\*\* *([A-Z])/)?.[1];
  const label = section.match(/Finding (\S+) \(/)?.[1];
  const item = items.find((candidate) => candidate.project === head[2] && candidate.unit === head[3] && (candidate.variant || undefined) === head[4]
    && candidate.run.startsWith(head[5]) && (head[1] === 'Ran out' ? candidate.type === 'ranOut' : candidate.type === 'decline' && candidate.label === label));
  const model = labels.get(item?.id);
  agreement.push({ id: item?.id, human, model: model?.label, circling: model?.circling, why: model?.why });
}
const avoidable = (letter) => letter !== 'R';
console.log('exact agreement', agreement.filter((row) => row.human === row.model).length, '/ 20; avoidable-vs-real agreement',
  agreement.filter((row) => avoidable(row.human) === avoidable(row.model)).length, '/ 20');
console.table(agreement.map(({ id, human, model, circling }) => ({ id, human, model, circling })));
// Counts by label, by week, and by kind
const week = (instant) => { const date = new Date(instant.slice(0, 10)); date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7)); return date.toISOString().slice(0, 10); };
const rows = items.map((item) => ({ ...item, label: labels.get(item.id)?.label, circling: labels.get(item.id)?.circling }));
const tally = {}; for (const row of rows) { tally[row.type] ??= {}; tally[row.type][row.label] = (tally[row.type][row.label] ?? 0) + 1; }
console.log('by kind', tally, 'circling ran-outs', rows.filter((row) => row.circling).length, 'of', rows.filter((row) => row.type === 'ranOut').length);
console.log('declined by the human but labelled R:', rows.filter((row) => row.decision === 'declined' && row.label === 'R').length,
  '| decided to be fixed but labelled avoidable:', rows.filter((row) => row.decision === 'to be fixed' && row.label !== 'R').length, 'of', rows.filter((row) => row.decision === 'to be fixed').length);
const weekly = new Map();
for (const row of rows) { const key = week(row.run); const entry = weekly.get(key) ?? { week: key, R: 0, M: 0, U: 0, P: 0, H: 0 }; entry[row.label]++; weekly.set(key, entry); }
const series = [...weekly.values()].sort((left, right) => left.week.localeCompare(right.week));
fs.writeFileSync('data/weekly-labels.json', JSON.stringify(series, null, 1));
fs.writeFileSync('data/labelled-items.jsonl', rows.map((row) => JSON.stringify(row)).join('\n') + '\n');
console.log('week,R,M,U,P,H'); for (const entry of series) console.log(`${entry.week},${entry.R},${entry.M},${entry.U},${entry.P},${entry.H}`);
