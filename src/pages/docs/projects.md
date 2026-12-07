---
layout: ../../layouts/Docs.astro
title: Projects
description: Set a project up with taba init, adopt an existing checkout or promote an ad-hoc collection, and see which project a folder belongs to.
source: https://github.com/lcorneliussen/taba/blob/d18c22db96df5aa91f5a55b43721bdd4060498e9/docs/projects.md
---

> **Requires taba 0.2.12.** Project inspection (`taba project show`, `list`) first shipped in release candidate [v0.2.12-rc.4](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.5/internal/taba/release-notes/0.2.12-rc.4.md) ([taba#575](https://github.com/lcorneliussen/taba/issues/575)). Guided `taba init`, `--adopt` and `--promote` are on `main` and in edge build [0.2.12-edge.20261207215906.gd18c22db96df](https://github.com/lcorneliussen/taba/releases/tag/0.2.12-edge.20261207215906.gd18c22db96df), not yet in a release candidate. Until a stable 0.2.12 is published, [try an edge build in one collection](../versions/#try-an-edge-build-in-one-collection) or [the latest release candidate](../versions/#try-the-latest-published-rc-in-one-collection). Earlier releases refuse `projects` outside OpenClaw.

A **project** is a named set of repositories that collections work in. Its root folder marks it and holds its configuration. A **registry** lists the repositories. A **collection** is one task's worktrees: it either belongs to a project or is **ad hoc** and keeps its own registry.

Setting a project up is local: under [OpenClaw](../openclaw/), `taba init` refuses because the gateway manages worktrees. The inspection commands work the same in a plain terminal, in herdr and under OpenClaw; only the source of the project list changes.

## Set a project up

`taba init` works out where it runs, offers what fits, shows the plan and asks before writing. `taba project init` is the same command.

| Where you run it | What it offers |
| --- | --- |
| Empty folder | `--local` (default): an **ad-hoc project**, a local project in this folder with no project repository. `--remote <url>`: set up from an existing project repository. |
| Top level of a Git checkout | `--adopt`: [adopt the checkout in place](#adopt-an-existing-checkout), keeping local work. Add `--remote <url>` to also attach a project repository. |
| Ad-hoc collection | `--promote`: [promote it to a local project](#promote-an-ad-hoc-collection). |
| Project root or member collection | Nothing to initialize; it names the next commands. At a local project root, `--remote <url>` [attaches a project repository](#attach-a-project-repository-later). |
| Anything else | Refuses and names what is in the way: a folder with other files, a subfolder of a checkout, conflicting or incomplete metadata. Nothing is moved. |

A folder holding only `mise.toml`, `.mise.toml`, `.tool-versions` or `.DS_Store` counts as empty, so `mise use` can install taba there first. The file is kept, and an ad-hoc project uses the taba release it selects. Otherwise the project pins the running release in `.taba/config/.taba-version`.

### In scripts and agents

Without a terminal, or with `--json`, `taba init` asks nothing. Give the choice as a flag, plus `--yes` to apply it or `--dry-run` to print the plan:

```sh
taba init --local --yes
taba init --adopt --dry-run
```

With no choice flag it prints what it found and the options, and exits non-zero. With a choice but neither `--yes` nor `--dry-run`, it prints the plan and exits non-zero.

> **Breaking for scripts:** `taba init` no longer makes an ad-hoc collection. Use `taba new --standalone [folder] [repo ...]` for one, or `taba init --local --yes` for an ad-hoc project. Existing ad-hoc collections are unchanged.

### Start an ad-hoc project

An ad-hoc project keeps its registry, shared clones, secrets and any number of collections under one folder:

```sh
mkdir example && cd example
taba init --local --yes
taba new fix-login
cd fix-login
taba add-repo git@github.com:example-org/api.git
cd .. && taba new paging api        # api is the project's now
```

```text
example/
  .taba/project.toml        mode = "local"
  .taba/config/repos.yml    the project registry
  .bare/api.git             owners every collection shares
  .config/                  the project's secrets root
  fix-login/                a member collection
```

`taba add-repo` in a member collection records the repository in the project registry and clones its owner into the project's `.bare/`. A path to an existing checkout seeds that owner and leaves the checkout where it is. `taba new` from the project root or any of its collections creates the next member collection.

### Set up from a project repository

```sh
taba init --remote git@github.com:example-org/team-harness.git
```

In an empty folder, `--remote <url>` bare-clones the project repository into `.bare/<name>.git`, checks that it is one (its `.harness-repos.yml` lists itself and it pins a CLI release), and creates the first collection with it checked out at its default ref. An ordinary application repository is refused and its clone removed. `--collection` names the first collection (default `main`) and `--ref` sets its starting ref. Running it again after an interruption completes the missing steps. See [A harness for your team](../team-harness/) to create a project repository.

## Adopt an existing checkout

Run `taba init --adopt` at the top level of an ordinary Git checkout to turn that folder into a local project without cloning anything:

```text
Before:              After:
app/                 app/                      project root, no longer a Git repository
  .git/                .bare/app.git           the checkout's .git, now the shared owner
  src/                 .config/app/.env        only files selected with --config
  .env                 .taba/project.toml      mode = "local"
  build/               .taba/config/repos.yml  lists app, its origin and development base
                       main/app/               the same working files, a worktree of .bare/app.git
                         src/  build/
                         .env                  symlink to app/.config/app/.env
```

Nothing is re-cloned, reset or fetched. History, branches, tags, stashes, hooks, Git configuration and staged, unstaged and untracked changes move with the checkout, which stays on its branch. `--collection` names the first collection (default `main`); it is not a branch name.

The repository is named after its `origin` remote, which it must have. The development base is `--ref`, else what `origin/HEAD` names, else `origin/main` or `origin/master`.

### Configuration and secrets

Ignored files stay in the worktree: build output, dependencies, caches and databases. The plan lists ignored files whose names suggest configuration or secrets (`.env`, `.env.*`, `*.pem`, `*.key` and similar) with their permissions, never their contents. Only the ones you select with `--config <path>` (repeatable, or answered yes on a terminal) move to `.config/<repo>/` and are linked back:

```sh
taba init --adopt --config .env --yes
```

A selected file must be ignored, untracked and a regular file. It keeps its permissions.

### What adoption refuses

Before anything moves, adoption refuses a checkout it cannot carry over and names the reason:

- a linked worktree or submodule checkout, or a checkout that has linked worktrees;
- a merge, rebase, cherry-pick, revert or bisect in progress, or a Git lock file;
- submodules, Git LFS, sparse checkout, per-worktree configuration or a split index;
- a checkout nested in another one or inside a folder with shared owners (`.bare`);
- no `origin` remote, or a tracked symlink that points into the checkout by absolute path;
- another process working in a subfolder of the checkout.

### If adoption is interrupted

Adoption records the checkout's HEAD, status, refs and stashes in `.taba-adopting/` before moving anything, and keeps that journal until the moved worktree shows the same state. Run `taba init` again in the same folder to complete an interrupted adoption instead of starting another. Afterwards, `taba new <name> app` from the root makes further collections on the same owner.

## Attach a project repository later

A local project can take on a shared project repository once a team needs one. At the project root:

```sh
taba init --remote git@github.com:example-org/team-harness.git
```

`taba init --adopt --remote <url>` does the same in one run. The project repository's registry must list every repository of the local project with the same remote; otherwise nothing changes and its clone is removed. It is then checked out as `harness` in each collection, and the project reads that registry instead of `.taba/config/repos.yml`. Adopted owners, worktrees and local work stay as they are. Local configuration in `.taba/config` other than the registry and pin is refused rather than dropped.

## Promote an ad-hoc collection

An ad-hoc collection gathers repositories as one task needs them. When a second task needs them too, run `taba init --promote` anywhere in the collection to make them a local project. Branches, stashes and uncommitted work stay.

Where the project root goes depends on the collection's parent folder:

- **The parent fits** when it holds only this collection, other ad-hoc collections, version-manager files such as `mise.toml`, or `.DS_Store`. The parent becomes the project root. The collection stays where it is as a member; the other ad-hoc collections stay standalone.
- **Otherwise the collection moves one level down.** Its folder becomes the project root and its contents move into `main/` by renaming, not copying. `--collection <name>` names it.

```text
Parent fits:                     Moves down:
ws/                              task/                 project root
  .bare/api.git                    .bare/api.git
  .config/                         .config/            the collection's secrets root, kept in place
  .taba/project.toml               .taba/project.toml
  .taba/config/repos.yml           .taba/config/repos.yml
  task/   (member collection)      main/               the collection, moved down
  other/  (still ad-hoc)             api/  .env.collection  SCOPE.md ...
```

Each owner the collection uses is mirrored into the project's `.bare/<repo>.git` with a local clone, without fetching: every branch, tag, stash, reflog, branch upstream and hook. The worktrees are re-pointed at the mirror. The old owner, in the per-user cache or a checkout you gave `add-repo`, is not moved, so other ad-hoc collections that share it keep working.

The collection's registry, settings (`taba.toml`) and hooks become the project's `.taba/config/`, and its secrets root becomes the project's `.config/`. Links in its worktrees follow.

Before anything moves, promotion refuses what it cannot carry over and names it: an operation in progress, a Git lock file, submodules, Git LFS, a shallow or partial owner, sparse checkout, per-worktree configuration, a `[secrets].root` that would resolve elsewhere from the project, or a secrets root pinned in `.env.collection.local`. Another process working in a subfolder is refused when the collection would move. An interrupted promotion keeps its journal in `.taba-promoting/`; run `taba init` again at the root or below it to complete it.

### Start the next task from an ad-hoc collection

`taba new <slug>` in an ad-hoc collection shows the promotion plan and offers two choices:

1. **Promote** (default): promote the collection, then create `<slug>` in the new project.
2. **Standalone**: create `<slug>` as an ad-hoc sibling, as before.

```sh
taba new --promote paging                  # promote, then create paging
taba new --promote --collection main paging
taba new --standalone paging api           # an ad-hoc sibling instead
```

Without a terminal, it lists both choices and exits non-zero unless `--promote` or `--standalone` is given. With `--promote`, `--collection <name>` names the promoted collection when it moves one level down (default `main`). A name the parent folder already uses is refused before anything changes.

## Check where you are

Run `taba project show` from any folder to see where it sits, which project encloses it and which repositories that project's registry lists:

```sh
taba project show
```

```text
Location: member collection /work/example/fix-login
Project:  example (local) at /work/example
Registry: /work/example/.taba/config/repos.yml
Repositories:
  api  git@github.com:example/api.git
  web  git@github.com:example/web.git
```

In an ad-hoc collection, it shows `Project:  none (ad hoc)` and the collection's own repositories.

## Location kinds

`project show` reports one of four locations. `--json` uses the name in the second column.

| Location | `location` | What makes it one |
| --- | --- | --- |
| Project root | `project` | `.taba/project.toml` at the root (any folder below it counts, outside a collection), or a folder whose generated `.mise/config.toml` records the project's harness (older layout) |
| Member collection | `member-collection` | `.taba/collection.toml` pointing at an enclosing project, or an older-layout collection whose project repository worktree carries `.harness-repos.yml` |
| Ad-hoc collection | `standalone-ad-hoc` | A collection made by `taba new --standalone` (by `taba init` in earlier releases, `wtc init` before 0.2.0), with its own `.wtc/config/repos.yml` |
| Uninitialized | `uninitialized` | None of the above, such as an ordinary Git checkout or an unrelated folder |

Malformed or contradictory metadata is reported as `conflict` or `incomplete`, and the command fails instead of guessing.

The registry depends on the project's mode. A `local` project reads `.taba/config/repos.yml`. A `harness` project reads `.harness-repos.yml` from its project repository, whatever that repository is called.

## List projects

```sh
taba project list
taba projects
```

`taba projects` is a shortcut for `taba project list`. Where the list comes from depends on the host:

| Host | Source | What it lists |
| --- | --- | --- |
| Plain terminal or herdr | Local discovery | The project that encloses the current folder: at most one |
| OpenClaw, or a sandbox with `WTC_GATEWAY_GIT` set | The gateway | Every project the gateway has configured, with its repositories |

Local discovery keeps no machine-wide record of projects and scans no folders. Run it from a project root or one of its collections. From an ad-hoc collection it lists no project. From an uninitialized folder it prints an empty list and how to set one up. If that folder holds shared owners in `.bare/` but records no project harness, it names `taba env root --harness <owner>` to record one.

Under OpenClaw, `taba projects` keeps the gateway listing and JSON shape it had before 0.2.12. See [Projects and parallel workers](../openclaw/#projects-and-parallel-workers) for how conversations pick a project there, and the upstream [sandbox project discovery](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.5/docs/sandbox-projects.md) guide for `WTC_GATEWAY_GIT`.

## Read-only

`list` and `show` only read. They fetch nothing, create no descriptor, adopt no checkout and never infer a project from a repository's name. When the registry lives in the project repository's bare owner, `show` reads a commit there without fetching.

## JSON for agents

Both commands take `--json`. The local listing carries `"source": "local"` and `"scope": "enclosing"`, so an agent can tell it from the gateway listing:

```json
{"ok": true, "data": {
  "source": "local", "scope": "enclosing",
  "directory": "/work/example/task", "location": "member-collection",
  "collection": "/work/example/task",
  "projects": [{"name": "example", "root": "/work/example", "mode": "local",
                "config_dir": "/work/example/.taba/config",
                "registry": "/work/example/.taba/config/repos.yml"}]}}
```

`taba project show --json` has the same `source`, `scope`, `directory`, `location` and `collection` fields. It adds `project`, absent in an ad-hoc collection or an uninitialized folder, and `repos`, each with `name`, `remote`, `default_ref`, `role` and `aliases`. If the registry cannot be read, `registry_error` gives the reason and `repos` is empty. A conflicting location returns `"ok": false` with `location` set and exits non-zero.

See the upstream [projects reference](https://github.com/lcorneliussen/taba/blob/d18c22db96df5aa91f5a55b43721bdd4060498e9/docs/projects.md) for the full contract.
