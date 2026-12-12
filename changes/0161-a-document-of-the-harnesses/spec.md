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
    * **Hosts**: the hosts the allowlist admits in a project that names it, each with what it is for, and the hosts it
      asks for that the kit does not admit, where one is known
    * **Its version in the sandbox**: where the image's version comes from, and the build argument that holds it, or
      that none does
    * **Running it**: how a run starts in a role, what `--skip-permissions` and `--effort` give it, and what a model is
      named like
    * **What is particular to it**: what a developer meets with this harness and not with the others, as a question it
      asks once, what it sends where, its vendor's terms where the kit's use depends on them, a bell or a status line it
      lacks, and its limits that a unit recorded and a developer meets
3. What `HARNESSES.md` says of a harness is true of the kit as it is: every host of requirement 2 is a host the
   harness's module gives, with none left out, and every file, option and command is the one the kit uses
4. The text that is about one harness alone moves into its section, and leaves the document it was in, which points to
   `HARNESSES.md` where the reader of that place needs it:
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
   where it is now
7. Every link and every reference by a section's name to a place that moved, in the documents, the instruction files,
   the messages the kit's commands print and the notes of a start, names the place it is at now
8. "The harnesses" of `README.md` keeps its list and points to `HARNESSES.md`, and "The documents" of `README.md` has
   its line. "What is here" of `README.md` names the file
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
* **Moved, not copied.** The human's approval of this unit approves moving the text of requirement 4 out of `SETUP.md`
  and `SANDBOX.md`. A copy was rejected: two places that say how Junie gets its token drift apart, and the documents say
  each thing once. Leaving the text and only pointing to it from `HARNESSES.md` was rejected: the new document would
  then be a list of links, and the reader would still read four documents
* **Only what is about one harness moves.** A section such as "The bell" says one thing of the sandbox and names each
  harness in a sentence. Cutting it into six sections would lose the reader who asks how the bell is turned on. So the
  rule is by the text: an entry, a paragraph or a row that is about one harness moves, and a sentence within a text
  about the sandbox stays
* **The same headings in every section.** A reader who compares two harnesses finds the same things at the same place,
  and a harness that has nothing under a heading says so, so that a missing statement is seen as one
* **`SANDBOX.md` keeps its failures.** A failure a reader recovers from stays an entry of "When something goes wrong"
  and is described nowhere else, as `AGENTS.md` rules, also when it is of one harness
* **Built before 0160.** Copilot CLI's text is then written once, in its section. Requirement 18 of unit 0160 is revised
  before that unit's approval, to place in `HARNESSES.md` what it now places in `SETUP.md` and `SANDBOX.md`
* **The hosts are checked by the reviewer, not by a test.** Requirement 3 is checked against the modules at the review.
  A test of it is item 1 of "Beyond the request"

## Non-goals

* A change to what the kit does with any harness
* Rewriting the sections that stay, or shortening them
* The text of "Adding a harness" of `CONTRIBUTING.md` beyond requirement 11
* Advice on which harness or model to choose
* How a harness is installed on the host, which is its vendor's to say

## Beyond the request

1. **A test that ties the hosts of `HARNESSES.md` to the modules.** It fails when a section names a host its harness's
   module does not give, or leaves one out. It costs a reader of the document's tables in the tests and a fixed form of
   the hosts table. Without it, a unit that adds a host and forgets the document is caught at the review or by a reader,
   and the document is wrong until then
2. **A line per harness on installing it on the host**, with the vendor's command or a link to its page. It costs six
   lines that go stale as the vendors change their installers. Without it, a developer finds the vendor's page
   themselves
