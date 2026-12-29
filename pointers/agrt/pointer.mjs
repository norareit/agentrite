#!/usr/bin/env node

// Reached when `npx agrt` finds no such command in the project or installed globally: npx then fetches the registry
// package of that name, which is this one.
console.error(
  'agrt is the short name of agentrite, the command of AgentRite.\n' +
    'It was not found here because the project has no AgentRite installed, or a release without the short name.\n' +
    'Where AgentRite is installed, run `npx agentrite` instead.\n' +
    'To install it, run `npm install --save-dev agentrite`.\n' +
    'Its README is at https://github.com/norareit/agentrite',
);
process.exit(1);
