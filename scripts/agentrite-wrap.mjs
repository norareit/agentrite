/**
 * The rewrapping of Markdown prose. `wrapMarkdown` is a pure function of a text and a width: it reads no file and runs
 * no program. The reading of the text is line based, with no parser, so a line it does not recognise as prose is left
 * as it is.
 */

const BLOCK_TAGS = new Set(
  (
    'address article aside base basefont blockquote body caption center col colgroup dd details dialog dir div dl dt ' +
    'fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe legend li ' +
    'link main menu menuitem nav noframes ol optgroup option p param search section summary table tbody td tfoot th ' +
    'thead title tr track ul pre script style textarea'
  ).split(' '),
);

/** The most quotes and list items that a paragraph may lie in and still be wrapped. */
const MAX_CONTAINERS = 2;

const LIST_MARKER = /^([-+*]|\d{1,9}[.)])( +|$)(.*)$/;
const THEMATIC_BREAK = /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const SETEXT_UNDERLINE = /^(?:=+|-+)[ \t]*$/;
const FENCE = /^(`{3,}|~{3,})(.*)$/;
const ATX_HEADING = /^#{1,6}(?:[ \t]|$)/;
const REFERENCE_DEFINITION = /^\[[^\]\n]+\]:/;
const TABLE_DELIMITER = /^\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const INLINE_TAG = new RegExp(
  '<\\/?[A-Za-z][A-Za-z0-9-]*(?:\\s+[A-Za-z_:][\\w:.-]*(?:\\s*=\\s*(?:"[^"]*"|\'[^\']*\'|[^\\s"\'=<>`]+))?)*\\s*\\/?>' +
    '|<!--[\\s\\S]*?-->',
  'y',
);

/**
 * The text rewrapped to `width`: paragraphs, the text of list items and of block quotes are joined and broken again,
 * and everything else is copied as it is.
 *
 * @param {string} text
 * @param {number} width
 * @returns {string}
 */
export function wrapMarkdown(text, width) {
  const lines = text.split(/(?<=\n)/);
  const front = frontMatterLength(lines);
  if (front === -1) return text;
  const output = lines.slice(0, front);
  const reader = new BlockReader(width, output);
  for (const line of lines.slice(front)) reader.read(line);
  reader.finish();
  return output.join('');
}

/**
 * How many lines the front matter at the top holds, none when there is none, and -1 when it is not closed, which
 * leaves the whole file as it is.
 *
 * @param {string[]} lines
 * @returns {number}
 */
function frontMatterLength(lines) {
  if (lines.length === 0 || lines[0].replace(/\r?\n$/, '') !== '---') return 0;
  const closing = lines.findIndex((line, index) => index > 0 && /^(?:---|\.\.\.)\r?\n?$/.test(line));
  return closing === -1 ? -1 : closing + 1;
}

/**
 * @param {string} line
 * @returns {{ body: string, ending: string }}
 */
function splitEnding(line) {
  const ending = /\r?\n$/.exec(line)?.[0] ?? '';
  return { body: line.slice(0, line.length - ending.length), ending };
}

/** @param {string} value */
function lengthOf(value) {
  return Array.from(value).length;
}

/**
 * Reads a file line by line, copying what is not prose to `output` and rewrapping a paragraph when it ends.
 */
class BlockReader {
  /** @type {{ contentColumn: number, depth: number }[]} */
  items = [];
  /** @type {Paragraph | null} */
  paragraph = null;
  /** @type {{ character: string, length: number, depth: number, base: number } | null} */
  fence = null;
  /** @type {{ end: RegExp | null } | null} */
  html = null;
  rawUntilBlank = false;

  /**
   * @param {number} width
   * @param {string[]} output
   */
  constructor(width, output) {
    this.width = width;
    this.output = output;
  }

