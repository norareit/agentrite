import { parseArgs } from 'node:util';
import { HARNESS_NAMES, HARNESSES, harnessNamed } from './agentrite-harness.mjs';
import { wrapWords } from './agentrite-roles.mjs';

// The longest line the commands print, which is the width the kit wraps its own text at.
const LINE_WIDTH = 120;

/**
 * What `agentrite roles` prints: each role's name on a line of its own, its description under it, indented and
 * wrapped, and an empty line between two roles.
 *
 * @param {{ name: string, description: string }[]} roles
 * @returns {string}
 */
export function rolesListing(roles) {
  const blocks = roles.map((role) => [role.name, ...wrapWords(role.description, LINE_WIDTH, '  ')].join('\n'));
  return `${blocks.join('\n\n')}\n`;
}

/**
 * What `agentrite roles --json` prints, for a script: an object, so that it can get a key beside `roles` later,
 * with each description on one line and the path of each role's file as the project gives it.
 *
 * @param {{ name: string, description: string, path: string }[]} roles
 * @returns {string}
 */
export function rolesJson(roles) {
  const document = { roles: roles.map(({ name, description, path }) => ({ name, description, path })) };
  return `${JSON.stringify(document, null, 2)}\n`;
}

/** How `run` is run, the second line starting under the first argument. */
export const RUN_FORM =
  'usage: agentrite run <role> <harness> <unit> [--prompt <text>] [--model <id>] [--effort <level>]\n' +
  '                     [--headless] [--skip-permissions] [-- <harness arguments...>]';

/**
 * @returns {string}
 */
export function runUsage() {
  return [
    RUN_FORM,
    '',
    '  <role>              a role that agentrite.json names, as agentrite roles lists them',
    `  <harness>           ${HARNESS_NAMES.join(' | ')}`,
    '  <unit>              a directory of changes/, by its name or by the four digits its name opens with',
    '  --prompt <text>     added to the prompt, after the unit, as it is written',
    "  --model <id>        the harness's own id of a model, such as claude-sonnet-5-5, openai/gpt-6.2-sol,",
    '                      gpt-6.2-sol, gemini-4-neon or gemini-4-hydrogen. Without it the harness decides: the',
    "                      role's wrapper may pin one",
    "  --effort <level>    the level of reasoning, as the harness's own word, such as high, given only with --model:",
    '                      --effort=<level> for claude, junie and agy, --reasoning-effort=<level> for copilot, the',
    '                      model joined to the level as <model>#<level> for opencode, which refuses a model that',
    '                      names a variant, and -c model_reasoning_effort=<level> for codex',
    '  --headless          run without a session: the harness works on the prompt and ends',
    '  --skip-permissions  the harness asks no permission: --dangerously-skip-permissions for claude, which',
    '                      bypasses every check, --auto for opencode, which approves what is not denied,',
    '                      --dangerously-bypass-approvals-and-sandbox for codex, which skips every approval',
    "                      and Codex's own sandbox, --brave for junie in a session and",
    '                      --dangerously-skip-permissions for agy, which approves every tool, and --allow-all for',
    '                      copilot, which allows every tool, path and URL. A headless run of junie asks no question,',
    '                      so it is given none. Meant for the sandbox',
    '  -- <harness arguments...>',
    '                      given to the harness as written, before the prompt. The command reads none of',
    '                      them',
  ].join('\n');
}

const RUN_OPTIONS = /** @type {const} */ ({
  prompt: { type: 'string' },
  model: { type: 'string' },
  effort: { type: 'string' },
  headless: { type: 'boolean' },
  'skip-permissions': { type: 'boolean' },
});

/** What each option that takes a value takes, as the line that says none was given names it. */
const OPTION_VALUES = { prompt: 'a text', model: 'an id', effort: 'a level' };

/**
 * What is wrong with an option as it was given to a command that takes `options`, or `undefined` when the command
 * takes it. `values` says what each option that takes a value takes, as the line that says none was given names it.
 *
 * @param {Record<string, { type: 'string' | 'boolean' }>} options
 * @param {Record<string, string>} values
 * @param {{ name: string, rawName: string, value: string | undefined, inlineValue: boolean | undefined }} option
 * @returns {string | undefined}
 */
