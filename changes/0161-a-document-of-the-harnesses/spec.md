# 0161 A document of the harnesses

## Context

The kit knows five harnesses, and unit `0160-copilot-cli-as-a-harness`, a draft, adds a sixth. What a developer does to
use one of them, and what is particular to it, is spread over the documents by what the reader is doing there:

* `README.md` lists the harnesses and the name `init` takes for each
* `SETUP.md` says in "How the kit's instructions reach an agent" which file each harness reads, and holds "Giving Junie
  its token" and "Logging in to Antigravity CLI"
* `SANDBOX.md` says how each harness is logged in, in "Logging in", which hosts the allowlist admits for each, in
  "Reaching more hosts", how its version is chosen, in "Holding a harness version", what the status line and the bell
  are for each, where each keeps its files on the host, and what goes wrong with each
* `COMMANDS.md` says in `agentrite run` what the options give each harness

A developer who wants to know what one harness takes, as a token to make, a login, the hosts it opens and its limits,
reads four documents and picks its lines out of lists that name every harness. The token file of Copilot CLI showed it:
where it is made, where it is put, and what it opens are three places. The human wants one document, `HARNESSES.md`,
that says for each harness how its user configures it, which hosts it adds to the allowlist, and what is particular to
it.

## Requirements

1. `HARNESSES.md` at the root of the repository answers the question of a reader who has chosen a harness, or is
   choosing one: what do I do to use it with the kit, and what is particular to it? It opens with a table of the
   harnesses, each with its title, the name `init` and `harnesses` of `agentrite.json` take for it, and how it is logged
   in, in a few words, and holds one section per harness, in the order of the table
2. The section of a harness says, each under the same heading in every section and in the same order, and with "Nothing"
   where a harness has none:
    * **The files in the project**: the directory of its role wrappers, the file its instructions reach it through, and
      what `init` and `refresh` do with that file
    * **Logging in**: how it is logged in on the host as far as the kit depends on it, and in the sandbox, with every
      step the developer takes, as a token to make, the file it goes in and that file's mode, or the command to run and
      the code to enter, and where the login is kept
    * **Hosts**: the hosts the allowlist admits in a project that names it, each with what it is for, and apart from
      them the hosts a unit recorded it asking for that the kit does not admit
    * **Its version in the sandbox**: where the image's version comes from, and the build argument that holds it, or
      that none does
    * **Running it**: how a run starts in a role, what `--skip-permissions` and `--effort` give it, and what a model is
      named like
    * **What is particular to it**: what a developer meets with this harness and not with the others, as a question it
      asks once, what it sends where, its vendor's terms where the kit's use depends on them, a bell or a status line it
      lacks, and its limits that a unit recorded and a developer meets
3. What `HARNESSES.md` says of a harness is true of the kit as it is: the hosts a section gives as admitted are the
   hosts the harness's module gives, with none left out and none added, the hosts it gives as not admitted are in no
   module, and every file, option and command is the one the kit uses
4. The text below, which is about one harness alone, moves into its section, and leaves the document it was in, which
   points to `HARNESSES.md` where the reader of that place needs it. No other text moves:
    * "Giving Junie its token" and "Logging in to Antigravity CLI" of `SETUP.md`
    * the entries of "Logging in" of `SANDBOX.md` that each say how one harness is logged in, and the paragraph after
      them on what Codex and Junie trust and update
    * the rows of the table of "Reaching more hosts" of `SANDBOX.md` that a harness is admitted by, the row of the npm
      registry staying
5. The text that names several harnesses to say one thing of the sandbox, a command or the setting up stays where it is,
   as "Holding a harness version", "The status line", "The bell", "Where things are kept on the host" and "When
   something goes wrong" of `SANDBOX.md`, "How the kit's instructions reach an agent" of `SETUP.md` and the options of
   `agentrite run` in `COMMANDS.md`. `HARNESSES.md` says of a harness what requirement 2 asks in its own words, and
   points to those sections for the rest
6. No statement of the moved text is lost: each is in `HARNESSES.md` with its meaning, its exact commands, paths and
   hosts and its strength, and the unit's record accounts for every paragraph, entry and row that left a document, by
   where it is now. The one exception is a statement that an entry of "When something goes wrong" of `SANDBOX.md` makes
   already: `HARNESSES.md` points to the entry, and the record accounts for the statement by that entry
7. Whatever sends a reader to a document for text that moved sends them to `HARNESSES.md`: a link, a reference by a
   section's name and a reference by the document's name alone, in the documents, the instruction files, the templates,
   the messages the kit's commands print and the notes of a start. The note of a start without Junie's token, which
   names `SETUP.md` for making and placing the token, and the comment of the project's compose template that names
   `SANDBOX.md` for the hosts are two of them
