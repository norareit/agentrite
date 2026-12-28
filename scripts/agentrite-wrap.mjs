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
/** A list marker that no text follows, or after which the text is five spaces away, which starts its item blank. */
const BLANK_START_MARKER = /^([-+*]|\d{1,9}[.)])(?:[ \t]*$| {5,}\S)/;
const BARE_MARKER = /^(?:[-+*]|\d{1,9}[.)])[ \t]*$/;
const FOOTNOTE_DEFINITION = /^\[\^[^\]\n]+\]:/;
const TABLE_DELIMITER = /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const HTML_START = /^<(?:[A-Za-z]|\/[A-Za-z]|\?|!(?:--|\[CDATA\[|[A-Za-z]))/;
const AUTOLINK = /^<(?:[A-Za-z][A-Za-z0-9+.-]{1,31}:[^<>\s]*|[^\s<>@]+@[^\s<>]+)>/;
const RAW_TEXT_TAG = /^<(pre|script|style|textarea)(?=[\s>]|$)/i;
const ATTRIBUTE = String.raw`\s+[A-Za-z_:][\w.:-]*(?:\s*=\s*(?:[^\s"'=<>\x60]+|'[^']*'|"[^"]*"))?`;
const OPEN_TAG_START = String.raw`[A-Za-z][A-Za-z0-9-]*(?:${ATTRIBUTE})*`;
/** What an inline tag, processing instruction, declaration or CDATA section is when its line ends before its `>`. */
const UNFINISHED_HTML = new RegExp(
  String.raw`^<(?:${OPEN_TAG_START}(?:\s+[A-Za-z_:][\w.:-]*(?:\s*=\s*(?:"[^"]*|'[^']*)?)?|\s*/?)?` +
    String.raw`|/[A-Za-z][A-Za-z0-9-]*\s*)$` +
    String.raw`|^<\?|^<![A-Za-z]|^<!\[CDATA\[`,
);
const INLINE_HTML = new RegExp(
  String.raw`^<(?:[A-Za-z][A-Za-z0-9-]*(?:${ATTRIBUTE})*\s*/?|/[A-Za-z][A-Za-z0-9-]*\s*)>` +
    String.raw`|^<\?[\s\S]*?\?>|^<![A-Za-z]+\s[^>]*>|^<!\[CDATA\[[\s\S]*?\]\]>`,
);

/** An item of any number that starts with indented code, which it may after a blank line. */
const ITEM_ANY_WITH_CODE =
  /^(?:> ?)* {0,3}(?:[-+*]|\d{1,9}[.)])(?:(?: {1,4}| *> {0,4})(?:[-+*]|\d{1,9}[.)]))*(?: {5}| *> {5})/;

/** An item that interrupts a paragraph and holds a quote that starts with indented code. */
const ITEM_QUOTED_CODE = /^ {0,3}(?:[-+*]|1[.)])(?: {1,4}(?:[-+*]|\d{1,9}[.)]))* +> {5}/;

/** A line with an item in the item that its first marker opens. */
const SAME_LINE_NESTED_ITEM = /^[ >]*(?:[-+*]|\d{1,9}[.)])(?: {1,4}| *> {0,4})(?:[-+*]|\d{1,9}[.)])(?: |$)/;

/** A line that begins with a list marker and then a quote marker or another list marker. */
const NESTED_MARKER = /^[ >]*(?:[-+*]|\d{1,9}[.)])(?: {1,4}(?:[-+*]|\d{1,9}[.)]|>)|>)/;

/** A line that ends with a list marker and nothing after it, an empty item. */
const ENDS_WITH_MARKER = /^[ >]*(?:(?:[-+*]|\d{1,9}[.)]) +)*(?:[-+*]|\d{1,9}[.)]) *$/;

/** A line that begins with a list marker, whatever else it holds. */
const ITEM_MARKER = /^[ >]*(?:[-+*]|\d{1,9}[.)])(?:[ \t]|$)/;

/** An item that interrupts any paragraph and starts with indented code, so that no code span goes on past it. */
const ITEM_WITH_CODE = /^(?:> ?)* {0,3}(?:[-+*]|1[.)])(?:(?: {1,4}| *> {0,4})(?:[-+*]|\d{1,9}[.)]))*(?: {5}| *> {5})/;

/** What would read as a link reference definition, whose label no part after a break may start with. */
const DEFINITION_START = /^\[[^\]]*\]:/;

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
  if (lead === null || body.length <= width || body.includes('\t') || !isReadAfterBreak(lead)) return [line];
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
 * after a number but one. `startsItem` says that a list item that interrupts a paragraph starts at the line,
 * `hasMarker` that a list marker is among the leading characters, `markerColumn` the column of the first one, and
 * `indent` the spaces between the last marker or quote marker and the text.
 *
 * @param {string} line
 * @returns {{ prefix: string, continuation: string, text: string, startsItem: boolean, hasMarker: boolean,
 *   markerColumn: number, indent: number } | null}
 */
function readLead(line) {
  let rest = line;
  let prefix = '';
  let continuation = '';
  let deepIndent = false;
  let afterBareQuote = false;
  let numbered = false;
  let startsItem = false;
  let hasMarker = false;
  let markerColumn = -1;
  for (;;) {
    const quote = QUOTE_MARKER.exec(rest);
    const indent = /^ */.exec(rest)[0];
    // After a marker or a quote marker, four spaces or more make code, and no marker. At the start of a line they may
    // be the indentation of a list that the line is in, which cannot be told from here.
    const marker = indent.length < 4 || prefix === '' ? MARKER.exec(rest.slice(indent.length)) : null;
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
      hasMarker = true;
      if (markerColumn === -1) markerColumn = prefix.length + indent.length;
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
      return {
        prefix: prefix + indent, continuation: continuation + indent, text, startsItem, hasMarker, markerColumn,
        indent: indent.length,
      };
    }
  }
}

/**
 * Whether the leading characters that a part after a break repeats are read as containers when they begin a line of
 * their own. A `>` that follows four spaces is not, so that a line whose parts would begin so is not broken, since the
 * parts and the line they came from would then be read differently when the output is given back.
 */
function isReadAfterBreak(lead) {
  return readLead(`${lead.continuation}x`) !== null;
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
  return !BLOCK_START.some((pattern) => pattern.test(tail)) && !DEFINITION_START.test(tail);
}

