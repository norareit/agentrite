/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The text of `value` as JSON laid out as `original` is: with the indentation of its first indented line that opens
 * a key, two spaces when it has none, and ending in a line break when it does.
 *
 * @param {string} original
 * @param {unknown} value
 * @returns {string}
 */
export function formattedLike(original, value) {
  const indent = original.match(/^[ \t]+(?=")/m)?.[0] ?? '  ';
  return JSON.stringify(value, null, indent) + (original.endsWith('\n') ? '\n' : '');
}

/**
 * The path of `key` below the place at `parent`, as a fault names where in a JSON value it is: `steps`, `steps[1]`,
 * `steps[1].repeat`. The root is the parent `''`.
 *
 * @param {string} parent
 * @param {string | number} key
 * @returns {string}
 */
export function jsonPath(parent, key) {
  if (typeof key === 'number') return `${parent}[${key}]`;
  return parent === '' ? key : `${parent}.${key}`;
}

/**
 * `value` as the words of a fault give it. This does not throw, since serializing a value can fail where parsing it did
 * not, as for a deeply nested one on Node 22.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function shownValue(value) {
  try {
    return JSON.stringify(value);
  } catch {
    return 'a value that cannot be shown';
  }
}

/**
 * The words of a fault at `path` of a JSON value: what the place holds, or that it is missing, and what it must hold.
 *
 * @param {string} path
 * @param {unknown} value
 * @param {string} must
 * @returns {string}
 */
export function jsonFault(path, value, must) {
  const found = value === undefined ? 'missing' : shownValue(value);
  return `${path} is ${found}. It must hold ${must}`;
}

/**
 * The words of a fault for the first key of `object`, in the order of the object, that its place does not take, or
 * `undefined` when it takes them all. The place is named, with the sentence that says which keys it holds.
 *
 * @param {Record<string, unknown>} object
 * @param {string} path
 * @param {{ name: string, keys: string[], holds: string }} place
 * @returns {string | undefined}
 */
export function jsonKeyFault(object, path, place) {
  const extra = Object.keys(object).find((key) => !place.keys.includes(key));
  return extra === undefined ? undefined : `${jsonPath(path, extra)} is no key of ${place.name}. ${place.holds}`;
}

/**
 * The value of `text` read as JSON with comments and trailing commas, as OpenCode reads its configuration: `//` and
 * `/* *\/` comments are taken out, a line comment ending at a line feed or a carriage return, and a comma that follows
 * a value and that only white space and comments separate from a closing `}` or `]`, with the text of strings left as
 * it is. Throws the error of `JSON.parse` for what is still not JSON, a comma with no value before it among it.
 *
 * @param {string} text
 * @returns {unknown}
 */
export function parseJsonc(text) {
  let kept = '';
  // The index in `kept` of a comma after a value that only white space has followed since, or -1.
  let comma = -1;
  // The last character of `kept` that is no white space, by which a comma after no value is told.
  let last = '';
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (character === '"') {
      const end = stringEnd(text, index);
      kept += text.slice(index, end);
      comma = -1;
      last = '"';
      index = end;
    } else if (text.startsWith('//', index)) {
      const end = text.slice(index).search(/[\n\r]/);
      index = end === -1 ? text.length : index + end;
    } else if (text.startsWith('/*', index)) {
      const end = text.indexOf('*/', index + 2);
      // An unclosed comment is left in, for JSON.parse to refuse.
      if (end === -1) {
        kept += text.slice(index);
        index = text.length;
      } else {
        kept += ' ';
        index = end + 2;
      }
    } else {
      if ((character === '}' || character === ']') && comma !== -1) {
        kept = `${kept.slice(0, comma)} ${kept.slice(comma + 1)}`;
      }
      const space = /\s/.test(character);
      // A comma after `[`, `{` or another comma follows no value, and is left in for JSON.parse to refuse.
      if (character === ',') comma = '[{,'.includes(last) ? -1 : kept.length;
      else if (!space) comma = -1;
      if (!space) last = character;
      kept += character;
      index += 1;
    }
  }
  return JSON.parse(kept);
}

/**
 * The index just past the end of the string that opens at `start` of `text`, or the length of `text` for a string
 * that is never closed.
 *
 * @param {string} text
 * @param {number} start
 * @returns {number}
 */
function stringEnd(text, start) {
  let index = start + 1;
  while (index < text.length) {
    if (text[index] === '\\') index += 2;
    else if (text[index] === '"') return index + 1;
    else index += 1;
  }
  return text.length;
}
