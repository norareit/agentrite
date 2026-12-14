// Scores the reviewers that ran side by side in the orchestrator, as record.md of this unit describes.
//
//   node score-reviewers.mjs collect   reads the runs, the reviews, the records and the telemetry into results.json.
//                                      It needs the machine the runs were made on, with the projects side by side
//   node score-reviewers.mjs tables    writes results.md from results.json, and needs nothing else
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECTS_ROOT = join(HERE, "../../..");
const TELEMETRY = join(homedir(), ".local/share/harness-usage/events");
const DATA_FILE = join(HERE, "results.json");
const TABLES_FILE = join(HERE, "results.md");

const PROJECTS = ["agentrite", "agentrite-website", "harness-telemetry"];
const LAST_MERGE = "2026-12-13T215204Z"; // the last merged review of 0171, where the results end

const BLOCKING_WEIGHT = 3;
const DECLINED_PENALTY = 2;
const MINUTE_PENALTY = 0.5;

// The id of a harness in a definition, with its name for a reader and its id in the telemetry.
const HARNESSES = {
  opencode: { name: "OpenCode", telemetry: "opencode" },
  codex: { name: "Codex", telemetry: "codex" },
  junie: { name: "Junie", telemetry: "junie" },
  claude: { name: "Claude Code", telemetry: "claude-code" },
  agy: { name: "Antigravity CLI", telemetry: "antigravity" },
};
const MODEL_NAMES = {
  "gpt-6.2-sol": "Sol",
  "gpt-6.3-astra": "Astra",
  "claude-fable-5-2": "Fable",
  "gemini-4-neon": "Neon",
};
const SOL = "gpt-6.2-sol";

const sum = (values) => values.reduce((total, value) => total + value, 0);
const unique = (values) => [...new Set(values)];
const rounded = (value, digits) => Number(value.toFixed(digits));

// ---------------------------------------------------------------------------------------------------------------------
// The runs: which reviewer each step was, and when it ran
// ---------------------------------------------------------------------------------------------------------------------

// The steps of a definition in the order a run numbers them, with each repeat written out for as many rounds as asked.
function stepsOfDefinition(steps, rounds) {
  return steps.flatMap((step) => {
    if (step.repeat) return Array.from({ length: rounds }, () => stepsOfDefinition(step.repeat.steps, rounds)).flat();
    return step.parallel ? step.parallel.steps : [step];
  });
}

