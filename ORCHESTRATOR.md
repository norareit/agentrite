# The orchestrator

`agentrite orchestrate` takes an approved unit through its roles, so that the human does not start each one: it runs
the steps of a definition one at a time, except those of a group, which it runs at the same time, each as
`agentrite run` with `--headless`, and ends when every step has run or a step needs the human. A run starts the work of
a unit whose `record.md` has the status `approved`, as the human leaves it after approving the spec, and refuses a unit
of any other status. A resume of a run that stopped, or of a stale one, takes a unit that is `approved` or
`in-progress`, as "How a run ends" gives.

```sh
npx agentrite orchestrate 0029
```

A project that does not use the orchestrator holds `"orchestrator": false` in `agentrite.json`, which
`npx agentrite init --no-orchestrator` writes, and `agentrite orchestrate` refuses to run in it.

## The definition

What a run does is in its definition, a JSON file that `orchestrator` in `agentrite.json` names. The kit's default,
`node_modules/agentrite/orchestrator.json`, has the planner write the plan in Claude Code on Opus, and then runs at most
three rounds of the implementer in Claude Code on Sonnet followed by a review in OpenCode on GPT Sol. The planner and
the implementer run at the effort `medium`, and the review at `high`. The implementer
of the first round builds the unit, and that of a later round applies the findings of the review before it. A review
with no findings ends the repeat. A third review with a blocking finding stops the run, and a third review with only
non-blocking findings lets the run end, with those findings listed in the end report:

```json
{
  "steps": [
    { "name": "planner", "role": "planner", "harness": "claude", "model": "claude-opus-5-6", "effort": "medium" },
    {
      "repeat": {
        "name": "review",
        "times": 3,
        "until": "no-findings",
        "steps": [
          {
            "name": "implementer",
            "role": "implementer",
            "harness": "claude",
            "model": "claude-sonnet-5-6",
            "effort": "medium",
            "prompt": "From round 2, this definition accepts review findings you agree with."
          },
          {
            "name": "reviewer",
            "role": "reviewer",
            "harness": "opencode",
            "model": "openai/gpt-6.2-sol",
            "effort": "high"
          }
        ]
      }
    }
  ]
}
```

* A definition is a JSON object with one key, `steps`, a list of one or more items. An item is a step, a group or a
  repeat, and the items run in the order of the list
* A step holds `role`, a role that `roles` in `agentrite.json` names, `harness`, one that `harnesses` names, and
  `model`, the harness's own id of a model, each a string that is not empty. It may hold `effort`, the harness's own
  level of reasoning for the model, a string that is not empty, which the step's `agentrite run` gets as `--effort`,
  `prompt`, a string that is not empty, which the step's prompt gets after the unit, `stopWhen`, `timeoutMinutes` and
  `name`, a string of the form of a repeat's `name`, by which `--role` names the step. A step without `name` is not
  named by `--role`
* A repeat is an object with one key, `repeat`, an object that holds `name`, a string of one or more words of the
  lowercase letters `a` to `z` and the digits `0` to `9`, joined by single hyphens, which no other repeat or step of
  the definition holds and by which `--rounds` names the repeat, `times`, a whole number of one or more, and `steps`, a
  list of one or more steps or groups, and may hold `until`. It runs its items in order, round after round. A repeat
  holds no repeat
* A group is an object with one key, `parallel`, an object with one key, `steps`, a list of two or more steps. Its steps
  run at the same time, in the working tree of the run, and the item after the group starts once every step of the group
  has ended. A group stands in `steps` of the definition or of a repeat, and holds no repeat and no group. Its steps may
  be of different roles. A step of a group is told in its prompt that other steps run at the same time in the same
  working tree, and that it changes no file that git tracks and commits nothing, except for the commits of entries of
  `record.md` that `npx agentrite log` makes
* The role of every step of a group must say, in its front matter, that it is parallelizable, as "Replacing a role or
  the standards" of [SETUP.md](SETUP.md) gives, and no two steps of a group have the same role, harness and model,
  since they would share one session
* `until` says when the repeat ends, and holds `"no-blocking-findings"` or `"no-findings"`. When it holds for the
  outcome of the last step of a round, the repeat ends, and the run goes on with the item after the repeat. A repeat
  without `until` runs all its rounds, and never stops the run by itself
* `"no-blocking-findings"` holds when that outcome has no blocking finding. When it still has one after the last
  round, the repeat ran out, and the run stops
* `"no-findings"` holds when that outcome has no finding, blocking or not, so that the rounds are used to fix the
  non-blocking findings too. When it still has a blocking finding after the last round, the repeat ran out, and the
  run stops. When it has findings after the last round and none of them is blocking, the run goes on with the item
  after the repeat, and the end report lists those findings, as "How a run ends" gives
* `stopWhen`, whose only value is `"blocking-findings"`, stops the run after the step when a finding of its outcome
  is blocking. Any step may hold it, in a repeat or not
* `timeoutMinutes` is the step's time limit in minutes, a number greater than 0 and at most 1440, the minutes of a
  day. A fraction is taken, as `0.5` for 30 seconds. Any step may hold it, in a repeat or not, and a step without it
  has no time limit. When the step's time, from the start of its `agentrite run` to its end, reaches the limit, the
  command sends `SIGTERM` to the step's process group, which holds its `agentrite run` and the harness, and `SIGKILL`
  when a process of the group is left 10 seconds later. It then stops the run
* A step in a repeat is told its round, and how many rounds the repeat has at most, which is its `times`, or the count
  `--rounds` gave it for the run, so that its `prompt` can say from which round something holds, as the default's
  implementer's does
* Within one run, a step of a role, a harness and a model that already ran continues that step's session of the
  harness, so that the implementer of a later round has the context of the earlier ones. Two steps of one role and
  harness on two models have a session each. A run continues no session of an earlier run
* A step of the review-merger merges the reviews of the reviewer steps directly before it in the same list of steps,
  back to the first item that is neither a reviewer step nor a group that holds one. A group counts as its reviewer
  steps, so that the reviewer steps before a group are merged with those in it. Each of those reviewer steps is told in
  its prompt, after its own `prompt`, that the review-merger merges its review, so that it makes a source review. A step
  of the review-merger is told in its prompt to give as `findings` the open findings of the merged review, each by its
  label in the merged review, with whether it blocks. A definition that runs two reviewers and the review-merger in each
  round of a repeat:

  ```json
  {
    "repeat": {
      "name": "review",
      "times": 3,
      "until": "no-findings",
      "steps": [
        { "role": "implementer", "harness": "claude", "model": "claude-sonnet-5-6" },
        { "role": "reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" },
        { "role": "reviewer", "harness": "agy", "model": "gemini-4-neon", "effort": "high" },
        { "role": "review-merger", "harness": "claude", "model": "claude-opus-5-6" }
      ]
    }
  }
  ```

  The reviewers of a round can run at the same time, in a group followed by the review-merger:

  ```json
  {
    "repeat": {
      "name": "review",
      "times": 3,
      "until": "no-findings",
      "steps": [
        { "role": "implementer", "harness": "claude", "model": "claude-sonnet-5-6" },
        {
          "parallel": {
            "steps": [
              { "role": "reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" },
              { "role": "reviewer", "harness": "agy", "model": "gemini-4-neon", "effort": "high" }
            ]
          }
        },
        { "role": "review-merger", "harness": "claude", "model": "claude-opus-5-6" }
      ]
    }
  }
  ```

