import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { wrapMarkdown } from '../scripts/agentrite-wrap.mjs';
import { assertJudged, changedBlock } from './wrap-judge.mjs';

const PROSE = Array(30).fill('word').join(' ');

const FIXED_DOCUMENTS = [
  '- > a\n  >     > literal\n> separate\n',
  `> 10. intro\n>\n>     > start\n>     ${PROSE}\n`,
  `> 10. intro\n>\n>     > ${PROSE}\n`,
  `> 10. intro\n>\n>     > start\n${PROSE}\n`,
  `- > > short\n- ${PROSE}\n`,
  `> - a\n\n  > > ${PROSE}\n`,
  `- > 10. > ${PROSE}\n`,
  `1. item\n\n       ${PROSE}\n`,
  `- a\n\n      ${PROSE}\n`,
  `# ${PROSE}\n    ${PROSE}\n`,
  `Title ${PROSE}\n===\n\n${PROSE}\n---\n`,
  `| a | ${PROSE} |\n|---|---|\n| ${PROSE} | b |\n`,
  `\`\`\`\n${PROSE}\n\`\`\`\n${PROSE}\n`,
  `    ${PROSE}\n\n${PROSE}\n`,
  `${PROSE}  \n${PROSE}\\\n${PROSE}\n`,
  `a \`code span with spaces ${PROSE}\` end\n`,
  `[link](http://x.y/a "title ${PROSE}") ${PROSE}\n`,
  `<https://example.com/a?${'b'.repeat(130)}> ${PROSE}\n`,
  `${PROSE} <b class="x y">tag</b> ${PROSE}\n`,
  `${'word'.repeat(40)} ${PROSE}\n`,
  `- <!-- x\n> <div>\n> <!-- y -->\n> > ${PROSE}\n`,
  `See [file](<dir/file) ${PROSE}>) now.\n`,
  `See ![file](<dir/file) ${PROSE}>) now.\n`,
  ['- ```', '- ```', `  ${PROSE}`, '  ```', ''].join('\n'),
  `See <span title="a > ${PROSE}">text</span> now.\n`,
  `${PROSE}\nRemaining heading\n---\n`,
  `See [word](/a "the ) ${PROSE}").\n`,
  `See [word](/a 'the ) ${PROSE}').\n`,
  `See [word](/a (the \\) ${PROSE})).\n`,
  `See ![word](/a "the ) ${PROSE}").\n`,
  `See ![word](/a 'the ) ${PROSE}').\n`,
  `See ![word](</a b> "the ) ${PROSE}").\n`,
  `See [word](/docs "Step 2) Review\nUse this checklist ${PROSE}").\n`,
  `See ![word](/img 'Step 2) Review\nUse this checklist ${PROSE}').\n`,
  `See [word](/docs "Step 2) Review\nUse this checklist ${PROSE}").\n\n${PROSE}\n`,
  `See [word](/docs "Step 2) ${PROSE}"\n).\n`,
  `See ![word](/img 'Step 2) ${PROSE}'\n).\n`,
  `- <!-- ${PROSE}\n- - <p>${PROSE}\n> <div>${PROSE}\n> <!-- ${PROSE} --> ${PROSE}\n> > ${PROSE}\n`,
];

test('the fixed documents render the same after the breaking and are stable', () => {
  for (const text of FIXED_DOCUMENTS) {
    for (const width of [40, 100, 120]) assertJudged(text, width);
  }
});

