# Claude Code Configuration

This project uses the [AGENTS.md](https://agents.md/) convention as the canonical source of coding agent instructions.
This CLAUDE.md file exists solely as a bridge that imports the kit's `process.md`, its standards and `AGENTS.md` into
Claude Code.

Instructions live in two places, and never in this file or `.claude/rules/`:

* the kit's instruction files at the root, `process.md`, `standards.md` and the role files, for anything every project
  follows
* [`AGENTS.md`](AGENTS.md) for anything specific to this repository

## Repository Instructions

@node_modules/agentrite/process.md
@node_modules/agentrite/standards.md
@AGENTS.md
