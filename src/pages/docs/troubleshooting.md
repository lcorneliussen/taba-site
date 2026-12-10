---
layout: ../../layouts/Docs.astro
title: Troubleshooting
description: Diagnose host, workspace, and runtime issues without discarding work.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/commands.md
---

## First checks

Run these in the intended collection:

```sh
taba --version
taba host
taba status
taba doctor
```

Under OpenClaw, `taba status <name>` inspects a named collection. `taba doctor` checks configuration and dependencies, not application correctness. Its `setup` row lists what is still out of date in the collection without changing anything.

## Missing command or different behavior

Check `taba <command> --help` and the installed version. A harness pins its release in `.taba-version` (`.wtc-cli-version` in older harnesses). `taba env version` shows which release the collection selects and runs, and names the fix for each mismatch, such as a shell still running an older binary. Before upgrading, read `taba release-notes --since <old-pin>` with the target binary and test in a disposable collection.

Embedded instructions (`taba docs`) match the installed binary. Use `taba docs setup.md` to choose local, harness, or OpenClaw setup.

`taba doctor` warns when the global mise entry is outdated or still uses the old tool name, and names the fix.

## Detached worktree

Local worktrees start detached at the repository's development base. Create a task branch with `git switch -c <task-name>` before committing. Managed OpenClaw worktrees already have `openclaw/<name>` branches. Do not replace their setup with `taba init` or `taba new`.

## Secret refused or setup incomplete

`add-repo`, `new` and catch-up refuse a control-root secret whose target is not gitignored in the repository. They finish every other step, list each `REFUSED (not gitignored): <repo>/<path>`, and exit non-zero. Add the path to the repository's `.gitignore`, then run `taba secrets link`.

If a repository's init hook did not complete, `taba doctor` reports it in the `setup` row; `taba repo init <repo>` reruns it.

## A JSON plan did not create a worktree

Under OpenClaw, the agent must run the printed tool intents with exact arguments. Add an unavailable repository in the Collection panel, or select a harness if taba asks. See [Under OpenClaw](../openclaw/).

## Service readiness failure

Check `taba svc` and `taba svc logs <service>`; a failed `taba svc up` already prints the last log lines of each failed task. Confirm the runtime is enabled, dekit is installed, the command stays in the foreground, and the app uses its allocated port. After changing other environment variables, stop and start the runtime to reload the runner environment. See [Services and previews](../services/).

## Publication or retirement refused

Resolve unfinished merges and inspect pending files. Never publish credentials. Do not rebase or amend published managed history; merge to catch up.

Local work, an unconfirmed runner stop, or failed resource cleanup blocks retirement. `taba retire <collection> --dry-run` lists the blockers without changing anything. Preserve worktrees and cleanup receipts, fix the reported cause, and retry. Do not manually delete a collection to bypass failed teardown.

## Report a bug

File bugs in the [CLI issue tracker](https://github.com/lcorneliussen/taba/issues) with taba version, host mode, OS, command, expected result, and a minimal reproduction. Redact credentials, private repository names, environment values, and application logs before sharing.
