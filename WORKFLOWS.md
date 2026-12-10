# Ways to use the kit

This document helps you choose the way of using the kit that fits, and says what to run for it, in what order. Every
way adds to one base flow, and the ways combine. What a command takes and does, and what it refuses, is in the
references: [`COMMANDS.md`](COMMANDS.md), [`SANDBOX.md`](SANDBOX.md), [`ORCHESTRATOR.md`](ORCHESTRATOR.md) and
[`SETUP.md`](SETUP.md). Here the commands are written as a project that installed the kit runs them, and unit `0007`
stands for the unit, `feature-0007-<name>` for its branch and `master` for the default branch.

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

The base flow is left out of the table, since every way adds to it. A cell of a row says whether the way of the row
combines with the way of the column.

| Row \ Column             | Sandbox                                      | Orchestrator                                   | Variants                                    | Several reviewers                       | Own roles and definition                | Two agents                        | Sandbox alone                                  |
|--------------------------|----------------------------------------------|------------------------------------------------|---------------------------------------------|-----------------------------------------|-----------------------------------------|-----------------------------------|------------------------------------------------|
| Sandbox                  | -                                            | Yes                                            | Yes                                         | Yes                                     | Yes                                     | Yes                               | No: it runs a unit, and that runs a branch     |
| Orchestrator             | Yes                                          | -                                              | Yes                                         | Yes                                     | Yes                                     | Yes                               | No: a sandbox-only project has no orchestrator |
| Variants                 | Needs it: `./sandbox.sh --variant` runs it   | Yes                                            | -                                           | Yes                                     | Yes                                     | Yes                               | No: there are no variants, but two branches    |
| Several reviewers        | Yes                                          | Yes                                            | Yes                                         | -                                       | Yes                                     | Yes                               | No: a sandbox-only project has no roles        |
| Own roles and definition | Yes                                          | Yes                                            | Yes                                         | Yes                                     | -                                       | Yes                               | No: a sandbox-only project has no roles        |
| Two agents               | Needs it: it connects to a unit run          | Yes                                            | Yes                                         | Yes                                     | Yes                                     | -                                 | Yes: `--connect` takes the branch              |
| Sandbox alone            | No: it runs a branch, and the sandbox a unit | No: a sandbox-only project has no orchestrator | No: there are no variants, but two branches | No: a sandbox-only project has no roles | No: a sandbox-only project has no roles | Yes: `--connect` takes the branch | -                                              |

## The base flow

### What it gives you

The whole path of a unit, on your own machine, with nothing to set up beyond the kit. Each role is a session of a
harness that you open, so that you can talk with it as it works. It fits a first unit, and a project that wants to
see each step. An approved task or bug that needs no plan skips the planner.

### What the project sets up

