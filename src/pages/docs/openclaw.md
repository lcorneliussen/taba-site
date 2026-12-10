---
layout: ../../layouts/Docs.astro
title: Under OpenClaw
description: Work across repositories from one conversation, with worktrees and publishing managed by the gateway.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/openclaw.md
---

> Read the installed release's agent guidance with `taba docs instructions/openclaw.md`. The full gateway contract is the upstream [OpenClaw integration guide](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/openclaw.md).

## What the plugin adds

The plugin adds a **collection card above the message box** and a **Collection panel** (**⤢**) so you can see changes across repositories without visiting each owner session. The card appears only on conversations that have a collection.

<figure>
  <img src="../../media/openclaw/collection-card.png" alt="Expanded collection card showing running Taba v0.2.6, repository changes, reported endpoint access glyphs, ready services and a stopped service with one retained registration and one unregistered named entry" width="1120" height="760" loading="lazy" />
  <figcaption>Synthetic host, theme and data: public, account and unknown endpoint access, an active named tunnel, a stopped registration and an unregistered entry. No backend operations.</figcaption>
</figure>

| Column or control | What it tells you or does |
| --- | --- |
| **±N / ±** | Ask the conversation to review and commit intended changes for one repository or all eligible repositories (local commits; publication is separate) |
| **↑** | Commits waiting to push; click to prepare a push for personal confirmation |
| **↓** | Commits behind base; click to catch up |
| **PR** | Open the repository's pull request; its check, merge and review facts sit beside it |
| **C / M / R** | CI checks, mergeability, and review status (hover for details) |
| **▶ / ■ / ↻** | Start, stop, or restart a service; click a service name to read its recent logs |
| **+** beside a service | Choose a portal or tunnel (availability depends on gateway configuration) |
| **⤢** | Open the Collection panel (collection name, branch and folder, PR table, Add repository) |

A service's local port is on the gateway, not necessarily your laptop; share it through a portal or tunnel (not every endpoint is public). Both views refresh every 30 seconds while visible. Switch back to the standard composer with **Customize UI → Built-in**.

<details>
  <summary>Watch the card-to-panel walkthrough (about 9 seconds)</summary>
  <video controls preload="none" poster="../../media/openclaw/collection-card.png" width="1120" height="760" aria-label="Collection card to panel walkthrough">
    <source src="../../media/openclaw/collection-tour.webm" type="video/webm" />
    <a href="../../media/openclaw/collection-tour.webm">Download the walkthrough</a>.
  </video>
  <p>Transcript: the header shows running Taba v0.2.6. The card expands to show api and web, repository changes and a pull request. Ready preview endpoints report public, account and unknown access. A ready server has an active named link; a stopped standby service shows a retained registration and an unregistered entry with lifecycle controls. Selecting ⤢ opens the Collection panel. Synthetic host, theme and data; no audio or backend operations. No tunnel lifecycle controls are clicked.</p>
</details>

