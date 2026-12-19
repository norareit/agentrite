# Development Guidelines

How work is done here is not specific to this project. It lives in AgentRite, installed as the npm package `agentrite`.
Of the files [`.agentrite/instructions.md`](.agentrite/instructions.md) names, the kit's `process.md` and the project's
standards are **required reading** before any change, and a role's file when the role is taken on. The kit writes the
list from `agentrite.json`.

[README.md](README.md) is the source of truth for the project itself: read the parts a change touches.

The kit is a dependency: `npm ci` installs it, on the host or inside the sandbox, and moving to a newer release is a
change to `package.json` and `package-lock.json`. An improvement to it is made in the kit repository, never under
`node_modules/`.

## Roles

[`.agentrite/instructions.md`](.agentrite/instructions.md) names the file of each of the four roles that do the work
in `changes/`. The harnesses reach them through the role wrappers in these directories. Each wrapper is a pointer to
one role file and holds no instructions of its own:

{{role_wrapper_directories}}

## Changes in this project

The change check is `npm run check-changes`, which runs the kit's script.

## Specific to this project

<!--
Where things are, which command to run and how an agent acts in this project go here, under headings of its own: for
example how its tests are run. A rule on what the committed result must look like goes in a standards file that
`standards` of agentrite.json names, and not here. Everything that holds for every project is in the files
.agentrite/instructions.md names already.
-->