/** Whether a line of nothing but this would be a heading, a setext underline or a thematic break. */
function readsAsBlock(head) {
  return /^#{1,6}$/.test(head) || SETEXT_UNDERLINE.test(head) || THEMATIC_BREAK.test(head);
}

/**
 * The positions of the spaces where a break must not be made: inside a code span, a link or image destination, an
 * autolink, an inline tag or an inline comment. A construct that is not closed on its line blocks the rest of it, and
 * `unclosed` says so, since a later line of the paragraph may close it.
 *
 * @param {string} text
 * @returns {{ blocked: Set<number>, unclosed: boolean }}
 */
function unbreakableSpaces(text) {
  const blocked = new Set();
  let at = 0;
  while (at < text.length) {
    const construct = unbreakableConstruct(text, at);
    if (construct === null) {
      at += text[at] === '\\' ? 2 : 1;
      continue;
    }
    for (let index = at; index < construct.end; index += 1) if (text[index] === ' ') blocked.add(index);
    if (construct.unclosed) return { blocked, unclosed: true };
    at = construct.end;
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
 * The construct that starts at `at`, where it ends and whether it is left open at the end of the text, null when none
 * starts there. A construct that is not closed ends at the end of the text.
 *
 * @param {string} text
 * @param {number} at
 * @returns {{ end: number, unclosed: boolean } | null}
 */
function unbreakableConstruct(text, at) {
  if (text[at] === '`') return codeSpan(text, at);
  if (text[at] === ']' && text[at + 1] === '(') return destination(text, at);
  if (text[at] === '<') return angleConstruct(text, at);
  return null;
}

/** The code span opened at `at`, which is not closed when no run of the same length follows. */
function codeSpan(text, at) {
  const ticks = runLength(text, at);
  const close = closingRun(text, at + ticks, ticks);
  return close === -1 ? { end: text.length, unclosed: true } : { end: close, unclosed: false };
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

/**
 * The destination of a link or image whose `](` is at `at`, up to its balanced parentheses. A code span or a comment
 * in it may be what a parser reads there instead, which depends on a bracket that may be on an earlier line, so the
 * rest of the line is left as it is and the construct is taken as left open.
 */
function destination(text, at) {
  const found = destinationEnd(text, at);
  const inside = text.slice(at + 2, found.end);
  return /`|<!--/.test(inside) ? { end: text.length, unclosed: true } : found;
}

/**
 * Where the destination of a link or image whose `](` is at `at` ends, and whether it is left open. A title opener
 * after the destination leaves it open at once, since where the title and the link close is a matter for the lines
 * after it, up to the next blank line.
 */
function destinationEnd(text, at) {
  let depth = 1;
  let index = at + 2;
  while (text[index] === ' ') index += 1;
  if (titleOpens(text, index)) return { end: text.length, unclosed: true };
  if (text[index] === '<') index = angleDestinationEnd(text, index);
  for (; index < text.length; index += 1) {
    if (text[index] === '\\') index += 1;
    else if (text[index] === '(') depth += 1;
    else if (text[index] === ')' && --depth === 0) return { end: index + 1, unclosed: false };
  }
  return { end: text.length, unclosed: true };
}

/**
 * Whether the destination that starts at `start`, in angle brackets or not, is followed by spaces and then a title
 * opener: `"`, `'` or `(`.
 */
function titleOpens(text, start) {
  let index = start;
  if (text[index] === '<') {
    const angleEnd = angleDestinationEnd(text, index);
    if (angleEnd === index) return false;
    index = angleEnd;
  } else {
    let depth = 0;
    while (index < text.length && !/\s/.test(text[index])) {
      if (text[index] === '\\') index += 1;
      else if (text[index] === '(') depth += 1;
      else if (text[index] === ')' && depth-- === 0) return false;
      index += 1;
    }
  }
  const destinationStop = index;
  while (text[index] === ' ') index += 1;
  return index > destinationStop && ['"', "'", '('].includes(text[index]);
}

/**
 * Where the destination in angle brackets that starts at `at` ends, which may hold spaces and parentheses, and `at`
 * where it holds a `<` before its `>`, since it is then no destination in angle brackets. Not closed, it ends the text.
 */
function angleDestinationEnd(text, at) {
  for (let index = at + 1; index < text.length; index += 1) {
    if (text[index] === '\\') index += 1;
    else if (text[index] === '<') return at;
    else if (text[index] === '>') return index + 1;
  }
  return text.length;
}

/** The inline comment, autolink or tag that starts with `<` at `at`, and null when there is none. */
function angleConstruct(text, at) {
  const rest = text.slice(at);
  const finished = (length) => ({ end: at + length, unclosed: false });
  const emptyComment = /^<!---?>/.exec(rest);
  if (emptyComment) return finished(emptyComment[0].length);
  if (rest.startsWith('<!--')) {
    const close = text.indexOf('-->', at + 4);
    return close === -1 ? { end: text.length, unclosed: true } : finished(close + 3 - at);
  }
  const autolink = AUTOLINK.exec(rest);
  if (autolink) return finished(autolink[0].length);
  const tag = INLINE_HTML.exec(rest);
  if (tag) return finished(tag[0].length);
  return UNFINISHED_HTML.test(rest) ? { end: text.length, unclosed: true } : null;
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
  const underlined = setextTextLines(lines);
  const reader = new LineReader();
  // The front matter is read too, since a parser that does not know it may find a block open in it that goes on after.
  return lines.map((line, index) => reader.leaves(line, inTable[index], underlined[index]) || index < front);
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
  return { prefix: '', continuation: null, text, startsItem: false, hasMarker: false, markerColumn: -1, indent: 0 };
}

/** Reads the lines in order and says of each whether it is left as it is, keeping what the lines before it opened. */
class LineReader {
  #fence = null;
  #htmlClosers = [];
  #untilBlank = false;
  #untilBlankIsDefinition = false;
  #previousProse = false;
  #previousText = false;
  #previousMayBeText = false;
  #lineIsCode = false;
  #unreadItemOpen = false;
  #listUnsure = false;
  #unsureInQuote = false;
  #previousContainers = '';
  #previousQuoteLead = '';
  #previousBlank = true;
  #listColumn = null;
  // The content column of the list that an item was nested in, whose own columns are not tracked.
  #columnWithNestedItem = null;
  #listKinds = '';
  #spanOpen = false;
  #fenceLine = false;
  #insideBlock = false;
  #previousBare = false;

  /**
   * @param {string} line
   * @param {boolean} inTable
   * @param {boolean} underlined
   * @returns {boolean}
   */
  leaves(line, inTable, underlined) {
    const read = line.includes('\t') ? null : readLead(line);
    const lead = read ?? unreadLead(line);
    const afterQuoteText = this.#previousContainers.includes('Q') && this.#previousMayBeText;
    const startsCodeItem = read === null && !line.includes('\t') && this.#startsItemWithCode(line, ITEM_WITH_CODE);
    // An empty item cannot interrupt a paragraph, so it ends no code span of one.
    const interruptsText = lead.startsItem && lead.text.trim() !== '';
    if (interruptsText || startsCodeItem || this.#startsNestedItem(line)) this.#spanOpen = false;
    const unreadable = read === null;
    const isHeadingLine = !unreadable && this.#isHeading(line, lead);
    // In an item that holds another, a line indented past the first may be a heading of the second, and which it is
    // is not told, so it is no text that the line after it could go on.
    const isNestedHeading = this.#hasNestedItem() && ATX_HEADING.test(lead.text);
    if (isHeadingLine || isNestedHeading) this.#spanOpen = false;
    const blank = line.trim() === '' || (!unreadable && lead.text.trim() === '');
    this.#fenceLine = false;
    this.#insideBlock = false;
    // A line that begins with a list marker and five spaces is indented code, whose backticks open no span.
    const noTab = !line.includes('\t');
    this.#lineIsCode = unreadable && (this.#startsItemWithCode(line, ITEM_WITH_CODE) || this.#startsQuotedCode(line) ||
      (!this.#previousMayBeText && this.#startsItemWithCode(line, ITEM_ANY_WITH_CODE)) ||
      (noTab && indentPastQuotes(line) >= 4 && this.#isIndentedAfterBlankOrCode(line)));
    const leftByRule = this.#isLeft(line, lead, inTable, underlined) || unreadable;
    if (!this.#insideBlock && this.#startsQuotedCode(line)) {
      this.#lineIsCode = true;
      this.#spanOpen = false;
    }
    const left = leftByRule || (this.#spanOpen && !blank);
    // What an unread line does to the containers is not known, so the fence it is in stays open to the end of the file.
    if (unreadable && this.#fence) this.#fence.uncertain = true;
    // An item with a tab holds text or code by the tab stops, which are not read, so what follows is left as it is.
    if (unreadable && line.includes('\t') && ITEM_MARKER.test(line)) {
      this.#untilBlank = true;
      this.#untilBlankIsDefinition = false;
    }
    // An item inside a block that is left as it is is not tracked, so the list it opens is not known once the block
    // ends.
    if (this.#insideBlock && ITEM_MARKER.test(line)) {
      this.#listUnsure = true;
      this.#unsureInQuote = false;
    }
    if (unreadable && ITEM_MARKER.test(line)) {
      this.#listUnsure = true;
      this.#unsureInQuote = /^ *>/.test(line);
    }
    // The columns of a nested item that is not read, or of a line with a tab in a list, are not known.
    const tabInList = line.includes('\t') && (this.#listColumn !== null || ITEM_MARKER.test(line));
    if ((unreadable && NESTED_MARKER.test(line)) || tabInList) {
      this.#unreadItemOpen = true;
    } else if (/^\S/.test(line)) this.#unreadItemOpen = false;
    if (line.trim() !== '') this.#trackList(line, leftByRule, this.#insideBlock);
    // The tab stops of a line in a list are not read, so where its item ends is not known.
    if (line.includes('\t')) this.#listColumn = null;
    // A blank line ends a quote, and with it a list in the quote.
    const endsQuote = line.trim() === '' && this.#listKinds.includes('Q');
    if (this.#startsQuoteBesideList(line) || (line.trim() === '' && this.#previousBare) || endsQuote) {
      this.#listColumn = null;
    }
    // A blank line ends a quote, and with it an item that was in it, which is no list that goes on past the line.
    const endsUnsure = blank ? this.#unsureInQuote : /^\S/.test(line) && !ITEM_MARKER.test(line);
    if (endsUnsure) this.#listUnsure = false;
    this.#previousBare = BARE_MARKER.test(stripQuotes(line).trimStart());
    this.#previousProse = !left && !blank;
    this.#previousText = !leftByRule && !blank;
    // A line that is left may still be text, as one with a pipe or a definition label is, and that is not told apart.
    // A number alone after text starts no item, as an empty item cannot interrupt a paragraph, so the line is text.
    const textNumber =
      this.#previousMayBeText && !this.#previousContainers.includes('Q') && /^[ >]*\d{1,9}[.)] *$/.test(line);
    // A heading in a quote that is not read is no text, which the paragraph after it could go on.
    const isQuotedHeading =
      unreadable && line.includes('>') && ATX_HEADING.test(lead.text) && !ITEM_ANY_WITH_CODE.test(line);
    const isEmptyItem = this.#previousBare || ENDS_WITH_MARKER.test(line);
    this.#previousMayBeText =
      !blank && (lead.text.trim() !== '' || textNumber) && (!isEmptyItem || textNumber) &&
      !this.#insideBlock && !this.#fenceLine && !this.#lineIsCode &&
      !isHeadingLine && !isQuotedHeading && !isNestedHeading &&
      !THEMATIC_BREAK.test(lead.text.trim()) && !(SETEXT_UNDERLINE.test(lead.text) && this.#previousMayBeText);
    // The containers of a line that is not read are not told, but a quote marker at its start is.
    const kinds = containerKinds(line);
    // A line that goes on the paragraph of a quote with no marker of its own stays in that quote.
    const inQuoteByMarker = unreadable && /^ *>/.test(line);
    const inQuote = kinds.includes('Q') || inQuoteByMarker || (afterQuoteText && !blank);
    this.#previousContainers = inQuote && !kinds.includes('Q') ? `Q${kinds}` : kinds;
    this.#previousQuoteLead = quoteLead(lead);
    this.#previousBlank = blank;
    // A line of a fence leaves the span as it was, since which of the two the fence line is in cannot be told.
    if (blank) this.#spanOpen = false;
    else if (this.#canOpenSpan(isHeadingLine || isNestedHeading) && unbreakableSpaces(lead.text).unclosed) {
      this.#spanOpen = true;
    }
    return left;
  }

  /** Whether the line starts an item with indented code, which in a list may be a nested one, indented past three. */
  #startsItemWithCode(line, pattern) {
    if (pattern.test(line)) return true;
    const indent = /^ */.exec(line)[0].length;
    const inItem = this.#listColumn !== null && indent >= this.#listColumn && indent < this.#listColumn + 4;
    return inItem && !this.#listKinds.includes('Q') && pattern.test(line.replace(/^(?:> ?)* +/, ''));
  }

  /** Whether the line opens a quote with indented code, which no text above it could go on. */
  #startsQuotedCode(line) {
    if (ITEM_QUOTED_CODE.test(line)) return true;
    if (this.#previousContainers.includes('Q')) return false;
    const quoted = line.trimStart();
    const quotedIndent = quoted.startsWith('>') && indentPastQuotes(quoted) >= 4;
    return quotedIndent && (/^ {0,3}>/.test(line) || this.#isTextInItem(line));
  }

  /**
   * Opens a fence at a line inside a block that is not read, where the line may be text of that block and no fence, and
   * so the fence stays open to the end of the file, as the lines of an unread line do.
   */
  #opensUncertainFence(lead) {
    const opens = this.#opensFence(lead);
    if (opens) this.#fence.uncertain = true;
    return opens;
  }

  /** Whether the line is an ATX heading, which holds no code span across lines. */
  #isHeading(line, lead) {
    const indent = /^ */.exec(stripQuotes(line))[0].length;
    const startsHeading = (lead.indent < 4 && indent < 4) || this.#isTextInItem(line);
    const lazyInQuote = this.#listKinds.includes('Q') && !/^ *>/.test(line);
    return ATX_HEADING.test(lead.text) && startsHeading && !lazyInQuote && !this.#isNumberThatStartsNoItem(lead);
  }

  /** Whether the line begins with a number but 1 after text, which starts no item and leaves the line as text. */
  #isNumberThatStartsNoItem(lead) {
    return lead.hasMarker && this.#previousMayBeText && /^[ >]*(?!1[.)])\d{1,9}[.)]/.test(lead.prefix);
  }

  /** Whether an item was nested in the open list's, so that the content columns of its lines are not known. */
  #hasNestedItem() {
    return this.#listColumn !== null && this.#columnWithNestedItem === this.#listColumn;
  }

  /** Whether the line is indented to the content of the open list's item, less than four past its column. */
  #isTextInItem(line) {
    const indent = /^ */.exec(stripQuotes(line))[0].length;
    return this.#listColumn !== null && indent >= this.#listColumn && indent < this.#listColumn + 4;
  }

  /** Whether the line starts an item, bullet or 1, in the open list's item, indented past three but within it. */
  #startsNestedItem(line) {
    return this.#isTextInItem(line) && /^ *(?:[-+*] +\S|1[.)](?: +\S|$))/.test(line);
  }

  /** Whether an unread line, indented four spaces past its quotes, is code, by what is known of the lines above. */
  #isIndentedAfterBlankOrCode(line) {
    const afterBlank = this.#previousBlank && !this.#unreadItemOpen && !this.#isTextInItem(line);
    return afterBlank || this.#isCodeInItem(line);
  }

  /** Whether a code span that the line leaves open is told, which it is not for code, a fence or a heading. */
  #canOpenSpan(isHeadingLine) {
    return !this.#fenceLine && this.#fence === null && !this.#lineIsCode && !isHeadingLine;
  }

  /** Whether an unread line that follows a line of no text, in a list, is indented code of its item. */
  #isCodeInItem(line) {
    const indent = /^ */.exec(line)[0].length;
    const inQuote = this.#listKinds.includes('Q') || this.#previousContainers.includes('Q');
    const columnsKnown = !this.#unreadItemOpen && !inQuote && !this.#hasNestedItem();
    return this.#listColumn !== null && columnsKnown && !this.#previousMayBeText && indent >= this.#listColumn + 4;
  }

  /** Whether the line is one of those that are left as they are, updating what a fence or an HTML block holds open. */
  #isLeft(line, lead, inTable, underlined) {
    if (this.#fence && (this.#opensSiblingItem(lead) || this.#leavesContainer(line, lead))) this.#fence = null;
    if (this.#fence) {
      this.#insideBlock = true;
      return this.#insideFence(lead);
    }
    if (this.#htmlClosers.length > 0) {
      this.#insideBlock = true;
      // A line that opens a fence is HTML text in an HTML block and a fence in a paragraph, and which of the two this
      // is depends on the tag that opened it, so it is read as a fence, which leaves more lines as they are.
      this.#opensUncertainFence(lead);
      const hadBlankCloser = this.#htmlClosers.includes('blank');
      if (hadBlankCloser) this.#opensHtml(line, lead);
      const left = this.#insideHtml(line);
      // A line that starts a block of its own may end the first block, when it lies outside the container of the first,
      // or lie inside it, and which of the two is not told, so the block ends only when every closing string was seen.
      if (!hadBlankCloser) this.#opensHtml(line, lead);
      return left;
    }
    // An HTML block that ends at its closing string may continue as a paragraph in a container, and which of the two it
    // is cannot be told without reading containers, so the lines up to the next blank line are left as they are. The
    // title of a definition may go on the lines after it, and which of them it takes cannot be told either.
    if (this.#untilBlank) {
      this.#insideBlock = line.trim() !== '' && !this.#untilBlankIsDefinition;
      if (line.trim() === '') this.#untilBlank = false;
      else return this.#opensUncertainFence(lead) || this.#opensHtml(line, lead) || true;
    }
    // A quote whose text starts with four spaces holds indented code, or text that a parser reads by the quote above
    // it, and which of the two is not told, so it and the lines up to the next blank line are left as they are.
    if (/^ *>/.test(line) && indentPastQuotes(line) >= 4 && this.#listColumn === null) {
      this.#untilBlank = true;
      this.#untilBlankIsDefinition = false;
      return true;
    }
    if (lead.text.trim() === '') return false;
    // Indented code is read first, since a fence or an HTML tag indented four spaces is its text and opens nothing.
    if (lead.continuation !== null && this.#isIndentedCode(line, lead)) {
      const columnsUnknown = this.#listUnsure || this.#unreadItemOpen || this.#hasNestedItem();
      const certain = this.#previousBlank && !columnsUnknown && !this.#isTextInItem(line);
      this.#lineIsCode = certain || this.#isCodeInItem(line) || this.#startsQuotedCode(line);
      // After a line of text or in a list, indented code may be the start of a block in a container that is not read,
      // and which it is cannot be told, so what follows it is left as it is to the next blank line, and to the end of a
      // fence or an HTML block it opens.
      const afterText = this.#previousProse || this.#previousMayBeText;
      const maybeBlock = afterText || this.#listColumn !== null || this.#listUnsure || this.#unreadItemOpen;
      if (maybeBlock && (this.#opensUncertainFence(lead) || this.#opensHtml(line, lead))) this.#untilBlank = true;
      return true;
    }
    const opened = this.#opensFence(lead) || this.#opensHtml(line, lead) || this.#opensDefinition(lead);
    return (
      opened ||
      inTable ||
      isBlockOfOneLine(line, lead.text) ||
      underlined
    );
  }

  /**
   * A fence is closed by a closing fence in the container it was opened in, which is told by the same leading
   * characters, and by nothing else. A closing fence indented otherwise leaves the fence open, as a line left alone.
   */
  #insideFence(lead) {
    this.#fenceLine = true;
    const closing = FENCE.exec(lead.text);
    const closes =
      closing && closing[1][0] === this.#fence.mark && closing[1].length >= this.#fence.length &&
      closing[2].trim() === '' && !lead.hasMarker && !this.#fence.uncertain && lead.continuation !== null &&
      lead.indent < 4 && this.#isFenceContainer(lead.continuation);
    if (closes) this.#fence = null;
    return true;
  }

  /**
   * Whether the line is a list item beside the one the open fence is in, or beside one that holds it: its marker stands
   * left of the content of the item the fence is in. It ends the fence, and is no closing fence though its leading
   * characters may read as those of one, since a marker stands where the blanks of the item's content do. It is read as
   * any line that follows the fence.
   */
  #opensSiblingItem(lead) {
    const { uncertain, inItem, container } = this.#fence;
    return !uncertain && inItem && lead.hasMarker && lead.markerColumn < container.length;
  }

  /**
   * Whether the line is outside the container the open fence is in, which a line indented less than its content or
   * lacking its quote markers is, and a blank line is for a quote. It ends the fence and is read as any line that
   * follows it. A line whose leading characters are not read is outside only when it has no `>` at all.
   */
  #leavesContainer(line, lead) {
    const fence = this.#fence;
    if (fence.uncertain || !fence.inContainer) return false;
    if (line.trim() === '') return fence.container.includes('>');
    if (fence.inQuote && lead.hasMarker && !lead.prefix.trimStart().startsWith('>')) return true;
    if (lead.continuation === null && !fence.container.includes('>') && !line.includes('\t')) {
      return /^ */.exec(line)[0].length < fence.container.length;
    }
    if (lead.continuation === null) {
      const quotes = quoteKinds(line).length;
      // Parsers differ on a quote marker that follows four spaces, so a line that has one is not told apart.
      const leftOver = /^ *>/.test(stripQuotes(line));
      return !leftOver && fence.container.split('>').length - 1 > quotes;
    }
    return !containerPattern(fence).test(lead.continuation.replace(/> ?/g, '>'));
  }

  /** Whether the leading characters are those of the fence's container, with as many quote markers. */
  #isFenceContainer(continuation) {
    const quotes = (text) => text.split('>').length - 1;
    const normalized = continuation.replace(/> ?/g, '>');
    return quotes(continuation) === quotes(this.#fence.container) && containerPattern(this.#fence).test(normalized);
  }

  /** Opens a fence at the line when it starts one, and says whether it did. */
  #opensFence(lead) {
    const opening = FENCE.exec(lead.text);
    if (!opening || (opening[1][0] === '`' && opening[2].includes('`'))) return false;
    this.#fenceLine = true;
    // A fence indented to the content of a list that an earlier line opened is in its item, as one with a marker is.
    const inOpenItem =
      !lead.hasMarker && this.#listColumn !== null && !this.#listKinds.includes('Q') &&
      lead.continuation !== null && !lead.continuation.includes('>') && lead.continuation.length >= this.#listColumn;
    this.#fence = {
      mark: opening[1][0],
      length: opening[1].length,
      container: inOpenItem ? ' '.repeat(this.#listColumn) : lead.continuation,
      inItem: lead.hasMarker || inOpenItem,
      inContainer: lead.hasMarker || inOpenItem || (lead.continuation?.includes('>') ?? false),
      inQuote: lead.prefix.trimStart().startsWith('>'),
      endsWithMarker: inOpenItem || /(?:[-+*]|\d{1,9}[.)]) *$/.test(lead.prefix),
      // A fence indented past the column of the list may be in an item nested in it, one after a number but 1 and a
      // line of text may be no list item at all, and one in an item in a quote has columns that are counted from the
      // quote's text, so none of them is told from the container.
      uncertain: (inOpenItem && lead.continuation.length > this.#listColumn) ||
        this.#isNumberThatStartsNoItem(lead) ||
        (lead.prefix.includes('>') && (lead.hasMarker || this.#listColumn !== null)),
    };
    return true;
  }

  /**
   * Takes from the closers of the HTML blocks the ones that the line ends, a blank line the `blank` one. The lines of
   * a block, and the blank ones in it, are left.
   */
  #insideHtml(line) {
    const blank = line.trim() === '';
    const before = this.#htmlClosers;
    this.#htmlClosers = before.filter((closer) => (closer === 'blank' ? !blank : !line.includes(closer)));
    if (blank && before.includes('blank')) this.#untilBlank = false;
    return !blank || before.some((closer) => closer !== 'blank');
  }

  /** Starts the lines of a definition at the line when it starts one, and says whether it did. */
  #opensDefinition(lead) {
    const opens = lead.indent < 4 && (REFERENCE_DEFINITION.test(lead.text) || FOOTNOTE_DEFINITION.test(lead.text));
    if (opens) {
      this.#untilBlank = true;
      this.#untilBlankIsDefinition = true;
    }
    return opens;
  }

  /** Opens an HTML block at the line when it starts one that is no autolink, and says whether it did. */
  #opensHtml(line, lead) {
    if (!HTML_START.test(lead.text) || AUTOLINK.test(lead.text)) return false;
    this.#untilBlank = true;
    this.#untilBlankIsDefinition = false;
    const closer = htmlCloser(lead.text);
    const ends = closer !== 'blank' && lead.text.slice(1).includes(closer);
    if (!ends && !this.#htmlClosers.includes(closer)) this.#htmlClosers.push(closer);
    return true;
  }

  /**
   * Whether the line is indented code: indented four spaces or more and not in a paragraph. Such a line is read as
   * prose when it starts a list item or a quote inside a list that is open, as no code can be indented less than four
   * spaces past the list's own content column. The indentation is the larger of that after the quote markers and that
   * after every container marker, which a quote inside a list item sees only in the second.
   */
  #isIndentedCode(line, lead) {
    const stripped = stripQuotes(line);
    const strippedIndent = /^ */.exec(stripped)[0].length;
    const indent = Math.max(strippedIndent, lead.indent);
    if (indent < 4) return false;
    const tail = stripped.trimStart();
    const startsBlock = MARKER.test(tail) || BLOCK_START.some((pattern) => pattern.test(tail));
    const kinds = containerKinds(line, false);
    // The column of a list in a quote is counted from the quote's text, which a line cannot be compared with here.
    const sameList = kinds.startsWith(this.#listKinds) || kinds === '';
    const inList = this.#listColumn !== null && !this.#listKinds.includes('Q') && sameList;
    const insideItem = strippedIndent >= this.#listColumn && strippedIndent < this.#listColumn + 4;
    if (startsBlock && inList && (lead.indent < 4 || lead.indent === strippedIndent) && insideItem) return false;
    if (!this.#previousProse || this.#startsQuoteBesideList(line)) return true;
    if (!this.#previousContainers.startsWith(containerKinds(line))) return true;
    // A line with a quote marker goes on the quote above it only when it is indented as that is, else it starts one.
    if (lead.prefix.includes('>') && quoteLead(lead) !== this.#previousQuoteLead) return true;
    // A line that goes on a paragraph is no code, but a parser may read it as code when it starts like a block, as
    // parsers differ on it, so it is left as it is, as a line that is not told apart.
    return BLOCK_START.some((pattern) => pattern.test(stripped.trimStart()));
  }

  /** Whether the line opens a quote that the list is not in, which ends the list, as a paragraph's line cannot. */
  #startsQuoteBesideList(line) {
    if (this.#listColumn === null || this.#listKinds[0] !== 'L' || containerKinds(line, false)[0] !== 'Q') return false;
    return /^ */.exec(line)[0].length < this.#listColumn;
  }

  /**
   * Remembers the content column of the outermost list item, and forgets it when a line that is not in the list leaves
   * it: one after a blank line, or one that is left as it is, indented less than the column.
   */
  #trackList(line, left, insideBlock) {
    const rawIndent = /^ */.exec(line)[0].length;
    const item = insideBlock ? null : this.#itemStart(line);
    if (item?.uncertain) {
      this.#listColumn = null;
      this.#listUnsure = true;
      this.#unsureInQuote = /^ *>/.test(line);
      return;
    }
    if (item === null) {
      const endsParagraph = (!this.#previousMayBeText && !this.#spanOpen) || left;
      if (endsParagraph && this.#listColumn !== null && rawIndent < this.#listColumn) {
        this.#listColumn = null;
      }
      return;
    }
    // An item that is not inside the item before it has a content column of its own, which a nested one does not.
    if (this.#listColumn !== null && rawIndent >= this.#listColumn) {
      this.#columnWithNestedItem = this.#listColumn;
      return;
    }
    this.#listColumn = item.column;
    this.#listKinds = item.kinds;
    if (SAME_LINE_NESTED_ITEM.test(line)) this.#columnWithNestedItem = item.column;
  }

  /**
   * The content column and the kinds of the containers up to the list item that the line starts, null when it starts
   * none that a list holds. An empty item, and a number that is not 1, start none after a line that is not blank, as it
   * may be a paragraph, and a thematic break starts none.
   */
  #itemStart(line) {
    const stripped = stripQuotes(line);
    const indent = /^ */.exec(stripped)[0].length;
    const spaced = MARKER.exec(stripped.trimStart());
    const marker = spaced && spaced[2].length <= 4 ? spaced : null;
    const blankStart = marker ? null : BLANK_START_MARKER.exec(stripped.trimStart());
    const startsNoItem = marker === null && blankStart === null;
    if (/^ *\t/.test(line) || indent >= 4 || startsNoItem || THEMATIC_BREAK.test(stripped.trim())) return null;
    const opening = marker ?? blankStart;
    const ordered = /^\d/.test(opening[1]) && !/^1[.)]/.test(opening[1]);
    if (this.#previousMayBeText && (ordered || BARE_MARKER.test(stripped.trimStart()))) return { uncertain: true };
    if (marker && readLead(line) !== null) {
      return { column: indent + marker[0].length, kinds: containerKinds(line, false).replace(/(?<=L).*/, '') };
    }
    if (marker) return { column: indent + marker[0].length, kinds: `${quoteKinds(line)}L` };
    return { column: indent + blankStart[1].length + 1, kinds: `${quoteKinds(line)}L` };
  }
}

/**
 * The containers a line opens or continues with its leading characters, as `Q` for a quote and `L` for a list item.
 * With `indentIsItem`, two or more spaces before a quote marker stand for a list item, as they do on a part that a
 * break has cut from a line with a list marker, so that a line and its parts read the same.
 */
function containerKinds(line, indentIsItem = true) {
  const prefix = readLead(line)?.prefix ?? '';
  const marker = indentIsItem ? /\d{1,9}[.)]|[-+*]|(?<=^|>) {2,}(?=>)/g : /\d{1,9}[.)]|[-+*]/g;
  return prefix.replace(marker, 'L').replace(/[^QL>]/g, '').replaceAll('>', 'Q');
}

