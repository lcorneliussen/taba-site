---
layout: ../../layouts/Docs.astro
title: Command reference
description: Everyday taba commands for local and OpenClaw workflows.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/commands.md
---

This page describes taba `0.2.12-rc.7`. Run `taba --help`, a command's `--help`, or `taba commands --json` for full options. Bare `taba` and `taba --help` group commands by workflow; `up`, `down`, `restart` and `logs` are shortcuts for `svc up`, `svc down`, `svc restart` and `svc logs`, and `projects` runs `project list`.

Each release installs `taba` and `wtc`, the same program under two names, so existing scripts that call `wtc` keep working through 0.2.x. See [wtc conventions](../conventions/) for the names that change.

See [Reading status](../status/) for status output details: Git differences, PR checks and reviews, shared-branch builds, follow-up after merge, missing facts, and compact layouts (each labeled with its own source baseline).

## Local collections

| Command | Use it to |
| --- | --- |
| `taba new --standalone [folder] [repo ...]` | Make one ad-hoc collection that belongs to no project |
| `taba add-repo <repo>` | Add a URL, checkout, or registered repository |
| `taba new <slug> [repo ...]` | Start a sibling task with fresh worktrees |
| `taba status` | Inspect repositories, local changes, and PRs |
| `taba status --json` | Output status as JSON |
| `taba retire .` | Check for local work, then remove the collection |

Worktrees start detached. Create a branch before committing.

