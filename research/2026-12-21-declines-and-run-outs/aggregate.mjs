// Usage: node aggregate.mjs <directory of the piece>
// Writes data/daily.json from data/runs.json and data/delivered.json, and prints the daily series and the comparison of
// one reviewer with several over 2026-12-07 to 2026-12-20. Run after delivered.mjs.
import fs from 'node:fs';
if (!process.argv[2]) {
  console.error('usage: node aggregate.mjs <directory of the piece>');
  process.exit(2);
}
process.chdir(process.argv[2]);
const runs = JSON.parse(fs.readFileSync('data/runs.json'));
const delivered = JSON.parse(fs.readFileSync('data/delivered.json'));
const day = (instant) => instant.slice(0, 10);
const orchestrated = new Set(runs.map((run) => `${run.project}/${run.unit}`));
const days = new Map();
const bucket = (date) => { if (!days.has(date)) days.set(date, { date, decline: 0, ranOut: 0, delivered: 0, reviewRounds: 0 }); return days.get(date); };
for (const run of runs) {
  const entry = bucket(day(run.run));
  if (run.kind === 'decline') entry.decline++;
  if (run.kind === 'ranOut') entry.ranOut++;
  entry.reviewRounds += run.reviewRounds;
}
const deliveredUnits = new Map();
for (const row of delivered) {
  const key = `${row.project}/${row.unit}`;
  if (!orchestrated.has(key)) continue;
  if (!deliveredUnits.has(key) || row.instant < deliveredUnits.get(key)) deliveredUnits.set(key, row.instant);
}
for (const instant of deliveredUnits.values()) bucket(day(instant)).delivered++;
const series = [...days.values()].filter((entry) => entry.date >= '2026-10-22').sort((left, right) => left.date.localeCompare(right.date));
// fill gaps and add 7-day rolling ratios
const filled = [];
for (let date = new Date(series[0].date); day(date.toISOString()) <= series.at(-1).date; date.setUTCDate(date.getUTCDate() + 1)) {
  const key = day(date.toISOString());
  filled.push(days.get(key) ?? { date: key, decline: 0, ranOut: 0, delivered: 0, reviewRounds: 0 });
}
filled.forEach((entry, index) => {
  const window = filled.slice(Math.max(0, index - 6), index + 1);
  const sum = (field) => window.reduce((total, row) => total + row[field], 0);
  entry.events = entry.decline + entry.ranOut;
  entry.perDelivered = entry.delivered ? +(entry.events / entry.delivered).toFixed(2) : null;
  entry.rolling7 = sum('delivered') ? +((sum('decline') + sum('ranOut')) / sum('delivered')).toFixed(2) : null;
  entry.roundsPerDelivered7 = sum('delivered') ? +(sum('reviewRounds') / sum('delivered')).toFixed(2) : null;
});
fs.writeFileSync('data/daily.json', JSON.stringify(filled, null, 1));
console.log('delivered orchestrated units', deliveredUnits.size);
console.log(filled.map((entry) => `${entry.date.slice(5)} d${entry.decline} r${entry.ranOut} /${entry.delivered} roll=${entry.rolling7} rnd=${entry.roundsPerDelivered7}`).join('\n'));

// Control comparison, 12-07..12-20, times=3 no-findings, by reviewer count
const window = runs.filter((run) => run.run >= '2026-12-07' && run.run < '2026-12-21' && run.times === 3 && run.until === 'no-findings');
const groups = { single: window.filter((run) => run.reviewers === 1), multi: window.filter((run) => run.reviewers > 1) };
for (const [name, group] of Object.entries(groups)) {
  const units = new Map();
  for (const run of group) { const key = `${run.project}/${run.unit}/${run.variant}`; const unit = units.get(key) ?? { decline: 0, ranOut: 0, rounds: 0 }; if (run.kind === 'decline') unit.decline++; if (run.kind === 'ranOut') unit.ranOut++; unit.rounds += run.reviewRounds; units.set(key, unit); }
  const reviews = group.flatMap((run) => run.findings); const blocking = group.flatMap((run) => run.blocking);
  const list = [...units.values()];
  console.log(name, { runs: group.length, units: list.length, projects: [...new Set(group.map((run) => run.project))].join(','),
    unitsWithDecline: list.filter((unit) => unit.decline).length, unitsRanOut: list.filter((unit) => unit.ranOut).length,
    reviewRoundsPerUnit: +(list.reduce((total, unit) => total + unit.rounds, 0) / list.length).toFixed(2),
    findingsPerReview: +(reviews.reduce((left, right) => left + right, 0) / reviews.length).toFixed(2),
    blockingPerReview: +(blocking.reduce((left, right) => left + right, 0) / blocking.length).toFixed(2),
    reviewsCleanShare: +(reviews.filter((count) => count === 0).length / reviews.length).toFixed(2) });
}