/** The leading characters of a line as they stand for a quote, without the optional space after a quote marker. */
function quoteLead(lead) {
  return (lead.continuation ?? '').replace(/> ?/g, '>').trimEnd();
}

/** The kinds of the quote markers that lead a line, as `Q` each, for a line whose leading characters are not read. */
function quoteKinds(line) {
  let kinds = '';
  for (let rest = line, match = QUOTE_MARKER.exec(rest); match; match = QUOTE_MARKER.exec(rest)) {
    rest = rest.slice(match[0].length);
    kinds += 'Q';
  }
  return kinds;
}

/**
 * What the leading characters of a line must be to lie in the container of a fence: at least as many blanks as the
 * container has, and its quote markers, whose optional space is no part of it.
 */
/** How many spaces a line has before its text, once its quote markers and the space each takes are taken off. */
function indentPastQuotes(line) {
  return /^ */.exec(stripQuotes(line))[0].length;
}

function containerPattern({ container, inItem, inQuote, endsWithMarker }) {
  // The indentation of a quote that is in no item, and the fence's own indentation after it, are no part of what a
  // line must have to be in the quote.
  const written = inItem && endsWithMarker ? container : container.trimEnd();
  const tokens = (inItem ? written : written.trim()).replace(/> ?/g, '>').match(/ +|>/g) ?? [];
  // Blanks before the first quote marker are its indentation when no list marker stands before it, and not needed.
  const parts = tokens.map((token, index) => {
    if (token === '>') return ' *>';
    const betweenQuotes = tokens[index - 1] === '>' && tokens[index + 1] === '>';
    return (index === 0 && inQuote) || betweenQuotes ? ' *' : ` {${token.length},}`;
  });
  return new RegExp(`^${parts.join('')}`);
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

/** Headings of the ATX kind, the underline of a setext heading, thematic breaks and empty items are a line each. */
function isBlockOfOneLine(line, text) {
  return (
    ATX_HEADING.test(text) ||
    SETEXT_UNDERLINE.test(text) ||
    THEMATIC_BREAK.test(stripQuotes(line).trim()) ||
    THEMATIC_BREAK.test(text.trim()) ||
    BARE_MARKER.test(text)
  );
}

/**
 * Which lines are text of a setext heading: the lines of a paragraph that a later line of it underlines. A line that
 * a paragraph cannot continue ends the search, as a blank line, a heading, a fence and a list item do.
 *
 * @param {string[]} lines
 * @returns {boolean[]}
 */
function setextTextLines(lines) {
  const leads = lines.map((line) => (line.includes('\t') ? null : readLead(line)));
  const texts = lines.map((line, index) => (leads[index]?.text ?? unquoted(line)).trimStart());
  const underlined = new Array(lines.length).fill(false);
  for (let index = lines.length - 2; index >= 0; index -= 1) {
    const next = texts[index + 1];
    const goesOn =
      leads[index + 1] === null || indentOf(lines[index + 1]) >= 4 || isOrderedText(lines[index + 1]) ||
      continuesParagraph(next);
    underlined[index] = SETEXT_UNDERLINE.test(next) || (goesOn && underlined[index + 1]);
  }
  return underlined;
}

/** How many spaces the line is indented past its quote markers. */
function indentOf(line) {
  return /^ */.exec(stripQuotes(line))[0].length;
}

/** Whether the line starts with a number that is no start of a list item inside a paragraph, which only 1 is. */
function isOrderedText(line) {
  return /^\d{1,9}[.)][ \t]/.test(stripQuotes(line).trimStart()) && !/^1[.)]/.test(stripQuotes(line).trimStart());
}