`taba init` sets up a project and no longer makes an ad-hoc collection; see [Projects](#projects).

### Collection-local development bases

| Command | Use it to |
| --- | --- |
| `taba repo base set <repo> <branch> --reason '<reason>'` | Set a local development base on the target collection without moving existing work |
| `taba repo base show <repo>` | Inspect the effective ref, source, and reason |
| `taba repo base clear <repo>` | Restore the registry default, or clear an exact retained orphan key |
| `taba new <slug> <repo> --repo-base <repo>=origin/beta --base-reason '<reason>'` | Choose the new collection's base before checkout creation |
| `taba add-repo <repo> --base origin/beta --base-reason '<reason>'` | Record the base before the worktree, secret ignore check and init hook run |

Pass `--collection <directory>` to `repo base` to choose the target collection. Overrides store local intent only: no Git operations, no shared registry edits, and no inheritance into new collections. An unmanaged worktree such as `ext.widget` takes a base too; without one it uses the branch `origin/HEAD` names, then `origin/main`. New PR preparation defaults to the effective base; existing PRs keep their actual destination (inspect mismatches). TEST follows the effective development base; PROD stays registry-owned. See [base setup and exact orphan recovery](../collections/#choose-a-repositorys-development-base) and the [tagged contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/repository-bases.md).

### Retirement assessment

`taba status` reports a retirement assessment per selected collection, separating known preservation or unfinished-work blockers from unknown evidence and recording observation timestamps (older cached snapshots may omit it). Inspect without retiring:

```sh
taba status --local --json
taba retire --dry-run
taba retire example-task --dry-run --json
```

- **Dry run**: defaults to the current collection, freshly reads Git heads, source coverage, and local metadata, and proposes follow-up work. It ignores cached verdicts, skips full status refreshes, writes no files (report, cache, registry, or source), and runs no hooks, branch returns, fetches, archive changes, resource stops, or deletions. Normal `taba status` keeps its existing refresh and snapshot behavior.
- **Verdicts and blockers**: returns `blocked` or `unknown`, never `ready`. Blockers include dirty or locally unpreserved work, unconsumed handoffs, preservation backups, and already-observed open PRs, pending delivery, or active runtime facts. Git checks use cached remote refs without fetching (not proof of server preservation). Archive provenance, current forge/delivery facts, and live resources need separate verification; missing facts cannot clear unknown coverage, and cached assessments are never execution permits.
- **Optional `--transcript`**: dry-run-only bounded reader for explicitly supplied Claude JSONL. Labels matching assistant text an **untrusted hint**, does not discover or verify provider archives, and keeps raw hints out of status caches. Sanitize output before sharing (may include sensitive paths and conversation text).
- **Real retirement**: still requires an explicit collection name and fresh preflight. `--force` cannot suppress dry-run blockers, and assessment adds no automatic cleanup, confirmation policy, or extra execution enforcement.

Input limits and provenance: the [retirement assessment contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/retirement.md).

### Next actions

The status table shows next actions for each repository; the live view keeps a compact hint until you press `n`. Choose with `↑`/`↓` and press Enter, or press Space to select several, Right to choose an alternative, and `s` to select the visible suggestions.

- **No approval needed**: catch-up for that repository runs directly. Status is read again first, and newly dirty or busy checkouts stay with their owner.
- **Needs judgment**: the step goes to the single author pane labelled `agent` in the collection's herdr workspace when it reports idle or done. If that pane is missing, ambiguous, or busy, the view says **Not sent** and shows the instruction to give it. Agent tasks for one collection go as one sequential handoff.
- **Approved pull request**: opens in the browser for you to merge.

Publication selections show a preview before dispatch. `c` cancels queued dispatches, and `x` allows an explicit retry of an unchanged handoff; check the agent's conversation first. Refreshing alone runs no actions. See the [command contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/commands.md).

### Running CLI version

The live header shows `taba/wtc status`, the collection and refresh timing, and the running CLI version as a muted suffix. It appears before the first refresh finishes and during refresh failures; narrow terminals may clip it to keep the title and timing visible. Stable versions link to their release notes via native terminal hyperlinks (modifier-click in supporting terminals); dev, prerelease, and unknown versions have no link.

This reports the running process independently of the harness pin or a newer installed binary. Local JSON adds optional `cli_version`, and Markdown and one-shot tables also show the snapshot producer. `--cached` keeps that producer's version, while the live TUI always shows its own.

Below the header, status names a mismatch between the running CLI and the one the collection would select now: the harness tip pins a newer release (`run taba catch-up --harness-only`), the running CLI is older than the collection's pin (`restart status`), or a dev build is ahead, replaced, or ignored. JSON carries these in the `version` object, each with a stable `kind`. See the [status-version contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/status-version.md).

### Ahead counts and squash landing

Ahead/behind values are raw commit counts, not changed-file counts or proof of unpushed work. `ahead_ref` names the comparison ref, `ahead_basis` distinguishes `upstream` from the `development-tip` fallback, and a missing configured upstream shows `[gone]`.

For an enlisted merged PR still associated with its branch, inspect `landing`:

| Observation | Meaning and next inspection |
| --- | --- |
| `landed` — **fully landed; catch-up** | Full historical landing is established; residual ahead counts remain visible. |
| `follow-up` — **follow-up; inspect unlanded work** | Full landing is not established, the recorded merge is reachable, and HEAD has commits after the PR's recorded head. Compact STATE shows `⚠ extra`. |
| `unknown` — **landing unknown; inspect branch** | Forge facts or local objects do not establish landing or descent from the recorded PR head. Inspect the retained branch. |

`landing` describes historical landing, not equality with today's tip. Follow-up commits do not prove their content is absent from later squashes; the observed PR head belongs to the matching PR and merge (not guaranteed immutable pre-merge evidence); missing facts stay `unknown`. These observations change no next-action authority, automatic return, retirement, landing, or ref-preservation guards. Safe `git branch -d` may retain a squash ref, and residual counts alone prove neither data loss nor permission for forced cleanup. See [ahead and landing diagnostics](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/squash-status.md).

## Projects

These work in a plain terminal and in herdr. Under OpenClaw, `project list` and `project show` work and the setup commands refuse.

| Command | Use it to |
| --- | --- |
| `taba project show` | See whether this folder is a project root, member collection, ad-hoc collection or uninitialized, and which repositories its registry lists |
| `taba project list` | Name the project enclosing this folder; under OpenClaw, list the gateway's projects |
| `taba projects` | Shortcut for `taba project list` |
| `taba init` | Detect where it runs and offer what fits; `taba project init` is the same command |
| `taba init --local` | Make an ad-hoc project in an empty folder |
| `taba init --remote <url>` | Set up from an existing project repository; at a local project root, attach one |
| `taba init --adopt [--config <path>]` | Adopt a Git checkout in place into a local project, keeping local work |
| `taba init --promote` | Promote an ad-hoc collection to a local project |
| `taba new --promote <slug>` | From an ad-hoc collection, promote it, then create `<slug>` in the project |

`project show` and `project list` only read and take `--json`. Every setup choice shows its plan and asks before writing. Without a terminal, add `--yes` to apply or `--dry-run` to preview; with no choice flag, `taba init` lists the options and exits non-zero. A script that made an ad-hoc collection with `taba init` now needs `taba init --local --yes` or `taba new --standalone`. See [Projects](../projects/#set-a-project-up).

## Team setup and guidance

| Command | Use it to |
| --- | --- |
| `taba harness init <folder> --remote <url> --cli-version <version>` | Scaffold a project-owned harness |
| `taba upgrade [--version <release>]` | Move the harness pin (`.taba-version`) and the `taba.toml` compatibility range to a newer release; commits nothing |
| `taba upgrade --rollout` | After the harness change merged, catch every collection's harness up and install the release |
| `taba release-notes --since <old-pin>` | Review changes before upgrading |
| `taba env version` | See which CLI release this collection selects and runs, and what to do about each mismatch |
| `taba env setup` | Generate collection-local environment configuration |
| `taba env list` | Browse environment names and source scopes |
| `taba secrets list` | Inspect secret link states without revealing values |
| `taba customize` | Read the installed customization guide |
| `taba docs` | Read embedded guidance |

See [Upgrades](../upgrades/) for the full upgrade path.

### Configuration requirements

| Command | Use it to |
| --- | --- |
| `taba config list --json` | Inspect declared requirements and effective presence without values |
| `taba secrets list --requirements --json` | Show the same requirements inventory (default `secrets list` shows link state only) |
| `taba config lint --json` | Validate schemas and provided owned key names without credentials |
| `taba doctor --example web:config/dev.env.example` | Check readiness against a selected owned example |

By default, Git-tracked root `.env.example`, `.env.local.example` and `*.properties.example` files are read. A dotenv example opts in with a `# taba:requirements v1` header; a Java properties example needs no header. See [configuration and secrets](../configuration/) for source ownership and limits, and the [requirements contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/configuration-requirements.md) for full options and annotation syntax.

## Services and diagnostics

| Command | Use it to |
| --- | --- |
| `taba svc` | Inspect services, tunnels, and resources |
| `taba svc add web --port-env PORT -- npm run dev` | Register and start a foreground command that reads PORT |
| `taba svc logs web` | Read logs, including after shutdown |
| `taba svc down web` | Stop a service while retaining logs and data |
| `taba doctor` | Check configuration and dependencies, setup drift, and the global mise selection |
| `taba doctor --all` | Check every collection in the workspace, also from the workspace root |
| `taba conventions` | List the wtc names and their taba replacements; see [wtc conventions](../conventions/) |

See [Services and previews](../services/) for opt-in runtime prerequisites and [Troubleshooting](../troubleshooting/) for common failures.

## OpenClaw-managed collections

For the gateway-integrated build, follow the [OpenClaw guide](../openclaw/) instead of local `init` or `new` instructions.

| Command | Use it to |
| --- | --- |
| `taba host` | Confirm the host mode: `openclaw`, `herdr`, `rex` or `terminal` |
| `taba add-repo <repo> --worktree <name>` | Generate a managed-worktree tool plan |
| `taba status <name>` | Inspect a named collection |
| `taba publish --title "..."` | Check publication and generate the owner's plan |
| `taba catch-up` | Merge the destination branch without pushing |
| `taba svc` | Inspect the collection's services |

Plans are not executed automatically: the designated actor must run the returned tool intents. Publish from the repository's owner session or the Collection panel.

## Advanced workflows

| Command family | Where to go next |
| --- | --- |
| `taba commands --json` | List installed commands as JSON |
| `taba projects`, `taba openclaw install` | [OpenClaw projects](../openclaw/#projects-and-parallel-workers) and [gateway upgrades](../upgrades/); `projects` also works locally ([Projects](../projects/)) |
| `taba skills render`, `taba skills diff`, `taba eject` | [Configuration and overrides](../configuration/) |
| `taba prompts list/show/explain/render` | Inspect the prompts taba sends to agents and where each comes from; `taba eject 'prompts/launch/*'` copies defaults into the harness to override them |
| `taba mcp render`, `taba agent-env`, `taba secrets link` | [Configuration and secrets](../configuration/) |
| `taba pr path/list/enlist/unlist` | Collection-local PR tracking, not forge labels |
| `taba registry refresh` | Regenerate the bare-owner map and report registry mismatches |
| `taba open`, `taba browse` | Optional herdr (or Rex) and Neovim interfaces; not required for collections |
| `taba dev install/status/uninstall` | Upstream CLI contributor builds; not an end-user upgrade path |
| `taba checkouts` | Structured checkout facts for the OpenClaw collection plugin |

### Bitbucket review and catch-up

TWG is the default client for every Bitbucket read and review write. `TABA_BITBUCKET_TRANSPORT` (legacy alias `WTC_BITBUCKET_TRANSPORT`), set in the environment or in the control root's `taba.env`, selects the deprecated `bb` client instead.

| Command | Use it to |
| --- | --- |
| `taba review post <bundle-dir>` | Post or update a Bitbucket review; a missing, conflicting, or malformed comment id keeps it pending |
| `taba review status` | Check whether a current posted review (exact comment ids and `#comment-<n>` links) opens `review ready` |
| `TABA_BITBUCKET_TRANSPORT=bb taba catch-up` | Read enlisted Bitbucket PR state through `bb` instead of TWG |
| `taba doctor` | Inspect the advisory `bitbucket-client` row: selected client, source, and TWG support |

A failure through the selected client reports unavailable and is never retried through the other. Explicit REST credentials or a gateway route some review writes first. See [Forges and transports](../forges/) and the [forge operations contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/forges.md).

### Verified enlisted identities

`taba pr enlist` reads the PR from its forge first: an explicit `--branch` must be the PR's head branch (or a local branch tracking it), and omitted `--url` and `--title` come from the forge. When the forge cannot be read, enlistment falls back to the local rules below and warns that the entry is unverified.

PR enlistment, status enrichment, and enlisted branch matching verify aliases by origin, not directory prefix:

- **Registered `widget`**: `ext.widget` aliases `widget` only if its checkout origin matches the registry's forge, owner/workspace, and repository. SSH and HTTPS match; GitHub owner/repository case is ignored, while local names stay case-sensitive. New enlistments record the registry name.
- **Unmanaged `ext.widget`**: `widget` is accepted only when a supported forge origin has repository basename `widget`. New rows record `ext.widget`.
- **Prefix and root limits**: An unrelated `ext.notes` pointing at `widget` gets no `notes` alias, and prefixes are not stripped repeatedly. Inference uses only Git roots inside the collection, never an enclosing origin or outside directory link. Exact-name linked checkouts keep their association and origin fallback when the registry lacks forge identity.
- **Ambiguity and missing remotes**: If a spelling matches different repositories or multiple worktrees, enlistment reports ambiguity and status does not guess a forge or branch; use distinct directory names to clear collisions. If the registry lacks a forge remote and only `ext.widget` is checked out, configure the remote before using `widget` (`ext.widget` still works). Unknown names stay unresolved.
- **Existing rows and unlisting**: No migration is needed. Verified alias updates keep their spelling, merge markers, and merge metadata; re-enlisting the same PR adds no alias duplicate; reconcile conflicting duplicates. Unlisting removes verified alias duplicates, while ambiguous spellings remove only exact-key rows.

These rules are PR bookkeeping only (no worktree rename, registry/catch-up selector change, or new landing or branch-deletion policy). See the [repository identity rules](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/enlisted-repository-identity.md).

### Review pane

Add an on-demand review viewer to a local herdr collection:

```sh
taba open --add review
```

The viewer displays committed changes (not working-tree edits) for the newest applicable review bundle's pinned commit range, or the current PR's exact commit range if no bundle applies. Commit objects must exist locally: the command never fetches or checks out code, and errors on missing objects or ambiguous candidates.

It uses Hunk if installed, otherwise Git diff in secure less, and installs neither. Wide layouts place it in the right column above status; narrow layouts place it on the tools tab alongside browse and shell. Layout switches preserve live viewers. Default workspaces keep only agent and status, and `--full` adds only browse and shell.

Running viewers are reused. After exit, `--add review` restarts the viewer with a freshly resolved range; plain `taba open` leaves the idle pane at its prompt. `taba open --trim` closes an unfocused review pane only after it exits to a shell prompt, leaving focused and running panes open. See the [review pane contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/review-pane.md).

### Review without publishing

`taba review start <repo>#<n>` creates a local review-only collection for someone else's PR. Pushes are disabled, and `review resolve` and `review ready` refuse to run there. A new `review bundle` refreshes the author's current head, stopping instead of discarding local commits.

Other `taba review` subcommands are `activity`, `status`, `bundle`, `run`, `post`, `resolve`, and `ready`. Inspect the bundle and generated comments before sharing: posting, resolving threads, and promoting a draft are separate actions.

#### Progress-post recovery

If the initial progress comment from `taba review run <bundle> --post` fails, independent concerns and the lead still finish locally. The command reports the error immediately, stops further posting attempts, exits with status 1 after the local run, and saves completed findings, summary, verdict, diagnostics, and execution errors in the bundle. A local passing verdict is neither posted nor trusted; the trusted ready gate still applies.

Check the remote comment before retrying, as an uncertain create may have succeeded. A saved `comment.id` updates in place; `comment.create-pending` blocks duplicate creates until reconciled. Save a verified existing comment ID to update it, or remove the marker only after confirming no comment was created (keep it if unconfirmed). Automatic recovery of an unknown created ID and full Bitbucket writable-contract certification remain separate work. See the [recovery contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/review-progress-errors.md).

#### Review audience defaults

Bundles default to public mode for public or unknown repository visibility, another forge namespace, or an unknown harness namespace. Only a confirmed private target in the harness namespace defaults to private mode.

Public mode reads concerns from the target repository's review base commit or CLI defaults, uses embedded prompts, and excludes harness overlays, other repository snapshots, related patches, and private review rounds. Its agents run in a fresh temporary directory with a read-only snapshot of the reviewed head. Pass `--public` to force isolation or `--private` to include harness context for local analysis. Progress and verdict comments show the mode; posting a private bundle requires fresh private visibility, which `--force` cannot bypass.

Upstream projects normally run their own gates, so a consuming harness should not impose internal rules on upstream contributions. Inspect generated prose in public mode too. See the [audience contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/review-audiences.md).

See the [complete upstream command reference](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/commands.md) for all advanced workflows.
