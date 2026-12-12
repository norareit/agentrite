// How the tests read the Markdown of the kit's documents: its fenced code, headings, sections and tables. Pure: these
// take a text and return data, and read no file.

const FENCE = /^\s*(```|~~~)/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const DELIMITER_ROW = /^\|(\s*:?-+:?\s*\|)+\s*$/;

// The text with every line of a fenced code block, fences included, blanked, so that line numbers keep.
export function outsideFences(text) {
  let fenced = false;
  return text
    .split('\n')
    .map((line) => {
      if (FENCE.test(line)) {
        fenced = !fenced;
        return '';
      }
      return fenced ? '' : line;
    })
    .join('\n');
}

// The headings of a text outside fenced code, in order, each with its level and the number of its line, from 0.
export function headings(text) {
  return outsideFences(text)
    .split('\n')
    .flatMap((line, index) => {
      const match = HEADING.exec(line);
      return match ? [{ level: match[1].length, title: match[2], index }] : [];
    });
}

// The text before the first `##` heading, and each `##` section with its title and the text below its heading.
export function sections(text) {
  const lines = text.split('\n');
  const starts = headings(text).filter(({ level }) => level === 2);
  return {
    opening: lines.slice(0, starts[0]?.index).join('\n'),
    sections: starts.map(({ title, index }, position) => ({
      title,
      text: lines.slice(index + 1, starts[position + 1]?.index).join('\n'),
    })),
  };
}

// The cells of the rows of the first table of a text, its header and delimiter row left out.
export function firstTableRows(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith('|'));
  if (!DELIMITER_ROW.test(lines[start + 1] ?? '')) return [];
  const end = lines.findIndex((line, index) => index > start && !line.startsWith('|'));
  return lines
    .slice(start + 2, end === -1 ? undefined : end)
    .map((line) => line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim()));
}
