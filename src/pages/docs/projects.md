---
layout: ../../layouts/Docs.astro
title: Projects
description: See which project a folder belongs to and which repositories its registry lists, in a plain terminal, herdr or OpenClaw.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.5/docs/projects.md
---

> **Requires taba 0.2.12.** Project inspection first shipped in release candidate [v0.2.12-rc.4](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.5/internal/taba/release-notes/0.2.12-rc.4.md) ([taba#575](https://github.com/lcorneliussen/taba/issues/575)). Until a stable 0.2.12 is published, [try the release candidate in one collection](../versions/#try-the-latest-published-rc-in-one-collection). Earlier releases refuse `projects` outside OpenClaw.

A **project** is a named set of repositories that collections work in. Its root folder marks it and holds its configuration. A **registry** lists the repositories. A **collection** is one task's worktrees: it either belongs to a project or is **ad hoc** and keeps its own registry.

The project commands work the same in a plain terminal, in herdr and under [OpenClaw](../openclaw/). Only the source of the project list changes.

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
| Ad-hoc collection | `standalone-ad-hoc` | A collection made by `taba init`, with its own `.wtc/config/repos.yml` |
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

These are not commands yet:

- Initialize a project workspace ([taba#392](https://github.com/lcorneliussen/taba/issues/392)). `taba harness init` scaffolds the files of a new project repository; see [A harness for your team](../team-harness/).
- Adopt an existing checkout as a project ([taba#569](https://github.com/lcorneliussen/taba/issues/569)).
- Promote an ad-hoc collection into a project ([taba#152](https://github.com/lcorneliussen/taba/issues/152)).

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

See the upstream [projects reference](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.5/docs/projects.md) for the full contract.
