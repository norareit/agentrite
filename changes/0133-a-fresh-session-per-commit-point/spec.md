# A fresh session per commit point

## Context

This unit is under consideration. It is specified so that it can be weighed, and it is not to be approved before the
human has decided that it is needed. Unit 0132 makes Claude Code compact at 300k, a cheaper step that may be enough.
The decision is taken on the next implementer runs after 0132, by comparing their input tokens and peak context with
the runs of 0127 (73M input tokens, 369 calls, a peak of 365k) and 0129 (42M, 234 calls, a peak of 366k), and by
whether compaction made the implementer lose track of its work. When 0132 is enough, this unit is cancelled.

An API call sends the whole context again, so what a step costs is about its number of calls times its context. The
implementer is the longest step of a run, and its context grows with every file it reads and every test it runs, also
long after these stop mattering. What it needs to go on is on disk once it has committed: the ticked tasks of
`plan.md`, the commits and `record.md`. A fresh session at each commit point starts at the fixed cost of the
instructions, the spec and the plan, rather than carrying everything that came before.

## Requirements

1. A step of the definition may hold the key `sessions`, a whole number from 2 to 20, the most sessions the step may
   take. The command refuses a definition in which a step holds `sessions` and its role is not `implementer`, or the
   value is not such a number, and names the step and the key
2. The key `outcome` of a step's outcome may hold `"continues"` for a step that holds `sessions`: the step reached a
   commit point of the plan, committed the work up to it, and leaves work for a next session. The outcome of a step
   without `sessions` that holds `"continues"` is an outcome not of the form
3. For a step that holds `sessions`, the request that the command adds to the prompt says: that after each commit
   point of the plan at which tasks remain, the agent commits, ends with the outcome `continues` and goes no further;
   that it ends with `done`, `needs-human` or `failed` as before otherwise; and the number of the session and the most
   it may take
4. After a step whose outcome is `continues`, the command runs the step again in a new session of its harness, not
   continuing the last: the same role, harness, model, effort, round and `timeoutMinutes`. Its prompt says that an
   earlier session of the step did the work up to its last commit, and that the session starts by reading the plan,
   the record and the commits of the branch, and goes on with the first task of the plan that is not ticked. The
   step's own `prompt` follows, and then the request of requirement 3
5. A session that gives `continues` while the working tree holds a change that is not committed, of a path that git
   does not ignore, stops the run, and the end report names the paths, at most 20 and how many more there are
6. The session of a step that gives `continues` when it is the last session `sessions` allows stops the run, and the
   end report says that the step used every session it may take
7. Each such session is a step of the run in every other respect, as an ask again is: it has the next number, its
   lines before and after it, its files in the run's directory, its place in `state.json` and its row in the end
   report. Its lines and its row say `session <n> of <most>`. The end of a session that gives `continues` is printed
   as `continues after <time>`
8. A session that gives no outcome is asked again as any step is, and the outcome of the ask again stands for the
   session's, `continues` among them. In a repeat, the repeat's `until` is judged on the outcome of the last session
   of the step, not on that of each session
9. A resume of a run that stopped at a session reruns that session, as a resume reruns the step that stopped a run,
   and the count of sessions goes on from it
10. The kit's default definition holds `"sessions": 10` for its implementer
11. `ORCHESTRATOR.md` describes the key, the outcome `continues`, the sessions as steps, their lines, the two stops,
    and the resume, each in the section of the document it belongs to

## Decisions

- The agent says when to start a new session, and the command does not read the plan. The command would otherwise
  depend on the form of `plan.md`, which the planner writes and the project may change in its templates. The agent
  knows where it is in the plan; the command only acts on the outcome
- A new session starts at a commit point, and not at a size of the context. A commit point is where the work is on disk
  and the next task can start from the documents alone. A cut by size could fall in the middle of a task, whose state
  is then only in the context that is thrown away
- The key holds a most number of sessions rather than being on or off. A step that keeps continuing, as by an agent
  that ends each session early, is stopped instead of running without end. Ten covers the commit points of the
  largest plans so far
- The key is for the implementer alone. It is the one role that works through the commit points of a plan, and the
  one whose step grew large. Another role can be given it by a later unit when one needs it
- A session that continues with uncommitted work stops the run rather than being warned about. The next session reads
  its state from the commits; a change that is not committed would be missed or overwritten without anybody seeing it
- Each session is a step of its own, as an ask again is, so that the lines, the run's directory, `state.json`, the
  resume and the end report need no new form

## Non-goals

- Compacting a session, or choosing when the harness compacts. That is unit 0132, for Claude Code in this repository
- Sessions per commit point for the planner, the reviewer or a role of a project
- Changing the plan template, the planner or what a commit point is
- Running the tests less often. That is decided apart

## Beyond the request

1. A `sessions` for a harness other than Claude Code that is tested against that harness, as OpenCode and Codex.
   The requirements hold for every harness alike, as an ask again does, and no harness gets a test of its own. Without
   it, a harness that keeps something between sessions on its own would only show when it is run
2. The number of input tokens of each step in the end report, so that the effect of this unit can be read from a run
   instead of from the harness's logs. Without it, the measuring that decides this unit is done by hand, as for 0127
   and 0129
