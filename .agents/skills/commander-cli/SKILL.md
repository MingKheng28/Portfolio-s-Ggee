---
name: commander-cli
description: "Use when creating or changing a user-facing Node.js CLI in this project, especially a tool with named commands, options, or help output."
---

# Commander.js CLI work

The upstream Commander.js repository is a library reference, not an installed project dependency. Use this skill only when the task calls for a user-facing command-line interface; a simple one-off maintenance script can keep using Node's built-in argument handling.

## Workflow

- Inspect `package.json`, the existing `scripts/` conventions, and any safety behavior of the command being changed. Preserve dry-run defaults and explicit production guards for data-changing tools.
- Confirm the current Commander API and project module format from the official [Commander.js README](https://github.com/tj/commander.js) before implementation.
- Add Commander only when the requested CLI has enough commands/options to justify a dependency. Do not add it just because this skill is available.
- Define positional arguments and options with clear types, defaults, and help text. Validate all inputs before performing side effects; produce actionable errors and a non-zero exit code for invalid input.
- Keep asynchronous action handlers awaited. Do not place secrets in command arguments or echo them in help/error output.
- Keep package scripts and CLI commands distinct: a script can invoke a CLI command, but should not silently change the command's safety defaults.

## Reference

- [Commander.js repository and documentation](https://github.com/tj/commander.js)
