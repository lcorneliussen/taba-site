---
layout: ../../layouts/Docs.astro
title: A harness for your team
description: Put repository registration, tool versions, and project policy under version control.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/harness-design.md
---

A **harness** is a small, project-owned repository that makes workspace setup reusable across a team without replacing your application repositories. An ad-hoc collection is a good starting point.

## What belongs where?

| Location | Responsibility |
| --- | --- |
| taba CLI | Collection operations, standard guidance, bootstrap tooling |
| Your harness | Repo registry, CLI pin, tools, policy, hooks |
| Application repositories | Normal development commands, optional adapters |
| A collection | Generated environment, agent files, local overrides |

Run `taba project show` in a collection to check which project and registry it uses. See [Projects](../projects/).

## Scaffold a minimal harness

Create the minimal scaffold with your remote and the exact published release to pin (0.2.0 or later):

```sh
taba harness init agent-harness \
  --remote git@github.com:example-org/agent-harness.git \
  --cli-version 0.2.12
```

Replace the remote with your team’s repository URL, and add `--dry-run` to preview the files. The command creates six files: `.harness-repos.yml`, `.taba-version`, `taba.toml`, `.gitignore`, `AGENTS.md` and `README.md`. It refuses to overwrite existing ones and **does not** initialize Git, publish a repository, install tools, or run hooks.

## Version it and bootstrap the workspace

Commit the generated harness to your own Git repository and publish it to your remote. In an empty folder, `taba init --remote <url>` sets the workspace up from the published harness: its bare owner in `.bare/` and a first collection. Follow the [versioned bootstrap guide](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/bootstrap.md) for the full steps.

Add application repositories to the harness registry, then run `taba add-repo` or `taba new` to add their worktrees to a collection.

## Keep tool versions reproducible

The harness pins `taba` in `.taba-version`; the `[compatibility] requires` range in `taba.toml` changes with it. `taba env setup` generates the collection's `mise.toml` from that pin and the harness tool settings under `[mise.tools]`, which must not name the CLI. Run `mise install` in the collection if you use mise, and `taba env version` to check which release the collection selects and runs. To move the pin, see [Upgrades](../upgrades/#local-harness-upgrade).

Application repositories can keep their own toolchain config. Their normal commands should still work outside taba.

## Adopt only the pieces you need

Hooks, application adapters, and the [reference harness](https://github.com/lcorneliussen/wtc-boilerplate) are optional. Add collection-specific setup only when needed, such as preparing an environment or assigning ports. You do not need to fork a large template to own a small harness: the CLI supplies the standard instructions and skills, and `taba eject 'skills/taba-*'` copies the defaults you want to customize into the harness. `taba skills diff` reports your skill overrides, section patches and drift from their recorded base.