  /**
   * Reads the prefix of the quotes of a line. A quote may be indented by three spaces past the content column of the
   * innermost list item when that item is in as many quotes as were read so far, as the lines of a quote nested on
   * the line of a marker are, so the indentation allowed depends on how many quotes were read.
   *
   * @param {string} body
   * @returns {{ quote: string, depth: number }}
   */
  readQuotePrefix(body) {
    const top = this.items.at(-1);
    let length = 0;
    let depth = 0;
    for (;;) {
      const allowed = 3 + (top !== undefined && top.depth === depth ? top.contentColumn : 0);
      const match = new RegExp(`^ {0,${allowed}}> ?`).exec(body.slice(length));
      if (match === null) return { quote: body.slice(0, length), depth };
      length += match[0].length;
      depth += 1;
    }
  }

  /** @param {string} raw */
  read(raw) {
    const { body, ending } = splitEnding(raw);
    const { quote, depth } = this.readQuotePrefix(body);
    const rest = body.slice(quote.length);
    if (this.readInsideBlock(raw, rest, depth)) return;
    if (rest.trim() === '' || /^[ ]*\t/.test(rest)) {
      this.endParagraph();
      this.output.push(raw);
      return;
    }
    this.readLine({ raw, ending, quote, depth, rest });
  }

  /**
   * Copies a line of a fence, an HTML block or a raw block, which end by their own rules.
   *
   * @param {string} raw
   * @param {string} rest
   * @param {number} depth
   * @returns {boolean} whether the line was one of such a block
   */
  readInsideBlock(raw, rest, depth) {
    if (this.fence !== null && depth < this.fence.depth) this.fence = null;
    if (this.fence !== null) {
      const { character, length, base } = this.fence;
      const closing = new RegExp(`^ {0,${base + 3}}${character}{${length},}[ \\t]*$`);
      if (closing.test(rest)) this.fence = null;
    } else if (this.html !== null) {
      if (this.html.end === null ? rest.trim() === '' : this.html.end.test(rest)) this.html = null;
    } else if (this.rawUntilBlank) {
      if (rest.trim() === '') this.rawUntilBlank = false;
    } else {
      return false;
    }
    this.output.push(raw);
    return true;
  }

  /**
   * @param {{ raw: string, ending: string, quote: string, depth: number, rest: string }} line
   */
  readLine(line) {
    const { rest } = line;
    const indent = rest.length - rest.trimStart().length;
    const text = rest.slice(indent);
    if (this.paragraph !== null && this.paragraph.depth !== line.depth) this.endParagraph();
    if (this.paragraph === null) this.settle(indent, line.depth, line.quote);
    const base = this.baseColumn(line.depth);
    const relative = indent - base;
    if (this.paragraph === null && relative >= 4) {
      this.output.push(line.raw);
      return;
    }
    if (relative <= 3 && this.readBlockStart(line, indent, text)) return;
    this.addProse(line, indent, text);
  }

  /**
   * @param {number} depth
   * @returns {number}
   */
  baseColumn(depth) {
    const top = this.items.at(-1);
    return top !== undefined && top.depth === depth ? top.contentColumn : 0;
  }

  /**
   * Closes the list items that a line at this indentation is not inside of. A line whose quote prefix starts at an
   * item's content column or past it is in a quote inside that item, which stays open. The column of a quote marker is
   * counted from the end of the quote markers before it, as the column of an item is.
   *
   * @param {number} indent
   * @param {number} depth
   * @param {string} quote the quote prefix of the line
   */
  settle(indent, depth, quote) {
    const markerIndents = quote.split('>').map((spaces, index) => Math.max(spaces.length - (index > 0 ? 1 : 0), 0));
    while (this.items.length > 0) {
      const top = /** @type {{ contentColumn: number, depth: number }} */ (this.items.at(-1));
      if (top.depth === depth && top.contentColumn <= indent) return;
      if (top.depth < depth && top.contentColumn <= markerIndents[top.depth]) return;
      this.items.pop();
    }
  }