/** Whether a line of this text goes on a paragraph, and so may stand between its first line and a setext underline. */
function continuesParagraph(text) {
  return text.trim() !== '' && !ATX_HEADING.test(text) && !FENCE.test(text) && !MARKER.test(text);
}

/** The marker of an entry and the indent of each line after the first, both as long. */
const ENTRY_MARKER = '- ';
const ENTRY_INDENT = '  ';

/** What Markdown opens a block with, in a line that would begin so after the first line of a list item. */
const BLOCK_OPENERS = [
  /^(?:[-+*]|\d{1,9}[.)])(?:[ \t]|$)/,
  /^#{1,6}(?:[ \t]|$)/,
  /^>/,
  /^~{3,}/,
  DEFINITION_START,
];

/**
 * The lines of an entry, a list item that opens with `- `. With a width, the entry is broken at spaces so that no line
 * is longer than it, but where no break that shortens a line is allowed. With null, it is one line. A break replaces a
 * run of spaces, and is made at none that is forbidden, by `isForbiddenBreak`. Of the others it takes one that only a
 * single space is, outside what is not closed and not before what may start a block, before one of the rest.
 *
 * @param {string} entry
 * @param {number | null} width
 * @returns {string[]}
 */
export function wrappedEntry(entry, width) {
  if (width === null) return [entry];
  const body = entry.trimEnd();
  const content = body.slice(ENTRY_MARKER.length);
  const room = width - ENTRY_MARKER.length;
  const forbidden = forbiddenSpaces(content);
  const lines = [];
  let start = 0;
  while (content.length - start > room) {
    const at = breakRun(content, start, room, forbidden, lines.at(-1) ?? '');
    if (at === null) break;
    lines.push(content.slice(start, at.start));
    start = at.end;
  }
  lines.push(content.slice(start) + entry.slice(body.length));
  return lines.map((line, index) => (index === 0 ? ENTRY_MARKER : ENTRY_INDENT) + line);
}