export function optionError(options, values, { name, rawName, value, inlineValue }) {
  if (!Object.hasOwn(options, name)) return `unknown option: ${rawName}`;
  if (options[name].type === 'boolean') return value === undefined ? undefined : `${rawName} takes no value`;
  // What stands apart after the option and opens with a dash is taken for the next option, and the value for left
  // out. A value that does open with a dash is written onto the option, as `--prompt=<text>`.
  const missing = value === undefined || value === '' || (inlineValue === false && value.startsWith('-'));
  return missing ? `${rawName} takes ${values[name]}, and none was given` : undefined;
}

/**
 * What is wrong with the first token of the arguments of a command that takes a number of words, the unit first, or
 * `undefined`: an option the command does not take, one without its value or given twice, a `--`, or a word after the
 * last the command takes.
 *
 * @param {Record<string, { type: 'string' | 'boolean' }>} options
 * @param {Record<string, string>} values what each option that takes a value takes, as for `optionError`
 * @param {ReturnType<typeof parseArgs>['tokens']} tokens
 * @param {number} [taken] how many words the command takes
 * @returns {string | undefined}
 */
export function tokensError(options, values, tokens, taken = 1) {
  const seen = new Set();
  let words = 0;
  for (const token of tokens ?? []) {
    if (token.kind === 'option') {
      const error = optionError(options, values, token);
      if (error !== undefined) return error;
      if (seen.has(token.name)) return `${token.rawName} was given twice`;
      seen.add(token.name);
    } else if (token.kind === 'option-terminator') {
      return 'unexpected argument: --';
    } else {
      words += 1;
      if (words > taken) return `unexpected argument: ${token.value}`;
    }
  }
  return undefined;
}

/**
 * What is wrong with the role, the harness and the unit as they were given, or with a word after them, or
 * `undefined` when nothing is.
 *
 * @param {string[]} positionals
 * @returns {string | undefined}
 */
function positionError([role, harness, unit, beyond]) {
  if (role === undefined) return 'no role given';
  if (harness === undefined) return 'no harness given';
  if (!HARNESS_NAMES.includes(harness)) return `unknown harness: ${harness}`;
  if (unit === undefined) return 'no unit given';
  if (beyond !== undefined) return `unexpected argument: ${beyond}`;
  return undefined;
}

/**
 * The arguments of `run`. The first `--` ends the command's own: what follows it is the harness's, and is returned
 * as written, unread. What it throws holds the usage of `run`: alone when there is no argument at all, and
 * otherwise after a line that names the first argument `run` does not take.
 *
 * @param {string[]} args
 * @returns {{
 *   role: string,
 *   harness: string,
 *   unit: string,
 *   text: string | undefined,
 *   model: string | undefined,
 *   effort: string | undefined,
 *   headless: boolean,
 *   skipPermissions: boolean,
 *   harnessArguments: string[],
 * }}
 */
export function parseRunArgs(args) {
  if (args.length === 0) throw new Error(runUsage());

  // Taken off before the rest is read, so that no word of the harness's is taken for an option or a position of
  // the command.
  const end = args.indexOf('--');
  const own = end === -1 ? args : args.slice(0, end);
  const harnessArguments = end === -1 ? [] : args.slice(end + 1);

  // Not strict, so that an option `run` does not take is named in the kit's words and not in node's.
  const { values, positionals, tokens } = parseArgs({
    args: own,
    options: RUN_OPTIONS,
    allowPositionals: true,
    strict: false,
    tokens: true,
  });
  const error =
    tokens
      .flatMap((token) => (token.kind === 'option' ? [optionError(RUN_OPTIONS, OPTION_VALUES, token)] : []))
      .find(Boolean) ??
    positionError(positionals);
  const effortError =
    values.effort !== undefined && values.model === undefined
      ? '--effort is given only with --model, the model the level is for'
      : undefined;
  const effortRefusal =
    values.effort !== undefined &&
    values.model !== undefined &&
    positionals[1] !== undefined &&
    HARNESS_NAMES.includes(positionals[1])
      ? harnessNamed(positionals[1]).start.effortRefusal(values.model)
      : undefined;
  const refusal = error ?? effortError ?? effortRefusal;
  if (refusal !== undefined) throw new Error(`${refusal}\n${runUsage()}`);

  const [role, harness, unit] = positionals;
  return {
    role,
    harness,
    unit,
    text: values.prompt,
    model: values.model,
    effort: values.effort,
    headless: values.headless === true,
    skipPermissions: values['skip-permissions'] === true,
    harnessArguments,
  };
}

/**
 * The directory of `changes/` that `given` names: by its name, with or without `changes/` before it and a slash
 * after it, or by the four digits its name opens with.
 *
 * @param {string} given the unit as it was given to the command
 * @param {string[]} directories the names of the directories in `changes/`
 * @returns {string}
 */
