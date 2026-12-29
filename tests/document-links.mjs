// The links between the kit's documents, judged against the headings each holds. Pure: these take the texts of the
// documents and return data, and read no file.

import { posix } from 'node:path';

import { headings, outsideFences } from './markdown.mjs';

// An inline code span, or a link whose text may hold inline code and wrap over lines. The alternation is tried at
// each position, so a span outside a link swallows any link written inside it.
const CODE_OR_LINK = /(`+)[\s\S]*?\1|(?<!!)\[((?:[^[\]`]|`[^`]*`)*)\]\(([^)\s]*)\)/g;

function anchorOf(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _-]/gu, '')
    .replace(/ /g, '-');
}

// The anchors GitHub gives the headings of a text, in order, a repeat taking `-1`, `-2` and so on.
export function headingAnchors(text) {
  const seen = new Map();
  return headings(text).map(({ title }) => {
    const anchor = anchorOf(title);
    const count = seen.get(anchor) ?? 0;
    seen.set(anchor, count + 1);
    return count === 0 ? anchor : `${anchor}-${count}`;
  });
}

// The links `[text](target)` of a text outside fenced and inline code. An image is not a link.
export function markdownLinks(text) {
  return [...outsideFences(text).matchAll(CODE_OR_LINK)]
    .filter((match) => match[3] !== undefined)
    .map((match) => ({ text: match[2], target: match[3] }));
}

// The document a link of `name` leads to, however its path is written.
export function linkedName(path, name) {
  return path === '' ? name : posix.normalize(path);
}

// What is wrong with each link of `documents`, a map of a name to its text, that names a document of `names` or a
// bare anchor. A document of `names` missing from `documents` does not exist.
export function linkFaults(documents, names) {
  const anchors = new Map(Object.entries(documents).map(([name, text]) => [name, new Set(headingAnchors(text))]));
  return Object.entries(documents).flatMap(([name, text]) =>
    markdownLinks(text).flatMap((link) => {
      const [path, anchor] = link.target.split('#');
      const target = linkedName(path, name);
      if (!names.includes(target)) return [];
      const written = `[${link.text}](${link.target})`;
      if (!anchors.has(target)) return [`${name}: ${written} finds no document ${target}`];
      if (anchor === undefined || anchors.get(target).has(anchor)) return [];
      return [`${name}: ${written} finds no heading ${anchor} in ${target}`];
    }),
  );
}

// What is wrong with each link of `documents` to a Markdown file that `exists` does not know, whatever the set of
// linkFaults holds.
export function missingDocuments(documents, exists) {
  return Object.entries(documents).flatMap(([name, text]) =>
    markdownLinks(text).flatMap((link) => {
      const [path] = link.target.split('#');
      const isLocalMarkdown = path.endsWith('.md') && !path.includes('://');
      if (!isLocalMarkdown || exists(linkedName(path, name))) return [];
      return [`${name}: [${link.text}](${link.target}) finds no file ${path}`];
    }),
  );
}