/**
 * The run of spaces to break what is left of the content at, from `start`, or null when none may be broken: the last
 * free one that lets the line fit `room`, else the last avoided one that does, else the first of either after it.
 *
 * @param {string} content
 * @param {number} start
 * @param {number} room
 * @param {Set<number>} forbidden
 * @param {string} previous the line before the one that is cut
 * @returns {{ start: number, end: number } | null}
 */
function breakRun(content, start, room, forbidden, previous) {
  const rest = content.slice(start);
  const { blocked } = unbreakableSpaces(rest);
  const runs = [...rest.matchAll(/ +/g)].map((match) => ({ start: match.index, end: match.index + match[0].length }));
  const allowed = (run) => !isForbiddenBreak(rest, run, forbidden.has(start + run.start), previous);
  const isFree = (run) => isBreakAcceptable(rest, run.start, blocked);
  const fitting = runs.filter((run) => run.start <= room).reverse();
  const found =
    fitting.find((run) => isFree(run) && allowed(run)) ??
    fitting.find(allowed) ??
    runs.find((run) => run.start > room && allowed(run));
  return found === undefined ? null : { start: start + found.start, end: start + found.end };
}

/**
 * Whether no break may be made at the run: it lies in a construct, or the line it would leave or the one it would
 * start is one that Markdown reads as other than the text of the item's paragraph.
 *
 * @param {string} rest
 * @param {{ start: number, end: number }} run
 * @param {boolean} inConstruct
 * @param {string} previous
 * @returns {boolean}
 */
