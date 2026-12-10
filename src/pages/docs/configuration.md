---
layout: ../../layouts/Docs.astro
title: Configuration and secrets
description: Separate tracked project settings, generated environment, and private local values.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/customize.md
---

## Names

Harnesses use `taba.toml`, `.taba-version`, and `taba-*` skills; collections use `SCOPE.md`; the control root's defaults file is `taba.env`. Old-name files and harness overrides (`wtc.toml`, `.wtc-cli-version`, `wtc-*`, `WTC-SCOPE.md`, `wtc.env`) stay supported during 0.2.x. When both file spellings exist, the old one wins, so keep one intended file and preserve team overrides when migrating.

Environment settings accept `TABA_*` and `WTC_*`; within one source `TABA_` wins, even when set empty, and environment variables still override defaults in `taba.env`. Generated files set both prefixes. A few variables have no `TABA_` form yet: `WTC_GATEWAY_GIT`, `WTC_RETIRE_*`, `WTC_REVIEW_STATS_FILE`, `WTC_AGENT_ENV` and `WTC_DEV_*` (except `WTC_DEV_BUILD`).

Run `taba doctor` for this collection or `taba doctor --all` for the workspace (including from its root). Findings say whether each item can migrate now or is waiting for a taba name. `taba conventions` lists the installed release's names. Once nothing is left to migrate, set `[compat] wtc = false` in the harness `taba.toml` (or `TABA_WTC_COMPAT=off` in one collection's `.env.collection.local`) to check that the project works without the old names. See the [compatibility table and migration order](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/conventions.md).

## Receiving-owned control roots

Project members default to `<project-root>/.config`; standalone ad-hoc collections default to their own `.config` and do not inherit the creating collection's secret root or external-sharing permission. Declare any other root in the receiving configuration; sharing outside that project or standalone collection also requires `allow_external`. See the [receiving secrets contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/secrets.md#workspace-boundary) for setup and migration.

`TABA_CONFIG_ROOT` and `WTC_CONFIG_ROOT` must match that policy; conflicting nonempty values fail instead of using prefix precedence. Inherited environment, generated files, and other projects' configurations cannot grant access. Root and source-file symlinks must stay inside the approved source.

When changing policy, either declare the exact external source locally or remove stale root assignments. If generated roots still reflect the old policy, preview a single-collection repair:

```sh
taba env setup --repair-generated-roots --dry-run
```

Inspect the preview, then re-run without `--dry-run` (`--all` is not supported). Repair follows receiving policy, ignores stale caller/generated root aliases, refuses conflicting user-local roots and nonliteral generated shell code, and keeps `.env.collection.local`. It rewrites generated roots and clears generated provider identity hints; it never reads secret directories, runs hooks, trusts mise, edits user configuration, or links, relinks, copies, moves, or deletes credentials. Then refresh the invoking shell, run `taba env setup` to regenerate provider hints, and reload existing panes (repair skips live panes).