  /**
   * Handles a line that starts a block of its own, a heading, a fence, an HTML block, a table or a list item.
   *
   * @param {{ raw: string, ending: string, quote: string, depth: number, rest: string }} line
   * @param {number} indent
   * @param {string} text
   * @returns {boolean} whether the line was one
   */
  readBlockStart(line, indent, text) {
    const open = this.paragraph !== null;
    const underline = SETEXT_UNDERLINE.test(text);
    if (open && underline) {
      this.copyParagraph(line.raw);
      return true;
    }
    if (THEMATIC_BREAK.test(text)) return this.copyBlock(line, indent, false);
    const fence = FENCE.exec(text);
    if (fence !== null && !(fence[1][0] === '`' && fence[2].includes('`'))) {
      this.copyBlock(line, indent, false);
      this.fence = {
        character: fence[1][0],
        length: fence[1].length,
        depth: line.depth,
        base: this.baseColumn(line.depth),
      };
      return true;
    }
    if (ATX_HEADING.test(text) || (!open && (REFERENCE_DEFINITION.test(text) || /^\[\^[^\]]+\]:/.test(text)))) {
      return this.copyBlock(line, indent, false);
    }
    if (isHtmlStart(text, open)) return this.startHtml(line, indent, text);
    if (this.startsTable(line, text)) return true;
    return this.readListItem(line, indent, text);
  }

  /**
   * @param {{ raw: string, ending: string, quote: string, depth: number, rest: string }} line
   * @param {number} indent
   * @param {boolean} rawUntilBlank whether the lines after it belong to the same block
   * @returns {boolean} true
   */
  copyBlock(line, indent, rawUntilBlank) {
    this.endParagraph();
    this.settle(indent, line.depth, line.quote);
    this.output.push(line.raw);
    this.rawUntilBlank = rawUntilBlank;
    return true;
  }

  /**
   * @param {{ raw: string, ending: string, quote: string, depth: number, rest: string }} line
   * @param {number} indent
   * @param {string} text
   * @returns {boolean} true
   */
  startHtml(line, indent, text) {
    this.copyBlock(line, indent, false);
    const end = htmlEnd(text);
    if (end === undefined) {
      this.html = { end: null };
    } else if (!end.test(text)) {
      this.html = { end };
    }
    return true;
  }

  /**
   * A table starts at a line with a pipe at its start, or at a delimiter row under a paragraph line with a pipe.
   *
   * @param {{ raw: string, ending: string, quote: string, depth: number, rest: string }} line
   * @param {string} text
   * @returns {boolean}
   */
  startsTable(line, text) {
    if (this.paragraph === null) {
      if (!text.startsWith('|')) return false;
      this.output.push(line.raw);
      this.rawUntilBlank = true;
      return true;
    }
    const header = this.paragraph.lines.at(-1);
    if (!text.includes('|') || !TABLE_DELIMITER.test(text) || header === undefined || !header.body.includes('|')) {
      return false;
    }
    const delimiter = line.raw;
    this.paragraph.lines.pop();
    this.endParagraph();
    this.output.push(header.raw, delimiter);
    this.rawUntilBlank = true;
    return true;
  }

  /**
   * @param {{ raw: string, ending: string, quote: string, depth: number, rest: string }} line
   * @param {number} indent
   * @param {string} text
   * @returns {boolean} whether the line is a list item
   */
  readListItem(line, indent, text) {
    const marker = LIST_MARKER.exec(text);
    if (marker === null) return false;
    const [, mark, gap, content] = marker;
    const sibling = this.items.length > 0 && indent < (this.items.at(-1)?.contentColumn ?? 0);
    const interrupts = this.paragraph !== null && !sibling;
    if (interrupts && (content === '' || (/^\d/.test(mark) && parseInt(mark, 10) !== 1))) return false;
    const contentColumn = indent + mark.length + (gap.length > 4 ? 1 : Math.max(gap.length, 1));
    this.endParagraph();
    this.settle(indent, line.depth, line.quote);
    this.items.push({ contentColumn, depth: line.depth });
    if (content === '' || gap.length > 4) {
      this.output.push(line.raw);
      this.rawUntilBlank = content !== '';
      return true;
    }
    const nested = nestedContent(content, contentColumn);
    if (nested !== undefined) {
      this.items.push(...nested.items.map(({ contentColumn: column, depthAdded }) => ({
        contentColumn: column,
        depth: line.depth + depthAdded,
      })));
      this.paragraph = this.newParagraph(line.depth + nested.depthAdded);
      this.paragraph.add({
        raw: line.raw,
        body: nested.body,
        ending: line.ending,
        firstPrefix: `${line.quote}${' '.repeat(indent)}${mark}${gap}${nested.written}`,
        contPrefix: `${line.quote}${' '.repeat(contentColumn)}${nested.continued}`,
      });
      return true;
    }
    if (startsOtherBlock(content)) {
      this.output.push(line.raw);
      this.rawUntilBlank = needsRawBlock(content);
      const fence = FENCE.exec(content);
      if (fence !== null) {
        this.fence = { character: fence[1][0], length: fence[1].length, depth: line.depth, base: contentColumn };
      }
      return true;
    }
    const firstPrefix = `${line.quote}${' '.repeat(indent)}${mark}${gap}`;
    this.paragraph = this.newParagraph(line.depth);
    this.paragraph.add({
      raw: line.raw,
      body: content,
      ending: line.ending,
      firstPrefix,
      contPrefix: `${line.quote}${' '.repeat(contentColumn)}`,
    });
    return true;
  }

  /**
   * @param {{ raw: string, ending: string, quote: string, depth: number, rest: string }} line
   * @param {number} indent
   * @param {string} text
   */
  addProse(line, indent, text) {
    if (this.paragraph === null) this.paragraph = this.newParagraph(line.depth);
    const prefix = `${line.quote}${' '.repeat(indent)}`;
    this.paragraph.add({ raw: line.raw, body: text, ending: line.ending, firstPrefix: prefix, contPrefix: prefix });
  }

  /**
   * A paragraph in more than `MAX_CONTAINERS` quotes and list items is copied as it is when it ends, which keeps the
   * output stable for the mixtures that the line based reading does not tell apart on a second pass.
   *
   * @param {number} depth how many quotes the paragraph is in
   * @returns {Paragraph}
   */
  newParagraph(depth) {
    return new Paragraph(depth, depth + this.items.length > MAX_CONTAINERS);
  }

  /** @param {string} underline */
  copyParagraph(underline) {
    const raws = this.paragraph?.lines.map((entry) => entry.raw) ?? [];
    this.paragraph = null;
    this.output.push(...raws, underline);
  }

  endParagraph() {
    if (this.paragraph === null) return;
    const { lines, left } = this.paragraph;
    this.paragraph = null;
    this.output.push(...(left ? lines.map((entry) => entry.raw) : wrapParagraph(lines, this.width)));
  }

  finish() {
    this.endParagraph();
  }
}

