# Claude Code in the sandbox logs in by a token of the host

## Context

When several variants of a unit run Claude Code at the same time, a run can stop with
`Failed to authenticate: OAuth session expired and could not be refreshed`. Every new run of the project then fails
too, until the human logs in again with `/login`. This was seen in two series of variants in a project other than
this one.

The likely cause is not proven and was not reproduced:

* Each variant has a copy of Claude Code's saved login, and a run that renews its copy changes that copy alone
* Users of Claude Code report in its issues that a refresh token can be used only once. A run that renews its copy
  would then leave every other copy, and the project's own login, with a refresh token that no longer works
* A lock between the processes would not help, since each variant has a file of its own

This unit does not rest on that cause. It gives Claude Code in the sandbox a login that no run renews: a token that
`claude setup-token` makes, which the human keeps in a file on the host and the sandbox gives to Claude Code as the
environment variable `CLAUDE_CODE_OAUTH_TOKEN`.

### What was checked against the kit

At `849a1563`, by reading the code and `SANDBOX.md`:

* The copying is as the request says. "A variant's home" of `SANDBOX.md` and `container/variant-home.mjs` copy
  `.claude/.credentials.json` into a variant's home at each of its starts, and write a login that the variant made or
  renewed back after its run and before every later run of the project
* The kit takes a token of the host for Junie and for Copilot CLI already, by one module both share: a file of the
  developer's under the configuration directory, `agentrite/junie-token` and `agentrite/copilot-token`, read at each
  start in a project that names the harness, refused when it cannot be read, when another user can read it and when
  the token holds a tab or a line break, and given to the command of the run as an environment variable by its name,
  so that its value is in no command line. A shell connected with `--connect` has the environment of the run it joins
* Both files are of the machine and not of a project
* The sandbox holds no version of Claude Code of its own choosing. It takes the one the project gives in
  `CLAUDE_CODE_VERSION`, else the host's, else the latest published. This repository gives none, so its sandbox holds
  the host's
* Nothing in the kit is named a scoring. A command of another project that scores variants in the sandbox is given
  the token as every other command of a run is

### What Claude Code documents

Read on 2026-12-22 from the page on authentication of Claude Code's documentation:

* `claude setup-token` makes a token that is valid for one year, through the same authorization in the browser as
  `/login`. It prints the token and saves it nowhere
* The token needs a subscription. It cannot start a Remote Control session or fetch the connectors of claude.ai, and
  `--bare` does not read the variable
* Of several logins, Claude Code takes the first of: the credentials of a cloud provider, `ANTHROPIC_AUTH_TOKEN`,
  `ANTHROPIC_API_KEY`, the output of `apiKeyHelper`, `CLAUDE_CODE_OAUTH_TOKEN`, and last the login that `/login` saved.
  An API key that `/login` saved goes before all of them when `CI` is not set
* `/login` in a session that has the variable switches that session to the new login
* The page says nothing of what Claude Code does with a token that is invalid or expired, whether it then falls back
  on the saved login, and how a token is revoked

### What was measured

By the human, on the host and not in the sandbox, with Claude Code 2.1.356 and an empty configuration directory:

* Three `claude -p` runs at the same time worked with the token alone. The same command without it answered
  `Not logged in`
* The requests counted towards the 5-hour limit of the subscription, and used no paid extra usage
* No credentials file was written, and `claude auth status` gave no end date for the login

By the specifier, on the host with Claude Code 2.1.356: the access token of a saved login lasts 8 hours. The
`expiresAt` of the host's `.claude/.credentials.json` was 28800 seconds after the time the file was last written.
Only that field and the names of the others were read, and no token.

### What is not known

* Whether a run of several hours keeps working with the token. The saved login breaks in long runs
* Whether the token works in the sandbox, with the version of Claude Code its image holds
* What Claude Code does and prints when the token is invalid, and whether it then uses a saved login
* Whether a run that has the token still renews or rewrites a saved login beside it
* Whether Claude Code writes the token into a file of its home, as Junie does with its own
* How a token is revoked

R12 has these found out before anything is built.

## Requirements

- R1: In a project that names `claude`, every start of the sandbox reads the file `agentrite/claude-token` under
  `$XDG_CONFIG_HOME`, or under `~/.config` when that is not set, and gives its token to the command of the run as
  `CLAUDE_CODE_OAUTH_TOKEN`. That holds for a session, a unit run, a variant, a run with `--in-place` or `--workdir`
  and a start that resumes a run of the orchestrator. A shell connected with `--connect` has what the run it joins
  has. A project that does not name `claude` reads no such file
