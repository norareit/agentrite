/**
 * The breaking of long lines of Markdown prose. `wrapMarkdown` is a pure function of a text and a width: it reads no
 * file and runs no program. It breaks a line of prose that is longer than the width and never joins lines. A part cut
 * from a line takes that line's leading characters, with list markers blanked, so it lies in the same containers as
 * the line without any container being read. A line it does not recognise as prose is left as it is.
 */

const MARKER = /^([-+*]|\d{1,9}[.)])( +)(?=\S)/;
const QUOTE_MARKER = /^ {0,3}>(?: )?/;
const FENCE = /^(`{3,}|~{3,})(.*)$/;
const ATX_HEADING = /^#{1,6}(?:[ \t]|$)/;
const SETEXT_UNDERLINE = /^(?:=+|-+)[ \t]*$/;
const THEMATIC_BREAK = /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const REFERENCE_DEFINITION = /^\[[^\]\n]+\]:/;
const FOOTNOTE_DEFINITION = /^\[\^[^\]\n]+\]:/;
const TABLE_DELIMITER = /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const HTML_START = /^<(?:[A-Za-z/!?])/;
const AUTOLINK = /^<(?:[A-Za-z][A-Za-z0-9+.-]{1,31}:[^<>\s]*|[^\s<>@]+@[^\s<>]+)>/;
const RAW_TEXT_TAG = /^<(pre|script|style|textarea)(?=[\s>]|$)/i;
const INLINE_TAG = /^<\/?[A-Za-z][^<>]*>$/;

/** What Markdown would read as the start of a block if a line began with it. */
const BLOCK_START = [
  /^(?:[-+*]|\d{1,9}[.)])(?: |$)/,
  /^#{1,6}(?: |$)/,
  /^>/,
  /^(?:`{3,}|~{3,})/,
  /^\|/,
  /^[-=_*]+(?: |$)/,
  /^</,
];

/**
 * The text with each line of prose that is longer than `width` broken at spaces, and every other line as it is.
 *
 * @param {string} text
 * @param {number} width
 * @returns {string}
 */
export function wrapMarkdown(text, width) {
  const lines = splitLines(text);
  const leftAlone = leftAloneLines(lines.map((line) => line.text));
  return lines
    .map((line, index) => (leftAlone[index] ? line.text + line.ending : brokenLine(line, width)))
    .join('');
}

/**
 * The lines of the text, each with its ending, which is `\r\n`, `\n`, or empty for a last line without one.
 *
 * @param {string} text
 * @returns {{ text: string, ending: string }[]}
 */
function splitLines(text) {
  return (text.match(/[^\n]*\n|[^\n]+$/g) ?? []).map((raw) => {
    const ending = /\r?\n$/.exec(raw)?.[0] ?? '';
    return { text: raw.slice(0, raw.length - ending.length), ending };
  });
}

/**
 * The line broken into parts, each ending as the line does. A line without an ending gives its earlier parts `\n`.
 *
 * @param {{ text: string, ending: string }} line
 * @param {number} width
 * @returns {string}
 */
function brokenLine(line, width) {
  const parts = breakParts(line.text, width);
  const separator = line.ending === '' ? '\n' : line.ending;
  return parts.join(separator) + line.ending;
}

/**
 * The parts a line is cut into. Trailing spaces, which may be a hard break, stay on the last part and are no part of
 * the length of the line.
 *
 * @param {string} line
 * @param {number} width
 * @returns {string[]}
 */
function breakParts(line, width) {
  const body = line.trimEnd();
  const trailing = line.slice(body.length);
  const lead = readLead(body);
  if (lead === null || body.length <= width || body.includes('\t')) return [line];
  const parts = [];
  let rest = body;
  let leadLength = lead.prefix.length;
  for (;;) {
    const at = rest.length > width ? breakPoint(rest.slice(leadLength), width - leadLength) : -1;
    if (at === -1) break;
    parts.push(rest.slice(0, leadLength + at));
    rest = lead.continuation + rest.slice(leadLength + at).replace(/^ +/, '');
    leadLength = lead.continuation.length;
  }
  parts.push(rest + trailing);
  return parts;
}