/**
 * @typedef {{ raw: string, body: string, ending: string, firstPrefix: string, contPrefix: string }} ParagraphLine
 */

class Paragraph {
  /** @type {ParagraphLine[]} */
  lines = [];

  /**
   * @param {number} depth how many quotes the paragraph is in
   * @param {boolean} left whether it is left as it is
   */
  constructor(depth, left) {
    this.depth = depth;
    this.left = left;
  }

  /** @param {ParagraphLine} line */
  add(line) {
    this.lines.push(line);
  }
}

/**
 * @param {string} text
 * @param {boolean} interrupting whether a paragraph is open, which only some HTML blocks may interrupt
 * @returns {boolean}
 */
function isHtmlStart(text, interrupting) {
  if (!text.startsWith('<')) return false;
  if (/^<[!?]/.test(text)) return true;
  const name = /^<\/?([A-Za-z][A-Za-z0-9-]*)(?:[\s>]|\/>|$)/.exec(text)?.[1];
  if (name === undefined) return false;
  return !interrupting || BLOCK_TAGS.has(name.toLowerCase());
}

/**
 * The pattern of the line that closes an HTML block, or undefined when a blank line closes it.
 *
 * @param {string} text
 * @returns {RegExp | undefined}
 */
function htmlEnd(text) {
  if (text.startsWith('<!--')) return /-->/;
  if (text.startsWith('<?')) return /\?>/;
  if (text.startsWith('<![CDATA[')) return /\]\]>/;
  if (/^<!/.test(text)) return />/;
  if (/^<(?:pre|script|style|textarea)(?:[\s>]|$)/i.test(text)) return /<\/(?:pre|script|style|textarea)>/i;
  return undefined;
}