- R2: The token is the file's text without the white space at its start and end. The file is read at each start and
  never written, copied or moved, so a token that is replaced or removed holds from the next start
- R3: Where the file is missing, a start does what it did before this unit: it gives no token, prints nothing of one,
  and Claude Code uses its saved login or asks for `/login`
- R4: A start is refused, before anything is started, built or cut, for a file that cannot be read, a file that a
  user other than the developer can read, and a token that holds a tab or a line break inside it, each in the order
  and with the message that Junie's file gets, naming this file and Claude Code. A file that holds nothing but white
  space is refused too, with a message that names the file and says to put a token in it or to remove it. No message
  holds the token or a part of it
- R5: A start that gives the token prints one line to standard error, which says that Claude Code is logged in by the
  token of that file and not by its saved login
- R6: A run that has the token makes no request with the saved login and does not renew or rewrite it, whether the
  saved login is valid, expired, broken or missing. A saved login that is expired or broken does not stop the run,
  and a token that Anthropic does not accept ends in a failure and not in a run on the saved login
- R7: A headless run of Claude Code that `npx agentrite run` or the orchestrator started, and that ends in an
  authentication error while `CLAUDE_CODE_OAUTH_TOKEN` is set, shows after Claude Code's own error one line more. The
  line names the variable as what Claude Code was logged in by, the file `agentrite/claude-token` of the host's
  configuration directory as where the sandbox takes it from, and says to replace the token or to remove the file.
  An authentication error is told by the errors that R12 recorded. In a session Claude Code's own message stands alone
- R8: The kit puts the token in no command line, no file of the project, its clone, its log directory, a variant's
  home, the home volume or an image, and in no message, no log, no record of a run of the orchestrator and no session
  trace. It reaches the container only as the environment of the run's command, as Junie's does
- R9: The token file's refusals, the one of white space among them, the start without the file, the line of R5 and
  the line of R7 have unit tests, and a test shows that the token is in no argument of a program the wrapper starts
- R10: "Logging in" of Claude Code's section of `HARNESSES.md` says:
    - how the token is made, with `claude setup-token` on the host, that it is shown once and that it needs a
      subscription
    - what the file holds, where it is put and that it is to be the developer's alone, as for Junie's
    - how it is replaced, by a new token written over the old, and removed, by removing the file, after which the
      saved login is used again, and that removing the file does not revoke the token
    - how it is revoked, as R12 found, or that no way was found
    - that it is valid for one year, after which a new one is made
    - that it does not work with `--bare`, Remote Control or the connectors of claude.ai
    - which logins go before it, as "What Claude Code documents" lists, the API key that `/login` saved among them,
      and that `/login` in a session with the token switches that session and saves a login
    - that the agent in the sandbox can read the token, since it is in its environment, as it can read the saved
      login in its home today, and how the two compare: the token is valid for a year and cannot be used for Remote
      Control or the connectors, and the saved login holds an access token of 8 hours and a refresh token that lasts
      until the sign-in ends
    - that with the token, any number of runs of the project work at one time, and without it the login is made with
      `/login` as before
    - that on the host the kit gives Claude Code no token
- R11: `SANDBOX.md` names the token where it names Junie's and Copilot CLI's: in "Logging in", in the table and the
  text of "Where things are kept on the host", and in the table of "A variant's home". Where R12 found that Claude
  Code writes the token into a file of its home, the text says which and how it is removed. "When something goes
  wrong" has an entry for a Claude Code that refuses its token, with the messages R12 recorded, why, and what to do
- R12: Before the plan is written, the record holds the outcome of a check in the sandbox, with the version of Claude
  Code its image held. The human starts it, and no role asks for the token, reads its file or prints the variable. It
  shows:
    - **Long and parallel**: at least two variants of one unit ran Claude Code at the same time with the token, each
      making a request at least once an hour for at least 9 hours from its first, which is longer than the 8 hours of
      a saved login's access token. Every request was answered
    - **Beside a saved login**: one of those variants had a valid saved login in its home and another a broken one or
      none. The saved login files were the same bytes after the runs as before, and a run of the project without the
      token still worked on its saved login afterwards
    - **A token that is not accepted**: a made-up token, beside a valid saved login, in a session and in a headless
      run. What Claude Code printed is recorded word for word, with whether it used the saved login
    - **Where the token is written**: whether the token's text is in a file of a variant's home or of the log
      directory after a run, found by a search that prints the names of files alone
    - **Revoking**: what was found on revoking a token, by trying where the human agrees to it
