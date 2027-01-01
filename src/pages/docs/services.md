---
layout: ../../layouts/Docs.astro
title: Services and previews
description: Run existing development commands with collection-local ports, logs, and optional tunnels.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/runtime.md
---

## Optional, not a new build system

Supervise foreground commands with the experimental **dekit** runtime (0.10.x or 0.11.x); your standalone workflow stays intact. Closing an agent or terminal does not stop the services.

For a local harness, merge into `taba.toml` (`wtc.toml` in older harnesses) without duplicate tables:

```toml
[runtime]
backend = "dekit"

[mise.tools]
"github:pvolok/dekit" = "0.11.0"
```

Run `taba env setup`, then install pinned tools with mise. Enabling the backend starts nothing by itself. Ad-hoc collections (`taba new --standalone`) put the same `[runtime]` table in `.wtc/config/wtc.toml`; under OpenClaw, follow gateway runtime setup instead of creating a local collection. Try it in a disposable collection first.

Moving the pin from dekit 0.10 to 0.11 leaves running 0.10 runners alone, and the next `taba svc up` refuses until the runner moves: run `taba svc dekit -- runner upgrade --binary <pinned dekit>` to keep tasks running, or `taba svc down` then `taba svc up`. Rename any task whose path sits under another task's (`web` beside `web/dev`) first; dekit 0.11 refuses it.

## Register a preview

From the application worktree, if the command consumes `PORT`:

```sh
taba svc add web --port-env PORT -- npm run dev
taba svc
taba svc logs web --tail 100
```

`add` registers **and starts** the service (`--no-start` registers only). The app must listen on the supplied port; for a CLI flag, expand `PORT` in a shell:

```sh
taba svc add web --port-env PORT -- sh -c 'exec npm run dev -- --port "$PORT"'
```

Keep the command in the foreground (no self-daemonization). Local definitions stay uncommitted in the collection's runtime home, `.wtc/svc/<repo>.yaml`; pass `--shared` only to write the repository's `.harness/dekit.tasks.yaml`. A repository can also declare its services in a root `dekit.yaml`, which taba reads as well; `rm` does not remove those, so edit that file in the repository.

## Discovery before first start

`taba svc`, `taba svc status` and the initial status inventory list declarations before first render or start.

Discovery reads a repository's root `dekit.yaml` with the fragments it loads, committed `.harness/dekit.tasks.yaml` and collection-local `svc/<repo>.yaml` from Git worktrees in the collection; new siblings' tasks appear beside existing runtime observations. Gateway repository links check shared files in the resolved checkout and local additions in the collection. Workspace-wide status runs the same merge when a manifest is absent or invalid or the trusted runtime binary is unavailable; trusted-binary rules and diagnostics still apply.

- **State:** Tasks outside the runtime manifest report `unconfigured` (unimported: neither failed nor running). Repository-qualified names let two repositories share a task name. Existing observations at the same path win, preserving failures, live URLs, resource states and tunnel choices.
- **Read-only:** Discovery executes no task/resource commands, hooks, shell env files or runtime planning, and never renders config, creates runtime state, links secrets, or starts, reloads or stops a runner. Recorded tasks keep runtime status and health queries; new declarations trigger no provider login query or address probe.
- **Diagnostics:** Malformed YAML, invalid task names, a task path declared in more than one file or symlinked definition files/directories inside a checkout produce an `unknown` configuration diagnostic for that repository without hiding others (missing task files are normal). Inventory does not validate runnable config: env vars, working directories, runtime options and env-derived URLs still need explicit render/start.

## Inspect, restart, stop

```sh
taba svc restart web
taba svc down web
taba svc logs web
taba svc up web
taba svc rm web
```

`taba up`, `taba down`, `taba restart` and `taba logs` are shortcuts for the same commands. `up` and `restart` wait up to 30 seconds for readiness (`--wait` changes this); a failed start prints the last lines of each failed task's log. `rm` stops a service with its tunnels and removes it from its task file while the others keep running. A changed task file applies on the next `taba svc up` without stopping the runner.

Closing the terminal or agent does **not** stop services; logs stay available after shutdown. Readiness is a startup probe, not ongoing health monitoring. Qualify ambiguous names by repository (`api/web`).