These visuals were rendered from the [v0.2.6 plugin source](https://github.com/lcorneliussen/taba/tree/v0.2.6/openclaw-plugin) with synthetic data, not live backend or tunnel operations; gateway styling and your installed version may differ.

## Running version and diagnostics

Card and sidebar headers show the running gateway CLI version beside the taba mark (independent of the harness pin or a newer binary). Hover for both CLI and loaded plugin builds; narrow cards keep the logo and version. If builds disagree after an upgrade, reinstall the bundled plugin and reload open tabs.

Click or keyboard-activate a card diagnostic to copy its full text (or use the manual-copy field if clipboard access fails); **Activity** opens full details. Repeated manual **Refresh** clicks across card and panel share one status run. Post-action reads still fetch fresh status. A status run that hits the gateway's 60-second limit says it timed out. While status is slow, the view shows the last known status (dated by its age) and refreshes when the run finishes; actions still wait for a complete, fresh status.

A refresh's **Action log** entry says how long the first data and the whole refresh took, whether the status run was started, joined or reused, and where it spent its time (for example `58 s: forge 49 s (23 gh calls, max 7 s), git 6 s`). Slow actions also record the host's load. A **Busy** badge appears when three or more status runs overlap or the host's load stays above its core count.

Tunnel choices show a solid keyboard focus ring in light and dark themes. Service addresses without a port use their scheme's default (HTTP 80, HTTPS 443); explicit nondefault ports stay distinct. Provider availability badges distinguish missing, unusable, and unknown executables on the **gateway PATH** without verifying authentication, reachability, or helper/socket capability.

## Reported access and named tunnels

Running tunnel links carry access glyphs: an open lock for reported public access, a closed lock for reported tailnet, account or protected access, and a question mark for unknown access. Health errors are separate; a lock, provider name, or HTTPS URL is not proof of private enforcement. Named entries show their own state and lifecycle controls.

Named entries separate registration from active serving, offering start, register, stop, unregister, and reconcile through the same CLI policy and ownership journal. Start/register approval binds to the current desired definition hash, so edits require renewed approval. Stopping retains stable registration and records start-off for the collection.

**+** beside a service offers an existing gateway portal and provider setup guidance. Setup explains how to configure the collection's `.config/tunnels.toml` with explicit receiving credentials or an authorized socket; it never installs software, logs in, allocates resources, sends agent tasks, or grants writes to project defaults. Microsoft Dev Tunnel hosting requires an existing Node22+ runtime and bundled helper; other providers and pure reads do not. Without portal ingress on the gateway, a portal answers at the gateway's own address and is offered last, marked "needs ingress". Status reads never query providers or run hooks; inspect uncertain outcomes rather than retrying blindly. See [Services and previews](../services/#named-tunnels-and-receiving-policy) for consent, lifecycle, and cleanup limits.

## Set up or diagnose the integration

On the gateway host, as the user the gateway runs as, install the taba CLI release (both `taba` and its `wtc` compatibility command on the `PATH` of the gateway and the agents' shells), then the matching plugin:

```sh
taba openclaw install
taba doctor --openclaw
```

`taba openclaw install` turns on custom Control UI plugins, installs the plugin embedded in that CLI and reloads it (an administrator step, not per-task). The plugin runs `taba` on the gateway. Its visible name is **taba**, and its main agent skill is **taba** (**wtc** is a compatibility alias). The plugin ID, its package and its settings keep their `wtc` names (`plugins.entries.wtc`), and so does its gateway state folder.

The plugin ships inside the CLI. After upgrading the CLI, run `taba openclaw install` again and reload open Control UI tabs (`openclaw plugins update` does not update this path-installed plugin). On image-managed gateways, rebuild the image instead of installing into a running container.

The plugin declares OpenClaw 2026.10.2 as its minimum host; pin an exact stable OpenClaw release when deploying. The gateway needs Git 2.42 or newer and `gh` (Bitbucket publication uses the separate Bitbucket plugin; see [Forges and transports](../forges/)). Agents need the collection section in each workspace `AGENTS.md`, from `taba docs openclaw-AGENTS.md` (see the [upstream setup guide](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/openclaw.md#install) for prerequisites, image setup, and sandbox configuration). For personal publishing, connect **Settings → Profile → GitHub connections → For me** (separate from the agent CLI's shared account). The first **↑** prepares a preview; only **Confirm push** sends it under your account. Bitbucket requires its own integration and login.

`taba doctor --openclaw` checks Git, `gh`, the plugin and its version, the Control UI setting and each agent's `AGENTS.md`. If the card is missing, verify the conversation has a collection, run it, check that the plugin composer is selected, and reload the browser after installation. For a CLI/plugin version mismatch, reinstall the plugin bundled with the intended CLI.

## One conversation, many repositories

Ask your agent to add repositories to a named collection rather than opening a conversation per repository. Each repository gets a managed worktree on `openclaw/<name>`, held by a hidden owner session, and your conversation works through links in the collection folder. A separate conversation per repository is only for when you ask for one (`--separate`).

## Add a repository

The agent starts with:

```sh
taba add-repo your-org/api --worktree fix-login
```

taba checks the request and prints a JSON **plan** without creating the worktree. The agent carries out each intent's tool call with its exact arguments, in the session the intent names.

If the gateway has not cloned the repository, add it via **Add repository** in the Collection panel and retry.

Never run `taba init` or `taba new` under OpenClaw (taba refuses); the gateway must own every worktree it manages and publishes.

## Confirm the collection

```sh
taba status fix-login
```

Shows the collection folder, repositories, branches, pull requests, and services. Work from the repository links in that folder. A pull request in another collection does not belong here, even if this conversation previously worked there.

## Restore an evicted checkout

OpenClaw's idle cleanup can evict a collection's worktrees: the folder stays, but its repository links point at checkouts that are gone. `taba status <name>` lists each under `missing` with its recovery state, and the card shows **Evicted**.

- **Restorable** (snapshot saved): use **Restore** (or **Restore all**) on the card. It needs your gateway `operator.admin` permission and runs under your own request. A gateway admin can also run `openclaw worktrees restore <worktreeId>`. Restore keeps saved uncommitted changes; it fetches nothing and starts no services. If something now occupies the checkout's path, Restore names it and changes nothing: move it aside and restore again.
- **Nothing can restore it** (`snapshot-expired`, `snapshot-unavailable`, `no-record`): the refusal names the pushed branch a fresh worktree would continue from, or says nothing was pushed. Only once you agree, the agent runs `taba add-repo <repo> --worktree <name> --replace-missing`.
- **`unknown`**: check the card, or ask a gateway admin to check `openclaw worktrees list`.

Never rerun `taba add-repo` to repair a collection or pick another name to get around its refusal. `taba svc up` stops while a checkout is missing; start services once it is back.

## Projects and parallel workers

A **project** is a named set of repositories backed by a harness the gateway is configured with. Run `taba projects` to match your task to a project before adding repositories; names resolve through its registry and taba adds the harness worktree too. Read its `AGENTS.md` before editing. Outside OpenClaw, `taba projects` lists the local project enclosing the current folder instead; see [Projects](../projects/).

Each conversation belongs to one project. Pass `--project <name>` when prompted, or `--project none` for an ad-hoc collection. For an unregistered repository, pass `--ad-hoc`, register it in the project first, or start another collection. If another project lists it, use a new conversation for that project.

Before a collection exists, the card can suggest a project by word-matching unsent drafts on the gateway. Sent messages can go to a decision model: when the gateway environment has `WTC_DECISIONS_OPENAI_API_KEY` (or `TABA_DECISIONS_OPENAI_API_KEY`), the plugin sends them to OpenAI. Read the upstream gateway guide before enabling it.

### Parallel work

Put each separate implementation task in its own conversation and collection: a collection has one branch and one pull request per repository. Read-only reviewers and test runs can share the existing checkout. `taba add-repo --worker` still exists but is deprecated (see the [upstream contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/openclaw.md#parallel-work-and-sub-sessions)).

A child session with a worktree of its own appears as a **sub-session** under its repository: **↑** merges it into the collection checkout (`taba catch-up --from <branch>` in the collection worktree), **↓** catches it up from that checkout, and **✕** discards it after confirmation. The collapsed card shows `⑂` with a count when a sub-session has commits the collection lacks. Review changes first; these controls do not publish.

## Publish through the owner

The agent runs `taba publish --title "..." --body-file pr-description.md` to check readiness and save the proposed PR title and description locally without committing or pushing. Push with **↑** in the collection card under your account after confirmation. The agent asks the repository's owner session to carry out the publication plan only when explicitly told to publish.

taba checks for unmanaged worktrees, unfinished merges, rewritten published history, and pending credential-like files. Review the pending file list before publishing: on GitHub the gateway publishes all pending work in that worktree.

Committing saves changes locally; pushing sends them to the forge branch, updating its open PR or creating a draft PR if none exists. A push to an existing PR keeps its title and description. People merge.

On GitHub, the gateway can commit pending files while preparing publication; never run `git push` yourself in a gateway-managed worktree. On Bitbucket, the gateway publishes existing commits and leaves uncommitted files local.

### Publication results and tracking

The card reports whether a push created a draft PR or updated an existing one (a URL-only result does not claim a new PR). Proposed PR text offers a formatted collapsible preview and an unchanged **Source** view; raw HTML stays literal and images render as links so previewing never fetches remote images.

Successful publication records the PR and captured branch in collection tracking. **Tracking pending** means metadata still needs attention; refreshing retries tracking without pushing again. If a receipt fails to save, keep the returned PR URL and ask the owning conversation to inspect tracking. Inspect ambiguous publisher responses before retrying a push.

**Review PR text** asks the conversation to compare the title and description against the full current diff while keeping useful human edits. It only proposes changes; it does not edit remote PR text or request a code review.

### Local changes and pending requests

Fact controls keep their place while hovered, pending, or briefly showing success. Commit handoffs stay pending until progress appears, partial commits keep unresolved work visible, and pending cells open the Action log. After an unconfirmed result, inspect the owning conversation before clicking **I checked: request has finished**, which releases the browser reservation without cancelling, verifying, or retrying work. **Ask agent for help** sends a diagnostic request without retrying.

Group **Catch up** highlights eligible rows on hover or focus. Gateway base catch-up preserves staged, unstaged, and untracked edits in a pinned recovery copy, then restores them with their staging. An unfinished operation, unsafe incoming path, or unverified restoration blocks continuation; keep the backup and follow the [published recovery procedure](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/openclaw.md#gateway-catch-up-with-local-changes) instead of blindly retrying or discarding it.

## Catch up without rewriting history

Run `taba catch-up` in the repository's worktree to merge its destination branch without rebasing or pushing. Resolve conflicts before publishing again, and never rebase or amend published commits. After a GitHub PR merges, catch-up returns the checkout to its base tip and moves the PR to the collection's pull request list; another publication round needs a fresh managed worktree and owner.

The plugin tells the collection's conversation when one of its GitHub pull requests changes (checks, reviews, conflicts, merges); after a merge, catch up and verify rather than treating a status event as proof of shipment. Administrators can set `pullRequestEvents: wake` (immediate turns, default), `queue` (next turn), or `off`; the plugin polls collections with an open pull request every five minutes by default.

In a sandbox, in-place catch-up requires the gateway's read-only git service: resolve merge conflicts and run `taba catch-up --continue`. Without it, catch up from the repository owner outside the sandbox. Never put forge credentials in a sandbox.

## Keep a preview with the collection

Register a repository's foreground development command from the collection folder:

```sh
taba svc add web --port-env PORT -- npm run dev
taba svc
```

The command must listen on `PORT` (wrap it if it needs a CLI port flag). Service status appears in the collection; tunnels remain opt-in. See [Services and previews](../services/) for prerequisites, ports, and shutdown.

<div id="upcoming-compact-next-steps"></div>

## Next actions on the card

Each repository row names its recommended next step at the right edge; the top bar keeps the collection's next action available even when the card is collapsed. Clicking rechecks status before running catch-up or asking the conversation for the right skill. Catch-up runs on the first click; on an observed open PR, **Update PR** / **Push** prepares publication with personal confirmation. Merge opens the PR for you to merge. **Commit changes** asks the conversation to review and commit pending files.

Baseline rows show **at main** (or the configured base); hover text distinguishes an untouched task branch from detached HEAD without implying the checkout owns main.

Each row links its current PR. Additional PRs share a compact **N other PRs** control (or **N archived PRs** when all are archived) that opens the full list in the taba sidebar. During a batch, rows show one phase and the top bar shows progress; completion controls such as **Caught up 2** open the sidebar **Action log** (shared across views of that collection in the browser session, not persisted across reloads).

For mixed selections, open the header **⋯** menu and choose **Choose steps…**, pick an action per repository or click **Select suggested**, then **Run selected**. Dispatch rechecks the exact selected targets, so new repositories cannot join mid-selection. Clean catch-up runs directly; if fetch finds conflicts, resolution is rechecked before handing off to the named catch-up skill. Selected author tasks go to the conversation as one sequential handoff.

Publication keeps per-repository personal confirmation. **Cancel queued** stops remaining dispatches without undoing active work, and reloading does not resume a batch. Unchanged handoffs stay disabled until facts change; check the conversation before using **Allow retry**.

**Check PR progress** asks the conversation to inspect current reviews and merge requirements. Independent review execution on the gateway stays unavailable until its shared review adapter is installed; local status can hand off the `taba-local-review` skill.

The local status TUI offers the same next actions: press `n` in `taba status --tui`. See [Commands](../commands/).