/** Documents that a fuzz run of millions of them found to differ, each minimal, wrapped at a width of 5. */
const FOUND_BY_FUZZING = [
  "-\n  `\n  +\n   c `\n",
  "+ -\n      # `\n```y`\n    - x y```\n",
  "`\n1.\n0.\n    * ` ` `\n",
  "d\n    ```\n```\n\nd `end\n",
  ">2) |\n\n   `\n    -\n x ` `\n",
  "+\n  >+     \\\ne\n\n    = e e\n",
  "+ 1. \\\n      #\ne\n\n    = e e\n",
  "+ 1.\n      #\ne\n\n    = e e\n",
  "+ 1. `\n      #\ne\n\n    = e e\n",
  "+     1.\n      \\\ne\n\n    = e e\n",
  "* -   -# x\n0.\n    - x c\n",
  "+ 10. < \\\n0.     `\nm s===\n",
  "c\n- 1. >     )\n``\n    -     `\n x `<a\n",
  "0. >#\n`\n    1. ; `\n",
  "-\n  >>     .\n\\\n\n    1. u `\n",
  "-\n    >=<!--\n' -->>\n",
  ">1. c\n    # <!-- >\n' -->~\n",
  "|\n0.\n0.     `\n  x y`\n",
  "+\n    0.     #\n``\n    1. e ``\n",
  "1. >\n    -     b\na\n\n    < \\\n",
  ">     \n* \\\n\n    ~~~\n  =- `\n",
  "<b\n+ |\n\n    <!--\n  ` ` '\n",
  "|\n>2) \" '\n\n    `\nu v) '\n",
  "0.\n   -\n       >`\n ` ` `\n",
  ">y ` #\n\t>-\n",
  ">\\\nc\n>     c<!--\n\" -->=\n",
  ">)\n--\n>     `\n ) > `\n",
  ">`\nd\n>     d\n d `nd\n",
  ">1.     >\n>     |<!--\nv> -->\n",
  "+ >)<!--\n    1.\n\\\n\n    - m s\n",
  "-\n  >~~~\n><n e=\"\nd \">n>\n",
  ">1. \\\n\"\n>     |<!--\nv> -->\n",
  ">    0. >)<!--\nd -->>\n",
  "<e\n*     >\n\n    ~~~\n  b ``\n",
  "* `\n  >     \\\ne\n\n    < c\n",
  "0.\n    - >     \"\nx\n\n    < ->\n",
  ">- `\n    #\n   d `\n",
  "0.     >\n       <\n.\n\n    < ;\n",
  "1. ---\n->\n   ~~~\nd ?> y\n",
  "`\n0.     #\n v ` `\n",
  " >  * ```\n>    - x \\\n",
  "+\n    #\nx\n\n    < c\n",
  ";\t\n-\n    - x \\\n",
  "b\t\n0.     \\\n\n    <tp:> \\\n",
  "--\t\n    >     `\n = = `\n",
  "<!--\n1. ~~~-->\n   ~~~\n\nta eta\n",
  "1. t\n   =\ny\n   ```\nd word\n",
  "-     \\\n      .\n`\n\n    - \" \"\n",
  "1.\n    >\n.\n\n    - ' x\n",
  "0. y\n<\t\n\n    -<!--\n. -->#\n",
  "#\n0. y\n\n    -<!--\n. -->#\n",
  "c\n0. # ``\n0. ; ``\n",
  "`y`\n    + # ```\n ` ``` ` `\n",
  "``` ```\n    #\t`\n x ` y\n",
  "- `\n  #\n\"\n\n    ``` ``` x\n",
  "    e\n0.     c\n\\\n\n    <tp:> s\n",
  "|\n    #\n0. <\n\n    <tp:> y\n",
  "+ |\n\t\n.\n\n    1. u \\\n",
  ">*\n  `` ``\n    -     ``\n y ``\\\n",
  "-\t)\n\n    >`\n x `\">\n",
  "+\n    \t)\n.\n\n    1. u \\\n",
  "1. d\n|\n    <div>\n   d n\n",
  "1.\t   x\n\n    <e>\n   y b\n",
  "- `\n      -     .<!--\nb -->:\n",
  "-     e\n\n    >` ``\n s `v>\n",
  "- .\n\n    >`\n ; ` `\n",
  "+ -     `\n      <<!--\n** -->\n",
  "+ >+     `\n**\n\n    1. d )\n",
  "e\n+ >     `\n**\n\n    1. d )\n",
  "- =\nc\n\n    <e>\n  c (a\n",
  "+ +     `\n**\n\n    1. d )\n",
  "\\\n0.     `\n0. c `\n",
  "`y`\n    # `\n ' `--\n",
  "-     `\t\na\n\n    = n \\\n",
  "- a\n\n    `\n   -> `\n",
  "* >|\n      `\n a `\">\n",
  "0. >y<!--\nx -->-\n",
  "* >`\n      -     b\n ` ` `\n",
  "*\n  >     `\n`\n\n    < \\\n",
  "1. -\t ](\n'\n   +     `\n    - ` ` \"\n",
  "0.     `\n\\\n\n    < \\\n",
  "+\n    >     `\ne\n\n    < c\n",
  ">>d\n>     `\n d `nd\n",
  "`\t\n ` ` `\n",
  ")<!--\t\n) \\-->\n",
  "=\n    `\n ` ` `\n",
  "-     |<!--\n\\\n\n    2) e )\n",
  "\\\n    >`\n ` ` `\n",
  "+ # `\n**\n\n    1. d )\n",
  "c\n    *     `\n  x y`\n",
  ")\n    >``y`\n e `s*\n",
  "`\n1.     `\nx\n\n    - n \"\n",
  "1.\n       |<!--\n`\n\n    - x c\n",
  "-\n    ``\n   c ``\n",
  "0.\n    -     `\ny\n\n    1. v \\\n",
  "+     -\n\n    `\n   e `\n",
  "-   \t~\n    <!--\n  1. s y\n",
  "[1]:\n- +\n\n    <e>\n  i c>\n",
  "1.     ](\n`\n\n    0. ! \\\n",
  "* |`\nb\n    <pre\n\n  ** `\n",
  "-\n  0.\n    ```\n  * ` ` `\n",
  "- >  ~~~\n  >v c\n",
  "-\n  >\n    ```\n  * ` ` `\n",
  ">1.  >m \\\n    <n>\n: x y\\\n",
  "+     |\n\\\n\n    = = \\\n",
  ">-   >~ '\n    <b\n* b \"\\\n",
  "1.     |\nn\n\n    2) n v\n",
  "    ```\n```\n\nd word\n",
  "1.\t\n\n    =* \\\\\n",
  "- +\n    ~~~\n  ``\nb\n   e ``\n",
  "`y`\n0. ```\n m s```\n",
  ">  >~~~\n>>n '*\n",
  "```\n ```\n```\nu zeta\n",
  "> ```\n1.     a\n> ```\n>a mma\n",
  ">> ```\n    >\n>> ```\n>>) w.\n",
  "y [1]:\n+     '\n\n    - [1]:\nm s* >\n",
  " >- ```\n>   \" ;\n",
  "- ```\n`\n t `rd\n",
  ">  ~~~\n>> ' `\n",
  "> ```\n\n> ```\n>mu mu\n",
  "d word\n    - ```\n=\n",
  "`\n0. ~~~\n ) ` y\n",
  "> > ```\n>-     a\n> > ```\n>>a ta\n",
  "---\n~~~\n---\nd word\n",
  "- ~~~\n0. - d\n  <div\nrd -->\n",
  ">d ord\n>     >~~~\n>-\n",
  "- >~~~\n   >d d\n",
  "-  y\n- >\n      + d d\n",
  "  2) 2) y\n    + y .\n",
  "+\n  - 1.\nc\n\n    0. e \"\n",
  "- d\n0. e\n  ```\nd pre>\n",
  "-\n   ```\n)\n   ```\nd word\n",
  ">```\n    >\n>d an>\n",
  "- ```\n>     >\n  ```\nd word\n",
  "-\n  * >)\n  >     \" \\\\\n",
  ">+ >`y``y`\n>  >     s )\n",
  "    >```\n<p\n    >```\nd `end\n",
  "<!-->\n\na c<!-->\n",
  "2) <!--\n<pre -->\n\n(a b)>\n",
  "[^1]:n \"\n: `` \"\n[^1]\n",
  " ](` ) `\n",
  "](<!-- >) -->\n",
  "1. \n    word word word word word word\n",
  "> 1. \n    word word word word word word\n",
  "- >~~~\n>><e>\n>>+ d d\n",
  ">d end\n    #\n>-\n",
  "> > a\n      - b b b b b b b b b b\n",
];