function isForbiddenBreak(rest, run, inConstruct, previous) {
  const head = rest.slice(0, run.start);
  // A continuation line's own leading tabs do not stop it from opening a block.
  const tail = rest.slice(run.end).replace(/^[ \t]+/, '');
  if (inConstruct || head.trim() === '' || opensBlock(tail)) return true;
  if (readsAsUnderline(head.trim()) || readsAsUnderline(tail.trim())) return true;
  return isDelimiterRow(head, previous) || isDelimiterRow(tail, head);
}

/** Whether a line that begins with this opens a block, in a paragraph or after one. */
function opensBlock(tail) {
  if (BLOCK_OPENERS.some((pattern) => pattern.test(tail))) return true;
  if (HTML_START.test(tail) && !AUTOLINK.test(tail)) return true;
  // Three backticks that open a code span are no fence, since its closing backticks are on the same line.
  return tail.startsWith('```') && codeSpan(tail, 0).unclosed;
}

/** Whether a line of nothing but this would be a setext underline or a thematic break. */
function readsAsUnderline(line) {
  return SETEXT_UNDERLINE.test(line) || THEMATIC_BREAK.test(line);
}

/** Whether the line and the one before it would read as the header and the delimiter row of a table. */
function isDelimiterRow(line, before) {
  return TABLE_DELIMITER.test(line.trim()) && `${before}${line}`.includes('|');
}