/**
 * The prose that a list marker holds in a container of its own, a quote or a list nested on the same line, as `- > text`
 * and `10. - text`. Deeper nesting on the line is not read: its prose is left as it is.
 *
 * @param {string} content the text after a list marker
 * @param {number} contentColumn where that text starts
 * @returns {{
 *   written: string,
 *   continued: string,
 *   items: { contentColumn: number, depthAdded: number }[],
 *   depthAdded: number,
 *   body: string,
 * } | undefined} what the first line and the continuation lines hold of the container, the list it opens, with its
 *   content column counted from the quote it is in, and the prose, or undefined where the text is no such container
 *   with prose in it
 */
function nestedContent(content, contentColumn) {
  const quote = /^>( ?)/.exec(content);
  const marker = LIST_MARKER.exec(content);
  if (quote !== null && isNestedProse(content.slice(quote[0].length))) {
    return {
      written: quote[0],
      continued: quote[0],
      items: [],
      depthAdded: 1,
      body: content.slice(quote[0].length),
    };
  }
  if (marker === null || marker[2].length < 1 || marker[2].length > 4 || !isNestedProse(marker[3])) return undefined;
  const length = marker[1].length + marker[2].length;
  return {
    written: content.slice(0, length),
    continued: ' '.repeat(length),
    items: [{ contentColumn: contentColumn + length, depthAdded: 0 }],
    depthAdded: 0,
    body: marker[3],
  };
}

/**
 * @param {string} text
 * @returns {boolean} whether the text is prose that is not indented as code and starts no other block
 */
function isNestedProse(text) {
  return text.trim() !== '' && !text.startsWith('    ') && !startsOtherBlock(text) && !/^[ ]*\t/.test(text);
}

/**
 * @param {string} content the text after a list marker
 * @returns {boolean} whether it opens a block that is not prose
 */
function startsOtherBlock(content) {
  return (
    /^[>|<]/.test(content) ||
    LIST_MARKER.test(content) ||
    ATX_HEADING.test(content) ||
    THEMATIC_BREAK.test(content) ||
    FENCE.test(content) ||
    REFERENCE_DEFINITION.test(content) ||
    /^\[\^[^\]]+\]:/.test(content)
  );
}

/**
 * @param {string} content
 * @returns {boolean} whether the lines after it belong to the same block, as of a quote, a table or an HTML block
 */
function needsRawBlock(content) {
  return !(
    ATX_HEADING.test(content) ||
    THEMATIC_BREAK.test(content) ||
    FENCE.test(content) ||
    REFERENCE_DEFINITION.test(content) ||
    /^\[\^[^\]]+\]:/.test(content)
  );
}

/**
 * The lines of a paragraph rewrapped, with their endings. A line that ends in a hard break ends its segment, which is
 * wrapped alone.
 *
 * @param {ParagraphLine[]} lines
 * @param {number} width
 * @returns {string[]}
 */