Nothing beyond `npx agentrite init` with the harnesses you use, as in the quick start of [`README.md`](README.md). The
options and the keys of `agentrite.json` are in [`SETUP.md`](SETUP.md#installing-it-into-a-project) and
[The project's settings](SETUP.md#the-projects-settings).

### One unit, from approval to merge

1. The specifier writes the spec on the default branch, in a session of a harness started with the role as its
   agent, or in a session of `claude` that you ask to act as the specifier:

   ```sh
   claude --agent specifier
   ```

   The spec-reviewer may then review the spec, before the approval and on the default branch, in a session of a harness
   started with the role as its agent, or with `npx agentrite run`. The specifier takes its findings with you. The
   command for the spec-reviewer:

   ```sh
   npx agentrite run spec-reviewer opencode 0007
   ```

2. You approve the spec, on the default branch:

   ```sh
   npx agentrite approve 0007
   ```

3. You cut the unit's branch from the default branch, and stay on it:

   ```sh
   git checkout -b feature-0007-<name> master
   ```

4. The planner writes the plan, in a session of `claude` that you ask to act as the planner for unit 0007, or in one
   started with the role as its agent and that request:

   ```sh
   claude --agent planner
   ```

5. The implementer builds the unit, in a session of its own, asked the same way:

   ```sh
   claude --agent implementer
   ```

6. The reviewer reviews it, in a session of another harness and model:

   ```sh
   npx agentrite run reviewer opencode 0007
   ```

7. The implementer takes the reviewer's findings, in its session continued, and steps 6 and 7 repeat until no finding
   blocks:

   ```sh
   claude --continue
   ```

8. You set the unit to `implemented` on its branch, and merge it. Check the branch out first when you are not on it,
   as after a unit run in the sandbox, which moves the branch but leaves you on the branch you were on:

   ```sh
   git checkout feature-0007-<name>
   npx agentrite complete 0007
   git checkout master
   git merge feature-0007-<name>
   ```

Each role may run in a harness and on a model of its own, with the model given as the harness takes it. A session may
be continued, as the implementer's is when it takes the findings of a review.

`npx agentrite run <role> <harness> <unit>` starts such a session for one role and one unit, as in the example below.
Step 6 uses it. It is in [agentrite run](COMMANDS.md#agentrite-run):

```sh
npx agentrite run reviewer opencode 0007 --model openai/gpt-6.2-sol
```

### Combines with

Every other way adds to this one. Which of them combine is in [How the ways combine](#how-the-ways-combine).

## With the sandbox

### What it gives you

The planner, the implementer and the reviewer run in a container, on a clone of the unit's branch, so that an agent
works without your checkout, your files outside the project or your network. It fits a harness that you let run on its
own. The specifier and the approval stay on the host.

### What the project sets up

`sandbox` set to `true` in `agentrite.json`, which `npx agentrite init` writes unless `--no-sandbox` is given, and
Docker on the host, as in [Before the first run](SANDBOX.md#before-the-first-run).

### One unit, from approval to merge

1. The specifier and the approval, as steps 1 and 2 of [the base flow](#the-base-flow)
2. You start the unit run, which cuts the unit's branch and opens a shell in the container:

   ```sh
   ./sandbox.sh 0007
   ```

3. In that shell, the planner, the implementer and the reviewer, each in a session of a harness opened there, as steps
   4 to 7 of the base flow. The work is committed on the branch
4. You leave the shell, and the work is brought back to the unit's branch on the host, as in
   [Getting the work back](SANDBOX.md#getting-the-work-back):

   ```sh
   exit
   ```

5. Step 8 of the base flow, on the host. The unit run is in [Running a unit](SANDBOX.md#running-a-unit)

### Combines with

Every way but [the sandbox without the change process](#the-sandbox-without-the-change-process), which runs a branch
and no unit. [Variants](#with-variants) and [two agents](#two-agents-on-one-unit) need it.

## With the orchestrator

### What it gives you

One command takes an approved unit through its roles, each step in a harness and on a model of its own, and stops
where the human is needed. It fits a unit that you leave running.

### What the project sets up

`orchestrator` in `agentrite.json`, naming a definition, which `npx agentrite init` writes unless `--no-orchestrator`
is given. The definition is in [The definition](ORCHESTRATOR.md#the-definition).

### One unit, from approval to merge

1. The specifier and the approval, as steps 1 and 2 of [the base flow](#the-base-flow)
2. On the host, you cut the unit's branch as step 3 of the base flow, and run the orchestrator on it:

   ```sh
   npx agentrite orchestrate 0007
   ```

   In the sandbox, the unit run starts it, and the branch is cut by the run:

   ```sh
   ./sandbox.sh 0007 npx agentrite orchestrate 0007 --skip-permissions
   ```

3. A run that stopped for you is resumed where it ran, with `--prompt` for your words, as in
   [How a run ends](ORCHESTRATOR.md#how-a-run-ends). On the host:

   ```sh
   npx agentrite orchestrate 0007 --resume
   ```

   In the sandbox:

   ```sh
   ./sandbox.sh 0007 npx agentrite orchestrate 0007 --resume --skip-permissions
   ```

4. Step 8 of the base flow. The two places it runs in are in
   [On the host and in the sandbox](ORCHESTRATOR.md#on-the-host-and-in-the-sandbox)

### Combines with

Every way but [the sandbox without the change process](#the-sandbox-without-the-change-process), which has no
orchestrator. In the sandbox, as above.

## With variants

### What it gives you

Two or more implementations of one unit, each on a branch of its own, so that two models can build it and you can put
the results side by side, take one and delete the others. It fits a unit whose result you want to compare.

### What the project sets up

The sandbox, and nothing beyond it. A variant is a unit run, as in
[Two implementations of one unit](SANDBOX.md#two-implementations-of-one-unit).

### One unit, from approval to merge

1. The specifier and the approval, as steps 1 and 2 of [the base flow](#the-base-flow)
2. In two terminals, one unit run for each variant, which cuts its branch, with the roles by hand as in
   [the sandbox](#with-the-sandbox), or with a command of the orchestrator in each:

   ```sh
   ./sandbox.sh 0007 --variant opus
   ./sandbox.sh 0007 --variant gpt
   ```

   ```sh
   ./sandbox.sh 0007 --variant opus npx agentrite orchestrate 0007 --skip-permissions
   ./sandbox.sh 0007 --variant gpt npx agentrite orchestrate 0007 --skip-permissions
   ```

3. You compare the two results with git:

   ```sh
   git diff feature-0007-<name>--opus feature-0007-<name>--gpt
   ```

4. You set the variant that you take to `implemented`, on its branch:

   ```sh
   git checkout feature-0007-<name>--opus
   npx agentrite complete 0007
   ```

5. You move the unit's branch to it, delete the other variant's branch, and merge, as step 8 of the base flow:

   ```sh
   git checkout master
   git branch --force feature-0007-<name> feature-0007-<name>--opus
   git branch --delete --force feature-0007-<name>--opus feature-0007-<name>--gpt
   git merge feature-0007-<name>
   ```

### Combines with

Every way but [the sandbox without the change process](#the-sandbox-without-the-change-process), which has no
variants. It needs [the sandbox](#with-the-sandbox). A second command beside a variant is
[two agents](#two-agents-on-one-unit) with `--variant`.

## With several reviewers

### What it gives you

Reviews of more than one model in a round, merged into one review by the review-merger, so that the implementer takes
one list of findings. It fits a unit whose review you want to hear from more than one model.

### What the project sets up

`review-merger` in `roles` of `agentrite.json`, which `npx agentrite init` writes, as in
[The project's settings](SETUP.md#the-projects-settings). By a definition, the round is in
[The definition](ORCHESTRATOR.md#the-definition).

### One unit, from approval to merge

1. The specifier and the approval, as steps 1 and 2 of [the base flow](#the-base-flow), and the unit's branch as in
   [the sandbox](#with-the-sandbox) or step 3 of the base flow
2. The planner and the implementer, as steps 4 and 5 of the base flow
3. By hand, each reviewer is told that the review-merger merges its review, so that it makes a source review:

   ```sh
   npx agentrite run reviewer opencode 0007 --prompt "The review-merger merges your review of this round."
   npx agentrite run reviewer claude 0007 --prompt "The review-merger merges your review of this round."
   ```

4. The review-merger merges them, and the implementer takes the merged review, as step 7 of the base flow:

   ```sh
   npx agentrite run review-merger claude 0007
   ```

5. By a definition, a round of the implementer, two reviewers and the review-merger replaces steps 3 and 4:

   ```json
   {
     "repeat": {
       "name": "review",
       "times": 3,
       "until": "no-findings",
       "steps": [
         { "role": "implementer", "harness": "claude", "model": "claude-sonnet-5-5" },
         { "role": "reviewer", "harness": "opencode", "model": "openai/gpt-6.2-sol", "effort": "high" },
         { "role": "reviewer", "harness": "claude", "model": "claude-opus-5-5", "effort": "high" },
         { "role": "review-merger", "harness": "claude", "model": "claude-opus-5-5" }
       ]
     }
   }
   ```

6. By a definition, the reviewers of the round can run at the same time, as a group followed by the review-merger:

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
               { "role": "reviewer", "harness": "claude", "model": "claude-opus-5-5", "effort": "high" }
             ]
           }
         },
         { "role": "review-merger", "harness": "claude", "model": "claude-opus-5-5" }
       ]
     }
   }
   ```

   The orchestrator starts both reviewers together and the review-merger once both have ended. A run that stopped at
   one of them is resumed with `--resume`, which reruns the reviewer that stopped and keeps the other's review, as in
   [How a run ends](ORCHESTRATOR.md#how-a-run-ends)

7. Step 8 of the base flow

### Combines with

Every way but [the sandbox without the change process](#the-sandbox-without-the-change-process), which has no roles.

## With roles and a definition of the project's own

### What it gives you

Roles that the kit does not have, such as a security reviewer after the reviewer, and a definition of the
orchestrator that runs them as steps, with a harness, a model and an effort for each. It fits a project whose process
has a stage the kit's four roles do not cover.

### What the project sets up

The role in `roles` of `agentrite.json`, with its file committed, and then `npx agentrite refresh`, as in
[Adding a role](SETUP.md#adding-a-role). For a definition of its own, a copy of the kit's, named in `orchestrator`:

```sh
cp node_modules/agentrite/orchestrator.json orchestrator.json
```

### One unit, from approval to merge

1. The specifier and the approval, as steps 1 and 2 of [the base flow](#the-base-flow), and the unit's branch as in
   [the sandbox](#with-the-sandbox) or step 3 of the base flow
2. By hand, the role is taken on at its moment, as the roles of the base flow are, here after the reviewer:

   ```sh
   npx agentrite run security-reviewer opencode 0007
   ```

3. By a definition, the project's own named in `orchestrator`, or one given for one run:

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

4. Step 8 of the base flow

The form of a definition is in [The definition](ORCHESTRATOR.md#the-definition).

### Combines with

Every way but [the sandbox without the change process](#the-sandbox-without-the-change-process), which has no roles.

## Two agents on one unit

### What it gives you

Two harnesses at once on one tree, in the container of one unit run, such as the implementer in one terminal and the
reviewer in another. It fits a unit that you work on with two agents that talk through the files.

### What the project sets up

The sandbox, and nothing beyond it.

### One unit, from approval to merge

1. The specifier and the approval, as steps 1 and 2 of [the base flow](#the-base-flow)
2. In one terminal, the unit run, with the planner first, as step 4 of the base flow, and then, in the same session
   or a new one, the implementer:

   ```sh
   ./sandbox.sh 0007 claude
   ```

3. Once the plan is committed, in another terminal, a command connected to that run, with the reviewer:

   ```sh
   ./sandbox.sh --connect 0007 opencode
   ```

4. You end the first command last, since it owns the container, and the work is brought back as in
   [Two agents on one unit](SANDBOX.md#two-agents-on-one-unit)
5. Step 8 of the base flow

The two commands share one clone and one branch, where [variants](#with-variants) have one each, so that the two
agents write the same files and keeping them out of each other's way is yours.

### Combines with

Every other way. It needs [the sandbox](#with-the-sandbox), and `--connect` with `--variant` joins the container of a
[variant](#with-variants). It combines with
[the sandbox without the change process](#the-sandbox-without-the-change-process) too, whose branch `--connect` takes.

## The sandbox without the change process

### What it gives you

A harness in the sandbox on a branch, with no specifier, approval, roles or orchestrator. It fits a project that wants
the container and nothing of the process.

### What the project sets up

`npx agentrite init --sandbox-only` with the harnesses, as in
[Installing it into a project](SETUP.md#installing-it-into-a-project):

```sh
npx agentrite init --sandbox-only claude
```

### One unit, from approval to merge

There is no unit and no approval, and the list runs from the `init` to the merge. The details are in
[Running on a branch without the change process](SANDBOX.md#running-on-a-branch-without-the-change-process).

1. The `init` above, once
2. The harness on a branch, which is cut from the default branch when it does not exist and run on a clone:

   ```sh
   ./sandbox.sh docs-rewrite claude
   ```

3. A second command beside it, from another terminal:

   ```sh
   ./sandbox.sh --connect docs-rewrite
   ```

4. You merge the branch with git:

   ```sh
   git merge docs-rewrite
   ```

### Combines with

[Two agents](#two-agents-on-one-unit) alone, whose `--connect` takes a branch. It combines with no other way, since a
project with no change process has no roles, orchestrator or variants.

## Combinations

One unit through every way above at once: in the sandbox, by a definition of the project's own, in two variants, each
with several reviewers, with a second command connected to one of the variants.

1. The specifier and the approval, as steps 1 and 2 of [the base flow](#the-base-flow)
2. The project's definition, `orchestrator.json`, named in `orchestrator`: a round of the implementer, two reviewers
   and the review-merger, as in [several reviewers](#with-several-reviewers), and the project's `security-reviewer`
   after the repeat, as in [roles of its own](#with-roles-and-a-definition-of-the-projects-own). The second variant
   gets a copy of it with other models, `orchestrator-gpt.json`
3. In two terminals, one orchestrator run in each variant, as in [variants](#with-variants), in
   [the sandbox](#with-the-sandbox) and by [the orchestrator](#with-the-orchestrator):

   ```sh
   ./sandbox.sh 0007 --variant opus npx agentrite orchestrate 0007 --skip-permissions
   ./sandbox.sh 0007 --variant gpt npx agentrite orchestrate 0007 --skip-permissions --definition orchestrator-gpt.json
   ```

4. In a third terminal, a shell beside the first variant, as in [two agents](#two-agents-on-one-unit), for
   `npx agentrite runs 0007` or `git log`:

   ```sh
   ./sandbox.sh --connect 0007 --variant opus
   ```

5. The comparison, the completion on the variant taken, the move of the unit's branch, the deletion of the other
   branch and the merge, as steps 3 to 5 of [variants](#with-variants)