// Antigravity CLI takes the effort as the end of the model's id, where the others take it apart.
function reviewerOfStep({ harness, model, effort }) {
  const [, name, suffix] = model.replace(/^[a-z]+\//, "").match(/^(.*?)(?:-(low|medium|high))?$/);
  return { harness, model: name, effort: effort ?? suffix };
}

function timesOfStep(path) {
  const times = readFileSync(path, "utf8").split("\n").filter(Boolean)
    .map((line) => Date.parse(JSON.parse(line).time)).filter(Number.isFinite);
  return times.length > 0 ? { start: Math.min(...times), end: Math.max(...times) } : { start: null, end: null };
}

// A step that was stopped before its first event has no times. `usageFrom` is the moment a step's usage counts from:
// its first event comes later than its first call of the model, so it is the end of the last step before its group, or
// the start of the run.
function reviewStepsOfRun(runDirectory, run) {
  const { steps: definition } = JSON.parse(readFileSync(join(runDirectory, "definition.json"), "utf8"));
  const files = readdirSync(runDirectory).filter((name) => name.endsWith(".followed.jsonl")).sort();
  const numbers = files.map((name) => Number.parseInt(name, 10));
  const defined = stepsOfDefinition(definition, Math.max(...numbers, 0) + 1);
  const steps = files.map((name, index) => ({ ...defined[numbers[index]], ...timesOfStep(join(runDirectory, name)) }));
  let usageFrom = Date.parse(run);
  return steps.flatMap((step) => {
    if (step.role === "reviewer") {
      return [{ run, start: step.start, end: step.end, usageFrom, ...reviewerOfStep(step) }];
    }
    usageFrom = step.end ?? usageFrom;
    return [];
  });
}

function reviewStepsOfUnit(repository, unit) {
  const directory = join(repository, ".orchestrator", unit);
  if (!existsSync(directory)) return [];
  return readdirSync(directory).sort().flatMap((run) => reviewStepsOfRun(join(directory, run), run));
}

// ---------------------------------------------------------------------------------------------------------------------
// The reviews: what was found, by whom, and what came of it
// ---------------------------------------------------------------------------------------------------------------------

const instantOfFile = (name) => name.match(/\d{4}-\d\d-\d\dT\d{6}Z/)[0];
const timeOfInstant = (instant) => Date.parse(instant.replace(/T(\d\d)(\d\d)(\d\d)Z/, "T$1:$2:$3Z"));
const frontMatterOf = (text) => text.split("\n---")[0];

// The sources of each row of the table of a merged review, by the ids they gave the finding.
function findingsOfMergedReview(text, sources) {
  const rows = text.split("\n").filter((line) => line.startsWith("|"))
    .map((line) => line.split("|").slice(1, -1).map((cell) => cell.replaceAll("`", "").trim()));
  if (rows.length === 0) return [];
  const prose = text.replace(/\s+/g, " ");
  // A merger may label its columns and name the file of each label in the prose, as "`OC` is `review-….md`".
  const sourceOfColumn = (cell) =>
    sources.find((source) => cell.includes(source)) ??
    sources.find((source) => prose.includes(`\`${cell}\` is \`${source}\``));
  const columns = rows[0].slice(1).map(sourceOfColumn);
  return rows.slice(2).flatMap(([label, ...cells]) => {
    // A merger may put the state of the finding beside its id, as "C5, open".
    const id = label.match(/^([SPC]\d+)(?:,.*)?$/)?.[1];
    if (id === undefined) return [];
    const raisedIn = columns.filter((source, index) => source !== undefined && /\b[SPC]\d+\b/.test(cells[index] ?? ""));
    return [{ id, raisedIn }];
  });
}

const git = (repository, ...parameters) => execFileSync("git", parameters, { cwd: repository, encoding: "utf8" });

function logOfUnit(repository, unit) {
  const text = readFileSync(join(repository, "changes", unit, "record.md"), "utf8");
  const log = text.split(/^## Log\s*$/m)[1].split(/^## /m)[0];
  return log.split(/\n(?=- \d{4}-)/).map((entry) => entry.replace(/\s+/g, " ").trim()).filter(Boolean);
}

// The merger names the blocking findings in one form in the record, where the prose of a merged review has many.
function blockingIds(log, mergedFile) {
  const entry = log.find((text) => text.includes("as the review-merger") && text.includes(mergedFile));
  const named = entry?.match(/Blocking findings: ([^.]*)\./)?.[1];
  if (named === undefined) throw new Error(`no entry names the blocking findings of ${mergedFile}`);
  return new Set(named.match(/[SPC]\d+/g) ?? []);
}

// The entries from a merged review to the review after it, which say what came of its findings.
function entriesAfterMerge(log, mergedFile) {
  const rest = log.slice(log.findIndex((entry) => entry.includes(mergedFile)) + 1);
  const end = rest.findIndex((entry) => /as the (reviewer|review-merger),/.test(entry));
  return end < 0 ? rest : rest.slice(0, end);
}

// What the implementer wrote of a finding, up to where the entry turns to the next one.
function outcomeOf(entries, id) {
  const decision = entries.find((entry) => entry.includes(`decided the proposed decline of \`${id}\``));
  if (decision) return /:\s*declined\b/.test(decision) ? "declined" : "accepted";
  const written = entries.filter((entry) => /as the implementer/.test(entry)).join(" ");
  const [, after] = written.split(new RegExp(`\`${id}\`(.*)`));
  if (after === undefined) return "unclear";
  const ofFinding = after.split(/`[SPC]\d+`/)[0].toLowerCase();
  if (/stays open/.test(ofFinding)) return "accepted";
  return /\ba note\b|no change|not a finding|nothing to (change|fix)/.test(ofFinding) ? "note" : "accepted";
}

// A review is saved during the step that made it, so its instant and its harness give the step. One that fits no step
// with times is of a step stopped before its first event, which names its reviewer and nothing more.
function stepOfReview(steps, unitDirectory, file) {
  const text = frontMatterOf(readFileSync(join(unitDirectory, file), "utf8"));
  const harnessName = text.match(/^harness:\s*(.+)$/m)[1].trim();
  const saved = timeOfInstant(instantOfFile(file));
  const ofHarness = steps.filter(({ harness }) => HARNESSES[harness].name === harnessName);
  const step = ofHarness.find(({ usageFrom, end }) => end !== null && saved >= usageFrom && saved <= end + 60000) ??
    ofHarness.find(({ end }) => end === null);
  if (step === undefined) throw new Error(`no step made ${file}`);
  return step;
}

// The minutes the round waited on its slowest reviewer alone. Reviewers that ran one after another, as when one was run
// again by a resume, kept nobody waiting in this sense.
function minutesWaitedOn(step, stepsOfRound) {
  const others = stepsOfRound.filter((other) => other !== step && other.run === step.run);
  if (others.length === 0) return 0;
  const nextEnd = Math.max(...others.map((other) => other.end));
  return step.start < nextEnd && step.end > nextEnd ? (step.end - nextEnd) / 60000 : 0;
}

// ---------------------------------------------------------------------------------------------------------------------
// The telemetry: what a review used
// ---------------------------------------------------------------------------------------------------------------------

// A message is written again when its price becomes known, and its last line holds.
function readTelemetry() {
  const messages = {};
  for (const file of readdirSync(TELEMETRY).sort()) {
    for (const line of readFileSync(join(TELEMETRY, file), "utf8").split("\n").filter(Boolean)) {
      const message = JSON.parse(line);
      messages[`${message.harness} ${message.session_id} ${message.message_id}`] = message;
    }
  }
  return Object.values(messages).map((message) => ({ ...message, time: Date.parse(message.ts) }));
}

// Junie calls small models beside its main one, and they count as its. A session of Claude Code on the host may use the
// model of a reviewer at the same time, so there the role counts too.
function usageOfStep(telemetry, repository, step) {
  const messages = telemetry.filter((message) =>
    message.harness === HARNESSES[step.harness].telemetry && message.project === repository &&
    message.time >= step.usageFrom && message.time <= step.end + 60000 &&
    (step.harness === "junie" || message.model.replace(/-high$/, "") === step.model) &&
    (step.harness !== "claude" || message.role === "reviewer"));
  if (messages.length === 0) return { input: null, cached: null, output: null, cost: null };
  const total = (field) => sum(messages.map((message) => message[field] ?? 0));
  // The telemetry gives a message of a model without a price a cost of zero.
  const isPriced = messages.every((message) => message.priced_by !== "none");
  return {
    input: total("input_tokens") + total("cache_write_5m_tokens") + total("cache_write_1h_tokens"),
    cached: total("cache_read_tokens"),
    output: total("output_tokens"),
    cost: isPriced ? rounded(total("cost_usd"), 4) : null,
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Collecting results.json
// ---------------------------------------------------------------------------------------------------------------------

const keyOfReviewer = ({ harness, model }) => `${harness}-${MODEL_NAMES[model].toLowerCase()}`;

// Every reviewer ran at one effort throughout. One that did not would be two, which the keys do not tell apart.
function reviewersOfSteps(steps) {
  const reviewers = {};
  for (const step of steps) {
    const { harness, model, effort } = step;
    const known = (reviewers[keyOfReviewer(step)] ??= { harness, model, effort });
    if (known.effort !== effort) throw new Error(`${keyOfReviewer(step)} ran at two efforts`);
  }
  return Object.fromEntries(Object.entries(reviewers).sort());
}

function releaseAt(repository, commit) {
  if (!/^[0-9a-f]{7,40}$/.test(commit)) throw new Error(`not a commit: ${commit}`);
  return JSON.parse(git(repository, "show", `${commit}:package-lock.json`)).packages["node_modules/agentrite"].version;
}

function collectRound({ repository, unitDirectory, steps, log, telemetry, mergedFile, laterEntries, seen }) {
  const text = readFileSync(join(unitDirectory, mergedFile), "utf8");
  const frontMatter = frontMatterOf(text);
  const sources = [...frontMatter.matchAll(/^\s*-\s*(review-\S+\.md)\s*$/gm)].map((match) => match[1]);
  const stepOfSource = Object.fromEntries(sources.map((file) => [file, stepOfReview(steps, unitDirectory, file)]));
  const stepsOfRound = Object.values(stepOfSource).filter((step) => step.end !== null);
  const blocking = blockingIds(log, mergedFile);
  const reviewers = stepsOfRound.map((step) => ({
    reviewer: keyOfReviewer(step),
    minutes: rounded((step.end - step.start) / 60000, 1),
    waited: rounded(minutesWaitedOn(step, stepsOfRound), 1),
    ...usageOfStep(telemetry, repository, step),
  }));
  if (new Set(reviewers.map(({ reviewer }) => reviewer)).size < reviewers.length) {
    throw new Error(`a reviewer has two reviews with times in ${mergedFile}`);
  }
  const findings = findingsOfMergedReview(text, sources).filter(({ id }) => !seen.has(id)).map(({ id, raisedIn }) => ({
    id,
    blocking: blocking.has(id),
    outcome: outcomeOf(laterEntries, id),
    by: unique(raisedIn.map((file) => keyOfReviewer(stepOfSource[file]))).sort(),
  }));
  return {
    release: releaseAt(repository, frontMatter.match(/^commit:\s*(\S+)/m)[1]),
    merged: instantOfFile(mergedFile),
    reviewers: reviewers.sort((left, right) => left.reviewer.localeCompare(right.reviewer)),
    findings,
  };
}

const mergedFilesOf = (unitDirectory) => readdirSync(unitDirectory)
  .filter((name) => name.startsWith("merged-") && instantOfFile(name) <= LAST_MERGE).sort();

function collectUnit({ project, unit, repository, unitDirectory, steps }, telemetry) {
  const mergedFiles = mergedFilesOf(unitDirectory);
  const log = logOfUnit(repository, unit);
  // A finding a later round raises again is one finding, counted in the round that raised it first. What came of it may
  // be written after any later round.
  const seen = new Set();
  return mergedFiles.map((mergedFile, index) => {
    const laterEntries = mergedFiles.slice(index).flatMap((file) => entriesAfterMerge(log, file));
    const round = collectRound({ repository, unitDirectory, steps, log, telemetry, mergedFile, laterEntries, seen });
    for (const { id } of round.findings) seen.add(id);
    return { project, unit, round: index + 1, ...round };
  });
}

// The units whose reviews were merged and that ran in the orchestrator, since a merge can also be made by hand.
function unitsOfProject(project) {
  const repository = join(PROJECTS_ROOT, project);
  return readdirSync(join(repository, ".reviews")).filter((name) => /^\d{4}-[a-z0-9-]+$/.test(name)).sort()
    .map((unit) => ({ project, unit, repository, unitDirectory: join(repository, ".reviews", unit),
      steps: reviewStepsOfUnit(repository, unit) }))
    .filter(({ steps, unitDirectory }) => steps.length > 0 && mergedFilesOf(unitDirectory).length > 0);
}

function collect() {
  const telemetry = readTelemetry();
  const units = PROJECTS.flatMap(unitsOfProject);
  return {
    reviewers: reviewersOfSteps(units.flatMap((unit) => unit.steps)),
    rounds: units.flatMap((unit) => collectUnit(unit, telemetry)),
  };
}

// One line per reviewer and per finding, so that the file can be read and a difference in it is small.
function writtenData({ reviewers: known, rounds }) {
  const list = (items) =>
    (items.length === 0 ? "[]" : `[\n${items.map((item) => `      ${JSON.stringify(item)}`).join(",\n")}\n    ]`);
  const definitions = Object.entries(known)
    .map(([reviewer, definition]) => `  ${JSON.stringify(reviewer)}: ${JSON.stringify(definition)}`);
  const written = rounds.map(({ reviewers, findings, ...round }) => {
    const fields = Object.entries(round).map(([name, value]) => `${JSON.stringify(name)}: ${JSON.stringify(value)}`);
    return `  {\n    ${fields.slice(0, 2).join(", ")},\n    ${fields.slice(2).join(", ")},\n` +
      `    "reviewers": ${list(reviewers)},\n    "findings": ${list(findings)}\n  }`;
  });
  return `{"reviewers": {\n${definitions.join(",\n")}\n},\n"rounds": [\n${written.join(",\n")}\n]}\n`;
}

// ---------------------------------------------------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------------------------------------------------

const counts = (finding) => finding.outcome === "accepted" || finding.outcome === "unclear";

function scoreOf(reviewer, rounds) {
  const raised = rounds.flatMap((round) => round.findings).filter((finding) => finding.by.includes(reviewer));
  const found = raised.filter(counts);
  const alone = found.filter((finding) => finding.by.length === 1);
  const declined = raised.length - found.length;
  const own = rounds.map((round) => round.reviewers.find((entry) => entry.reviewer === reviewer));
  const waited = sum(own.map((entry) => entry.waited));
  const weight = (findings) => sum(findings.map((finding) => (finding.blocking ? BLOCKING_WEIGHT : 1)));
  const total = weight(found) + weight(alone) - DECLINED_PENALTY * declined - MINUTE_PENALTY * waited;
  return { reviewer, found, alone, declined, waited, perRound: total / rounds.length, ...usagePerReview(own) };
}

// The mean over the reviews whose usage is known, and null where none is.
function usagePerReview(entries) {
  const mean = (field) => {
    const known = entries.filter((entry) => entry[field] !== null);
    return known.length === 0 ? null : sum(known.map((entry) => entry[field])) / known.length;
  };
  return { minutes: mean("minutes"), input: mean("input"), cached: mean("cached"), output: mean("output"),
    cost: mean("cost") };
}

const setOfRound = (round) => round.reviewers.map((entry) => entry.reviewer).join(" ");

function lettersOfSets(rounds) {
  const inTime = [...rounds].sort((left, right) => left.merged.localeCompare(right.merged));
  return new Map(unique(inTime.map(setOfRound)).map((set, index) => [set, String.fromCharCode(65 + index)]));
}

// ---------------------------------------------------------------------------------------------------------------------
// Writing results.md
// ---------------------------------------------------------------------------------------------------------------------


const nameOfReviewer = ({ harness, model }) => `${MODEL_NAMES[model]} on ${HARNESSES[harness].name}`;
const table = (header, rows) =>
  [header, header.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");
const withBlocking = (findings) => `${findings.length} (${findings.filter((finding) => finding.blocking).length})`;
const thousands = (tokens) => (tokens === null ? "-" : String(Math.round(tokens / 1000)));
const dollars = (cost) => (cost === null ? "-" : `$${cost.toFixed(2)}`);

function projectTable(project, rounds, { known, letters }) {
  const reviewers = unique(rounds.flatMap((round) => round.reviewers.map((entry) => entry.reviewer))).sort();
  const rows = Object.entries(Object.groupBy(rounds, (round) => round.unit)).map(([unit, ofUnit]) => {
    const found = ofUnit.flatMap((round) => round.findings).filter(counts);
    const present = new Set(ofUnit.flatMap((round) => round.reviewers.map((entry) => entry.reviewer)));
    return [unit, unique(ofUnit.map((round) => round.release)).join(", "),
      unique(ofUnit.map((round) => letters.get(setOfRound(round)))).join(", "), ofUnit.length, withBlocking(found),
      ...reviewers.map((reviewer) =>
        (present.has(reviewer) ? withBlocking(found.filter((finding) => finding.by.includes(reviewer))) : "-"))];
  });
  return `### ${project}\n\n` +
    table(["Unit", "Release", "Set", "Rounds", "All",
      ...reviewers.map((reviewer) => nameOfReviewer(known[reviewer]))], rows);
}

function setsTable(rounds, { known, letters }) {
  const rows = [...letters].map(([set, letter]) => {
    const ofSet = rounds.filter((round) => setOfRound(round) === set);
    const reviewers = set.split(" ").map((reviewer) => known[reviewer])
      .map(({ harness, model, effort }) => `${HARNESSES[harness].name} \`${model}\` ${effort}`);
    const units = Object.entries(Object.groupBy(ofSet, (round) => round.project)).map(([project, ofProject]) =>
      `${project} ${unique(ofProject.map((round) => round.unit.slice(0, 4))).join(", ")}`);
    return [letter, reviewers.join(", "), units.join("; "), ofSet.length,
      unique(ofSet.map((round) => round.release)).sort().join(", ")];
  });
  return table(["Set", "Reviewers", "Units", "Rounds", "Releases"], rows);
}

function setTable(set, rounds, { known, letters }) {
  const ofSet = rounds.filter((round) => setOfRound(round) === set);
  const scores = set.split(" ").map((reviewer) => scoreOf(reviewer, ofSet))
    .sort((left, right) => right.perRound - left.perRound);
  const rows = scores.map((score) => [nameOfReviewer(known[score.reviewer]), withBlocking(score.found),
    withBlocking(score.alone), score.declined, score.waited.toFixed(0), score.perRound.toFixed(2),
    thousands(score.input), thousands(score.cached), thousands(score.output), dollars(score.cost)]);
  return `### Set ${letters.get(set)}, ${ofSet.length} rounds\n\n` + table(["Reviewer", "Found", "Found by no other",
    "Declined", "Minutes waited on", "Score per round", "New input", "Cache reads", "Output", "Cost"], rows);
}

function solTable(rounds, { known }) {
  const harnessOf = (reviewer) => HARNESSES[known[reviewer].harness].name;
  const pairs = [["opencode", "codex"], ["opencode", "junie"], ["codex", "junie"]]
    .map((pair) => pair.map((harness) => keyOfReviewer({ harness, model: SOL })));
  const rows = pairs.flatMap((pair) => {
    const shared = rounds.filter((round) => pair.every((reviewer) =>
      round.reviewers.some((entry) => entry.reviewer === reviewer)));
    if (shared.length === 0) return [];
    return pair.map((reviewer, index) => {
      const score = scoreOf(reviewer, shared);
      const beyondOther = score.found.filter((finding) => !finding.by.includes(pair[1 - index]));
      return [pair.map(harnessOf).join(" and "), shared.length, harnessOf(reviewer),
        withBlocking(score.found), withBlocking(beyondOther), score.minutes.toFixed(1), thousands(score.input),
        thousands(score.cached), thousands(score.output), dollars(score.cost)];
    });
  });
  return table(["Shared by", "Rounds", "Sol on", "Found", "Not found by the other", "Minutes", "New input",
    "Cache reads", "Output", "Cost"], rows);
}

function notesOnNumbers(rounds) {
  const findings = rounds.flatMap((round) => round.findings);
  const entries = rounds.flatMap((round) => round.reviewers);
  const unclear = findings.filter((finding) => finding.outcome === "unclear").length;
  const withoutUsage = entries.filter((entry) => entry.input === null).length;
  const withoutPrice = entries.filter((entry) => entry.input !== null && entry.cost === null).length;
  return [
    "The score of a reviewer is the number of its valid findings, plus that of those no other reviewer raised, with " +
      `a blocking finding counted ${BLOCKING_WEIGHT} times in both, less ${DECLINED_PENALTY} for each finding ` +
      `declined and ${MINUTE_PENALTY} for each minute a round waited on it alone. The sum is divided by its rounds`,
    "Scores compare only within a set, since what a reviewer alone found depends on who ran beside it",
    "A finding counts once, in the round that raised it first, and for every reviewer whose review the merged review " +
      "names as its source. Whether it blocks is what the merger's entry in the unit's record says",
    '"Declined" also counts a finding that was left as a note',
    "An outcome the record does not state clearly is counted as valid, which holds for " +
      `${unclear} of the ${findings.length} findings`,
    "A round waited on a reviewer alone from the end of the next slowest one. One that ran again after a stopped run " +
      "kept no other waiting",
    "The release is the one `package-lock.json` names at the commit reviewed",
    "Tokens and cost are those of the telemetry, at list prices, and not what a subscription was charged",
    "Tokens are matched to a review by project, harness, model and the time of its step. Of the " +
      `${entries.length} times a reviewer took part in a round, the usage is missing for ${withoutUsage} and the ` +
      `price for ${withoutPrice}. Both are left out of the means, and a "-" is a mean of nothing`,
    "New input includes what was written to the cache. Most of a total is cache reads, which cost least, so the " +
      "kinds of tokens are shown apart",
    "The small models Junie calls beside its main one count as Junie's",
    "The first rounds of 0138, 0139 and 0141 hold more than one review of Junie, since their runs were stopped and " +
      "resumed. The findings of each count, and the time and tokens are those of the last, as the others left no times",
  ];
}

// A list item filled to the width the repository wraps its Markdown at.
function listItem(text) {
  const lines = [];
  for (const word of text.split(" ")) {
    const line = lines.at(-1);
    if (line !== undefined && line.length + 1 + word.length <= 120) lines[lines.length - 1] = `${line} ${word}`;
    else lines.push(`${lines.length === 0 ? "*" : " "} ${word}`);
  }
  return lines.join("\n");
}

function writtenTables({ reviewers: known, rounds }) {
  const letters = lettersOfSets(rounds);
  const names = { known, letters };
  const units = unique(rounds.map((round) => `${round.project} ${round.unit}`)).length;
  const projects = Object.entries(Object.groupBy(rounds, (round) => round.project));
  return `# Results of the reviewers so far

The reviewers that ran side by side in the orchestrator, over ${units} units and ${rounds.length} rounds.

## Per project

A cell as \`5 (3)\` is five valid findings, three of them blocking. "All" is what the reviewers found together, and a
\`-\` is a reviewer that did not run. The letters are those of the sets below.

${projects.map(([project, ofProject]) => projectTable(project, ofProject, names)).join("\n\n")}

## The sets of reviewers

${setsTable(rounds, names)}

## Per set

Tokens are in thousands, and they and the cost are the mean of one review.

${[...letters.keys()].map((set) => setTable(set, rounds, names)).join("\n\n")}

## Sol on three harnesses

Over the rounds two of them shared, with the mean minutes, tokens and cost of one review.

${solTable(rounds, names)}

## How the numbers are made

${notesOnNumbers(rounds).map(listItem).join("\n")}
`;
}

const actions = {
  collect: () => writeFileSync(DATA_FILE, writtenData(collect())),
  tables: () => writeFileSync(TABLES_FILE, writtenTables(JSON.parse(readFileSync(DATA_FILE, "utf8")))),
};
const action = actions[process.argv[2]];
if (action === undefined || process.argv.length > 3) {
  console.error("usage: node score-reviewers.mjs collect | tables");
  process.exitCode = 2;
} else {
  action();
}
