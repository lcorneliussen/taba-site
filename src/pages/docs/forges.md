---
layout: ../../layouts/Docs.astro
title: Forges and transports
description: Which client taba uses for each GitHub and Bitbucket Cloud operation, whose login it acts as, what is still missing, and how to audit a harness's own forge calls.
source: https://github.com/lcorneliussen/taba/blob/v0.2.11/docs/forges.md
sourceLabel: Read the v0.2.11 forge operations contract
---

Use this page to see which command-line client or API taba calls for each forge operation, whose login it acts as, and where support is partial. Check it before you write a wrapper in a harness, and before you change credentials on a machine that runs taba.

This page describes **taba v0.2.11**, the latest stable release. Rows marked *0.2.12-rc* shipped in release candidate [v0.2.12-rc.3](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.5/internal/taba/release-notes/0.2.12-rc.3.md) or later; rows marked *main* are on `main` ([eed25598](https://github.com/lcorneliussen/taba/tree/eed25598544e2ffbfaf2fb32aa386864f854cde9)) and not in a release yet. The detailed, versioned Bitbucket contract is the CLI's [`docs/forges.md`](https://github.com/lcorneliussen/taba/blob/v0.2.11/docs/forges.md) ([on `main`](https://github.com/lcorneliussen/taba/blob/eed25598544e2ffbfaf2fb32aa386864f854cde9/docs/forges.md)). When this page and that file disagree, the file is right.

## Supported forges

taba has two built-in forge adapters: `github.com` and `bitbucket.org` (Bitbucket Cloud). A repository whose origin is anywhere else gets no PR association, checks or review posting; taba does not guess one.

GitHub Enterprise Server and Bitbucket Data Center are not supported. GitHub review comment, reply and resolve calls (`gh api`) pass `--hostname github.com`, so an inherited `GH_HOST` cannot send them elsewhere; `gh pr ready` does not pass it. Status treats a `GH_HOST` naming another host as an unknown credential context.

## Clients and the accounts they act as

Each client authenticates on its own, so two clients on one machine can act as **different accounts**. taba never treats them as interchangeable.

| Client | What taba uses it for | Acts as | Version contract |
| --- | --- | --- | --- |
| [GitHub CLI](https://cli.github.com/manual/) `gh pr …`, `gh repo view` | PR lists and details, checks rollup, `gh pr ready` | the `gh` login: `GH_TOKEN` or `GITHUB_TOKEN`, else the store in `GH_CONFIG_DIR` | none pinned; taba parses `--json` fields |
| `gh api` (REST and GraphQL) | review comments, threads, check runs, repository identity, branch builds | the same `gh` login | none pinned; taba owns the payloads, pagination and parsing |
| TWG `twg bitbucket …` | default for every Bitbucket read through the adapter, and the default review write route | your TWG profile, or `TWG_BBC_USER`/`TWG_BBC_TOKEN` in the environment | TWG 1.x at 1.4.4 or later; older or unparseable versions are refused before any read |
| `bb` (community [`@pilatos/bitbucket-cli`](https://www.npmjs.com/package/@pilatos/bitbucket-cli)) | deprecated; Bitbucket reads and review writes only when `TABA_BITBUCKET_TRANSPORT=bb` | the `bb` CLI's own login | none pinned |
| Direct REST to `api.bitbucket.org/2.0` | Bitbucket status lists, commit statuses and pipelines; review comment writes when explicit REST credentials are set | reads: host read credential, else environment pairs, else the `bb` config file (read as a file); writes: only `BB_API_USER`/`BB_API_PASS` or `BB_USERNAME`/`BB_API_TOKEN` | Bitbucket Cloud REST 2.0 |
| OpenClaw gateway | publication and confirmed Bitbucket writes under [OpenClaw](../openclaw/) | the person's own GitHub connection or [Bitbucket plugin](https://github.com/lcorneliussen/openclaw-bitbucket) login, confirmed on the Collection card | Bitbucket plugin [v0.3.7](https://github.com/lcorneliussen/openclaw-bitbucket/releases/tag/v0.3.7) for confirmed writes; installed separately from taba |

The full Bitbucket REST read order is: a host read credential when `TABA_BITBUCKET_READ_CREDENTIAL` opts the host in, else `BB_API_USER`/`BB_API_PASS`, `BB_USERNAME`/`BB_API_TOKEN` or `ATLASSIAN_ACCOUNT_EMAIL`/`ATLASSIAN_API_TOKEN` from the environment, else the deprecated `bb` config file. See [host read credential](https://github.com/lcorneliussen/taba/blob/v0.2.11/docs/forges.md#host-read-credential) for its trust boundary before you configure one.

### Choosing the Bitbucket client

`TABA_BITBUCKET_TRANSPORT` picks between TWG and `bb` for the operations that use a Bitbucket CLI: adapter reads (PR detail, activity, review comments, visibility), catch-up, and review writes that no gateway or explicit REST credentials route first. Status lists, commit statuses and pipelines always use direct REST and ignore it. It is read when each operation starts, from the process environment first (even when set empty), then `taba.env` in the control root. Unset, empty or `twg` means TWG; `bb` means the deprecated `bb` client; any other value makes the operation fail as unavailable. GitHub operations ignore it.

`taba doctor` shows the selection and its source in the `bitbucket-client` row, and whether the installed TWG version is supported. `taba doctor --bitbucket-read-probe` runs one repository read and one PR list per Bitbucket repository and reports the classified result.

## Operation matrix

**Supported** means implemented and covered by taba's tests with synthetic fixtures. **Partial** names the gap. Nothing here was accepted against a live account unless the row says so.

### Discovery, PR state and checks

| Operation | GitHub | Bitbucket Cloud | Status |
| --- | --- | --- | --- |
| Repository visibility (review audience) | `gh repo view --json visibility` | `twg … repo get` | Supported; any error reads as unknown and selects public review mode |
| Open PRs for status | `gh pr list --state open --json …`, one call | REST `pullrequests`, paginated, at most 10 pages | Supported; a truncated list is marked |
| PR for a branch | `gh pr list --head <branch>` | REST, one page; `twg … pull-requests query` for `taba open --add review` | Supported |
| PR detail and enlisted PR state | `gh pr view --json …` | `twg … pull-requests get --strict` | Supported; TWG answers are pinned to the requested PR and repository |
| Batched PR facts (`TABA_STATUS_FORGE_STRATEGY=batch`) | one `gh api graphql` query for up to 40 PRs | one REST query for up to 40 PRs | *main*; failures fall back to the shared path |
| PR checks | `statusCheckRollup` from `gh` | REST commit statuses and pipelines for the head, paginated | Supported; incomplete evidence never passes |
| Branch builds | `gh api graphql` on the branch tip | REST pipelines, one page | Supported |
| Merge and decline time | `mergedAt`/`closedAt` from `gh` | `twg … pull-requests activity` (200 entries) | Partial on Bitbucket: at v0.2.11 a decline is dated only with `TWG_BBC_TOKEN` or a host read credential, and stays undated under a TWG profile login or `bb`; *0.2.12-rc* also dates it under a TWG profile taba can identify |
| Catch-up landing check | `gh pr view`, `gh pr list --head --state all` | `twg … pull-requests get` (default) or `bb pr view` | Supported |
| Repository rename identity | `gh api graphql` repository ID | none | GitHub only |
| TWG profile identity for shared status caches | n/a | `twg auth profile list` | *0.2.12-rc*; before it, TWG profile reads were not shared across panes |

### Review reads and writes

| Operation | GitHub | Bitbucket Cloud | Status |
| --- | --- | --- | --- |
| Prior review comments | `gh pr view --json comments`, `gh api …/pulls/<n>/comments` paginated | `twg … comment query`, capped at 1000 | Partial on Bitbucket: reaching the cap makes completeness unknown |
| Review status gate | `gh pr view --json headRefOid,comments` | `twg … get` and comment query | Supported; trusts only exact comment ids |
| Hosted review activity (`taba review activity`) | `gh pr view`, check runs, reviews, review threads | none | GitHub only |
| Summary comment create and update | `gh api` POST/PATCH on issue comments | REST with explicit credentials, else `twg … comment create/update`, else `bb` if selected | Supported, guarded; an unknown created id stays pending, never recovered automatically |
| Inline comment create | `gh api` POST `pulls/<n>/comments` | REST, else `twg … comment create --path --line`, else `bb` | Supported; de-duplicated by marker, fails closed when prior comments cannot be read |
| Inline reply | `gh api` POST with `in_reply_to` | REST, else `twg … comment create --reply-to`, else `bb` | Supported, no automatic retry |
| Thread resolution | GraphQL `resolveReviewThread` | `twg … comment resolve`, else `bb`; REST credentials are not used | Partial on Bitbucket: not accepted against a live provider |
| Mark ready | `gh pr ready` | `twg … update --ready`, else `bb pr ready` | Partial on Bitbucket: not accepted against a live provider |

With `bb` selected, a summary, inline comment or reply whose body is over 8192 characters or starts with `-` needs explicit REST credentials.

### Push, PR creation and publication

| Operation | GitHub | Bitbucket Cloud | Status |
| --- | --- | --- | --- |
| Push and open a PR, local terminal | not a taba command; the shipped `taba-pr` and `taba-draft-pr` skills run `git push` and `gh pr create` | not a taba command; the shipped skills have no Bitbucket PR-create step | Unsupported in the CLI; a harness supplies its own step for Bitbucket |
| Edit PR title or body, local terminal | not a taba command | not a taba command | Unsupported |
| Publish under OpenClaw | the person's native GitHub connection, confirmed on the card | the Bitbucket plugin, confirmed on the card | Supported; taba records the returned PR URL |
| Review writes under OpenClaw (`BITBUCKET_PUBLISH=gateway`) | n/a | `review post`, `resolve` and `ready` queue a write request; the plugin writes after the person confirms | Supported with plugin v0.3.7; plugin un-draft and resolve not accepted against a live provider |

## Read fallback and write retry

A **read** uses exactly one selected client. A failure, an authentication denial, an incomplete answer or a timeout is reported as unavailable, never retried through another client. A read may only fall back where both clients are proven to act as the same account with the same permissions; no such fallback exists today. On GitHub, the batch strategy's fallback to the shared path uses the same `gh` login. On Bitbucket, the batch query uses REST credentials, while the shared path it falls back to, and merge or decline dating, read PR detail and activity through the selected client (TWG by default), which may be another account.

A **write** takes one route, chosen before anything is sent, and is never retried, through the same route or another. The review write rows list routes in the order taba *chooses* between them from configuration (gateway, then explicit REST credentials, then the selected CLI), not an order of attempts. A create whose outcome is unknown stays pending until someone checks the forge. The review summary uses three guards on every route: a create-intent file written before the request, the saved comment id, and a receipt. Before you remove a pending marker, confirm on the forge that no comment was created. See [progress-post recovery](../commands/#progress-post-recovery-in-v0162).

## Tradeoffs between transports

- **High-level CLI commands** (`gh pr view`, `twg … get`, `bb pr view`) handle authentication, pagination and common errors. In exchange the caller depends on the executable being installed and on its output contract: field names, envelope shape and exit codes can change between versions. taba pins the TWG version and decodes TWG's completeness fields strictly; it does not pin `gh` or `bb`.
- **`gh api`** keeps the `gh` login and its credential store, and exposes any REST or GraphQL endpoint. The caller owns the request body, pagination (`--paginate --slurp`, GraphQL cursors) and error handling. It is still an authenticated API call through a CLI, not an HTTP client taba manages.
- **TWG** offers scoped Bitbucket operations with agent-facing output (`--output json`, `--strict`, failure envelopes). Installing it does not migrate a harness: its command syntax and Bitbucket login are separate from `bb`, and some fields taba needs are not advertised in TWG's presets, so taba treats them as optional (see [TWG contract gaps](https://github.com/lcorneliussen/taba/blob/v0.2.11/docs/forges.md#twg-contract-evidence-and-gaps)).
- **Direct HTTP** removes an external CLI for that operation. The adapter then owns credentials, scopes, pagination, errors, rate limits and recovery of a mutation whose outcome is unknown. taba uses it for high-volume status reads, where it shares a per-forge request budget across panes, and for comment writes only when you set explicit REST credentials.

## Migration status

Bitbucket is moving from `bb` to TWG one operation at a time under [taba#127](https://github.com/lcorneliussen/taba/issues/127). The shipped milestones:

| Release | Change |
| --- | --- |
| [v0.2.8](https://github.com/lcorneliussen/taba/blob/v0.2.11/internal/wtc/release-notes/0.2.8.md) | Catch-up can read enlisted PR state through TWG with `TABA_BITBUCKET_TRANSPORT=twg`; default stays `bb` |
| [v0.2.9](https://github.com/lcorneliussen/taba/blob/v0.2.11/internal/wtc/release-notes/0.2.9.md) | TWG becomes the default for Bitbucket reads and your own review writes; `bb` is deprecated and kept behind `TABA_BITBUCKET_TRANSPORT=bb`; host read credential and gateway writes added |
| [v0.2.10](https://github.com/lcorneliussen/taba/blob/v0.2.11/internal/wtc/release-notes/0.2.10.md) | Documentation matches the write routes and build credentials; decline dating with a known TWG credential |
| [v0.2.12-rc.3](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.5/internal/taba/release-notes/0.2.12-rc.3.md) | Status keys TWG profile reads by the identity TWG reports ([taba#610](https://github.com/lcorneliussen/taba/issues/610)) |

Still open: removal of `bb` and of the `bb` config-file credential fallback, live provider acceptance of TWG write and list shapes, and full Bitbucket review-write parity ([taba#60](https://github.com/lcorneliussen/taba/issues/60); [taba#409](https://github.com/lcorneliussen/taba/pull/409) fixed bounded comment reads only). There is no `twg → REST → bb` selector and no automatic fallback between clients; treat any such precedence as a proposal until a release note says otherwise.

## Audit a harness

A harness often carries its own forge calls in skills, hooks and scripts. Work through this list before you change transports or upgrade taba.

1. **Inventory the calls.** Search skills, hooks and scripts for `gh `, `gh api`, `bb `, `twg `, `curl` and `api.bitbucket.org`. For each, write down the operation, the client and whose login it uses.
2. **Replace what taba already does.** Status, catch-up, review posting, thread resolution and `review ready` are taba commands on both forges; prefer them to wrappers. Push and PR creation, PR text edits and GitHub-only review activity are what a harness still needs its own step for.
3. **Pin and check versions.** Record the `gh`, `twg` and `bb` versions the harness was written against. Run `taba --version`, `twg --version` and `taba doctor`; the `bitbucket-client` row reports the TWG version taba accepts.
4. **Check output parsing.** Use `--json` or `--output json`, parse fields by name, and treat a missing field, a partial batch or an unknown envelope as unavailable, not as empty.
5. **Check pagination.** A list that stops at a page limit or a cap is incomplete. Say so instead of acting on it.
6. **Keep create-response ids.** Save the id a create returns before anything else. A create without a known id must stay pending; do not post it again.
7. **Make writes idempotent.** Mark generated comments so a rerun updates instead of duplicating, and never retry a write that may have succeeded, through any client.
8. **Keep one identity per operation.** A transport change must keep the same account and permissions. Do not fall back to another login, a shared token or another client when one is refused.
9. **Keep publication checks.** A direct call that posts must still apply the harness's authorization and audience checks, such as public versus private review mode.
10. **Test with reads and fixtures first.** Validate a new client's contract with read-only calls and synthetic fixtures before you move any write.

### Credential stores

When the control root has a `gh/` directory, `.env.collection` points `GH_CONFIG_DIR` at it, and `TABA_TWG_SITE` in `taba.env` puts `TWG_SITE` into `.env.collection`. These choose which store a tool reads; they do not lock the global stores, and a process running as the same user can still reach them. Locking the global stores is planned in [taba#382](https://github.com/lcorneliussen/taba/issues/382), and guided onboarding with an enforced isolation policy in [taba#440](https://github.com/lcorneliussen/taba/issues/440). Log in through each tool's own command, such as `gh auth login` with `GH_CONFIG_DIR` set. Do not copy or export tokens out of a tool's store into files or the environment. See [Configuration and secrets](../configuration/).

### After an upgrade

Upgrading the taba binary does not rewrite harness customizations or a running gateway.

- Run `taba skills render` in each collection to refresh the generated skills, and re-check any harness overrides in `harness/skills/` against the new defaults.
- Under OpenClaw, update the taba CLI on the gateway host, run `taba openclaw install` to install the plugin that matches it, then reload open Control UI tabs; a loaded tab keeps its old code. The Bitbucket plugin is installed separately: check its installed version in OpenClaw before relying on confirmed writes.
- Confirm the effective versions with `taba --version` and `taba doctor` (and `taba doctor --openclaw` on a gateway). See [Upgrades](../upgrades/) and [Under OpenClaw](../openclaw/).
