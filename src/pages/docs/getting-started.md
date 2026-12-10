---
layout: ../../layouts/Docs.astro
title: Getting started
description: Install taba, set up an ad-hoc project with two repositories, and start your first task. No harness or agent required.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/getting-started.md
---

A **worktree collection** is a folder with a Git worktree for each repository in a task. A **project** holds any number of collections and the repositories they share. Your build tools and dev commands stay the same.

> Running inside OpenClaw? Use the [OpenClaw guide](../openclaw/) instead. The gateway manages worktrees there; local `init` and `new` do not apply.

## 1. Install the CLI

Requires **Git** on macOS or Linux. Install with Homebrew or [mise](https://mise.jdx.dev/), or download a binary from [GitHub Releases](https://github.com/lcorneliussen/taba/releases) and put it on `PATH`. For the published stable release, see [Install taba](../../#install). PR status and review on GitHub or Bitbucket Cloud also need that forge's command-line client and login: [Forges and transports](../forges/) lists which client each operation uses.

```sh
brew install lcorneliussen/taba/taba
# or
mise use -g github:lcorneliussen/taba@latest
taba --version
```

The global mise entry follows the latest stable release and only bootstraps; each project selects its exact release itself. `taba doctor` warns when the global entry is an outdated exact version or still uses the tool's name from before the rename.

This guide describes taba 0.2.12, which is in release candidates; earlier releases do not have the guided `taba init` used in step 2. Until 0.2.12 is stable, select a release candidate for the project folder only: in the empty folder from step 2, run `mise use github:lcorneliussen/taba@0.2.12-rc.7`, without `-g`, before `taba init`. `taba init` keeps that `mise.toml`, and the project uses the release it selects. See [Taba versions and release channels](../versions/).

Mise, an agent CLI, and a special editor are all optional.

## 2. Make a home for the task

Start in an empty folder, make it an **ad-hoc project**, and create the first collection:

```sh
mkdir example
cd example
taba init
taba new fix-login
cd fix-login
```

`taba init` shows what it found and the plan, and asks before writing: choose the ad-hoc project. In a script, use `taba init --local --yes`. The project keeps its registry in `.taba/config/repos.yml`, its clones in `.bare/` and its secrets in `.config/`, all under the folder. No shared harness is needed to get started. See [Projects](../projects/#set-a-project-up) for every place `taba init` works, including an existing Git checkout.

For exactly one task folder that belongs to no project, run `taba new --standalone` in an empty folder instead. That folder is the collection and keeps its own registry.

## 3. Bring in your repositories

Pass a Git clone URL or existing checkout; replace the examples with repositories you can access:

```sh
taba add-repo git@github.com:example-org/api.git
taba add-repo ~/code/web
```

`taba add-repo` registers each repository in the project registry with its owner in the project's `.bare/`; an existing checkout seeds that owner and stays where it is. It asks which branch to base new worktrees and pull requests on, suggesting the remote’s default. Pass `--target main` to set it non-interactively when `main` is the target.

Each worktree starts **detached at its target branch**, regardless of what branch an existing checkout has open.

## 4. Look around, then make a branch

```sh
taba status
cd api
git switch -c fix-login
```

Create a branch in each repository you change before committing. Open the collection folder in your editor or agent to work across repositories. Run each project’s build, test, and dev commands inside its worktree.

## 5. Keep the next task separate

From the project folder, create the next collection from registered repositories:

```sh
cd ../..
taba new new-checkout api web
cd new-checkout
taba status
```

The previous collection stays in place. Each task has its own worktrees and environment, and both share the project's clones.

**Next:** [collection lifecycle](../collections/), [the commands](../commands/), or a [team-owned harness](../team-harness/).
