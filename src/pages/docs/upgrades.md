---
layout: ../../layouts/Docs.astro
title: Upgrades and release notes
description: Review the target release before changing a CLI pin or gateway plugin.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/release-notes.md
---

For local release candidate tests, dev builds, and version checks, see
[Taba versions and release channels](../versions/).

## Moving to v0.2.12

0.2.12 is in release candidates; [0.2.12-rc.7](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.12-rc.7.md) contains everything since 0.2.11. Read the "Before testing" section of each candidate's notes, from [rc.1](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.12-rc.1.md) to [rc.7](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.12-rc.7.md), before changing a pin. The changes that need action:

- **`taba init` no longer makes an ad-hoc collection.** It is guided project setup now. Use `taba new --standalone [folder] [repo ...]` for an ad-hoc collection. A script that ran `taba init` in an empty folder needs `taba init --local --yes` or `taba new --standalone`; without a terminal and a choice flag, `taba init` lists the options and exits non-zero. Existing ad-hoc collections are unchanged. See [Projects](../projects/).
- **Restart status panes** still running an older binary so they use the new refresh policy, Bitbucket identity and freshness notices. `WTC_FORGE_FULL_REFRESH` and `incremental-misses.log` were removed. Task declarations with `tags` must supply a list of strings.
- **One version selector.** The harness pin is the only version you maintain. `taba env version` shows every layer that selects or runs a release and what to do when they disagree; `taba doctor` reports the same in its `version` row. `taba upgrade --rollout` now decides by simulated merge instead of refusing every dirty harness, and ends with a `version` row per collection. See [Local harness upgrade](#local-harness-upgrade).
- **`taba doctor` may warn about your global mise entry.** Its `global-pin` row warns when the global entry is an outdated exact version, still uses the tool's name from before the rename, sets both names, or is what a collection without its own selection runs. Each warning names its fix, such as `mise use -g github:lcorneliussen/taba@latest`; doctor changes nothing itself.
- **The old wtc names can be turned off** with `[compat] wtc = false` in the harness `taba.toml`, or `TABA_WTC_COMPAT=off` for one collection. See [Rename conventions](../conventions/#turn-the-old-names-off).
- **Project tunnel defaults** move to `taba project configure tunnel`; `taba svc tunnel --project` still works but is deprecated. `taba svc tunnel` takes a service, not a task: a task path such as `widget/web/server` is refused with the service to use instead.
- **dekit 0.11 is opt-in.** Before moving a harness's `github:pvolok/dekit` pin to 0.11, rename any task whose path sits under another task's (`web` beside `web/dev`). After the pin moves, run `taba svc dekit -- runner upgrade --binary <pinned dekit>` in each collection, or `taba svc down` then `taba svc up`.
- **Pull requests opened outside taba are enlisted.** Ordinary status passes and catch-up write to a collection's PR file when they find an open or draft pull request for a checked-out branch. `taba pr enlist` refuses a `--branch` that is not the PR's head branch.
- **A refused secret no longer stops `add-repo`, `new` or catch-up part way.** A control-root file the repository does not gitignore is still refused; the command finishes the other steps, lists each `REFUSED (not gitignored): <repo>/<path>` and exits non-zero. `taba doctor`'s `setup` row shows what is left.
- **OpenClaw:** reinstall the plugin with `taba openclaw install` and reload open Control UI tabs. See [OpenClaw gateway upgrade](#openclaw-gateway-upgrade).

## Moving to v0.2.6 through v0.2.11

Install the release and update the CLI pin and compatibility range together. These releases need no other pin or configuration change, except:

- **[0.2.9](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.9.md):** Bitbucket works without `bb`; `bb` stays available for one more release with `TABA_BITBUCKET_TRANSPORT=bb`. Rebuild review bundles made before this release to post after a GitHub repository rename. Bitbucket writes confirmed through an OpenClaw gateway need the separately published openclaw-bitbucket plugin v0.3.7.
- **[0.2.11](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.11.md):** a bare `default_ref: main` in `.harness-repos.yml` is refused; write `origin/<branch>` or a fully qualified ref. Forge CLI reads (`gh`, `bb`, `twg`) need a writable temporary directory.

For OpenClaw, reinstall the plugin from each new CLI with `taba openclaw install` and reload open Control UI tabs. The plugin requires OpenClaw 2026.10.2 or later.

## Moving to v0.2.5: receiving roots and managed tunnels

[v0.2.5](https://github.com/lcorneliussen/taba/releases/tag/v0.2.5) adds receiving-owned control roots, named tunnel policy and lifecycle controls, and reported tunnel access glyphs. Read its [numbered release notes](https://github.com/lcorneliussen/taba/blob/v0.2.5/internal/wtc/release-notes/0.2.5.md) before changing a pin or gateway plugin.

- [Configuration guide](../configuration/#receiving-owned-control-roots): receiving permission and bounded generated-root repair.
- [Services guide](../services/#named-tunnels-and-receiving-policy): defaults, overrides, explicit provider inputs and exposure consent.
- [Source contract](https://github.com/lcorneliussen/taba/blob/v0.2.5/internal/wtc/defaults/instructions/runtime.md#daily-lifecycle-and-agent-access): full provider and lifecycle reference.

Dev Tunnel hosting requires pre-installed **Node22 or newer** and the bundled helper. Other providers, registration status and pure reads do not need Node; the helper fetches no packages at runtime. Check provider inputs before starting a tunnel instead of relying on a global login.

Upgrade the CLI and bundled gateway plugin together, then reload open Control UI tabs. Keep cleanup code and scoped credentials until recorded tunnel and callback obligations clear. Stopping keeps a stable registration; retirement must also clean up stopped registrations. Unknown ownership or uncertain cleanup blocks retirement without a force bypass.

Managed obligations use Schema2 manifests. Use the upgraded client for cleanup: published v0.2.4 refuses Schema2 before runtime teardown and worktree deletion, but its `retire.pre` hook may already have run, and an old client cannot retroactively protect a corrupted or deleted manifest. The new retirement path checks the ownership journal before destructive legacy pre-hooks. See [cleanup and uncertain state](../services/#cleanup-and-uncertain-state).

## Moving to v0.2.4

[v0.2.4](https://github.com/lcorneliussen/taba/releases/tag/v0.2.4) adds `taba-*` skills with old-name shims, new harness filenames, and convention findings in `taba doctor`. Upgrade the pinned CLI across the workspace before renaming harness files or overrides. Run `taba skills diff`, preserve patches and review their new bases. Use `taba doctor --all` and `taba conventions` for the optional 0.2.x migration, and read the [exact migration order](https://github.com/lcorneliussen/taba/blob/v0.2.4/docs/conventions.md) before moving files.

Gateway administrators must install the matching bundled plugin with `taba openclaw install` and reload open Control UI tabs. The main gateway skill is `taba`, with `wtc` as its compatibility alias; plugin IDs and existing configuration keys still use `wtc`. See the [published gateway upgrade contract](https://github.com/lcorneliussen/taba/blob/v0.2.4/docs/openclaw.md#upgrade).

## Review the target, not just the installed binary

Release notes are embedded offline in each binary, so an older binary cannot show newer notes. Download the target binary before changing a harness pin, then run:

```sh
taba release-notes --since 0.2.11
taba release-notes --list
```

The range excludes the baseline and unreleased changes. `taba release-notes unreleased` shows upcoming changes separately. Use GitHub Releases for versions predating `release-notes` (v0.1.39).

Every release from 0.2.0 ships both `taba` and `wtc`, so `wtc` keeps working. See [wtc is now taba](../../wtc-is-now-taba/) for the rename sequence and timeline.

## Local harness upgrade

The harness pin, `.taba-version` in the harness, is the only version you maintain. The `[compatibility] requires` range in `taba.toml` says which releases may run the harness and changes together with the pin. A harness that still carries `.wtc-cli-version` or `wtc.toml` keeps working: when both names exist, the old one wins.

1. **Choose a release.** `taba upgrade --dry-run` shows the latest release and its notes; `--version <release>` names a specific one, including a release candidate.
2. **Change the pin.** `taba upgrade [--version <release>]`, in a collection of the harness, writes the pin and the range, regenerates the collection's `mise.toml`, runs `mise install` and prints the release notes since the old pin. It commits nothing.
3. **Review and merge.** Compare local skills and overrides with the target's defaults using `taba skills diff`, keep hooks and overlays, and test changed behaviour in a disposable collection. Commit the two harness files on a branch and open the PR.
4. **Roll out.** After the merge, `taba upgrade --rollout` catches every collection's harness up, regenerates its `mise.toml` and installs the release. Collections with local work or a busy agent are left to their owners and listed with the command that finishes them.
5. **Restart** shells and panes in each collection so they run the selected release.
6. **Verify.** `taba env version` in a collection should show no notices.

The shipped `taba-harness-upgrade` skill walks through the full procedure. [Choosing and upgrading the CLI version](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/upgrade.md) lists every file that selects or derives a version and each `taba env version` notice.

## OpenClaw gateway upgrade

The CLI and its embedded plugin must match. Gateway administrators update both `taba` and `wtc` from the new release, run `taba openclaw install` to replace and reload the plugin, and reload open Control UI tabs. If the install reports that the gateway did not reload the plugin, restart the gateway. On image-managed gateways, bump the pinned image inputs and redeploy instead. Verify with `taba doctor --openclaw`.

`openclaw plugins update` does not upgrade the taba plugin: it skips plugins installed from a path. This upgrades taba, not OpenClaw. See the [upstream gateway guide](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/openclaw.md#upgrade) for prerequisites, image setup, and optional forge plugins.

## Find the canonical release notes

The [GitHub release archive](https://github.com/lcorneliussen/taba/releases) and each binary's embedded notes share one source. Historical notes describe their release, not necessarily current behavior.

| Release | What to review |
| --- | --- |
| [0.2.6](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.6.md) | Collection-local repository bases, status, review, service startup and OpenClaw controls |
| [0.2.7](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.7.md) | Configuration requirements without credentials, explicit status refresh, less idle status work |
| [0.2.8](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.8.md) | Status scoped to the credentials that made it, faster collection creation, opt-in TWG for Bitbucket catch-up |
| [0.2.9](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.9.md) | Bitbucket without `bb`, isolated public reviews, root `dekit.yaml` services, `taba prompts` |
| [0.2.10](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.10.md) | Stopping interrupted reviews, Bitbucket reads behind queued confirmations, status archive order |
| [0.2.11](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.11.md) | One-line repository rows, fully qualified Git refs, upgrade doctor runs the selected release |
| [0.2.12-rc.1](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.12-rc.1.md) to [rc.5](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.12-rc.5.md) | Status freshness, configuration requirements, project tunnel defaults, Rex, automatic PR enlisting, dekit 0.11 |
| [0.2.12-rc.6](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.12-rc.6.md) | Guided `taba init`, `taba env version`, simulated rollouts, rename follow-ups |
| [0.2.12-rc.7](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/release-notes/0.2.12-rc.7.md) | `taba new --bootstrap`, refused secrets no longer stop commands, `setup` and `global-pin` doctor rows, `taba prompts render` |

Read the full upgrade range rather than relying on these summaries. For earlier releases, check the [canonical notes archive](https://github.com/lcorneliussen/taba/tree/v0.2.12-rc.7/internal/taba/release-notes) or the target binary.