function wrapParagraph(lines, width) {
  /** @type {string[]} */
  const output = [];
  /** @type {ParagraphLine[]} */
  let segment = [];
  /** @type {string[]} */
  let cores = [];
  /** @type {string[]} */
  let trailings = [];
  lines.forEach((line, index) => {
    const core = line.body.replace(/[ \t]+$/, '');
    const trailing = line.body.slice(core.length);
    const hardBreak = / {2,}$/.test(line.body) || /(?:^|[^\\])(?:\\\\)*\\$/.test(core);
    segment.push(line);
    cores.push(core);
    trailings.push(trailing);
    const last = index === lines.length - 1;
    if (!hardBreak && !last) return;
    const marker = hardBreak || last ? trailing : '';
    output.push(...wrapSegment(segment, cores, trailings, marker, width));
    segment = [];
    cores = [];
    trailings = [];
  });
  return output;
}

/**
 * @param {ParagraphLine[]} segment
 * @param {string[]} cores
 * @param {string[]} trailings the white space that each line of the segment ends with
 * @param {string} marker what is written after the last line: a hard break or the trailing space of the paragraph
 * @param {number} width
 * @returns {string[]}
 */
function wrapSegment(segment, cores, trailings, marker, width) {
  const first = segment[0];
  const last = segment[segment.length - 1];
  const tokens = tokensOf(joinedProse(cores, trailings));
  const broken = breakLines(tokens, lengthOf(first.firstPrefix), lengthOf(first.contPrefix), width);
  const breakEnding = first.ending === '' ? '\n' : first.ending;
  return broken.map((words, index) => {
    const prefix = index === 0 ? first.firstPrefix : first.contPrefix;
    const isLast = index === broken.length - 1;
    return `${prefix}${words}${isLast ? marker : ''}${isLast ? last.ending : breakEnding}`;
  });
}

/**
 * The lines of a segment joined by a space. Where the join lies inside an inline code span, the white space the line
 * ended with stays, since the line ending becomes a space after it and the content of a span is never changed.
 *
 * @param {string[]} cores the lines without their trailing white space
 * @param {string[]} trailings the white space each line ended with
 * @returns {string}
 */
function joinedProse(cores, trailings) {
  let text = cores[0];
  /** @type {{ start: number, trailing: string }[]} */
  const joins = [];
  for (let index = 1; index < cores.length; index += 1) {
    joins.push({ start: text.length, trailing: trailings[index - 1] });
    text += `${trailings[index - 1]} ${cores[index]}`;
  }
  const inside = protectedSpaces(text);
  for (const { start, trailing } of joins.reverse()) {
    if (inside.has(start + trailing.length)) continue;
    text = `${text.slice(0, start)} ${text.slice(start + trailing.length + 1)}`;
  }
  return text;
}

/**
 * The text cut at its single spaces, except where a break is not made: inside a code span, inside a link destination
 * or an inline HTML tag, and at a run of two or more spaces, which stays whole inside a token.
 *
 * @param {string} text
 * @returns {string[]}
 */
function tokensOf(text) {
  const protectedAt = protectedSpaces(text);
  /** @type {string[]} */
  const tokens = [];
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] !== ' ' || protectedAt.has(index) || text[index - 1] === ' ' || text[index + 1] === ' ') continue;
    tokens.push(text.slice(start, index));
    start = index + 1;
  }
  tokens.push(text.slice(start));
  return tokens;
}

/**
 * The indexes of the characters of the text that lie inside a code span, a link destination or an inline HTML tag.
 *
 * @param {string} text
 * @returns {Set<number>}
 */
function protectedSpaces(text) {
  /** @type {Set<number>} */
  const inside = new Set();
  /** @param {number} from @param {number} to */
  const protect = (from, to) => {
    for (let index = from; index < to; index += 1) inside.add(index);
  };
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (character === '\\') {
      index += 2;
    } else if (character === '`') {
      index = protectedCodeSpan(text, index, protect);
    } else if (character === ']' && text[index + 1] === '(') {
      index = protectedDestination(text, index + 1, protect);
    } else if (character === '<') {
      INLINE_TAG.lastIndex = index;
      const tag = INLINE_TAG.exec(text);
      if (tag === null) {
        index += 1;
      } else {
        protect(index, index + tag[0].length);
        index += tag[0].length;
      }
    } else {
      index += 1;
    }
  }
  return inside;
}