* A definition is refused when a step of the review-merger is not directly preceded by a reviewer step or by a group
  that holds one, in the same list of steps, and when a reviewer step whose review is merged holds `stopWhen`. The
  message names the `role` of the step of the review-merger, or the `stopWhen` of the reviewer step. It is refused when
  a group of two or more reviewer steps is not directly followed by a step of the review-merger, and the message names
  the group. A group of steps of other roles, and a group with one reviewer step beside them, needs no step after it
* A definition is refused when a group holds fewer than two steps, a repeat or a group, when a step of a group has a
  role whose front matter holds no `parallelizable: true`, and when two steps of a group have the same role, harness and
  model. The message names the place of the fault, and for the role the `role` of the step and the role file
* A definition with a key it does not take, or a value of another form, is refused before anything runs, as is one with
  a repeat without `name`, with a step or a repeat whose `name` is of another form, or with two steps, two repeats or
  a step and a repeat of one `name`. The message names the definition's path, where in it the fault is, as
  `steps[1].repeat.steps[0].name` or `steps[1].repeat.name`, what is wrong and what it must hold

After a step, the step is judged first, by the cases under "How a run ends", and the `until` of its repeat only after
it and only when the step did not stop the run. A `stopWhen` on the last step of a repeat with `until` therefore stops
the run at that step's first blocking finding, before `until` is judged.

A project that wants another definition copies the kit's into the project, changes the copy, commits it, and names it
in `orchestrator`, as it does with a role of its own:

```sh
cp node_modules/agentrite/orchestrator.json orchestrator.json
```

```json
  "orchestrator": "orchestrator.json",
```

`--definition` runs another file for one run, without a change to `agentrite.json`, so that a definition can be tried
first. Its path is relative to the project root, or absolute, and may lie outside the project:

```sh
npx agentrite orchestrate 0029 --definition trial.json
```

A project whose `orchestrator` is `false` is refused also with `--definition`.

`--role <name>=<harness>/<model>[,<effort>]`, also written `--role=<name>=<harness>/<model>[,<effort>]`, gives a step
another harness, model and effort for one run, so that one definition serves runs that differ in them:

```sh
npx agentrite orchestrate 0029 --role implementer=opencode/llamacpp/qwen4-35b
npx agentrite orchestrate 0029 --role reviewer=claude/claude-opus-5-6,high
```

It addresses the step by its `name`, not by its role, and may be given once for each step, with a new run. In the run
it starts, that step, in every round when it stands in a repeat, runs on that harness and model in the place of its own,
and at that effort in the place of its own, or at no effort when the value gives none. Every other key of the step, and
every other step, is as the definition gives it. The name stands before the first `=`, the harness before the first `/`
after it, and the effort after the last `,`, so a model whose id holds a `,` can only be given with an effort, and is
otherwise run by a definition. The definition with every override in it must be one the command takes: a step of a group
cannot be given the role, harness and model of another step of the group. The command refuses what it cannot take, as
"agentrite orchestrate" in `COMMANDS.md` gives. `--role` is not taken with `--resume`, which keeps the overrides of the
run it resumes.

## The outcome of a step

The command adds a request to the prompt of every step, after the step's own `prompt`: to give the step's outcome in
its final response, as one JSON object in a fenced code block marked `json`, which is the only such block of the
response and stands before the line `**Needed from you**` when the response has one. The agent writes no file for
it, and the command reads it from the final response the harness printed. The block is read at the top level of the
response, in a blockquote, nested or not, and in a list item, at any indentation. It ends at its closing fence, at the
end of its blockquote, or at the end of the response. A fence shown in a code block indented by four spaces counts as
a block too. A response whose block stands in another form may be read as having no outcome, or more than one, and
the step is then asked again or the run stops, as "How a run ends" says, with the final response in the run's
directory. The outcome holds these keys, and no other:

* `outcome`: `"done"`, `"needs-human"` or `"failed"`
* `summary`: a string, what the step did
* `questions`: a list of strings, what the step needs from the human for the run to go on, which may be empty
* `afterwards`: a list of strings, what the human needs to do, check or decide after the run, which the run can go on
  without, which may be empty
* `findings`: a list of objects, each with `id`, a string such as `S1`, `blocking`, `true` or `false`, and
  `summary`, a string. It is empty for a step that reviewed nothing
* `declines`: a list of objects, each with `finding`, the `id` of a finding, and `reason`, a string. It is empty for a
  step that proposed no decline

The request says that `needs-human` is for a step that cannot go on without the human, and that a step that did its
work and leaves items only in `afterwards` gives `done`. It says that an item belongs in `afterwards` when it is a
check only the human can make, as in a running application or on another operating system, an action only the human
can take that the rest of the run does not need, or a decision for which the step built the answer it recommends. An
item belongs in `questions`, with `needs-human`, when the step's work, or the steps after it, cannot do without it, as
a spec that can be read in two ways, or a decision that the rest of the work depends on and that the step could not
make. Every item of the list under `**Needed from you**` of the final response is also an item of exactly one of
`questions` and `afterwards`, and every item of these two is an item of that list.

The request says that the final response is the step's last response, after which the agent ends no turn, and that
the agent waits until every command it started in the background has ended before it gives it, so that none of them
reports its end after it. The command reads the response the harness gave last.

The request also says that a finding the step's prompt accepts is recorded in `record.md` as accepted by the
orchestrator's definition, and not as a decision of the human, and that the step sets the unit's status to no status
later than `in-progress`. The human sets `implemented` after the run with `npx agentrite complete`, when the rule of
`process.md` holds.

The outcome of a review with one blocking finding, as it stands in the final response:

````markdown
```json
{
  "outcome": "done",
  "summary": "Reviewed the unit against its spec and plan, and ran both suites.",
  "questions": [],
  "afterwards": [],
  "findings": [
    { "id": "S1", "blocking": true, "summary": "R25 is not met: a unit run does not mount .orchestrator" },
    { "id": "C1", "blocking": false, "summary": "The usage of orchestrate does not name its exit statuses" }
  ],
  "declines": []
}
```
````

## How a run ends

Before and after each step the command prints a line with the step's number, counted from 0 in the order the steps
run, or for the steps of a group in the order the group lists them, its round in a repeat, its role, its harness and
its model, and after the model, `, effort` and its effort for a step that has one. The line after it adds the outcome,
or that the step ran out of time, and how long the step took:

