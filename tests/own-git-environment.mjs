import { withoutGitEnvironmentConfiguration } from './git-environment.mjs';

// The sandbox gives git a hooks directory and a safe directory through the environment. A test's git takes none of it,
// so it runs the hooks of the test's repository in the sandbox as on the host.
const kept = withoutGitEnvironmentConfiguration(process.env);
for (const name of Object.keys(process.env)) {
  if (!(name in kept)) delete process.env[name];
}