8. "The documents" of `README.md` has a line for `HARNESSES.md`, and "What is here" of `README.md` names the file.
   `README.md` is not changed besides
9. `HARNESSES.md` is in the package: in `files` of `package.json` and in the test of the package's files
10. The table of the documents in `AGENTS.md` has a row for `HARNESSES.md`, with the reader's question of requirement 1
    and what goes in it, and the list under it says that a unit that adds a harness, or changes what a developer does to
    use one, the hosts it is admitted, or what is particular to it, changes `HARNESSES.md` in the same unit
11. "Adding a harness" of `CONTRIBUTING.md` names the section of `HARNESSES.md` among what a new harness takes, with the
    headings of requirement 2
12. The tests check that `HARNESSES.md` has a section for every harness of `HARNESSES` and for no other, that each
    section holds the headings of requirement 2 in their order, and that the links of the document resolve, as the test
    of the documents' links checks the others

## Decisions

* **Who reads it.** A developer of a project that uses the kit, who has chosen a harness or is choosing one. It is not
  for one who adds a harness to the kit, whose text is "Adding a harness" of `CONTRIBUTING.md`
* **Moved, not copied.** The human chose it, and the human's approval of this unit approves moving the text of
  requirement 4 out of `SETUP.md`
  and `SANDBOX.md`. A copy was rejected: two places that say how Junie gets its token drift apart, and the documents say
  each thing once. Leaving the text and only pointing to it from `HARNESSES.md` was rejected: the new document would
  then be a list of links, and the reader would still read four documents
* **Only what requirement 4 lists moves.** A section such as "The bell" says one thing of the sandbox and names each
  harness in a sentence. Cutting it into six sections would lose the reader who asks how the bell is turned on. The list
  of requirement 4 is complete, so that nothing moves by a reading of a rule. "OpenCode and the host's local providers"
  of `SANDBOX.md` is about OpenCode alone and stays, as the human decided: its reader is setting up the local model
  server, a part of the sandbox, and OpenCode's section points to it
* **The same headings in every section.** A reader who compares two harnesses finds the same things at the same place,
  and a harness that has nothing under a heading says so, so that a missing statement is seen as one
* **A failure is described in `SANDBOX.md` alone.** A failure a reader recovers from is an entry of "When something goes
  wrong" of `SANDBOX.md`, also when it is of one harness, and `HARNESSES.md` points to the entry and does not describe
  the failure again. So a statement of the moved text that such an entry already makes, as that a start without Junie's
  token goes on and the first run fails, is not written in `HARNESSES.md`
* **The hosts that are refused come from the units.** The modules hold the hosts the kit admits, and nothing in the code
  holds the ones it refuses. Those a section names are the ones a unit recorded a run asking for, as units 0129 and 0130
  did, and a section names none where no unit recorded one
* **No pointer under "The harnesses" of `README.md`.** `AGENTS.md` lets a unit that changes none of what the kit is
  change `README.md` by a line of the map of the documents, which requirement 8 adds, and by the table "What is here". A
  pointer beside the list of the harnesses would need an exception, and the line of the map serves the same reader
* **Built before 0160.** The human decided it. Copilot CLI's text is then written once, in its section. Requirement 18
  of unit 0160 asks for its section
* **The hosts are checked by the reviewer, not by a test.** Requirement 3 is checked against the modules at the review.
  A test of it is item 1 of "Beyond the request"
* **What the tests take for a section.** The tests of requirement 12 read a section as a line that starts with `## `
  outside fenced code, and a fence as a line that starts with three backticks, the forms in which the documents of this
  repository are written. A heading or a fence in another form that Markdown renders, as an indented one, one with a tab
  after its hashes, one with no title or one underlined by `=` or `-`, is outside what the tests must catch, and that
  the tests miss one is a limit of this unit and no failure of requirement 12. The same holds for the headings of
  requirement 2 and for a table

## Non-goals

* A change to what the kit does with any harness
* Rewriting the sections that stay, or shortening them
* The text of "Adding a harness" of `CONTRIBUTING.md` beyond requirement 11
* Advice on which harness or model to choose
* How a harness is installed on the host, which is its vendor's to say

## Beyond the request

1. **A test that ties the hosts of `HARNESSES.md` to the modules.** It fails when the hosts a section gives as admitted
   are not those of its harness's module, and does not read the hosts given as not admitted. It costs a reader of the
   document's tables in the tests and a fixed form of
   the hosts table. Without it, a unit that adds a host and forgets the document is caught at the review or by a reader,
   and the document is wrong until then
2. **A line per harness on installing it on the host**, with the vendor's command or a link to its page. It costs six
   lines that go stale as the vendors change their installers. Without it, a developer finds the vendor's page
   themselves