```
step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high: started
step 2, round 1 of 3, reviewer, opencode, openai/gpt-6.2-sol, effort high: done after 8m 12s
```

The harness's standard error reaches the terminal through the command: the harness is given a pipe and not the terminal,
and the command writes what it reads there to its own standard error as it arrives, unchanged. For a step of a group it
writes a line at a time, so that the lines of the steps stay whole: a line is written once its line break arrives, or
when the step ends. Without `--follow`, what the harness prints on standard output is read and not shown, and the
command prints nothing of a step but its two lines. The step's session is in the harness's own logs.

With `--follow`, the command prints between a step's two lines, while the step runs, the text messages the step's agent
writes and the tool calls it makes, each once the harness has made it known, in that order. Claude Code makes each known
as the agent makes it. OpenCode makes a tool call known once the call has ended, so of calls it runs at the same time,
the one that ended first is printed first. Codex makes known its text messages alone, each once it is complete, and no
tool call, so a step of Codex is followed by its messages alone. Junie makes known each step it takes as a tool call
with no label, the output of a step as a text message, and its final response last, each at the instant Junie gives for
it. A step of Junie that continues a session is followed by its own steps alone, without those Junie prints again of the
session's earlier tasks, in the terminal and in the followed file alike, when Junie's list of the session's tasks can be
read. Antigravity CLI makes known each tool step it has finished as a tool call by the name of its tool, each subagent a
step starts as a call by the subagent's type, and its final response, with no label and no instant for any of them.
Copilot CLI makes known each text message of the step's agent, each tool call as the call starts, a call of the shell
tool labelled by its command and given no description, and each subagent as a call by its name:

* a text message is printed in full after its time, with one blank line before and after it. The final response is
  printed as any other text message, the block of its outcome among it
* a tool call is printed dimmed, on one line: its time, `→`, the name of the tool as the harness gives it, and a
  label. The label is the first of these that the call has: the description the agent gave a call of the shell tool,
  the path of the file the call acts on, the pattern the call searches for, and the first line of the command the
  call runs, cut to its first 100 characters. A line break in the label is written as `\n`, so that the call stays
  on one line, and a carriage return as `\x0d`. A call that has none of them has no label

In both, every other control character but the line break and the tab, U+0000 to U+001F, U+007F and U+0080 to U+009F,
is written as `\x` and its two hexadecimal digits in lower case, as `\x1b`, so that no text of an agent passes an escape
sequence to the terminal. This holds on a pipe as on a terminal. The followed files keep the text as the harness gave
it.

The time is the instant the harness gives for the message or the call, or, where it gives none, the instant the command
learns of it, as `HH:MM:SS` in UTC. No result of a tool call, no reasoning of the agent and no other event of the
harness is printed, in Claude Code, OpenCode, Codex, Junie, Antigravity CLI and Copilot CLI alike. Codex and Antigravity
CLI give no instant for a message or a call. The end report stands last, as without the option. The option is chosen
when the run starts: a run started without it prints none of the messages and tool calls, and one started with it cannot
be stopped from printing them. The followed file of each step in the run's directory holds them in both cases, as "What
.orchestrator holds" gives.

With `--follow`, the command's own lines and the end report stand in frames, so that they are found among the messages
and calls. A frame is an opening rule, `==== agentrite ` followed by `=` up to 80 characters in all, on the line before
its lines, and a closing rule of 80 `=` on the line after them. The rules are plain characters on a terminal and on a
pipe alike. The line the first step starts with has a frame of its own. The line a step ends with and the line the next
step starts with share one, and so do the line the last step ends with and the end report, the blank line before the
report kept. A blank line stands between a rule and the item of a step next to it, and no frame is open while a step
runs, so what the harness prints on standard error then stands outside the frames. Without `--follow` the command
prints no rule. A step followed, the first of a run of two, its two tool calls dimmed on the terminal:

```
==== agentrite =================================================================
step 1, implementer, claude, claude-sonnet-5-6, effort medium: started
================================================================================

14:03:27 I will read the spec first, and then the tests of the command.

14:03:31 → Bash Run the unit tests of the command
14:03:40 → Read /work/scripts/agentrite.mjs

14:12:05 The tests pass, and the plan is ticked.

==== agentrite =================================================================
step 1, implementer, claude, claude-sonnet-5-6, effort medium: done after 8m 41s
step 2, reviewer, opencode, openai/gpt-6.2-sol, effort high: started
================================================================================
```

The run stops, and runs nothing after the step, when:

* the step ran past its `timeoutMinutes`. This is judged before the cases below, and nothing is taken from what the
  step printed as an outcome: its final response is kept as that of a step without an outcome
* the harness exits with a status other than 0, or a signal ends it. A step whose `agentrite run` refuses, as for a
  wrapper that `refresh` would rewrite, is such a step
* the harness reported an error that ended the step, on its standard output, also when it exited with 0. This is a
  failure of the harness, as the provider's API answering with an error or the account reaching a usage limit. What
  each harness reports as such an error is read by its module, and an error the harness retried and went on after is
  not one, nor is an error of a tool call the agent made
* the final response holds more than one block marked `json`. A final response with exactly one block marked `json`
  that is not an outcome of the form above stops the run only when the step is an ask again or its session is not
  known, and any other such step is asked again, as below
* the final response holds no block marked `json`, or the harness gave no final response, and the step is an ask
  again or its session is not known. Any other such step is asked again, as below
* the outcome is `needs-human` or `failed`
* the outcome is `done` and `questions` is not empty, since the step cannot go on without the human's answers
* `declines` is not empty, since a proposed decline waits for the decision of the human or of a delegated role
* the step holds `stopWhen`, and a finding of its outcome is blocking
* a repeat with `until` ran out. A repeat with `"no-findings"` whose last round leaves only non-blocking findings did
  not run out, and stops no run

`afterwards` stops no run. A run that ran every item to its end exits 0 also when a step left items in it. A finding
that the implementer declines without the human, as its role file allows, is not among `declines` and stops no run, and
the role file has it named in `afterwards`.

A step whose harness exited with 0 and no signal, within its time limit, and reported no error, and whose session is
known, is asked again when its final response holds no block marked `json`, when the harness gave no final response,
or when its final response holds exactly one block marked `json` that is not an outcome of the form above, whether
the block is not JSON or is JSON not of the form. It does not stop the run. The command runs one step more after it,
the ask again, in every harness alike: the same role, harness, model, round and `timeoutMinutes`, continuing that
step's session. The step's own `prompt` is not given to it. The prompt of the ask again is:

* for a step without a block or without a final response, that the last response held no block marked `json`, and
  the request for the step's outcome for its work as it stands, followed by the request of "The outcome of a step"