export function resolveUnit(given, directories) {
  const name = given.replace(/^changes\//, '').replace(/\/$/, '');
  if (directories.includes(name)) return name;

  const opened = /^\d{4}$/.test(name) ? directories.filter((directory) => directory.startsWith(`${name}-`)) : [];
  if (opened.length === 1) return opened[0];
  if (opened.length === 0) throw new Error(`changes/ holds no directory for the unit ${given}`);
  throw new Error(
    `the digits ${name} open more than one directory of changes/, so give the unit by its name:\n` +
      opened.map((directory) => `- changes/${directory}`).join('\n'),
  );
}

/**
 * The one prompt a harness gets: the unit's directory and, when text is given, the text after an empty line.
 *
 * @param {string} directory the name of the unit's directory in `changes/`
 * @param {string | undefined} text
 * @returns {string}
 */
export function unitPrompt(directory, text) {
  const unit = `The unit is changes/${directory}/.`;
  return text === undefined ? unit : `${unit}\n\n${text}`;
}

/**
 * The command that starts `harness` as `role`, whose file is `roleFile`, on `prompt`, and its arguments. The harness
 * says how it starts in a role: by options, which stand first, or by words the prompt opens with, before an empty
 * line. The caller's own arguments for the harness stand after the command's and before the prompt.
 *
 * A harness that gives an interactive start its role and model in its configuration is not given them as options: the
 * entries of that configuration are returned as `environment`, to be set over the environment the harness inherits.
 *
 * A harness whose interactive start is given no prompt has it returned as `typed`, as it would have been given, for
 * the developer to give as the first message. It is `undefined` for every other start.
 *
 * @param {{
 *   harness: string,
 *   role: string,
 *   roleFile: string,
 *   model: string | undefined,
 *   effort: string | undefined,
 *   headless: boolean,
 *   skipPermissions: boolean,
 *   prompt: string,
 *   harnessArguments: string[],
 *   environment: Record<string, string | undefined>,
 * }} run
 * @returns {{ command: string, args: string[], environment: Record<string, string>, typed: string | undefined }}
 */
export function harnessCommand(run) {
  const { harness, role, roleFile, model, effort, headless, skipPermissions, prompt, harnessArguments, environment } =
    run;
  const { start } = harnessNamed(harness);
  const started = start.role(role, roleFile);
  const given = effort === undefined || model === undefined ? { model, options: [] } : start.effort(model, effort);
  const configuration = headless
    ? undefined
    : start.interactiveConfiguration({ role, model: given.model }, environment);
  const options = [
    ...(configuration === undefined ? started.options : []),
    // Joined to its option, so that a model that opens with a dash is not taken for an option of the harness.
    ...(configuration === undefined && given.model !== undefined ? [`--model=${given.model}`] : []),
    ...given.options,
    ...(skipPermissions ? start.skipPermissions[headless ? 'headless' : 'interactive'] : []),
    ...harnessArguments,
  ];
  const opened = started.opening === undefined ? prompt : `${started.opening}\n\n${prompt}`;
  return {
    command: start.command,
    args: (headless ? start.headless : start.interactive)(options, opened),
    environment: configuration ?? {},
    typed: !headless && start.typedPrompt ? opened : undefined,
  };
}

/**
 * The environment a harness is started with: a copy without the session variables of every other harness, so that what
 * it runs is not taken for part of a session this command was started from, and without the variables that are every
 * other harness's own, as a token of its login.
 *
 * @param {string} harness
 * @param {Record<string, string | undefined>} environment
 * @returns {Record<string, string | undefined>}
 */
export function environmentOfStart(harness, environment) {
  const others = HARNESSES.filter(({ name }) => name !== harness).flatMap(({ session, start }) => [
    ...session.variables,
    ...start.ownVariables,
  ]);
  return Object.fromEntries(Object.entries(environment).filter(([name]) => !others.includes(name)));
}

/**
 * What the command `run` prints before it starts a harness that is not given the prompt at its start: that it is not,
 * the prompt, to be given as the first message, and that Enter starts the harness, named by `title`.
 *
 * @param {string} title
 * @param {string} prompt
 * @returns {string}
 */
export function typedPromptNotice(title, prompt) {
  return (
    `${title} is not given the prompt at its start. Give it this as the first message:\n\n${prompt}\n\n` +
    `Press Enter to start ${title}.\n`
  );
}
