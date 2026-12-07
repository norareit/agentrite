# 0141 A Junie step reaches the orchestrator from a terminal

## Context

A run of the orchestrator started from a terminal reads nothing of a step of Junie. The run of unit 0139 stopped
twice at its Junie reviewer, and ran through only when it was resumed without a terminal.

### Observed behavior

The orchestrator was started from the developer's terminal, as `./sandbox.sh 0139 npm run kit -- orchestrate 0139
--resume --skip-permissions`, with and without `--follow`. The Junie reviewer step did its work: its session on the
host ends with a final response that holds one block marked `json` of a valid outcome, its review is saved and its
entry is committed, and Junie's log ends with its task finished as a success. The orchestrator read nothing of it: the
step's followed file stayed empty while Junie made dozens of tool calls, no session of Junie was recorded, no response
or outcome file was written for the step, and the run stopped with `Step 3 stopped the run: its final response holds no
block marked json.` No ask again was made, since the session of the step was not known.

### Expected behavior

A step of Junie is read as a step of any other harness is, whether the orchestrator's standard error is a terminal or
not: its tool calls and messages are followed, its session is recorded, and its outcome is read from its final
response.

### Steps to reproduce

In the sandbox of a project that names `junie`, with Junie's token given:

1. Run under a pseudo-terminal, with standard output to a file and standard error left on the terminal:
   `script -qec 'junie --share-anonymous-statistics=false --agent reviewer --model=gemini-4-neon --effort=low
   --output-format json-stream "--task=Read the file agentrite.json and reply with the value of defaultBranch only."
   </dev/null >/tmp/tty.out' /dev/null`
2. `/tmp/tty.out` is empty, and the `session`, `step` and `result` lines are printed on the terminal
3. Run the same with `2>/tmp/err.txt` added inside the quotes. The output file then holds the `session`, `step` and
   `result` lines

Each of these held without a terminal, so the run is not otherwise at fault: Junie printed its lines on standard output
with and without `--agent`, at the efforts `low` and `high`, through `agentrite run` with the orchestrator's arguments,
spawned from Node.js as the orchestrator spawns a step, and with the exact prompt of the failed step. A resume started
without a terminal, with Junie's standard output copied to a file on its way, read the step in full and ran to its end.

### Root cause

Junie 26.11.4 (build 4231.3), in a headless run with `--output-format json-stream`, prints its JSON lines to the
terminal and not to standard output when its standard error is a terminal. The orchestrator runs a step's
`agentrite run` with standard output on a pipe it reads and with its own standard error inherited, and `agentrite run`
passes its standard error on to the harness. Started from a terminal, which `sandbox.sh` gives a command run in it, the
orchestrator hands Junie that terminal as standard error, and the pipe it reads stays empty. The steps of Claude Code
and
OpenCode in the same runs were read in full, so only Junie is seen to fail. Codex and Antigravity CLI were not tried.

### Fix

The orchestrator gives the harness of every step a standard error that is not a terminal: a pipe of its own, whose text
it writes to its own standard error as it arrives. What the harness prints on standard error still reaches the
terminal, and Junie, finding no terminal there, prints its lines on standard output.

## Requirements

- R1: In a run of the orchestrator whose standard error is a terminal, the standard error of a step's harness is not
  that terminal, nor any other terminal
- R2: Everything the harness of a step prints on its standard error is written to the orchestrator's standard error,
  unchanged and in the order printed, as it arrives and not only once the step ends. A step of a group does the same,
  and what two steps of a group print at the same time is written line by line, no line of one cut by a line of the
  other
- R3: A step of Junie in a run started from a terminal is read as in a run without one: its tool calls and messages
  are followed, its session is recorded, and its outcome is read from its final response
- R4: How a step ends, its exit status, its time limit and the end of a step past it, and what the orchestrator reads on
  its standard output are as before
- R5: A regression test runs a step whose harness prints its outcome on standard output only when its standard error
  is not the orchestrator's own, and prints a line on standard error. The test fails against the orchestrator before
  the fix, and passes after it, with the outcome read and the line on the orchestrator's standard error
- R6: `ORCHESTRATOR.md` says that the harness's standard error reaches the terminal through the orchestrator, and the
  rest of what it says of a step's output stays true

## Decisions

- The fix is in the orchestrator, for every harness, and not in the module of Junie. Every step's standard error
  becomes a pipe, so a harness that changes its output on finding a terminal there cannot meet one, now or later.
  Rejected: a setting of a harness's module that only Junie would set, which is a hook with one caller and leaves the
  next harness that behaves so to fail the same way first; an option of Junie that keeps its lines on standard output,
  which its help does not list
- The orchestrator passes the text on rather than discarding it or saving it to a file. The developer keeps seeing a
  harness's warnings and errors where `ORCHESTRATOR.md` says they appear, and the frames of `--follow` stay as they are,
  since a harness's standard error was outside them already
- Lines are kept whole in a group (R2), since two harnesses writing to one inherited standard error could cut each
  other's lines before as well, and a relay that writes what it reads in chunks would make that worse
- The root cause is stated from the reproduction above. Whether Junie writes the lines to its standard error or opens
  the terminal itself is not known, and the fix does not depend on it: with standard error on a file and the terminal
  still the controlling one, the lines went to standard output

## Non-goals

- `agentrite run --headless` started by a developer by hand. Its standard output is the developer's to send where they
  choose, and the orchestrator is the one reader the kit has of it
- A change to Junie or a report to its vendor
- Telling apart, in the line the run stops with, a final response without a block marked `json` from no final response
  at all. See BTR1

## Beyond the request

1. The run stops with `its final response holds no block marked json.` also when the harness gave no final response,
   which `ORCHESTRATOR.md` documents as one case. A line of its own, as `the harness gave no final response.`, would
   have sent this investigation to the harness's output at once rather than to its response. Cost: one line of the
   stop, its test and a line of `ORCHESTRATOR.md`. Without it, the case keeps its present wording, and the end report
   already says `The harness gave step <n> no final response.` below it