* for a step with a block not of the form, that the last response held a block marked `json` that is not an outcome
  of the form asked for, the fault the command found, which is the text that the line of a stop by that block gives
  after `its outcome is not of the form asked for.`, with its full stop, and the request for the step's outcome for its
  work as it
  stands, followed by the request of "The outcome of a step". The fault is cut to its first 2000 characters, counted
  as Unicode code points, with the sentence `The fault was cut to its first 2000 characters.` directly after a cut
  one, and then every control character of it but the line feed and the tab is written as `\x` and two lower-case
  hexadecimal digits, as the end report writes them. The line of a stop is not cut

The outcome of the ask again stands for the step's: the cases above judge it, and so do the step's `stopWhen` and, for
the last step of a round, the repeat's `until`, and the end report takes it as the step's. An ask again is never asked
again, so one whose final response holds no block marked `json`, or one not of the form, stops the run, with the line
`Step <n> stopped the run: its outcome is not of the form asked for. <fault>.` for the latter. One that ran past its
time limit, or whose harness failed or reported an error, stops it by that, whatever its response holds. A step whose
harness failed, also by an error it reported, or that ran past its time limit is not asked again, and neither is one
whose final response holds more than one block marked `json`.

The line of a run that stopped for want of an outcome block says which was missing:
`Step <n> stopped the run: its final response holds no block marked json.` for a final response without a block marked
`json`, and `Step <n> stopped the run: the harness gave no final response.` when the harness gave no final response.

An ask again is a step of the run in every other respect: it has the next number, its lines before and after it, its
files in the run's directory, its place as the step the run is at in `state.json` and its row in the end report.
Its lines say that it asked again for the outcome:

```
step 1, implementer, claude, claude-sonnet-5-6, effort medium: no outcome after 41m 37s
step 2, implementer, claude, claude-sonnet-5-6, effort medium, asked again for its outcome: started
step 2, implementer, claude, claude-sonnet-5-6, effort medium, asked again for its outcome: done after 0m 12s
```

The steps of a group start together, so their lines are not in the order of their numbers: each line names its step's
number, and with `--follow` each text message and tool call is printed with the number of its step after `step`, and
the two lines of a step of a group each stand in a frame of their own, which closes
before the next line of another step. The ask again of a step of a group runs once every step of the group has ended,
in the order of the group.

When every step of a group has ended, and before any ask again of it, the command compares the working tree with the
one the group started on, since the roles of the group are parallelizable and so change none. The tree differs when a
commit made since changes a file other than the unit's `record.md`, or when the uncommitted change of a path that git
does not ignore is another than it was when the group started. An entry that `agentrite log` committed is no
difference, and neither is a path changed before the group and left as it was. A tree that differs is a warning: the
command prints it when it finds it, with `--follow` and without, and again after the end report, in a frame of an
opening rule `!!!! agentrite warning ` filled with `!` to 80 characters and a closing rule of 80 `!`, in bold yellow on
a terminal and plain on a pipe. It names the steps of the group by number and role, each commit that changes another
file and each path that differs, at most 20 in all, and how many more there are. A warning stops no run and changes no
exit status and no outcome.

When the run ends, the command prints last: a list of every step that ran, with its number, role, harness, model and
how long it took, the model followed by `, effort` and the effort in the same cell for a step that has one, and
`asked again` after an ask again; how the run ended, and for a stop which step stopped it and
why, with what is wrong with an outcome
not of the form; then, for a stop by a failure of the harness, its error and how to resume the run, and then, for a
stop, the tool calls the harness refused for lack of permission, as below; then from the
outcome of the step that ran last, when it is of the form, its summary, the blocking
findings still open after a stop by `stopWhen` or by a repeat that ran out, its questions and its proposed declines;
then, for each repeat with `"no-findings"` that let the run go on with only non-blocking findings after its last
round, in the order they ran and whatever ended the run, the line `Non-blocking findings still open after step
<number>:`, with the number of the step whose outcome holds them, followed by each of them with its id and its
summary, in the form of the blocking findings still open; then the items of `afterwards` of every step that gave an
outcome of the form; and last the run's directory, and that
the reviewer's findings are under the run's own directory of `.reviews`, `.reviews/<unit-directory>/`, or
`.reviews/<unit-directory>--<name>/` on a variant's branch. For a last step without an outcome of the form, it
gives the path of its final response in the run's directory instead, or says that the harness gave none. For a step
that ran past its time limit, it gives the limit, and the path of its final response or that the harness gave none.
Nothing is taken from an earlier step but the non-blocking findings still open and the items of `afterwards`.

In the end report, every control character but the line break and the tab, U+0000 to U+001F, U+007F and U+0080 to
U+009F, is written as `\x` and its two hexadecimal digits in lower case, as `\x1b`, a carriage return as `\x0d`. This
holds for everything the report takes from a step's outcome or from the harness: the summary, findings, questions,
proposed declines, items of `afterwards`, the error the harness reported, the refused tool calls and the fault of an
outcome not of the form. The warning of a tree that differs follows the same rule for its commit subjects and paths,
and so does the message of an error or a refusal of the command, which may name a path or hold a value that an agent
wrote.
This holds on a pipe as on a terminal. The outcome files and `state.json` keep the text as the harness gave it.

When a step of a group stopped the run, the report gives, in place of the outcome of the step that ran last, the
summary, the blocking findings still open, the questions and the proposed declines of every step of the group that
stops the run, each after a line `Step <number>:`, in the order of the group, and for a failure of the harness the
error of the first of them. When a repeat ran out after a group, it gives the blocking findings still open of every step
of the group whose outcome kept `until` from holding, each after a line `Step <number>:`. The tool calls the harness
refused are those of the step that stopped the run, and for an ask again those of the step it asked.

```
0  planner      claude    claude-opus-5-6, effort medium    12m 04s
1  implementer  claude    claude-sonnet-5-6, effort medium  41m 37s
2  reviewer     opencode  openai/gpt-6.2-sol, effort high    8m 12s
```

A run whose implementer was asked again lists the ask again as a step of its own:

```
0  planner      claude    claude-opus-5-6, effort medium    12m 04s
1  implementer  claude    claude-sonnet-5-6, effort medium  41m 37s
2  implementer  claude    claude-sonnet-5-6, effort medium   0m 12s  asked again
3  reviewer     opencode  openai/gpt-6.2-sol, effort high    8m 12s
```

The items of `afterwards` are given whatever ended the run, under the line `After the run:`, grouped by step in the
order the steps ran. Each step is named by its number, its round in a repeat and its role, and its items follow in the
order the step gave them, each as the step gave it, also when two steps give the same. A step that left no item is
left out, and when no step left one, so is the line `After the run:`. For an implementer in round 1 that left two
items and a reviewer in round 1 that left one:

```
After the run:
  step 1, round 1 of 3, implementer:
    - Check the new action in a running IDE
    - Decide the label of the button; the step built "Export"
  step 2, round 1 of 3, reviewer:
    - Check the dialog on macOS
```