Retirement refuses to discard a nonempty collection-local `.config` (private data), even with `--force`; preserve it first. Retiring a member collection leaves project configuration and control data intact. These checks prevent ambient root redirection; processes running as the same user still share OS permissions. Provider credential resolution and global credential-store locking are separate. See the [process environment contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/hooks-and-env.md) and [named tunnel guidance](../services/#named-tunnels-and-receiving-policy).

## Bitbucket client selection

`TABA_BITBUCKET_TRANSPORT` (legacy alias `WTC_BITBUCKET_TRANSPORT`) selects the client for Bitbucket operations that use a CLI: adapter reads, catch-up, and review writes that no gateway or explicit REST credentials route first. Each operation resolves it in order:

1. Process environment, when set (even if empty).
2. `taba.env` (or legacy `wtc.env`) in the control root, which must be a regular file inside that root.
3. Default: `twg`.

```sh
# $TABA_CONFIG_ROOT/taba.env
TABA_BITBUCKET_TRANSPORT=bb
```

Unset, empty, or `twg` uses TWG, which needs TWG 1.x at 1.4.4 or later and uses your TWG profile. `bb` selects the deprecated `bb` client, which can act as a different account. Any other value fails as unavailable; an unreadable or unsafe defaults file also fails instead of falling back to the default. GitHub operations ignore the setting. `taba doctor` reports the selected client and its source in its `bitbucket-client` row, and whether an installed TWG version is supported (advisory; never fails doctor). See the [forge operations contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/forges.md#selecting-the-client), and [Forges and transports](../forges/) for the credentials each operation reads and how to keep forge logins scoped.

## Example-backed requirements

Document required configuration in a tracked example without storing actual values. `doctor`, `config list`, and explicit `secrets list --requirements` share a value-free requirements inventory:

```sh
taba doctor
taba config list --json
taba secrets list --requirements --json
taba config lint --json
taba config list --example web:config/dev.env.example
```

Default discovery reads only Git-tracked root `.env.example`, `.env.local.example` and `*.properties.example` files. Add the `# taba:requirements v1` header to opt a dotenv example into the declarative schema; unannotated dotenv files remain hints. A Java properties example such as `local.properties.example` needs no header: `doctor` checks each key in the actual `local.properties`, where a `<…>` or empty value must be filled in. Pass repeatable `--example repo:path` to select other owned examples instead of the defaults, or list `[requirements] ignore = ["<repo>:<path pattern>"]` in the harness config to skip one. Example assignments document inputs; they never supply configuration. See the [annotation format and example](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/configuration-requirements.md) for source precedence, key ownership, conditions, and presence-only file requirements.

`config lint` validates declarations, references, dotenv syntax, and provided owned key names without credentials or actual files. It can run in CI; in a standalone Git checkout, run `taba config lint --example .env.example`. `doctor` checks mandatory readiness, flagging missing, empty, placeholder, malformed, or unverified requirements. Missing optional and inapplicable inputs do not fail readiness; unknown selection stays unknown. Neither command proves authentication or starts services. Choosing a local connection can drop a conditional remote credential requirement without proving the local service is ready.

Inventory output reports names, purpose, scope, applicability, state, and provenance without printing values. Pass `--process-environment` to inspect declared owned names or prefixes from the process environment; standalone lint skips process inputs. Project sources follow receiving control-root policy, collection sources stay in the selected repository, and inspection never creates, links, or migrates configuration.

Dotenv parsing is bounded and literal: no shell expansion, interpolation, multiline assignments, executable checks, or permissions probes. Declarations do not prove dynamic application code uses only declared inputs. Default `secrets list` still reports filenames and link states without reading contents.

## Tracked inputs, disposable outputs

In local collections, the harness owns `.harness-repos.yml`, the version pin `.taba-version`, and `taba.toml` (`.wtc-cli-version` and `wtc.toml` in older harnesses; never add the other name beside them). Ad-hoc collections use `.wtc/config/`. Generated collection-root files are disposable, not the source of truth. Local hooks and mise pins do not run on an OpenClaw gateway.

Preview changes with `taba env setup --dry-run` before regenerating with `taba env setup`, which preserves the port base and hand-authored `.env.collection.local`. Run `taba env list` to inspect variable names and override sources without printing values.

## Keep credentials local

The workspace control root holds shared, machine-local files outside repositories. `taba secrets list` shows file paths and link states without reading contents. Preview links with `taba secrets link --dry-run`: linking requires gitignored targets, keeps displaced files in collection backups, and excludes production-capable paths by default. Do not bypass these safeguards to make setup pass.

Put collection-specific secret variables in `.env.collection.local`, not tracked configuration. They die with the collection. Never paste values into bug reports, screenshots, or committed examples.

## Hooks and overrides

Read `taba customize` before adding hooks. Harness hooks live in `harness/hooks/wtc/` (no taba name yet). Pre-hooks can stop an action; post-hook failures warn after completion. Application init/teardown hooks follow a separate contract: they should be idempotent, tolerate absent siblings, and warn rather than fail their caller. For runtime resource teardown safety checks, see [Services](../services/).

Run `taba eject 'skills/taba-*'` to copy selected defaults without overwriting existing files. Check override and section-patch drift with `taba skills diff --changes`, and preview generated agent guidance with `taba skills render --dry-run`. Prompts taba sends to agents, such as the `HANDOFF.md` launch note, are overridable the same way: `taba prompts list` names them, and `taba eject 'prompts/<path>'` copies one into the harness. Preserve team policy when upgrading.

## MCP and agent shells

A harness's `.mcp-servers.yml` names servers and credential variables, never values. `taba mcp render --dry-run` previews collection-local Claude, Cursor, and Codex configuration while preserving settings it does not own.

`taba agent-env` supplies sibling mise toolchains and configured local bins (`[agent_env] prepend_paths` in `taba.toml`) to agent shells. If a shell finds a system interpreter instead, inspect the rendered guidance and toolchain environment rather than hardcoding another checkout's PATH.