/**
 * The leading characters of a line: its quote markers, list markers and indentation, as written and as the part after
 * a break repeats them, with each list marker and the spaces after it as spaces. Null for a line whose leading
 * characters are not read this way: a list marker followed by five or more spaces, and a `>` after four spaces, or
 * after a number but one. `startsItem` says that a list item that interrupts a paragraph starts at the line.
 *
 * @param {string} line
 * @returns {{ prefix: string, continuation: string, text: string, startsItem: boolean } | null}
 */
function readLead(line) {
  let rest = line;
  let prefix = '';
  let continuation = '';
  let deepIndent = false;
  let afterBareQuote = false;
  let numbered = false;
  let startsItem = false;
  for (;;) {
    const quote = QUOTE_MARKER.exec(rest);
    const indent = /^ */.exec(rest)[0];
    const marker = MARKER.exec(rest.slice(indent.length));
    deepIndent ||= indent.length >= 4;
    // A `>` after four spaces, or after a number but one, is a quote only inside a list item or after a blank line,
    // and text elsewhere, which cannot be told apart here, and repeating it on a continuation line would add text.
    if ((deepIndent || numbered) && rest[indent.length] === '>') return null;
    if (quote) {
      prefix += quote[0];
      continuation += quote[0];
      rest = rest.slice(quote[0].length);
      afterBareQuote = quote[0].endsWith('>');
    } else if (marker) {
      if (marker[2].length > 4) return null;
      const interrupts = !/^\d/.test(marker[1]) || /^1[.)]$/.test(marker[1]);
      startsItem ||= interrupts && !deepIndent && !numbered;
      numbered ||= !interrupts;
      const width = indent.length + marker[1].length + marker[2].length;
      prefix += rest.slice(0, width);
      // The blanks that stand for the marker must start at the column the marker did, but a quote marker takes one
      // optional space of them, which a marker right after it did not give it.
      continuation += (afterBareQuote ? ' ' : '') + ' '.repeat(width);
      rest = rest.slice(width);
      afterBareQuote = false;
    } else {
      const text = rest.slice(indent.length);
      return { prefix: prefix + indent, continuation: continuation + indent, text, startsItem };
    }
  }
}

/**
 * Where to break `body`, the text after the leading characters, so that the part before it fits `room`: the last
 * acceptable space that does, else the first acceptable one after it, and -1 when there is none.
 *
 * @param {string} body
 * @param {number} room
 * @returns {number}
 */
function breakPoint(body, room) {
  const { blocked } = unbreakableSpaces(body);
  const acceptable = (at) => isBreakAcceptable(body, at, blocked);
  for (let at = Math.min(room, body.length - 1); at > 0; at -= 1) {
    if (acceptable(at)) return at;
  }
  for (let at = Math.max(room + 1, 1); at < body.length; at += 1) {
    if (acceptable(at)) return at;
  }
  return -1;
}

/**
 * Whether the line may be broken at the space `at`. Only a single space is a break, so the white space of a code span
 * that continues on another line is never changed. The part after it must not read as the start of a block, and the
 * part before it must not end in a backslash, which would turn the break into a hard break.
 *
 * @param {string} body
 * @param {number} at
 * @param {Set<number>} blocked
 * @returns {boolean}
 */
function isBreakAcceptable(body, at, blocked) {
  if (body[at] !== ' ' || body[at - 1] === ' ' || body[at + 1] === ' ' || blocked.has(at)) return false;
  const head = body.slice(0, at);
  const tail = body.slice(at + 1);
  if (head.trim() === '' || head.endsWith('\\') || readsAsBlock(head.trim())) return false;
  return !BLOCK_START.some((pattern) => pattern.test(tail));
}

/** Whether a line of nothing but this would be a heading, a setext underline or a thematic break. */
function readsAsBlock(head) {
  return /^#{1,6}$/.test(head) || SETEXT_UNDERLINE.test(head) || THEMATIC_BREAK.test(head);
}