A step outside a repeat is named as `  step 0, planner:`.

When the harness failed, the line that says how the run ended says how it ended: that it exited with a status, that a
signal ended it, or, when it exited with 0 and no signal, that it reported an error. Directly after it, the command
gives the error the harness reported, under the line `The harness reported this error:`, each of its lines indented by
two spaces. The error is the errors the harness reported, in the order it printed them, joined by a line break. An
error of more than 20 lines is given by its first 20, followed by a line that says how many lines were left out and
names the file of the step that holds all of it, as "What .orchestrator holds" gives. A harness that reported no
error on its standard output gives instead the line that it reported none, and that what it printed on its standard
error stood on the terminal. The line `Once the cause of the failure has been dealt with or has passed, resume the
run:` follows, with the command that resumes the run, which has `--skip-permissions` when the run was started or
resumed with it. A run stopped this way is resumed with `--resume` once the cause has passed, and the resume reruns
the step whose harness failed. For a step of Claude Code that the provider answered with an error:

```
Step 1 stopped the run: its harness exited with 1.
The harness reported this error:
  API Error: 500 stub: Internal server error.
Once the cause of the failure has been dealt with or has passed, resume the run:
npx agentrite orchestrate 0061-x --resume
The harness gave step 1 no final response.
```

The line of the resume command is one line, wrapped here. The tool calls the harness refused for lack of permission
stand directly after those lines, or after the line that says how the run ended when the run did not stop by a failure
of the harness, and only for a run that stopped. They are those of the step that stopped it, and for an ask again first
those of the step it asked, since its outcome stands for that step's. A refused call of a step that went on, and of a
run that ran every item to its end, is not given. Claude Code makes a refused call known in `permission_denials` of the
`result` event that ends each turn, and every turn of the step counts. OpenCode makes it known as a `tool_use` event
whose status is `error` and whose error is `This non-interactive run cannot ask the user for permission, so the request
was rejected. Continue without this action.`.
Codex asks for no permission in a headless run, so a step of Codex never has a refused call, and never stops the run for
one: a step that a refusal would have stopped goes on to its outcome. Junie asks for none in a headless run either, and
a step of Junie never has a refused call. Antigravity CLI is run with every tool approved in the sandbox and prints a
refusal on standard error alone, so a step of it never has one either. A denied tool of Copilot CLI is not read from the
lines it prints, so a step of it never has a refused call either. The line
`The harness refused <n> tool calls for lack of permission:` counts them, and is followed by each call, in the order the
harness printed them, on a line of its own: the name of the tool as the harness gives it, and the label `--follow` gives
the call, or the name alone for a call without a label. For a run started, or resumed, without `--skip-permissions`,
three lines follow: that a headless step had nobody to ask, the command that resumes the run with the option in the
sandbox, and that on the host the harness's settings are to allow the refused calls instead. A step with no refused call
adds nothing to the report. A tool that the harness's settings deny outright is not given, since no call of it is made:
OpenCode does not offer such a tool to the agent. For a planner on Claude Code whose write of the plan was refused, in a
run without the option:

```
Step 0 stopped the run: its outcome is needs-human.
The harness refused 1 tool call for lack of permission:
  Write /work/changes/0061-x/plan.md
The run was started without --skip-permissions, so a headless step had nobody to ask.
In the sandbox, resume the run with the option: npx agentrite orchestrate 0061-x --resume --skip-permissions
On the host, allow the refused calls in the harness's settings instead.
Summary: The write of plan.md was refused.
```

A run that ran every item to its end exits 0, and a run that stopped exits 3, which is the command's own status. A
run that the command refused, and that started nothing, exits 1. See "agentrite orchestrate" in `COMMANDS.md`.

The command reports the status of its run to its terminal by OSC 7501, the Program Status Protocol of herdr-core, on a
run and a resume alike, when and only when its standard output is a terminal. On a pipe or a file it writes no report.
A terminal that does not know OSC 7501 shows nothing of a report. A report is `ESC ] 7501 ;`, then its fields apart by
`:`, then `ESC \`, and each report replaces the one before it. Its fields, in this order, are:

* `state`, as below
* `app=agentrite`
* `title`, the name of the unit's directory, followed by `--` and the variant for a run on a variant's branch, as
  `0081-export--opus`, encoded in base64
* `msg`, as below, encoded in base64

The command writes these reports:

* `working`, when a step starts, a step of a group and an ask again among them, with the line before the step without
  `: started` as `msg`. A step that a resume keeps runs nothing and reports nothing
* `done`, when a run ran every item of the definition to its end, with the line that says how the run ended as `msg`
* `error`, when a run stopped because its harness failed, by its exit status, a signal or an error it reported, because
  the step ran past its time limit, or because its final response held no outcome of the form, also after an ask
  again. `msg` is the line that says how the run ended, as `state.json` holds it
* `blocked`, when a run stopped for any other reason: an outcome `needs-human` or `failed`, questions, proposed
  declines, a blocking finding of a step with `stopWhen`, or a repeat that ran out. `msg` is as for `error`
* `error`, when the command exits with a status other than 0 and 3 after a step started, as by an error of its own,
  also after the report of how the run ended, with `The orchestrator ended by an error of its own.` as `msg`
* `clear`, which removes the status, when `SIGINT`, `SIGTERM` or `SIGHUP` ends the run, before the command passes the
  signal on, with `The run was ended by <signal>.` as `msg`

The report of a run that ran to its end or stopped is written before the end report, and stands as the last status of
the terminal. A run that the command refuses, and that starts nothing, writes no report.

Directly before each report of `working`, the command sets the terminal's title by `ESC ] 2 ;`, then the title, then
`ESC \`, when and only when its standard output is a terminal. The title is the `title` of the reports, then ` · ` and
the role of the step that starts, as `0081-export--opus · reviewer`, and in a group the role of the step that started
last. Each control character of the title, the tab and the line feed among them, is written as `\x` and its two
hexadecimal digits in lower case. The command writes no title with the other reports, and none when it exits, so that
the terminal keeps the title it has until something else changes it.

A run neither sets the unit's status nor commits. What the roles do to the unit, their commits and their entries in
`record.md` among it, is theirs, as when they are started by hand.

Once the human has done what a run stopped for, as answering its questions, deciding its proposed declines or fixing
what a review found, the run is resumed with `--resume`, from the project root on the branch the run ran on. The
decision on a proposed decline is recorded in the form the implementer's role file gives, by the human or by the step
the resume reruns, with the decision in its `--prompt`. A role that the project delegates `decide` to may instead
record it with `npx agentrite decide` before the resume:

```sh
npx agentrite orchestrate 0029 --resume --prompt "Take the second reading of R2."
```

A resume takes the latest run of the unit on the variant of the branch checked out, the run that
`npx agentrite runs` lists first among the runs of that unit and variant. A branch with no `--` resumes the runs with
no variant. It takes that run only when the run ended with 3 and ran on the branch checked out, and a unit that is
`approved` or `in-progress`. A run that has not ended is resumed only once it is stale, with `--resume --stale`, as "A
stale run" below gives. A run other than the latest of its unit and variant is not resumed: the human takes over from
where it stopped.

A resume reruns the step that stopped the run, in the round it stopped in, continuing the session the step's role,
harness and model held in the run, as a later step of the same role, harness and model in a run does. When the run
holds no session for them, the rerun starts a new one, as it does for a session that a run from before the model was
kept holds without its model. A run that stopped at an ask again is resumed at the step that was
asked: the rerun is that step, and not an ask again. The rerun's prompt is the step's own `prompt` from the
definition, then the words of `--prompt` as they were written, then the request of "The outcome of a step", each
apart by a blank line. Without `--prompt`, the words are replaced by the sentence `The human resumed the run of
AgentRite's orchestrator after it stopped at this step.`

