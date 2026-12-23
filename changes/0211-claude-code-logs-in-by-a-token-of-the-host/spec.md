# Claude Code in the sandbox logs in by a token of the host

## Context

When several variants of a unit run Claude Code at the same time, a run can stop with
`Failed to authenticate: OAuth session expired and could not be refreshed`, and every new run of the project then
fails until the human logs in again with `/login`. The likely cause, which is not proven, is that each variant renews
its own copy of the saved login and so ends the refresh token of the others.

`claude setup-token` makes a token that is valid for one year and that no run renews. Claude Code reads it from
`CLAUDE_CODE_OAUTH_TOKEN`, before its saved login. The kit already gives Junie and Copilot CLI a token from a file of
the developer's on the host, by one module both share. This unit gives Claude Code its token the same way, and builds
nothing more.

The human ran three `claude -p` at the same time on the host with the token alone, with Claude Code 2.1.356. Nothing
was run in the sandbox.

## Requirements

- R1: In a project that names `claude`, every start of the sandbox gives the token in the developer's file
  `agentrite/claude-token`, under `$XDG_CONFIG_HOME` or under `~/.config` when that is not set, to the command of the
  run as `CLAUDE_CODE_OAUTH_TOKEN`: in a session, a unit run, a variant and a resumed run alike
- R2: The file is read, refused and passed as Junie's is, with Junie's messages, which name this file and, where Junie's
  name Junie, Claude Code: the
  token is the file's text without the white space around it, and a file that cannot be read, that another user can
  read, or whose token holds a tab or a line break is refused. The kit itself puts the token in no command line, no file
  and no message
- R3: Where the file is missing or holds nothing but white space, a start does what it did before this unit and
  prints nothing of a token, so Claude Code uses its saved login or asks for `/login`
- R4: The unit tests of Junie's token file cover Claude Code's too, and a test shows R3
- R5: "Logging in" of Claude Code's section of `HARNESSES.md` says how the token is made, stored, replaced and
  removed, that it needs a subscription, that it is valid for one year, that it does not work with `--bare`, Remote
  Control or the connectors of claude.ai, and that on the host the kit gives none. It says that the agent in the
  sandbox can read the token, as it can read the saved login today, and that the token lasts a year where the saved
  login's access token lasts 8 hours and is renewed by a refresh token the agent can read as well
- R6: `SANDBOX.md` names the token where it names Junie's and Copilot CLI's: in "Logging in", in the table and the
  text of "Where things are kept on the host", and in the table of "A variant's home". It says that a harness
  other than Claude Code that the developer starts by hand in the sandbox's shell has the token in its environment, and
  that one that records its environment, as Junie does in the files of its sessions, may then keep a copy in the log
  directory, which removing the token's file does not remove
- R7: `npx agentrite run`, and so the orchestrator, starts every harness but Claude Code without
  `CLAUDE_CODE_OAUTH_TOKEN` in its environment, and a unit test shows it for each harness (was BTR8)

## Decisions

- **The usage supported.** A developer with a subscription runs Claude Code in the sandbox, in one run or several at
  the same time, on a token of their own. The secrecy of R2 defends against other users of the host and against what
  the kit commits, writes or prints, as for Junie's token, and not against the agent in the sandbox, which has the
  token in its environment
- **The token is of the machine**, as Junie's and Copilot CLI's are. A token per project is BTR1
- **No note for a missing file.** Junie's file gives a note that Junie will not be logged in. Here that would be
  false, since Claude Code has its saved login, and it would be printed at every start of a project that uses `/login`
- **Limitation: a token that Claude Code refuses shows Claude Code's own error.** The kit adds no message of its own,
  and whether Claude Code then falls back on the saved login is not known and not prevented. BTR5 and BTR6 hold both
- **Limitation: R2 is on what the kit writes, and not on what a harness writes.** The token is in the environment of
  the run's command, so of a harness the developer starts by hand in the sandbox's shell. Junie writes its environment
  into the files of its sessions, which are the developer's alone, as unit 0129 found for its own token. Whether it
  writes this variable was not checked. R7 keeps the token from the harnesses the kit starts, by the one way every start
  of `npx agentrite run` already drops the session variables of the other harnesses. The tokens of Junie and Copilot
  CLI stay in every harness's environment as they are, since nobody asked for that change
- **Limitation: nothing is checked in the sandbox before the unit is built.** Whether the token holds through a long
  run, and with the sandbox's version of Claude Code, is seen in the human's next series of variants. A failure there
  is a new unit. BTR7 holds the check
- **The copying of the saved login stays as it is.** Its fault is not proven, so a fix would be a guess. Once the
  failure is reproduced it is a bug of its own
- **Rejected: an API key**, which is billed as paid usage and not on the subscription

## Non-goals

- Claude Code on the host, and the logins of the other harnesses
- Proving or fixing the cause of the failure of the saved login
- Revoking a token, for which Claude Code documents no way

## Beyond the request

1. A token per project, which goes before the machine's. It costs a second file to look for, its place and name, a
   rule of which is used and what a start prints of it, and the same text in two documents. Without it, a developer
   with two subscriptions swaps the one file, or runs one project on `/login`
2. A warning at a start when the token's year is nearly over. The kit does not know when a token was made, so it
   would go by the file's time of change, which a copy or a restore resets. Without it, the runs fail after a year
   with Claude Code's own error, or go on with the saved login where Claude Code falls back on it, and the human makes a
   new token in a minute
3. A command of the kit that takes the token on its standard input and writes the file as the developer's alone.
   It costs a command, its section in `COMMANDS.md` and its tests. Without it, the human writes the file by hand, as
   for Junie's and Copilot CLI's, and a start refuses a file that others can read
4. No copying of Claude Code's saved login into a variant's home, and none back, in a run that has the token. It
   costs a case in the copying and its tests. Without it, the copies are made, and used only where Claude Code falls
   back on the saved login
5. A line of the kit's after Claude Code's error, in a headless run that fails to authenticate with the token, which
   names the token and its file. It costs telling an authentication error from Claude Code's output, and a test.
   Without it, the human reads Claude Code's own error
6. No run on the saved login for a run that was given a token, and a refusal of a file that is there and empty. It
   costs finding out what Claude Code does with a refused token, and keeping the saved login from such a run. Without
   it, a run with a bad token may work on the saved login without a word
7. A check in the sandbox before the unit is built: two variants at the same time on the token for over 8 hours, the
   time a saved login's access token lasts. It costs a day of the human's subscription and attention. Without it, the
   first real series of variants is the check
8. BTR8: taken, now R7