- R13: The unit is built only where R12 showed the first two. Where the first two failed, or where Claude Code used
  the saved login for a token that is not accepted and the planner finds no way to keep it from that, the unit goes
  back to the human with what was seen

## Decisions

- **The usage supported.** A developer with a subscription runs Claude Code in the sandbox, in a session and headless,
  in one run or in several at the same time, logged in by a token of `claude setup-token`. The token is the
  developer's and is trusted. A login by an API key, by a cloud provider or by an organization's gateway is outside
  the unit: each goes before the token in Claude Code's own order, and the kit neither sets nor removes one
- **What the secrecy of R8 defends against.** Other users of the host, who can read command lines and files that are
  not the developer's alone, and everything that is committed, logged or kept by the kit. It does not defend against
  the agent in the sandbox, which runs with the token in its environment and can read it, as it can read the saved
  login today, nor against a process of the developer's own on the host
- **Proposed, for the human to decide: the token is of the machine, once for all projects.** It follows Junie's and
  Copilot CLI's files, which are of the machine, a subscription is the developer's and not a project's, and one file
  is one thing to replace each year. Rejected: a token per project, which asks for a second place to look in and a
  rule on which goes first, for a case nobody has. BTR1 holds it
- **Proposed, for the human to decide: the copying of the saved login stays as it is, in this unit and after it.**
  The cause is not proven, so a fix of the copying would be a guess, and a developer with the token no longer meets
  the failure. A developer without a token still can. When that is reproduced, it is a bug of its own with its cause
  in evidence. Rejected: fixing it here, which doubles the unit for a cause nobody has shown
- **A file of white space alone is refused, and a missing file says nothing.** Both differ from Junie's and Copilot
  CLI's, where either gives a note that the harness will not be logged in. Claude Code has a saved login to fall back
  on, so a file that is there and empty would put a run on the saved login without a word, which the human does not
  want, and a missing file is the usual case of every project that logs in with `/login`, which a note at every start
  would only disturb
- **No falling back.** A run that was given a token and worked on the saved login would hide a token that has ended
  until the saved login broke again, in the parallel runs the token was made for. So the run fails and names the
  token
- **The line of R7 is for headless runs alone.** The orchestrator's steps fail hours after the start that printed
  the line of R5, and their error is the one the human reads. In a session the human sees Claude Code's own message
  and has the entry of `SANDBOX.md`
- **What an expired token prints is not checked.** A token ends after a year, so R12 checks a made-up one, and the
  line of R7 goes by what that printed. A token that ends with another error gets Claude Code's own message alone,
  and the entry of `SANDBOX.md` names the year
- **The check comes before the plan.** What is not known decides whether the unit can be built and what R6, R7, R10
  and R11 hold, so the planner writes against its outcome. It needs a token in a sandbox that does not give one yet.
  How that is done is the human's and the planner's, with a means that keeps to R8 and is not committed
- **The copies of the saved login into a variant go on.** With the token they are not used, and R12 shows that they
  are not changed. Leaving them out for a run with the token is BTR4
- **Rejected: an API key in the place of the token.** It is billed as paid usage and not on the subscription, which
  the human's runs are on
- **Rejected: reading the token from the developer's shell.** A variable exported on the host would reach every
  project of that shell unasked, and the kit takes no secret from the environment of the host for another harness

## Non-goals

- Claude Code on the host, which keeps the login it has
- The logins of the other harnesses
- Proving or fixing the cause of the failure of the saved login
- Revoking a token, which is the human's to do where a way is found
- Making or storing the token for the human: no command of the kit takes or writes it
- A warning before the token's year ends

## Beyond the request

1. A token per project, which goes before the machine's. It costs a second file to look for, its place and name, a
   rule of which is used and what a start prints of it, and the same text in two documents. Without it, a developer
   with two subscriptions swaps the one file, or runs one project on `/login`
2. A warning at a start when the token's year is nearly over. The kit does not know when a token was made, so it
   would go by the file's time of change, which a copy or a restore resets. Without it, the runs fail after a year
   with the line of R7 and the entry of `SANDBOX.md`, and the human makes a new token in a minute
3. A command of the kit that takes the token on its standard input and writes the file as the developer's alone.
   It costs a command, its section in `COMMANDS.md` and its tests. Without it, the human writes the file by hand, as
   for Junie's and Copilot CLI's, and a start refuses a file that others can read
4. No copying of Claude Code's saved login into a variant's home, and none back, in a run that has the token. It
   costs a case in the copying and its tests. Without it, the copies are made and not used