The rerun is judged as any step is, by its outcome, its time and its harness's exit, and asked again when it gives no
outcome or one not of the form, and its session is known. The run goes on from it by the definition, the steps after it
with the rounds and
the sessions they would have had, had the step given that outcome the first time. A repeat whose `until` holds after
the rerun ends, and the run goes on with the item after it. A repeat that ran out is resumed at its last round, and
runs out again when its `until` does not hold after the rerun, unless the resume gives it more rounds, as below.

`--rounds <name>=<count>` gives the repeat that `name` holds `<count>` rounds at most for the run, in the place of its
`times`, with a new run and with `--resume`. It may be given once for each repeat, also as `--rounds=<name>=<count>`.
The count must be greater than the repeat's limit, which is its `times`, or for a resume the limit the resumed run
holds, so it only raises a limit. The definition is not changed: `definition.json` holds it as it was read, and
`state.json` holds the limits of the run as `rounds`. A resume keeps the limits of the run it resumes, and its own
`--rounds` replace them for the names it gives, so a limit holds through every later resume. The count is what the
steps are told, what the lines and the end report give and what the width of the numbers of the run's files follows:

```sh
npx agentrite orchestrate 0029 --rounds review=5
npx agentrite orchestrate 0029 --resume --rounds review=5
```

The command refuses a name that is that of no repeat of the definition it would run, and a count that is not greater
than the limit, as "agentrite orchestrate" in `COMMANDS.md` gives.

A resume of a run that stopped because a repeat ran out, given `--rounds` for that repeat, reruns no step. It goes on
with the next round of the repeat, from its first item, as the run would have gone on had the repeat held the count
from the start: its steps are told that round and the new limit and continue the sessions of their role, harness and
model, and the first step takes the number the next step would have had. The first line it prints names that step,
and the words of `--prompt`, when given, follow the step's own `prompt` in its prompt, and no sentence of a resume
stands in their place when they are not. When the first item of the round is a group, every step of the group starts
as a first run of the group starts them, each with the words of `--prompt`, and the first line names each step, apart
by `; `. A run that stopped at a group, of which the repeat ran out, is resumed the same way, with no step of the group
rerun:

```
Resuming the run .orchestrator/0029-x/2026-10-21T10:00:00Z/ at step 7, round 4 of 4, reviewer, claude, claude-opus-5-6
```

A resume without `--rounds` of a run whose repeat ran out after `--rounds` raised its count reruns the step that
stopped it, in the last round of that count. A resume given `--rounds` for a repeat after a stop for any other cause,
as the questions or proposed declines of a step or its `stopWhen`, reruns the step that stopped the run as any resume
does, and the repeat has the new count at most from then on.

A resume runs the definition the stopped run holds in its `definition.json`, and not the one `agentrite.json` names
when it is resumed. It is a run of its own, in a directory of its own, as "What .orchestrator holds" gives, and prints,
writes and ends as a run does, with `--follow` and without it. The first line it prints, before the first step, names
the run it resumes and the step it reruns. With `--follow`, it stands in the frame of the line the first step starts
with:

```
Resuming the run .orchestrator/0029-x/2026-10-21T10:00:00Z/ at step 0, planner, claude, claude-opus-5-6, effort medium
step 0, planner, claude, claude-opus-5-6, effort medium: started
```

Its steps are numbered on from the run it resumes, so the rerun has the number its step had there. Its end report
gives the steps the resume ran: the non-blocking findings still open and the items of `afterwards` of the steps of the
run it resumes stay in that run's report. A resume that stops is resumed in turn, as any run that stopped is.

A run that a step of a group stopped, or that a repeat stopped by running out after a group, is resumed at the group.
The resume reruns steps of the group, each as a first run of the group runs it, at the same time, and keeps the
outcomes of the others, which stand as their steps' outcomes when the group is judged and when `until` is. After a stop
by a step, it reruns every step that stopped the run, and after a repeat that ran out, every step whose outcome kept
`until` from holding. It reruns every step of the group when the commit checked out has another tree than the commit
the group started on in any file outside the unit's directory under `changes/`, and when that commit is not known. A
reviewer step before the group, whose review the review-merger merges with the group's, is not rerun. The words of
`--prompt` go to every step the resume reruns, and the first line the resume prints names each of them, apart by `; `:

```
Resuming the run .orchestrator/0029-x/2026-10-21T10:00:00Z/ at step 1, reviewer, opencode, openai/gpt-6.2-sol
```

A step of a group has, through every resume, the number it had in the run that first ran the group, so a rerun step
has its number and its files are named by it. A step the resume keeps runs nothing, prints no line and has no files in
the resume's directory, and the end report lists it by its number with `kept` in place of its duration. The asks again
of the rerun steps and the steps after the group are numbered after the highest number of the group.

### A stale run

A run that ended without writing its end, as by a crash of the machine, a power cut or a kill of the command's own
process, shows as stale, as "What .orchestrator holds" tells the state of a run. It is resumed with:

```sh
npx agentrite orchestrate 0029 --resume --stale
```

Before giving `--stale`, make sure that nothing of that run still runs: neither the command nor the harness of a step,
which can run on after the command was killed. A resume given while one still works has two agents on one tree. The
command cannot check this.

* On the host, `ps -axww -o pid,command` shows no `agentrite orchestrate` and no `agentrite run` of the unit, and no
  process of a step's harness that they started. After a restart of the machine nothing of the run is left
* For a unit run, `docker ps` lists no container of the run. Stop one that is listed with `docker stop <name>`, which
  ends the command and every harness in it

It resumes the latest run of the unit on the variant of the branch checked out, when that run is stale on the clock of
the machine the command runs on. It reruns the step the run was at, in the round it was in, also when that step had
ended, continuing the session the run holds for the step's role, harness and model, or in a new one when it holds none.
A run that was at an ask again is resumed at the step that was asked. A run that was at a group reruns every step of
the group, at the same time, under the numbers they had, and keeps no outcome, also of a step that had ended. The first
line it prints names every step it reruns. `--prompt` gives the words to each of them, as above. Without it, these two
sentences stand in their place, on one line:
`The human resumed the run of AgentRite's orchestrator after the run ended without an end of its own, at this
step or at a step of the same group. What the run did until then may stand in the tree.`

