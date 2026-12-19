# Claude Code Configuration

This project uses the [AGENTS.md](https://agents.md/) convention as the canonical source of coding agent instructions.
This CLAUDE.md file exists solely as a bridge that imports the kit's `process.md`, its standards, this repository's
`standards.project.md` and `AGENTS.md` into Claude Code.

Instructions live in three places, and never in this file or `.claude/rules/`:

* the kit's instruction files at the root, `process.md`, `standards.md` and the role files, for anything every project
  follows
* [`standards.project.md`](standards.project.md) for this repository's rules on what the committed result must look like
* [`AGENTS.md`](AGENTS.md) for where things are, which command to run and how an agent acts in this repository

## Repository Instructions

@node_modules/agentrite/process.md
@node_modules/agentrite/standards.md
@standards.project.md
@AGENTS.md
