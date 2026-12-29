# Workflows

This document helps you choose the way of using the kit that fits, and tells you what to run for it, in what order.
Every way adds to one base flow, and the ways combine. What a command takes and does, and what it refuses, is in the
references: [`COMMANDS.md`](COMMANDS.md), [`SANDBOX.md`](SANDBOX.md), [`ORCHESTRATOR.md`](ORCHESTRATOR.md) and
[`SETUP.md`](SETUP.md). Here the commands are written as you run them in a project that installed the kit, and unit
`0007` stands for your unit, `feature-0007-<name>` for its branch and `master` for the default branch.

## The ways

| Way                                              | What it adds to the base flow                                                | Section                                                                                              |
|--------------------------------------------------|------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------------|
| The base flow                                    | It is the flow the others add to, on the host and by hand                    | [The base flow](#the-base-flow)                                                                      |
| With the sandbox                                 | The roles run in a container, and the work comes back to the host            | [With the sandbox](#with-the-sandbox)                                                                |
| With the orchestrator                            | One command runs the roles after the approval                                | [With the orchestrator](#with-the-orchestrator)                                                      |
| With variants                                    | Two or more implementations of one unit, side by side, of which one is taken | [With variants](#with-variants)                                                                      |
| With several reviewers                           | Reviews of more than one model in a round, merged into one                   | [With several reviewers](#with-several-reviewers)                                                    |
| With roles and a definition of the project's own | Roles the kit does not have, and a definition that runs them                 | [With roles and a definition of the project's own](#with-roles-and-a-definition-of-the-projects-own) |
| Two agents on one unit                           | Two harnesses at once on one tree                                            | [Two agents on one unit](#two-agents-on-one-unit)                                                    |
| The sandbox without the change process           | A harness in the sandbox on a branch, with no unit                           | [The sandbox without the change process](#the-sandbox-without-the-change-process)                    |

## How the ways combine

Every way combines with every other, and every way adds to [the base flow](#the-base-flow). There are three
exceptions.

* [Variants](#with-variants) need [the sandbox](#with-the-sandbox), since `./sandbox.sh --variant` runs them
* [Two agents on one unit](#two-agents-on-one-unit) need the sandbox, since the second command connects to a unit run.
  With `--variant`, `--connect` joins the container of a variant
* [The sandbox without the change process](#the-sandbox-without-the-change-process) combines only with two agents on
  one unit, whose `--connect` takes its branch. It does not combine with the sandbox of a unit, since it runs a branch
  and the sandbox runs a unit. It does not combine with [the orchestrator](#with-the-orchestrator),
  [several reviewers](#with-several-reviewers) or
  [roles and a definition of the project's own](#with-roles-and-a-definition-of-the-projects-own), since a project
  with no change process has no orchestrator and no roles. It does not combine with variants either, since it has no
  variants, but two branches

## The base flow

### Use it when

You want the whole path of a unit on your own machine, with nothing to set up beyond the kit. Each role is a session
of a harness that you open, so that you can talk with it as it works. Use it for a first unit, or when you want to see
each step. An approved task or bug that needs no plan skips the planner.

### Set up

Run `npx agentrite init` with the harnesses you use, as in the quick start of [`README.md`](README.md). The options and
the keys of `agentrite.json` are in [`SETUP.md`](SETUP.md#installing-it-into-a-project) and
[The project's settings](SETUP.md#the-projects-settings). What the shipped roles do is in [`ROLES.md`](ROLES.md).

### Steps

1. Write the spec on the default branch with the specifier. Start it with `claude --agent specifier`, or ask any Claude
   Code session to act as the specifier:

   ```sh
   claude --agent specifier
   ```

   You may then have the spec-reviewer review the spec, before the approval and on the default branch. Start it the
   same way, or with `npx agentrite run`. Take its findings to the specifier. The command for the spec-reviewer:

   ```sh
   npx agentrite run spec-reviewer opencode 0007
   ```

2. Approve the spec, on the default branch:

   ```sh
   npx agentrite approve 0007
   ```

3. Cut the unit's branch from the default branch, and stay on it:

   ```sh
   git checkout -b feature-0007-<name> master
   ```

4. Have the planner write the plan for unit 0007. Start it with `claude --agent planner`, or ask any Claude Code
   session to act as the planner:

   ```sh
   claude --agent planner
   ```

5. Have the implementer build the unit, in a session of its own, started the same way:

   ```sh
   claude --agent implementer
   ```

6. Have the reviewer review it, in a session of another harness and model:

   ```sh
   npx agentrite run reviewer opencode 0007
   ```

7. Continue the implementer's session to have it take the reviewer's findings, and repeat steps 6 and 7 until no
   finding blocks:

   ```sh
   claude --continue
   ```

8. Set the unit to `implemented` on its branch, and merge it. Check the branch out first when you are not on it, as
   after a unit run in the sandbox, which moves the branch but leaves you on the branch you were on:

   ```sh
   git checkout feature-0007-<name>
   npx agentrite complete 0007
   git checkout master
   git merge feature-0007-<name>
   ```

You may run each role in a harness and on a model of your own, with the model given as the harness takes it. You may
continue a session, as you do the implementer's when it takes the findings of a review.

`npx agentrite run <role> <harness> <unit>` starts such a session for one role and one unit, as in the example below.
Step 6 uses it. It is in [agentrite run](COMMANDS.md#agentrite-run):

```sh
npx agentrite run reviewer opencode 0007 --model openai/gpt-6.2-sol
```

## With the sandbox

### Use it when

You want the planner, the implementer and the reviewer to run in a container, on a clone of the unit's branch, so that
an agent works without your checkout, your files outside the project or your network. Use it for a harness that you
let run on its own. The specifier and the approval stay on the host.

### Set up

Set `sandbox` to `true` in `agentrite.json`, which `npx agentrite init` writes unless you give `--no-sandbox`, and have
Docker on the host, as in [Before the first run](SANDBOX.md#before-the-first-run).

### Steps

1. Write and approve the spec, as steps 1 and 2 of [the base flow](#the-base-flow)
2. Start the unit run, which cuts the unit's branch and opens a shell in the container:

   ```sh
   ./sandbox.sh 0007
   ```

3. Run the planner, the implementer and the reviewer in that shell, each in a session of a harness opened there, as
   steps 4 to 7 of the base flow. The work is committed on the branch
4. Leave the shell, and the work is brought back to the unit's branch on the host, as in
   [Getting the work back](SANDBOX.md#getting-the-work-back):

   ```sh
   exit
   ```

5. Do step 8 of the base flow, on the host. The unit run is in [Running a unit](SANDBOX.md#running-a-unit)

## With the orchestrator

### Use it when

You want one command to take an approved unit through its roles, each step in a harness and on a model of its own, and
to stop where you are needed. Use it for a unit that you leave running.

### Set up

Set `orchestrator` in `agentrite.json`, naming a definition, which `npx agentrite init` writes unless you give
`--no-orchestrator`. The definition is in [The definition](ORCHESTRATOR.md#the-definition).

### Steps

1. Write and approve the spec, as steps 1 and 2 of [the base flow](#the-base-flow)
2. Cut the unit's branch on the host, as step 3 of the base flow, and run the orchestrator on it:

   ```sh
   npx agentrite orchestrate 0007
   ```

   In the sandbox, the unit run starts it, and the run cuts the branch:

   ```sh
   ./sandbox.sh 0007 npx agentrite orchestrate 0007 --skip-permissions
   ```

3. Resume a run that stopped for you where it ran, with `--prompt` for your words, as in
   [How a run ends](ORCHESTRATOR.md#how-a-run-ends). On the host:

   ```sh
   npx agentrite orchestrate 0007 --resume
   ```

   In the sandbox:

   ```sh
   ./sandbox.sh 0007 npx agentrite orchestrate 0007 --resume --skip-permissions
   ```

4. Do step 8 of the base flow. The two places it runs in are in
   [On the host and in the sandbox](ORCHESTRATOR.md#on-the-host-and-in-the-sandbox)

## With variants

### Use it when

You want two or more implementations of one unit, each on a branch of its own, so that two models can build it and you
can put the results side by side, take one and delete the others. Use it for a unit whose result you want to compare.

### Set up

Set up the sandbox, and nothing beyond it. A variant is a unit run, as in
[Two implementations of one unit](SANDBOX.md#two-implementations-of-one-unit).

### Steps

1. Write and approve the spec, as steps 1 and 2 of [the base flow](#the-base-flow)
2. Start one unit run for each variant, in two terminals, which cuts its branch, with the roles by hand as in
   [the sandbox](#with-the-sandbox), or with a command of the orchestrator in each:

   ```sh
   ./sandbox.sh 0007 --variant opus
   ./sandbox.sh 0007 --variant gpt
   ```

   ```sh
   ./sandbox.sh 0007 --variant opus npx agentrite orchestrate 0007 --skip-permissions
   ./sandbox.sh 0007 --variant gpt npx agentrite orchestrate 0007 --skip-permissions
   ```

   To have the two built by two models, give each command a `--role` for the implementer. One definition then serves
   both variants, with no copy of it:

   ```sh
   ./sandbox.sh 0007 --variant opus npx agentrite orchestrate 0007 --skip-permissions \
     --role implementer=claude/claude-opus-5-5
   ./sandbox.sh 0007 --variant gpt npx agentrite orchestrate 0007 --skip-permissions \
     --role implementer=opencode/openai/gpt-6.2-sol
   ```

3. Compare the two results with git:

   ```sh
   git diff feature-0007-<name>--opus feature-0007-<name>--gpt
   ```

4. Set the variant that you take to `implemented`, on its branch:

   ```sh
   git checkout feature-0007-<name>--opus
   npx agentrite complete 0007
   ```

5. Move the unit's branch to it, delete the other variant's branch, and merge, as step 8 of the base flow:

   ```sh
   git checkout master
   git branch --force feature-0007-<name> feature-0007-<name>--opus
   git branch --delete --force feature-0007-<name>--opus feature-0007-<name>--gpt
   git merge feature-0007-<name>
   ```

## With several reviewers

### Use it when

You want reviews of more than one model in a round, merged into one review by the review-merger, so that the
implementer takes one list of findings. Use it for a unit whose review you want to hear from more than one model.

### Set up

Have `review-merger` in `roles` of `agentrite.json`, which `npx agentrite init` writes, as in
[The project's settings](SETUP.md#the-projects-settings). To run the round by a definition, see
[The definition](ORCHESTRATOR.md#the-definition).

### Steps

1. Write and approve the spec, as steps 1 and 2 of [the base flow](#the-base-flow), and cut the unit's branch as in
   [the sandbox](#with-the-sandbox) or step 3 of the base flow
2. Have the planner and the implementer work, as steps 4 and 5 of the base flow
3. Tell each reviewer, when you run them by hand, that the review-merger merges its review, so that it makes a source
   review:

   ```sh
   npx agentrite run reviewer opencode 0007 --prompt "The review-merger merges your review of this round."
   npx agentrite run reviewer agy 0007 --prompt "The review-merger merges your review of this round."
   ```

4. Have the review-merger merge them, and the implementer take the merged review, as step 7 of the base flow:

   ```sh
   npx agentrite run review-merger claude 0007
   ```

5. Replace steps 3 and 4, by a definition, with a round of the implementer, two reviewers and the review-merger:

   ```json
   {
     "repeat": {
       "name": "review",
       "times": 3,
       "until": "no-findings",
       "steps": [
         { "role": "implementer", "harness": "claude", "model": "claude-sonnet-5-5" },
         { "role": "reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" },
         { "role": "reviewer", "harness": "agy", "model": "gemini-4-neon", "effort": "high" },
         { "role": "review-merger", "harness": "claude", "model": "claude-opus-5-5" }
       ]
     }
   }
   ```

6. Run the reviewers of the round at the same time, by a definition, as a group followed by the review-merger:

   ```json
   {
     "repeat": {
       "name": "review",
       "times": 3,
       "until": "no-findings",
       "steps": [
         { "role": "implementer", "harness": "claude", "model": "claude-sonnet-5-5" },
         {
           "parallel": {
             "steps": [
               { "role": "reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" },
               { "role": "reviewer", "harness": "agy", "model": "gemini-4-neon", "effort": "high" }
             ]
           }
         },
         { "role": "review-merger", "harness": "claude", "model": "claude-opus-5-5" }
       ]
     }
   }
   ```

   The orchestrator starts both reviewers together and the review-merger once both have ended. Resume a run that
   stopped at one of them with `--resume`, which reruns the reviewer that stopped and keeps the other's review, as in
   [How a run ends](ORCHESTRATOR.md#how-a-run-ends)

7. Do step 8 of the base flow

## With roles and a definition of the project's own

### Use it when

You want roles that the kit does not have, such as a security reviewer after the reviewer, and a definition of the
orchestrator that runs them as steps, with a harness, a model and an effort for each. Use it for a project whose
process has a stage the kit's four core roles do not cover.

### Set up

Add the role to `roles` of `agentrite.json`, with its file committed, and then run `npx agentrite refresh`, as in
[Adding a role](SETUP.md#adding-a-role). For a definition of your own, copy the kit's, and name the copy in
`orchestrator`:

```sh
cp node_modules/agentrite/orchestrator.json orchestrator.json
```

### Steps

1. Write and approve the spec, as steps 1 and 2 of [the base flow](#the-base-flow), and cut the unit's branch as in
   [the sandbox](#with-the-sandbox) or step 3 of the base flow
2. Run the role by hand at its moment, as you run the roles of the base flow, here after the reviewer:

   ```sh
   npx agentrite run security-reviewer opencode 0007
   ```

3. Run a definition instead, the project's own named in `orchestrator`, or one given for one run:

   ```sh
   npx agentrite orchestrate 0007 --definition trial.json
   ```

   A definition that runs the planner, then a repeat of the implementer and the reviewer, then the project's
   `security-reviewer`, with the harness, model and effort of each step:

   ```json
   {
     "steps": [
       { "role": "planner", "harness": "claude", "model": "claude-opus-5-5", "effort": "medium" },
       {
         "repeat": {
           "name": "review",
           "times": 3,
           "until": "no-blocking-findings",
           "steps": [
             { "role": "implementer", "harness": "claude", "model": "claude-sonnet-5-5", "effort": "medium" },
             { "role": "reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" }
           ]
         }
       },
       { "role": "security-reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" }
     ]
   }
   ```

4. Do step 8 of the base flow

The form of a definition is in [The definition](ORCHESTRATOR.md#the-definition).

## Two agents on one unit

### Use it when

You want two harnesses at once on one tree, in the container of one unit run, such as the implementer in one terminal
and the reviewer in another. Use it for a unit that you work on with two agents that talk through the files.

### Set up

Set up the sandbox, and nothing beyond it.

### Steps

1. Write and approve the spec, as steps 1 and 2 of [the base flow](#the-base-flow)
2. Start the unit run in one terminal, with the planner first, as step 4 of the base flow, and then, in the same
   session or a new one, the implementer:

   ```sh
   ./sandbox.sh 0007 claude
   ```

3. Connect a command to that run from another terminal, once the plan is committed, with the reviewer:

   ```sh
   ./sandbox.sh --connect 0007 opencode
   ```

4. End the first command last, since it owns the container, and the work is brought back as in
   [Two agents on one unit](SANDBOX.md#two-agents-on-one-unit)
5. Do step 8 of the base flow

The two commands share one clone and one branch, where [variants](#with-variants) have one each, so that the two
agents write the same files and keeping them out of each other's way is up to you.

## The sandbox without the change process

### Use it when

You want a harness in the sandbox on a branch, with no specifier, approval, roles or orchestrator. Use it for a project
that wants the container and nothing of the process.

### Set up

Run `npx agentrite init --sandbox-only` with the harnesses, as in
[Installing it into a project](SETUP.md#installing-it-into-a-project):

```sh
npx agentrite init --sandbox-only claude
```

### Steps

There is no unit and no approval here. You run a branch. The details are in
[Running on a branch without the change process](SANDBOX.md#running-on-a-branch-without-the-change-process).

1. Run the `init` above, once
2. Run the harness on a branch, which is cut from the default branch when it does not exist and run on a clone:

   ```sh
   ./sandbox.sh docs-rewrite claude
   ```

3. Start a second command beside it, from another terminal:

   ```sh
   ./sandbox.sh --connect docs-rewrite
   ```

4. Merge the branch with git:

   ```sh
   git merge docs-rewrite
   ```

## Combinations

You can take one unit through every way above at once: in the sandbox, by a definition of your own, in two variants,
each with several reviewers, with a second command connected to one of the variants.

1. Write and approve the spec, as steps 1 and 2 of [the base flow](#the-base-flow)
2. Write the project's definition, `orchestrator.json`, named in `orchestrator`: a round of the implementer, two
   reviewers and the review-merger, as in [several reviewers](#with-several-reviewers), and the project's
   `security-reviewer` after the repeat, as in [roles of its own](#with-roles-and-a-definition-of-the-projects-own).
   Give the second variant a copy of it with other models, `orchestrator-gpt.json`
3. Start one orchestrator run in each variant, in two terminals, as in [variants](#with-variants), in
   [the sandbox](#with-the-sandbox) and by [the orchestrator](#with-the-orchestrator):

   ```sh
   ./sandbox.sh 0007 --variant opus npx agentrite orchestrate 0007 --skip-permissions
   ./sandbox.sh 0007 --variant gpt npx agentrite orchestrate 0007 --skip-permissions --definition orchestrator-gpt.json
   ```

4. Open a shell beside the first variant in a third terminal, as in [two agents](#two-agents-on-one-unit), for
   `npx agentrite runs 0007` or `git log`:

   ```sh
   ./sandbox.sh --connect 0007 --variant opus
   ```

5. Compare the results, complete the variant you take, move the unit's branch, delete the other branch and merge, as
   steps 3 to 5 of [variants](#with-variants)