What the step did before the run died may stand in the tree, committed or not, and in `record.md`. When the harness
cannot continue the session, the run stops as on a failure of the harness, and a later `--resume` meets the same
session.

`--rounds` is taken as with `--resume`, and the step is rerun with it as without it. In everything else it is a resume,
as above. The directory of the stale run is not changed, so `npx agentrite runs` still lists it as `stale`. A run made
with `--resume --stale` that stops with 3 is resumed with `--resume`, and one that turns stale itself with
`--resume --stale`.

A stale run that was at no step yet is not resumed. Once its directory is removed, the run before it, when there is
one, is the latest of the unit and variant.

A stale run that was at a group and was made before the kit kept the steps of a run in `state.json` is not resumed
either: take over from where it was.

## What .orchestrator holds

The command keeps each run in `.orchestrator/<unit-directory>/<run>/` of the project root, and a run on a variant's
branch in `.orchestrator/<unit-directory>--<name>/<run>/`, with the variant's name. `<run>` is the instant the run
started, in UTC, as `2026-10-21T10:00:00Z`. The variant is what follows the last `--` in the name of the branch
checked out in the project root when the run started, as the roles read it, so the runs of the variants of a unit have
directories of their own even when they start in the same second. A run on a branch with no `--`, on a detached `HEAD`
and outside a git repository has no variant. Nothing but the command writes in
`.orchestrator/`, but for the wrapper of the sandbox, which makes the run's own directory and the `.gitignore` before a
unit run. A run's directory holds:

* `definition.json`, the definition the run runs, as it was read at the start
* `state.json`, the state of the run: the unit, the definition's path as it was given, the branch checked out when the
  run started as `branch`, which is `null` on a detached `HEAD` and outside a git repository, is written once and never
  changes, and is missing in a run from before it was written, the name of the directory of the run it resumes as
  `resumes`, which is `null` for a run that resumes none, the step and round it is at as `at`, which is the step last
  started, with `asked`, `true` for an ask again and `false` for any other step, and `place`, the index of that step
  in its group, or `null` for a step outside one, the steps of a group that run as `running`, a list that is empty when
  none does, every step the run started as `steps`, in the order they started, a list that is empty for a run that
  started none and missing in a run from before it, each
  `{ "number", "round", "rounds", "role", "harness", "model", "effort", "asked" }`: the step's number, its round and
  the rounds of its repeat, both `null` for a step outside a repeat, its role, harness and model, its effort or `null`
  for a step without one, and whether it is an ask again, the warnings of the run as `warnings`, each
  `{ "steps", "commits", "paths", "more" }`, the numbers of the
  steps of the group, the commits as `<short hash> <subject>`, the paths and how many more there were, an empty list
  for a run with none, and missing in a run from before it, the last group the run ran as `group`, `null` when it ran
  none and missing in a run from before it, `{ "item", "round", "index", "commit", "steps" }`, with the commit `HEAD`
  named when the group started, or `null` outside a git repository, and for each place of the group
  `{ "number", "ran", "stop", "until", "outcome" }`: the step's number, whether the run ran it or kept it, the case
  that stopped the run or `null`, whether `until` held for it or `null` when it was not judged, and the text of its
  outcome block or `null`, each harness session, with its role, harness and model,
  and when the run ended, its exit status, how it ended and, as `error`, for a run that a failure of its harness
  stopped and that reported an error, the first line of that error cut to its first 100 characters, and `null` for
  every other end, and as `ranOut`, `true` for a run that a repeat that ran out ended and `false` for any other end.
  The round limits the run gives in the place of `times` are `rounds`, after the definition's path: an object that maps
  the name of a repeat to its count, empty for a run without any. The overrides of `--role` are `overrides`, after
  `rounds`: an object that maps the name of a step to `{ "harness", "model", "effort" }`, with `null` as the effort of
  an override that gives none, empty for a run without any. It is missing in a run from before it was written, which is
  read as one with none. `definition.json` holds the definition as it was read, without them. A resume runs with the
  overrides of the run it resumes and holds them in its own `state.json`, so they hold through every later resume.
  `resumes` and `asked` are missing in a run from before they were written, and so is `error` of an end from before it
  was written, which is read as `null`, and so are `rounds` and `ranOut`, read as no limit and as `false`. A
  `definition.json` of a run from before repeats had names may hold repeats without a name, which `agentrite runs` and
  a resume read, and for which `--rounds` has no name to give. A run without `resumes` is read as one that resumes none,
  and a resume reads
  whether its step is an ask again from its files: it is one when the run's directory holds the followed file of the
  step numbered one lower, of the same role, and no outcome file of it, since a run goes on after a step without an
  outcome only to ask it again
* `heartbeat`, one instant in UTC to the second, as `2026-10-23T10:00:05Z`, followed by a line break, and nothing
  else. The command writes it when it makes the run's directory, before the first step starts, and then every 10
  seconds while the run lasts, between steps and while a step runs, with `--follow` and without it. Each write
  replaces the instant before it with the instant of that write, on the clock of the machine the command runs on,
  which in a unit run is the container's. Once the end of the run is in `state.json`, the command writes it no more,
  and it holds the instant of its last write
* `<number>-<role>.outcome.json` for each step that gave an outcome of the form, as it stood in its block, and
  `<number>-<role>.response.md` for a step that did not, holding its final response when there was one. An ask
  again has files of its own, numbered as any step, and the step it asks keeps its own `response.md`. The numbers
  have as many digits as the highest step number the definition can reach needs, counting an ask again after every
  step, two at least, so that the names sort in the order the steps ran. An outcome file holds the step's items of
  `afterwards`, so the run's directory holds those of every step that gave an outcome of the form
* `<number>-<role>.error.txt` for a step whose harness reported an error that ended it, numbered as those files are,
  holding all of the error, the errors the harness reported joined by a line break, and a line break. A step whose
  harness reported no error has none
