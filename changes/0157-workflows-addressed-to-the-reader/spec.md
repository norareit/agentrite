# 0157 Workflows addressed to the reader

## Context

The human means to publish `WORKFLOWS.md` as documentation on the kit's website, and finds three things in its way.
The table of how the ways combine has seven rows and seven columns, nearly every cell of which says yes, so the few
pairs that do not combine are hard to find. Each way's section repeats three subheadings, "What it gives you", "What
the project sets up" and "One unit, from approval to merge", that read long for what they head. And the steps
describe what happens rather than tell the reader what to do, as step 1 of the base flow says that the specifier
writes the spec "in a session of a harness started with the role as its agent".

The section "With several reviewers" also shows an implementer on Claude Sonnet in Claude Code reviewed by Claude Opus
in Claude Code, against the rule that a unit is reviewed by another model in another harness. The website's animation
of the workflows will take its models from the document, so the example is corrected in the kit.

## Requirements

- R1: The title of `WORKFLOWS.md` is "Workflows". The file keeps its name
- R2: The section "How the ways combine" holds no table. It says in prose that every way combines with every other,
  except that variants and two agents on one unit need the sandbox, and that the sandbox without the change process
  combines only with two agents on one unit. Each way it names links to that way's section
- R3: Each way's section has the subheadings "Use it when", "Set up" and "Steps", in that order, in place of "What it
  gives you", "What the project sets up" and "One unit, from approval to merge". The text under "Use it when" reads
  as when a reader uses the way, and under "Set up" as what the reader sets up for it
- R4: The document speaks to the reader as "you". Each numbered step of a "Steps" subheading, and of the section
  "Combinations", opens with a verb in the imperative that tells the reader what to do. Step 1 of the base flow tells
  the reader to start the specifier with `claude --agent specifier`, or to ask any Claude Code session to act as the
  specifier, and a step that starts another role tells the reader to start it in the same manner
- R5: Every command, definition and link that `WORKFLOWS.md` holds before the unit is still in it, but for the change
  of R9, and what it says each way gives, sets up and runs, and what each way combines with and why, keeps its
  meaning. The table of the ways, the sections of the ways with their headings, and the section "Combinations" are
  kept
- R6: The row of `WORKFLOWS.md` in "The documents" of `AGENTS.md` keeps its question, and says that what goes in it
  is the table of the ways, the exceptions to how the ways combine, and a section per way with when to use it, what
  to set up and its steps, and the section of combinations
- R7: The tests of `WORKFLOWS.md` check the title of R1, that "How the ways combine" holds no table, the subheadings
  of R3 in their order for each way, and that each numbered step of R4 opens with a verb in the imperative
- R8: No way's section has a "Combines with" subheading. What those subheadings say today that R2 does not, the
  reason each pair does not combine, that `--connect` with `--variant` joins the container of a variant, and that
  `--connect` takes the branch of the sandbox without the change process, is in the section "How the ways combine"
  (was BTR1)
- R9: The reviewer that "With several reviewers" shows on `claude` with the model `claude-opus-5-5` runs on `agy` with
  the model `gemini-4-neon`, in the command of the review by hand and in the step of both definitions, where it keeps
  the effort `high`. A test checks that no step of a reviewer in a definition `WORKFLOWS.md` shows runs on the harness
  of a step of the implementer in the same definition

## Decisions

- The supported usage: a reader of `WORKFLOWS.md`, in the package, on GitHub or on the kit's website, who chooses a
  way of using the kit and follows its steps. The requirements hold for the document as the repository holds it
- The section "How the ways combine" keeps its heading and its place, with the exceptions in place of the table. The
  website may link to it by its anchor
- The exceptions are stated as the table states them today, and nothing about the combinations changes: the cells that
  say "No" are those of the sandbox without the change process with every way but two agents, and those that say
  "Needs it" are variants and two agents on the sandbox. A cell's reason, as that a project with no change process has
  no roles, moves with the rest of the "Combines with" subheadings into that section, as R8 gives
- "Use it when" and "Set up" replace headings whose text is already partly in this form, as the sentence each section
  has on what the way fits. The text is reworded to suit the new heading, which keeps its meaning as R5 requires
- "Steps" names the subheading of the sandbox without the change process too, which runs a branch and no unit, so the
  heading no longer says "One unit" where there is none
- The step that tells the reader to start a role names Claude Code, as the commands of the document already do with
  `claude`. The reader of another harness finds how to start a role in "Commands" and "Setup" of the references the
  document links to
- The file keeps the name `WORKFLOWS.md`, since `package.json`, `README.md`, `AGENTS.md`, the tests and links of other
  documents name it, and only the title the reader sees was asked to change
- The tests of unit 0126 that check the table of combinations and the four parts are changed to R7, since R2, R3
  and R8 of this unit replace R3 and the four parts of R2 of unit 0126
- The human took BTR1: what the ways combine with is said once, in "How the ways combine", rather than there and again
  in each way's section
- The Gemini reviewer is given as the model `gemini-4-neon` with the effort `high`, as the other reviewers of the
  section are, rather than as `gemini-4-neon-high` with no effort, as this repository's `orchestrator.project.json`
  gives it. `npx agentrite run` and the orchestrator pass an effort to `agy`, so the step keeps the form of its
  neighbours and only its harness and model change
- The review-merger of the section stays on `claude` with `claude-opus-5-5`. It merges reviews and reviews nothing, so
  the rule on the reviewer's model and harness does not bind it

## Non-goals

- The kit's website, and how it shows `WORKFLOWS.md`. That is in another repository
- The names of the ways, which stay as the table of the ways and the headings of their sections give them
- Speaking to the reader in the other documents, as `SANDBOX.md`, `ORCHESTRATOR.md` and `SETUP.md`
- `CHANGELOG.md`, which is written at the release
- The same pair of an implementer and a reviewer on `claude` in the examples of "The definition" of `ORCHESTRATOR.md`,
  as BTR2 gives

## Beyond the request

1. BTR1: taken, now R8
2. Change the reviewer on `claude` with `claude-opus-5-5` to `agy` with `gemini-4-neon` in the two examples of
   several reviewers in `ORCHESTRATOR.md` too, which pair it with an implementer on `claude` as `WORKFLOWS.md` does.
   It costs two lines of that document. Without it, `ORCHESTRATOR.md` keeps showing a pair that breaks the rule, and
   a reader who copies that definition has the unit reviewed in the harness that built it