function forbiddenSpaces(text) {
  const spaces = new Set();
  /** The `[` that may still open a link or an image. */
  let openers = [];
  for (let at = 0; at < text.length; ) {
    const step = inlineStep(text, at, openers);
    for (const [from, to] of step.spans) {
      for (let index = from; index < to; index += 1) if (text[index] === ' ') spaces.add(index);
    }
    ({ openers } = step);
    at = step.end;
  }
  return spaces;
}

/**
 * What is read at `at`: where it ends, the stretches of it that hold no break, and the openers of links after it.
 *
 * @param {string} text
 * @param {number} at
 * @param {{ image: boolean }[]} openers
 * @returns {{ end: number, spans: [number, number][], openers: { image: boolean }[] }}
 */
function inlineStep(text, at, openers) {
  const plain = (end) => ({ end, spans: [], openers });
  if (text[at] === '\\') return plain(at + 2);
  if (text[at] === '[') return { end: at + 1, spans: [], openers: [...openers, { image: text[at - 1] === '!' }] };
  if (text[at] === ']') return closingBracket(text, at, openers);
  if (text[at] !== '`' && text[at] !== '<') return plain(at + 1);
  const construct = unbreakableConstruct(text, at);
  if (construct === null || construct.unclosed) return plain(at + (text[at] === '`' ? runLength(text, at) : 1));
  return { end: construct.end, spans: [[at, construct.end]], openers };
}