/**
 * The positions of the spaces where a break must not be made: inside a code span, a link or image destination, an
 * autolink, an inline tag or an inline comment. A code span that is not closed on its line blocks the rest of it, and
 * `unclosed` says so, since a later line of the paragraph may close it.
 *
 * @param {string} text
 * @returns {{ blocked: Set<number>, unclosed: boolean }}
 */
function unbreakableSpaces(text) {
  const blocked = new Set();
  const block = (from, to) => {
    for (let at = from; at < to; at += 1) if (text[at] === ' ') blocked.add(at);
  };
  let at = 0;
  while (at < text.length) {
    const end = unbreakableEnd(text, at);
    if (end === at) {
      at += text[at] === '\\' ? 2 : 1;
      continue;
    }
    block(at, end);
    if (text[at] === '`' && closingRun(text, at + runLength(text, at), runLength(text, at)) === -1) {
      return { blocked, unclosed: true };
    }
    at = end;
  }
  return { blocked, unclosed: false };
}

/** How many backticks run from `at`. */
function runLength(text, at) {
  let end = at;
  while (text[end] === '`') end += 1;
  return end - at;
}

/**
 * Where the construct that starts at `at` ends, `at` itself when none starts there. A construct that is not closed
 * ends at the end of the text.
 *
 * @param {string} text
 * @param {number} at
 * @returns {number}
 */
function unbreakableEnd(text, at) {
  if (text[at] === '`') return codeSpanEnd(text, at);
  if (text[at] === ']' && text[at + 1] === '(') return destinationEnd(text, at);
  if (text[at] === '<') return angleEnd(text, at);
  return at;
}

/** Where the code span opened at `at` ends, the end of the text when it is not closed. */
function codeSpanEnd(text, at) {
  const ticks = runLength(text, at);
  const close = closingRun(text, at + ticks, ticks);
  return close === -1 ? text.length : close;
}

/** Where the first run of exactly `ticks` backticks from `from` ends, -1 when there is none. */
function closingRun(text, from, ticks) {
  for (let search = from; ; ) {
    const next = text.indexOf('`', search);
    if (next === -1) return -1;
    const length = runLength(text, next);
    if (length === ticks) return next + length;
    search = next + length;
  }
}

/** Where the destination of a link or image whose `](` is at `at` ends, with its balanced parentheses. */
function destinationEnd(text, at) {
  let depth = 0;
  for (let index = at + 1; index < text.length; index += 1) {
    if (text[index] === '\\') index += 1;
    else if (text[index] === '(') depth += 1;
    else if (text[index] === ')' && --depth === 0) return index + 1;
  }
  return text.length;
}

/** Where the inline comment, autolink or tag that starts with `<` at `at` ends, `at` when there is none. */
function angleEnd(text, at) {
  if (text.startsWith('<!--', at)) {
    const close = text.indexOf('-->', at + 4);
    return close === -1 ? at : close + 3;
  }
  const autolink = AUTOLINK.exec(text.slice(at));
  if (autolink) return at + autolink[0].length;
  const close = text.indexOf('>', at);
  return close !== -1 && INLINE_TAG.test(text.slice(at, close + 1)) ? close + 1 : at;
}

/**
 * Which lines are left as they are: code, headings, tables, HTML, definitions, front matter, every line that is not
 * prose, and every line after one that leaves a code span open until the next blank line. Such a span may end on a
 * later line, or be no span if that line starts another block, and which of the two it is cannot be told without
 * reading containers. A line is read from the lines before it.
 *
 * @param {string[]} lines
 * @returns {boolean[]}
 */
function leftAloneLines(lines) {
  const inTable = tableLines(lines);
  const front = frontMatterLength(lines);
  const reader = new LineReader();
  return lines.map((line, index) => index < front || reader.leaves(line, inTable[index], lines[index + 1]));
}

/**
 * How many lines the front matter at the top holds, none when it is not closed, as the first line is then a break.
 *
 * @param {string[]} lines
 * @returns {number}
 */
function frontMatterLength(lines) {
  if (lines[0] !== '---') return 0;
  const closing = lines.findIndex((line, index) => index > 0 && (line === '---' || line === '...'));
  return closing === -1 ? 0 : closing + 1;
}