* `<number>-<role>.followed.jsonl` for each step that starts, numbered as those files are, and written with
  `--follow` and without it. It is made empty when the step starts, before its harness starts. Each text message and
  each tool call that `--follow` prints of the step is added to its end as one line, in the order `--follow` prints
  them, once the harness has made it known, and nothing else is added: no result of a tool call, no reasoning of the
  agent and no other event of the harness. A line is one JSON object and a line break. A text message is
  `{"time": ..., "kind": "text", "text": ...}`, with its text in full, and a tool call is
  `{"time": ..., "kind": "call", "tool": ..., "label": ...}`, with the name of the tool as the harness gives it, and
  the label that `--follow` prints for it, or `null` for a call with none. The file and `--follow` both write a line
  break of a label as `\n`. They differ in the other control characters: the file writes a carriage return as `\r` and
  keeps the rest as the harness gave them, and `--follow` writes each out as `\x` and two digits, but the tab. `time` is
  the instant `--follow` prints, as a whole instant in UTC with its date, as `2026-10-23T10:00:05Z`. The file is left in
  the run's directory when
  the step and the run end, however they end. A step that ran past its time limit, or whose harness a signal ended,
  keeps what was known of it. Two lines of one:

  ```
  {"time":"2026-10-23T10:00:05Z","kind":"text","text":"I will run the tests."}
  {"time":"2026-10-23T10:00:09Z","kind":"call","tool":"Bash","label":"Run the unit tests"}
  ```

A resume has a directory of its own, in the same directory of `.orchestrator` as the run it resumes and named
as any run's is by the instant it started, and the
directory of the run it resumes is not changed. Its `definition.json` holds the text of the `definition.json` of the
run it resumes, and its `state.json` holds that run's definition path as `definition`, that run's directory name as
`resumes`, and that run's sessions, to which the resume's own are added. Its `steps` holds only the steps the resume
starts, so not a step of a group that it keeps. Its step files are numbered on from the run
it resumes: the rerun has the number that the step of the definition it reruns had in that run, which for a run that
stopped at an ask again is the number of the step that was asked, and every step after it, an ask again among them,
has the next number, as in a run.

Every file of a run's directory but the followed files is written whole. A file that is being written stands in the
same directory under a name that opens with `.` until it takes its own name, so a program that reads one of the files
reads what it held before a write or what the write gives it, and never part of either. Once a run ended, no file
whose name opens with `.` is left in its directory. Each file of a run, the one whose name opens with `.` among them,
is created anew: what stands at its name, a symbolic link among it, is removed first, and never what a link names.
Before each write the command makes sure that the run's directory, with every link resolved, is still
that directory of `.orchestrator` in the project root, as above. When it is not, it ends the step that runs as one that
reached its time limit is ended, and stops the run with the status 1.

A followed file is added to and never rewritten. A line is added to it whole or not at all, so a program that reads it
while the step runs takes the lines that end in a line break, and leaves a last line without one, which is being
added. A line the command could not write is missing from it, and the lines after it are there. When a part of the
failed line stands in the file and cannot be cut off, the lines after it are missing until it can. A write that failed
does not stop the run or change what it prints or its exit status.

A program that reads the directory tells the state of a run by `state.json` and `heartbeat`:

* A run whose `state.json` holds an end has ended, whatever `heartbeat` holds
* A run without an end whose `heartbeat` is at most 60 seconds old has a sign of life
* Any other run without an end, one without a `heartbeat` among them, has had none for over 60 seconds, and is called
  stale

A stale run can be one whose process ended without writing its end, as when a signal ended it; one on a machine that
sleeps, which gives signs of life again once it wakes; or one whose clock is behind the reader's by more than the
margin, as a container's in a virtual machine can be. The harness of a step can still be running when the command's own
process was killed, and the run then shows as stale.

A stale run is resumed with `--resume --stale`, once the human has made sure that nothing of it still runs, as ["A stale
run"](#a-stale-run) gives. It stays listed as `stale`, and the run that resumes it names it as `resumes`.

`npx agentrite runs` lists the runs and tells their state by this rule. See "agentrite runs" in `COMMANDS.md`.

At the start of each run the command makes sure that `.orchestrator/.gitignore` holds `*` and nothing else, and
writes it whole when it is missing or holds anything but `*` and a line break. So git ignores the directory in every
project, without a line in the project's own `.gitignore`.

The command also keeps a record of each run it makes, a resume among them, outside `.orchestrator/`: one file per run
in `<state>/agentrite/.orchestrator-runs/`, where `<state>` is `$XDG_STATE_HOME` when that is set and `~/.local/state`
when it is not. The file is named by the SHA-256, in hexadecimal, of the absolute path of the run's directory with
every link resolved, followed by `.json`. It holds the SHA-256 of the run's `definition.json` and of its `state.json`,
as the command last wrote each. The command writes it whole each time it writes the run's `state.json`, and makes the
directory when it is missing.

A resume, of a stale run too, takes only a run that has its record and whose `definition.json` and `state.json` are as
the record holds.
A run made before the kit kept records has none, and neither has a run made on another machine, a run made in a unit
run when it is resumed on the host, nor a run whose project root moved. `npx agentrite orchestrate <unit>` starts a
new run of the unit instead.

The command removes no record. When no run of any project is to be resumed, remove the directory:

```sh
rm -rf ~/.local/state/agentrite/.orchestrator-runs
```

## On the host and in the sandbox

On the host, the command is run from the project root, and each step's harness runs there, in the developer's
checkout:

```sh
npx agentrite orchestrate 0029
```

To watch each step's messages and tool calls while it runs, as "How a run ends" gives them, the command is run with
`--follow`:

```sh
npx agentrite orchestrate 0029 --follow
```

`--skip-permissions` is passed to the `agentrite run` of every step. What it does in each harness is in [agentrite
run](COMMANDS.md#agentrite-run). Without it, a headless step gets only what the harness's settings allow, and a step
that needs more is refused it. The option belongs in the sandbox, where the run is in a unit run on the clone of the
unit's branch:

```sh
./sandbox.sh 0029 npx agentrite orchestrate 0029 --skip-permissions
```

A unit run mounts, of the host's `.orchestrator`, only the directory of its branch, `.orchestrator/<unit-directory>/` or
`.orchestrator/<unit-directory>--<name>/`, at the same place under `/work`, so the run's directory is on the host as it
is written. The wrapper makes `.orchestrator/.gitignore` hold `*` in the project root and in the clone, so that git
ignores the runs on the host and in the container. See "Running a unit" of `SANDBOX.md`.

A run that stopped is resumed where it ran, on the branch it ran on. On the host:

```sh
npx agentrite orchestrate 0029 --resume
npx agentrite orchestrate 0029 --resume --stale
```

The second is for a stale run, as ["A stale run"](#a-stale-run) gives.

In the sandbox, in a unit run on the clone of the unit's branch:

```sh
./sandbox.sh 0029 npx agentrite orchestrate 0029 --resume --skip-permissions
./sandbox.sh 0029 npx agentrite orchestrate 0029 --resume --stale --skip-permissions
```

The record of a run made in a unit run, which a resume takes, is in the container's `~/.local/state`, in the project's
home volume, or for a variant's run in the variant's home. So such a run is resumed in a later unit run of the project,
of the same variant where it was a variant's, and not on the host. Removing the volume, as
`docker volume rm <project>_agent-home` does, leaves no run that stopped in the sandbox before it to resume, but a
variant's. See "The home volume" and "A variant's home" of `SANDBOX.md`.
