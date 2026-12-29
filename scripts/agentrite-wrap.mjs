/**
 * The breaking of the line of an entry of `record.md`, a list item that the kit writes whole. `wrappedEntry` is a pure
 * function of an entry and a width: it reads no file and runs no program.
 */

const SETEXT_UNDERLINE = /^(?:=+|-+)[ \t]*$/;
const THEMATIC_BREAK = /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const TABLE_DELIMITER = /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
/** The names of the tags that open an HTML block in a paragraph, as CommonMark and its parsers list them. */
const BLOCK_TAGS =
  'address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|' +
  'fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|' +
  'menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|source|summary|table|tbody|td|tfoot|th|thead|' +
  'title|tr|track|ul';
/**
 * What opens an HTML block that ends a paragraph: raw text or a block tag, whose name is read in either case, and a
 * comment, a processing instruction, a declaration or CDATA. Any other tag, complete or not, is text of the paragraph.
 */
const HTML_BLOCK_TAG = new RegExp(
  String.raw`^<(?:(?:pre|script|style|textarea)(?:[ \t>]|$)|/?(?:${BLOCK_TAGS})(?:[ \t]|/?>|$))`,
  'i',
);
const HTML_BLOCK_MARKUP = /^<(?:!--|\?|![A-Za-z]|!\[CDATA\[)/;
const AUTOLINK = /^<(?:[A-Za-z][A-Za-z0-9+.-]{1,31}:[^<>\s]*|[^\s<>@]+@[^\s<>]+)>/;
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

/** The timestamp of an entry and who made it, in its brackets, as the content of the item opens. */
const UP_TO_AUTHOR = /^\S+ \[[^\]]*\]/;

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
 * single space is, outside what is not closed and not before what may start a block, before one of the rest. Inside
 * the brackets of the author it breaks only where reading the lines gives the author back.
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
  const forbidden = new Set([...forbiddenSpaces(content), ...lossyAuthorSpaces(content)]);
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
 * The starts of the runs of spaces in the author at which a break would change the author that is read: a line read
 * after another is joined by one space, with the white space it starts with taken off.
 *
 * @param {string} content
 * @returns {number[]}
 */
function lossyAuthorSpaces(content) {
  const author = UP_TO_AUTHOR.exec(content)?.[0] ?? '';
  return [...author.matchAll(/ +/g)]
    .filter((run) => run[0].length > 1 || /^\s/.test(content.slice(run.index + 1)))
    .map((run) => run.index);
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
  if (HTML_BLOCK_TAG.test(tail) || HTML_BLOCK_MARKUP.test(tail)) return true;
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

/**
 * The positions of the spaces inside a code span, the destination or title of a link or image, an autolink, a tag or
 * a comment, each of them closed. What is not closed is text, since an entry is one paragraph that nothing follows.
 *
 * @param {string} text
 * @returns {Set<number>}
 */
function forbiddenSpaces(text) {
  const spaces = new Set();
  /** The `[` that may still open a link or an image. */
  let openers = [];
  for (let at = 0; at < text.length; ) {
    const step = inlineStep(text, at, openers);
    for (const index of step.spans.flatMap((span) => spacesIn(text, span))) spaces.add(index);
    ({ openers } = step);
    at = step.end;
  }
  return spaces;
}

/**
 * The positions of the spaces in the stretch of the text.
 *
 * @param {string} text
 * @param {[number, number]} span
 * @returns {number[]}
 */
function spacesIn(text, [from, to]) {
  return Array.from({ length: to - from }, (unused, offset) => from + offset).filter((index) => text[index] === ' ');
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
  const image = text.startsWith('![', at);
  if (image || text[at] === '[') return { end: at + (image ? 2 : 1), spans: [], openers: [...openers, { image }] };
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
  // A link holds no other link, so no opener before this one makes one, but for an image. A parser may still let a link
  // that holds an image with a link in it, so the openers outside an open image stay.
  const lastImage = before.findLastIndex((earlier) => earlier.image);
  const left = opener.image ? before : before.filter((earlier, index) => earlier.image || index < lastImage);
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
  if (text[at] === '<') {
    const end = angleDestinationEnd(text, at);
    return end > at && text[end - 1] === '>' ? end : -1;
  }
  let depth = 0;
  let index = at;
  for (; index < text.length && !/[ \t]/.test(text[index]); index += 1) {
    // A backslash escapes no space, which ends the destination.
    if (text[index] === '\\' && !/[ \t]/.test(text[index + 1] ?? '')) index += 1;
    else if (text[index] === '(') depth += 1;
    else if (text[index] === ')' && depth-- === 0) return index;
  }
  return depth > 0 ? -1 : index;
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

/**
 * Whether the space at `at` is free to break at, where the break is made by choice before one that is only allowed: it
 * is a single space, outside what is blocked. The part after it must not read as the start of a block, and the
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
  return /^#{1,6}$/.test(head) || readsAsUnderline(head);
}

/**
 * The positions of the spaces that are not free to break at: inside a code span, a link or image destination, an
 * autolink, an inline tag or an inline comment. A construct that is not closed blocks the rest of the text.
 *
 * @param {string} text
 * @returns {{ blocked: Set<number> }}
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
    if (construct.unclosed) return { blocked };
    at = construct.end;
  }
  return { blocked };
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