/**
 * Which lines belong to a block of lines, between blank lines, that holds a table delimiter row, and which hold a
 * pipe outside a code span, since either is a table.
 *
 * @param {string[]} lines
 * @returns {boolean[]}
 */
function tableLines(lines) {
  const result = lines.map((line) => /(?<!\\)\|/.test(line.replace(/`[^`]*`/g, '')));
  let start = 0;
  while (start < lines.length) {
    let end = start;
    while (end < lines.length && lines[end].trim() !== '') end += 1;
    const block = lines.slice(start, end);
    if (block.some((line, index) => index > 0 && line.includes('|') && TABLE_DELIMITER.test(unquoted(line)))) {
      result.fill(true, start, end);
    }
    start = Math.max(end, start + 1);
  }
  return result;
}

/** The line without its quote markers and indentation, which a delimiter row of a table may have. */
function unquoted(line) {
  return line.replace(/^[\s>]+/, '');
}

/**
 * The leading characters of a line that is left as it is and whose own are not read, taken as the characters that are
 * no text. It still may open a fence or an HTML block, whose lines are then left as they are. No closing fence is told
 * from its container, so the fence stays open to the end of the file.
 */
function unreadLead(line) {
  const text = line.replace(/^(?:\s|>|[-+*]\s|\d{1,9}[.)]\s)*/, '');
  return { prefix: '', continuation: null, text, startsItem: false };
}

/** Reads the lines in order and says of each whether it is left as it is, keeping what the lines before it opened. */
class LineReader {
  #fence = null;
  #htmlCloser = null;
  #afterHtmlStart = false;
  #previousProse = false;
  #previousBlank = true;
  #listColumn = null;
  #spanOpen = false;

  /**
   * @param {string} line
   * @param {boolean} inTable
   * @param {string | undefined} next
   * @returns {boolean}
   */
  leaves(line, inTable, next) {
    const read = line.includes('\t') ? null : readLead(line);
    const lead = read ?? unreadLead(line);
    if (lead.startsItem) this.#spanOpen = false;
    const blank = lead.text.trim() === '';
    const unreadable = read === null;
    const fenced = this.#fence !== null;
    const left = this.#isLeft(line, lead, inTable, next) || unreadable || (this.#spanOpen && !blank);
    if (!left && !blank) this.#trackList(line, this.#previousBlank);
    this.#previousProse = !left && !blank;
    this.#previousBlank = blank;
    if (blank || fenced || this.#fence !== null) this.#spanOpen = false;
    else if (unbreakableSpaces(lead.text).unclosed) this.#spanOpen = true;
    return left;
  }

  /** Whether the line is one of those that are left as they are, updating what a fence or an HTML block holds open. */
  #isLeft(line, lead, inTable, next) {
    if (this.#fence) return this.#insideFence(lead);
    if (this.#htmlCloser !== null) {
      // A line that opens a fence is HTML text in an HTML block and a fence in a paragraph, and which of the two this
      // is depends on the tag that opened it, so it is read as a fence, which leaves more lines as they are.
      this.#opensFence(lead);
      if (this.#htmlCloser === 'blank') this.#opensHtml(line, lead);
      return this.#insideHtml(line);
    }
    // An HTML block that ends at its closing string may continue as a paragraph in a container, and which of the two it
    // is cannot be told without reading containers, so the lines up to the next blank line are left as they are.
    if (this.#afterHtmlStart) {
      if (line.trim() === '') this.#afterHtmlStart = false;
      else return this.#opensFence(lead) || this.#opensHtml(line, lead) || true;
    }
    if (lead.text.trim() === '') return false;
    return (
      this.#opensFence(lead) ||
      this.#opensHtml(line, lead) ||
      inTable ||
      this.#isIndentedCode(line) ||
      isBlockOfOneLine(line, lead.text) ||
      isSetextText(next)
    );
  }

  /**
   * A fence is closed by a closing fence in the container it was opened in, which is told by the same leading
   * characters, and by nothing else. A closing fence indented otherwise leaves the fence open, as a line left alone.
   */
  #insideFence(lead) {
    const closing = FENCE.exec(lead.text);
    const closes =
      closing && closing[1][0] === this.#fence.mark && closing[1].length >= this.#fence.length &&
      closing[2].trim() === '' && lead.continuation === this.#fence.container;
    if (closes) this.#fence = null;
    return true;
  }

  /** Opens a fence at the line when it starts one, and says whether it did. */
  #opensFence(lead) {
    const opening = FENCE.exec(lead.text);
    if (!opening || (opening[1][0] === '`' && opening[2].includes('`'))) return false;
    this.#fence = { mark: opening[1][0], length: opening[1].length, container: lead.continuation };
    return true;
  }

  /** Closes the HTML block at the line that ends it. The lines of the block, and the blank ones in it, are left. */
  #insideHtml(line) {
    const closer = this.#htmlCloser;
    if (closer === 'blank' ? line.trim() === '' : line.includes(closer)) this.#htmlCloser = null;
    if (closer === 'blank' && line.trim() === '') this.#afterHtmlStart = false;
    return closer !== 'blank' || line.trim() !== '';
  }

  /** Opens an HTML block at the line when it starts one that is no autolink, and says whether it did. */
  #opensHtml(line, lead) {
    if (!HTML_START.test(lead.text) || AUTOLINK.test(lead.text)) return false;
    this.#afterHtmlStart = true;
    const closer = htmlCloser(lead.text);
    const ends = closer !== 'blank' && lead.text.slice(1).includes(closer);
    if (!ends && (this.#htmlCloser === null || this.#htmlCloser === 'blank')) this.#htmlCloser = closer;
    return true;
  }

  /**
   * Whether the line is indented code: indented four spaces or more and not in a paragraph. Such a line is read as
   * prose when it starts a list item or a quote inside a list that is open, as no code can be indented less than four
   * spaces past the list's own content column.
   */
  #isIndentedCode(line) {
    const stripped = stripQuotes(line);
    const indent = /^ */.exec(stripped)[0].length;
    if (indent < 4 || this.#previousProse) return false;
    const startsBlock = MARKER.test(stripped.trimStart()) || stripped.trimStart().startsWith('>');
    return !(startsBlock && this.#listColumn !== null && indent < this.#listColumn + 4);
  }

  /** Remembers the content column of the outermost list item, and forgets it when a paragraph leaves the list. */
  #trackList(line, afterBlank) {
    const stripped = stripQuotes(line);
    const indent = /^ */.exec(stripped)[0].length;
    const marker = MARKER.exec(stripped.trimStart());
    if (marker && indent < 4) this.#listColumn ??= indent + marker[0].length;
    else if (afterBlank && this.#listColumn !== null && indent < this.#listColumn) this.#listColumn = null;
  }
}

/** The line without its leading quote markers. */
function stripQuotes(line) {
  let rest = line;
  for (let match = QUOTE_MARKER.exec(rest); match; match = QUOTE_MARKER.exec(rest)) rest = rest.slice(match[0].length);
  return rest;
}

/** The text that ends an HTML block that starts with `text`: `blank` for a blank line, else the closing string. */
function htmlCloser(text) {
  if (text.startsWith('<!--')) return '-->';
  if (RAW_TEXT_TAG.test(text)) return `</${RAW_TEXT_TAG.exec(text)[1].toLowerCase()}>`;
  if (text.startsWith('<?')) return '?>';
  if (text.startsWith('<![CDATA[')) return ']]>';
  if (text.startsWith('<!')) return '>';
  return 'blank';
}

/** Headings of the ATX kind, the underline of a setext heading, thematic breaks and definitions are a line each. */
function isBlockOfOneLine(line, text) {
  return (
    ATX_HEADING.test(text) ||
    SETEXT_UNDERLINE.test(text) ||
    THEMATIC_BREAK.test(stripQuotes(line).trim()) ||
    REFERENCE_DEFINITION.test(text) ||
    FOOTNOTE_DEFINITION.test(text)
  );
}

/** Whether the next line underlines the line before it as a setext heading. */
function isSetextText(next) {
  return next !== undefined && SETEXT_UNDERLINE.test(readLead(next)?.text ?? next);
}