test('the documents that fuzzing found differ no more, at a width of 5', () => {
  for (const text of FOUND_BY_FUZZING) assertJudged(text, 5);
});

const PREFIXES = [
  '', '> ', '>> ', '- ', '1. ', '10. ', '  ', '    ', '- > ', '> - ', '> 1. ', '>     > ', '  > ', '- - ', '   ',
  '> > ', '-  ', '1.  ', '>     ', '> 10. ', '- > > ', '      ',
];
const PARTS = [
  PROSE, 'short text', `a \`code span with spaces ${PROSE}\` end`, `[link](http://x.y/a b "title ${PROSE}")`,
  `${PROSE} <b class="x y">tag</b> ${PROSE}`, '', '```', '| a | b |', '|---|---|', 'Title', '===', '---', `- ${PROSE}`,
  `1. ${PROSE}`, `# ${PROSE}`, `${PROSE}\\`, `${PROSE}  `, `start \`${PROSE}`, `${PROSE}\` end`, `> ${PROSE}`,
  `<div>${PROSE}`, `[a]: http://x.y ${PROSE}`, `<!-- ${PROSE}`, `${PROSE} -->`, `<!-- ${PROSE} --> ${PROSE}`,
  `<pre>${PROSE}`, `${PROSE}</pre>`, '<script>', '</script>', '<style>', '</style>', '</div>', `<p>${PROSE}`,
  '<?php', '?>', '<![CDATA[', ']]>', '<!DOCTYPE html>',
];

/** A generator that gives the same numbers on every run, so that a failure can be reproduced. */
function generator(seed) {
  let state = seed;
  return (bound) => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    return state % bound;
  };
}

test('generated documents of lists, quotes, code, tables and headings render the same and are stable', () => {
  const next = generator(7);
  for (let run = 0; run < 6000; run += 1) {
    const lines = Array.from(
      { length: 1 + next(6) },
      () => PREFIXES[next(PREFIXES.length)] + PARTS[next(PARTS.length)],
    );
    assertJudged(`${lines.join('\n')}\n`, 40 + next(80));
  }
});

test('the Markdown files at the root of this repository render the same and keep every line with a pipe', () => {
  const root = join(import.meta.dirname, '..');
  for (const name of readdirSync(root).filter((entry) => entry.endsWith('.md'))) {
    const text = readFileSync(join(root, name), 'utf8');
    assertJudged(text, 120);
    const kept = new Set(wrapMarkdown(text, 120).split('\n'));
    for (const line of text.split('\n').filter((entry) => entry.includes('|'))) {
      assert.ok(kept.has(line), `${name}: ${line}`);
    }
  }
});

test('the helper finds a changed block among two identical ones', () => {
  const text = '```\na\n```\n\n```\na\n```\n';
  assert.equal(changedBlock(text, text), null);
  assert.deepEqual(changedBlock(text, '```\na\n```\n\n```\nb\n```\n'), ['```', 'a', '```']);
});
