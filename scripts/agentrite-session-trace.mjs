import { join } from 'node:path';
import { HARNESSES } from './agentrite-harness.mjs';

/**
 * The directory of the session trace, relative to a home. It does not follow XDG_STATE_HOME, so that a reader given a
 * home finds the trace without knowing that home's environment.
 */
export const SESSION_TRACE_DIRECTORY = '.local/state/agentrite/.session-trace';

/**
 * @param {string} home
 * @returns {string}
 */
export function sessionTraceFile(home) {
  return join(home, SESSION_TRACE_DIRECTORY, 'trace.jsonl');
}

/**
 * The session the environment is inside, when it is that of exactly one harness. With two, as when a session of one
 * harness starts another, which session ran the process cannot be told.
 *
 * @param {Record<string, string | undefined>} environment
 * @returns {{ harness: string, session: string } | undefined}
 */
export function sessionOf(environment) {
  const found = HARNESSES.flatMap(({ name, session }) => {
    const id = session.read(environment);
    return id === undefined ? [] : [{ harness: name, session: id }];
  });
  return found.length === 1 ? found[0] : undefined;
}

/**
 * The line of the trace. The order of its fields and `version` are contract C32 of CONTRACTS.md.
 *
 * @param {{
 *   time: string,
 *   project: string,
 *   unit: string,
 *   variant: string | null,
 *   role: string | undefined,
 *   author: string,
 *   harness: string,
 *   session: string,
 * }} fields
 * @returns {string}
 */
export function sessionTraceLine({ time, project, unit, variant, role, author, harness, session }) {
  const line = { version: 1, time, project, unit, variant, role: role ?? null, author, harness, session };
  return `${JSON.stringify(line)}\n`;
}