/** As `inlineStep`, for the `]` at `at`, which ends a link or an image when an opener and a destination go with it. */
function closingBracket(text, at, openers) {
  const opener = openers.at(-1);
  const link = opener && text[at + 1] === '(' ? inlineLink(text, at + 1) : null;
  const before = openers.slice(0, -1);
  if (!link) return { end: at + 1, spans: [], openers: before };
  // A link holds no other link, so no opener before this one makes one, but for an image.
  const left = opener.image ? before : before.filter((earlier) => earlier.image);
  return { end: link.end, spans: link.spans, openers: left };
}

/**
 * The destination and title of the link whose `(` is at `open`, and where the link ends, or null when what follows is
 * no inline link.
 *
 * @param {string} text
 * @param {number} open
 * @returns {{ spans: [number, number][], end: number } | null}
 */
function inlineLink(text, open) {
  const destinationStart = afterSpaces(text, open + 1);
  const destinationStop = destinationClose(text, destinationStart);
  if (destinationStop === -1) return null;
  let at = afterSpaces(text, destinationStop);
  const spans = [[destinationStart, destinationStop]];
  if (at > destinationStop && ['"', "'", '('].includes(text[at])) {
    const titleStop = titleClose(text, at);
    if (titleStop === -1) return null;
    spans.push([at, titleStop]);
    at = afterSpaces(text, titleStop);
  }
  return text[at] === ')' ? { spans, end: at + 1 } : null;
}

/** Where the white space that starts at `at` ends. */
function afterSpaces(text, at) {
  let index = at;
  while (text[index] === ' ' || text[index] === '\t') index += 1;
  return index;
}

/** Where the destination of a link that starts at `at` ends, -1 when it is none. */
function destinationClose(text, at) {
  if (text[at] === '<') return angleClose(text, at);
  let depth = 0;
  let index = at;
  for (; index < text.length && !/[ \t]/.test(text[index]); index += 1) {
    if (text[index] === '\\') index += 1;
    else if (text[index] === '(') depth += 1;
    else if (text[index] === ')' && depth-- === 0) return index;
  }
  return depth > 0 ? -1 : index;
}

/** Where the destination in angle brackets that starts at `at` ends, -1 when it is none. */
function angleClose(text, at) {
  for (let index = at + 1; index < text.length; index += 1) {
    if (text[index] === '\\') index += 1;
    else if (text[index] === '<') return -1;
    else if (text[index] === '>') return index + 1;
  }
  return -1;
}

/** Where the title that opens at `at` ends, -1 when it is not closed. */
function titleClose(text, at) {
  const closer = text[at] === '(' ? ')' : text[at];
  for (let index = at + 1; index < text.length; index += 1) {
    if (text[index] === '\\') index += 1;
    else if (text[index] === closer) return index + 1;
    else if (closer === ')' && text[index] === '(') return -1;
  }
  return -1;
}
