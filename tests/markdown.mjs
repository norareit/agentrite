// How the tests read the Markdown of the kit's documents: its fenced code, headings, sections and tables. Pure: these
// take a text and return data, and read no file.

// A fence, with the run of its character and what follows it on the line.
const FENCE = /^\s*(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const UNDERLINE = /^ {0,3}(=+|-+)\s*$/;
// A line that a line of `=` or `-` below it turns into a heading: no heading, quote, table row or list item.
const PARAGRAPH = /^ {0,3}(?![#>|=]|[-*+]\s|\d+[.)]\s|-+\s*$)(\S.*?)\s*$/;
const DELIMITER_ROW = /^\|(\s*:?-+:?\s*\|)+\s*$/;

// Each line with what its fence marks: null outside fenced code, 'fence' on a fence itself, and inside a block the
// language its opening fence names, which may be empty.
export function fenceLines(lines) {
  let open = null;
  return lines.map((line) => {
    const [, run, rest] = FENCE.exec(line) ?? [];
    if (open === null) {
      // A run of backticks that another backtick follows on its line is inline code.
      if (run === undefined || (run.startsWith('`') && rest.includes('`'))) return { line, fence: null };
      open = { run, language: /^\s*(\w*)/.exec(rest)[1] };
      return { line, fence: 'fence' };
    }
    if (run?.startsWith(open.run) && rest.trim() === '') {
      open = null;
      return { line, fence: 'fence' };
    }
    return { line, fence: open.language };
  });
}

// The text with every line of a fenced code block, fences included, blanked, so that line numbers keep.
export function outsideFences(text) {
  return fenceLines(text.split('\n'))
    .map(({ line, fence }) => (fence === null ? line : ''))
    .join('\n');
}

// The headings of a text outside fenced code, in order, each with its level, the number of the line of its title,
// from 0, and the number of lines it takes.
export function headings(text) {
  const lines = outsideFences(text).split('\n');
  return lines.flatMap((line, index) => {
    const match = HEADING.exec(line);
    if (match) return [{ level: match[1].length, title: match[2], index, length: 1 }];
    const title = PARAGRAPH.exec(line)?.[1];
    const underline = UNDERLINE.exec(lines[index + 1] ?? '')?.[1];
    if (title === undefined || underline === undefined) return [];
    return [{ level: underline.startsWith('=') ? 1 : 2, title, index, length: 2 }];
  });
}

// The text before the first `##` heading, and each `##` section with its title and the text below its heading.
export function sections(text) {
  const lines = text.split('\n');
  const starts = headings(text).filter(({ level }) => level === 2);
  return {
    opening: lines.slice(0, starts[0]?.index).join('\n'),
    sections: starts.map(({ title, index, length }, position) => ({
      title,
      text: lines.slice(index + length, starts[position + 1]?.index).join('\n'),
    })),
  };
}

// The cells of a row of a table, an escaped pipe being part of its cell.
function cells(row) {
  return row.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim());
}

// The cells of the rows of the first table of a text outside fenced code, its header and delimiter row left out. A
// table renders only with a delimiter row of as many cells as its header.
export function firstTableRows(text) {
  const lines = outsideFences(text).split('\n');
  const start = lines.findIndex((line) => line.startsWith('|'));
  const delimiter = lines[start + 1] ?? '';
  if (!DELIMITER_ROW.test(delimiter) || cells(delimiter).length !== cells(lines[start]).length) return [];
  const end = lines.findIndex((line, index) => index > start && !line.startsWith('|'));
  return lines.slice(start + 2, end === -1 ? undefined : end).map(cells);
}
