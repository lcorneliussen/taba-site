---
layout: ../../layouts/Docs.astro
title: Working with collections
description: Create collections, add repositories, override base branches, check status, and retire workspaces.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/commands.md
---

## One folder, related worktrees

A collection puts independent repositories in one folder without combining their Git histories. API, frontend, and shared-library changes sit side by side with separate commits and pull requests.

```text
workspace/
├── fix-login/
│   ├── api/
│   ├── web/
│   └── shared/
└── new-checkout/
    ├── api/
    └── web/
```

Open the folder for your task. In a harness-backed collection, the project harness is another worktree in that folder.

## Grow a task without starting over

From a collection, add a registered repository by name:

```sh
taba add-repo shared
taba status
```

For an unregistered repository, pass its clone URL or an existing checkout. In a collection of an ad-hoc project, taba records it in the project registry and keeps its shared clone in the project's `.bare/`. A standalone ad-hoc collection (`taba new --standalone`) saves it in a per-user registry instead.

If a secret file is not gitignored in the repository, `add-repo` refuses that file, finishes every other step, lists each refused path, and exits non-zero.

## Create another task

In a local terminal, create a sibling collection:

```sh
taba new new-checkout api web
cd ../new-checkout
```

Each collection has its own worktrees, generated environment, and port assignments. Project configuration and hooks handle project-specific setup. taba does not replace the application’s build system.

From a standalone ad-hoc collection, `taba new <slug>` first offers to promote it to a local project and creates `<slug>` there; `taba new --standalone <slug>` makes an ad-hoc sibling instead. See [Projects](../projects/#promote-an-ad-hoc-collection).

> Under OpenClaw, ask the agent to create a named managed collection instead of running `taba new`. See [the gateway workflow](../openclaw/).

## Choose a repository’s development base

Override a repository’s development branch for one collection without changing the shared registry:

```sh
taba repo base set widget origin/beta --reason 'Staging work'
taba repo base show widget
taba repo base clear widget
```

Use `--collection <directory>` to select the receiving collection. Setting a base records intent only: it does not fetch, switch, reset, merge, or push existing work. Defaults for creation, status, catch-up, browse, and review check the receiving collection’s override, then the registry default, then `origin/main`. Operations fail if a required branch ref is missing.

Set bases when creating a collection or adding a repository:

```sh
taba new staging widget --repo-base widget=origin/beta --base-reason 'Staging work'
taba add-repo widget --base origin/beta --base-reason 'Staging work'
```

Repeat `--repo-base` for selected repositories. With `add-repo`, `--base` applies to every repository added and `--repo-base repo=ref` sets one; the worktree, the secret ignore check and the init hook all see that branch. New collections do not inherit the caller’s local overrides. `add-repo` without a base flag uses the receiving collection’s setting. Existing explicit branches and exact PR checkouts keep their checkout rules.

An unmanaged worktree such as `ext.widget`, which no registered repository answers, takes a base the same way. Without one, it uses the branch `origin/HEAD` names, then `origin/main`.

Overrides stay in the receiving collection’s `.wtc/repo-bases.toml`; do not commit them or copy them into the registry. Removing or renaming a repository can leave an orphaned old key:

- Run `show` for recovery: clear that exact old key, or explicitly set the current canonical repository.
- Aliases do not transfer ownership. Clearing an exact stored orphan takes priority over a newer alias; target the newer repository by its canonical name.
- Clear a related old key before clearing the new canonical override.
- Fix malformed or unsafe state locally without discarding unrelated settings.

An existing PR’s destination stays authoritative for comparison and catch-up. Base overrides do not retarget PRs, change production refs, or authorize merges, deployments, or branch deletion. Gateway publication destinations stay separately authorized. See the [complete base contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/repository-bases.md).

## See where things stand

Check local changes and pull requests across the collection:

```sh
taba status
```

In a terminal, it can open an interactive view. Use `taba status --json` for machine-readable output.

`taba project show` tells you whether this folder is a project member or an ad-hoc collection, and which repositories its registry lists. See [Projects](../projects/).

Commit changes and open pull requests in the repositories involved. Under OpenClaw, publish through the managed owner session or the Collection panel.

## Retire the workspace

When work is done, check status and retire the collection:

```sh
taba status
taba retire --dry-run
taba retire .
```

`taba retire --dry-run` lists what still blocks retirement or needs verification, and changes nothing. `taba retire` checks for dirty or unpushed work, runs repository teardown hooks, and removes the collection's worktrees and generated files. From the collection's herdr workspace, `taba retire .` hands cleanup to a visible `--cleanup--` workspace. A standalone ad-hoc collection outside herdr removes its own folder too. Shared repository owners, the per-user registry, and remote branches remain available.

Read the [command reference](../commands/#retirement-assessment) for the full retirement checks before your first cleanup.