/**
 * @param {string} text
 * @param {number} start where a run of backticks starts
 * @param {(from: number, to: number) => void} protect
 * @returns {number} where the scan goes on
 */
function protectedCodeSpan(text, start, protect) {
  let runEnd = start;
  while (text[runEnd] === '`') runEnd += 1;
  const run = runEnd - start;
  let search = runEnd;
  while (search < text.length) {
    if (text[search] !== '`') {
      search += 1;
      continue;
    }
    let closeEnd = search;
    while (text[closeEnd] === '`') closeEnd += 1;
    if (closeEnd - search === run) {
      protect(start, closeEnd);
      return closeEnd;
    }
    search = closeEnd;
  }
  return runEnd;
}

/**
 * @param {string} text
 * @param {number} open the index of the `(` of `](`
 * @param {(from: number, to: number) => void} protect
 * @returns {number} where the scan goes on
 */
function protectedDestination(text, open, protect) {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    if (text[index] === '\\') index += 1;
    else if (text[index] === '(') depth += 1;
    else if (text[index] === ')') {
      depth -= 1;
      if (depth === 0) {
        protect(open, index + 1);
        return index + 1;
      }
    }
  }
  return open + 1;
}

/**
 * Whether a line may start with the token without Markdown reading it as the start of a block.
 *
 * @param {string} token
 * @returns {boolean}
 */
function mayStartLine(token) {
  if (/^(?:[-+*]|\d{1,9}[.)]|#{1,6})(?: |$)/.test(token) || /^[-*_=]+ *$/.test(token)) return false;
  if (/^(?:>|\||`{3}|~{3})/.test(token)) return false;
  if (/^\[\^?[^\]]*\]:/.test(token)) return false;
  const name = /^<\/?([A-Za-z][A-Za-z0-9-]*)/.exec(token)?.[1];
  if (/^<[!?]/.test(token)) return false;
  return name === undefined || !BLOCK_TAGS.has(name.toLowerCase());
}

/**
 * @param {string[]} tokens
 * @param {number} index a token other than the first
 * @returns {boolean}
 */
function mayBreakBefore(tokens, index) {
  return mayStartLine(tokens[index]) && !tokens[index - 1].endsWith('\\');
}

/**
 * The tokens filled into lines greedily, where a line is no longer than the width where a break is possible.
 *
 * @param {string[]} tokens
 * @param {number} firstPrefixLength
 * @param {number} continuationPrefixLength
 * @param {number} width
 * @returns {string[]}
 */
function breakLines(tokens, firstPrefixLength, continuationPrefixLength, width) {
  /** @type {string[]} */
  const lines = [];
  let start = 0;
  while (start < tokens.length) {
    const prefixLength = lines.length === 0 ? firstPrefixLength : continuationPrefixLength;
    let end = start;
    let length = prefixLength + lengthOf(tokens[start]);
    while (end + 1 < tokens.length && length + 1 + lengthOf(tokens[end + 1]) <= width) {
      end += 1;
      length += 1 + lengthOf(tokens[end]);
    }
    end = allowedEnd(tokens, start, end);
    lines.push(tokens.slice(start, end + 1).join(' '));
    start = end + 1;
  }
  return lines;
}

/**
 * The last token of a line that holds tokens from `start` to `fit` at most, moved back to an earlier space where the
 * break after `fit` is not allowed, and forward to the next allowed one where none is earlier.
 *
 * @param {string[]} tokens
 * @param {number} start
 * @param {number} fit
 * @returns {number}
 */
function allowedEnd(tokens, start, fit) {
  if (fit + 1 >= tokens.length) return fit;
  for (let end = fit; end >= start; end -= 1) {
    if (end + 1 >= tokens.length || mayBreakBefore(tokens, end + 1)) return end;
  }
  for (let end = fit + 1; end + 1 < tokens.length; end += 1) {
    if (mayBreakBefore(tokens, end + 1)) return end;
  }
  return tokens.length - 1;
}