Port isolation is not data isolation: give databases and Docker Compose projects collection-specific identities. `down` keeps data; teardown and retirement can remove collection-owned resources. Export valuable data and follow the upstream resource ownership contract before using cleanup hooks.

## Named tunnels and receiving policy

Named tunnels load policy from the receiving collection's `.config/tunnels.toml` over defaults in the receiving project root's `.config/tunnels.toml` (credential-root overrides do not move these paths). Entries identify a registered repository, service and tunnel name. A collection entry replaces the whole default; `enabled = false` alone disables it, and removing it restores inheritance. Multiple names can expose one service; unmatched definitions are shown without being provisioned. Schema, provider inputs and commands live in the [canonical runtime contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/runtime.md#daily-lifecycle-and-agent-access).

`taba svc tunnel <service> --name <name> --action configure --definition <file>` and `--action disable` write this collection's override. Project defaults, which every collection of the project inherits, are written from a member collection with `taba project configure tunnel <service> <name> --definition <file>` (or `--disable`); the older `svc tunnel --project` flag still works but is deprecated. Collection UI authority never grants project writes or arbitrary definition-file selection, and snapshot-only contexts stay read-only. Provider setup guidance never installs a client, logs in or starts a tunnel. `taba doctor` checks each named tunnel locally, without provider access.

A tunnel command names the service (`widget/web`), not one of its tasks; starting a tunnel starts only the task it targets. A project default can omit the value that must differ per collection: a Tailscale Serve entry without `listener_port` uses the service's collection port, and a persistent devtunnel without `registration` gets a stable per-collection name. Explicit values win. See [tunnel project defaults](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/tunnel-project-defaults.md).

### Collection-env targets

`taba svc tunnel --name` and `start_with_service` resolve the service's local target from `x-wtc.port_env` or `x-wtc.url_env` in the collection env (like `taba svc up`), or from a literal `x-wtc.url`. A service with none of these fails with "needs an explicit local URL/port", naming the missing variable or declaration. The `x-wtc` keys keep their name; see the [runtime contract](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/runtime.md).

### Explicit inputs and exposure consent

Built-in providers require explicit scoped credential files, executables or an authorized daemon socket; they never discover logins, keychains or profiles, or fetch packages at runtime. File paths stay inside the approved receiving credential root, and a file's presence does not prove management, hosting or cleanup permission. See [Configuration and secrets](../configuration/#receiving-owned-control-roots).

- **Cloudflare:** Exact account/zone, hostname, capabilities and an absolute cloudflared executable.
- **Ngrok:** Bundled Go SDK, explicit domain and hosting capability; existing domains are borrowed unless reservation is requested.
- **Microsoft Dev Tunnel:** Shipped helper and an existing **Node22 or newer** runtime selected by absolute path (other providers, registration status and pure reads need no Node). Backends require an explicit IPv4/localhost HTTP port with no backend path.
- **Tailscale:** Explicitly authorized socket, expected node identity and listener/path. Never discovers profiles, enables Funnel, resets the daemon or widens unrelated listeners. Start and reconcile observe only that exact scope; pure status does no daemon I/O. Conditional writes keep unrelated handlers, though the configuration ETag cannot make an external profile switch atomic with the operation. A refused listener names the entry that holds it.

`--public` approves potential public exposure for the current effective definition (target, provider inputs, receiving scope, hook code, reload targets). Provider name, HTTPS or a declared protected/account policy does not prove private access. Only fresh observed tailnet evidence can establish Tailscale access; otherwise potential-public approval is required. Definition changes, including a changed derived port or registration name, require renewed approval and cleanup of retained old obligations. UI start/register approval binds to the current definition hash. Explicit inputs and minimal child environments are not an OS sandbox.

### Registration, running sessions and app configuration

For a configured named entry, lifecycle commands separate registration from an active session:

```sh
taba svc tunnel web --name preview --action register --public
taba svc tunnel web --name preview --public
taba svc tunnel web --name preview --stop
taba svc tunnel web --name preview --action unregister
taba svc tunnel web --name preview --action reconcile
```

These commands have side effects: inspect the exact definition and grant consent first. Stop records start-off for this collection while keeping stable registration; `taba svc` then shows `start-off (stopped here)` for an entry the project would start. Service down stops sessions without clearing desired selection; up and restart restore selected or `start_with_service` entries only with current approval. Registration and active URLs stay separate, and registered-but-stopped entries stay out of active host/origin publications.

Persistent modes emit registered, started, stopped and unregistered events; temporary modes emit started/stopped only. Event commands get typed JSON with identity, stable operation/event IDs, previous/current addresses and active snapshots. Consumers read `tunnel-publications/current.json` once, then both immutable host and origin files from that revision (hostnames deduplicated; origins keep scheme and port). Declared app reloads run after events and publication without restarting the tunnel. Follow the upstream contract rather than rewriting tracked app config or duplicating the event schema.

### Cleanup and uncertain state

Status and discovery read desired and recorded tunnel state only: no provider, daemon or account queries, credential reads, hooks, repair or allocation. Recorded active addresses are not ongoing readiness or access-policy checks.

- **Pending and reconcile:** `pending` and `lifecycle` retain interrupted operations. Reconcile acts on supported exact evidence and never replays unknown remote effects or arbitrary callbacks; ambiguity stays pending for manual restoration or confirmation. A tunnel whose session host is no longer running is recorded as stopped by reconcile, stop or a new start.
- **Receipts and callbacks:** Cleanup tracks exact owned resource and callback receipts (including stopped registrations) and preserves borrowed resources and unrelated listeners. Missing, expired or insufficient capabilities keep cleanup records; credential rotation cannot turn another account's 404 into proof of deletion. Failed callbacks keep the original pending event; arbitrary callbacks are not exactly once. Restore changed cleanup code before retiring and keep credentials available until obligations clear.
- **Processes and retirement:** A crashed foreground host or uncertain child identity leaves the session pending; stopping a process never proves remote-resource or callback cleanup. Process identity is checked before signalling, but numeric-PID fallback on Linux or macOS leaves a non-atomic read/signal window and cannot exclude every PID-reuse race. Retirement checks the ownership journal even without a manifest, validates cleanup before destructive legacy pre-hooks, and blocks on unknown or uncertain cleanup (no force bypass). Only verified tool-owned non-secret collection policy can be removed; sole credentials, unknown or edited files and project control data stay intact. Review the [old-client pre-hook limit](../upgrades/#moving-to-v025-receiving-roots-and-managed-tunnels) before running an older binary against managed state.

## Share deliberately

Local previews need no tunnel. To share one, configure a named tunnel with explicit inputs and consent as described above. The provider shorthand (`taba svc tunnel web tailscale`, `taba svc tunnel web --stop`) only starts or stops a tunnel task the repository already declares; it never creates one that relies on a provider login.

Public exposure (`--public`) is a separate choice. Check authentication and exposed application data before sharing; never put credentials in endpoint URLs or committed task files.

## Remembered tunnel choices

Collections remember tunnel intent per service endpoint.

- **Lifecycle:** After `taba svc tunnel` enables a tunnel, `taba svc down web` stops it without forgetting your choice. `taba svc up web` and `taba svc restart web` restore it after provider checks, including previously approved public tunnels (`restart` still needs a running runner). `taba svc tunnel web --stop` records off and keeps the tunnel off across later starts, overriding autostart defaults; even if stopping fails, off is recorded, so retry to confirm shutdown.
- **Scope and startup:** Choices apply per collection and service endpoint; unset endpoints use declaration defaults. Untargeted `up` restores tunnels for autostart or running services; untargeted `restart` leaves stopped services off. Startup stops at the first failure: inspect error and status, fix the provider or service, then retry.
- **Invalidation and status:** Changing the tunnel command, provider, destination or exposure, or removing and reusing its task path, requires a fresh choice (and `--public` if applicable). Status reports an intended-on tunnel that is not running as `tunnel missing`, or as `blocked` when it waits on a failed dependency, separate from login, reachability and exposure. JSON separates `tunnel_intent` and `lifecycle` from observed runner `state`.
