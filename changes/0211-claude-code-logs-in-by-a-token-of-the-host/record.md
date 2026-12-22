---
kind: feature
status: draft
timestamp: 2026-12-22T21:32:25Z
---

# Claude Code in the sandbox logs in by a token of the host

## Log

- 2026-12-22T21:33:33Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's request, wrote the
  spec and record of the feature. Checked the request's claims on the kit at `849a1563`, by reading `SANDBOX.md`,
  `container/variant-home.mjs`, `container/sandbox.sh`, `scripts/agentrite-token-file.mjs` and the modules of Claude
  Code, Junie and Copilot CLI: the copying of the saved login and the way a token of the host is read and passed are as
  the request says. Two were corrected in the spec: the sandbox holds the host's version of Claude Code unless the
  project gives one, and the kit has nothing named a scoring. Read Claude Code's page on authentication on 2026-12-22,
  and measured the access token of a saved login at 8 hours on the host with Claude Code 2.1.356, from `expiresAt` and
  the time the file was written, reading no token. Nothing was run in the sandbox and the token's file was not read. The
  spec is 3,172 words. Two decisions are proposed for the human: the token is of the machine, and the copying of the
  saved login stays as it is. The status is `draft`
- 2026-12-22T22:52:15Z [Claude Code, anthropic/claude-fable-5-2] as the specifier, on the human's decision that the
  first version built too much for the trouble it removes, cut the spec down to giving Claude Code its token as Junie's
  is given, from 3,172 words to 1212. Left out and moved to BTR5 to BTR7: the kit's own line for a token that fails, the
  refusal to fall back on the saved login with the refusal of an empty file, and the check in the sandbox before the
  unit is built. The token is of the machine, as Junie's is, and the copying of the saved login stays as it is. BTR2 now
  names Claude Code's own error, since the line it named is left out. The status is `draft`

## Amendments
