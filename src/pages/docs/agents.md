---
layout: ../../layouts/Docs.astro
title: Working with agents
description: Give an agent the repositories and project context for a task without changing how your projects build.
source: https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/internal/taba/defaults/instructions/skills.md
---

## Agent skills

Recurring collection actions ship as `taba-*` skills: `/taba-start`, `/taba-status`, `/taba-open`, `/taba-catch-up`, `/taba-pr` and others. `taba skills render` links them into the collection root's `.claude/skills` and `.agents/skills`, which Claude Code, Codex and Cursor read, and installs the collection's `AGENTS.md` entry point. `taba new`, `taba add-repo` and catch-up render them too.

Old `wtc-*` names remain as short shims pointing to the `taba-*` skills during 0.2.x. A harness override under an old name still wins: rename its folder and `name:` together when migrating. Section patches and base digests move with the override; review reported base drift before accepting. See [published conventions](https://github.com/lcorneliussen/taba/blob/v0.2.12-rc.7/docs/conventions.md) for migration order.

## Start at the collection

Open your agent or editor in the collection folder, not an unrelated checkout. That puts the task's repositories in one workspace, and it is where the rendered skills are found: Claude Code started inside a sibling worktree does not see them.

taba supplies standard collection guidance. A project-owned harness adds repository registration, policy, configuration, and hooks. Application repositories keep their normal development commands.

## Orient before editing

Run `taba status` to confirm the active collection and worktrees. `/taba-start` orients the agent: it reads the collection's `SCOPE.md` (an older collection may still have `WTC-SCOPE.md`), consumes a fresh collection's `HANDOFF.md`, and checks the working branch.

Ask the agent to identify affected repositories and work in their collection worktrees. Add another repository if the task grows.

Example prompt:

> Work on the sign-in error in this collection. Check the API response and frontend handling, make the change in both repositories if needed, and run their relevant checks.

## Keep the project in charge

Use normal build and test commands. taba organizes the workspace; your project owns its framework, tests, and merge decisions.

Agents are optional; an editor and terminal work too. `taba open` provides a herdr workspace with **agent** and **status** panes; `taba open --add browse` (or `shell`) adds a tool pane on demand. Set `TABA_MULTIPLEXER=rex` to open collections in Rex instead.

## Agents under OpenClaw

In OpenClaw's managed workflow, one conversation can drive several repositories while hidden owner sessions hold the worktrees. Worktree creation and publication follow taba-generated tool plans.

Read [Under OpenClaw](../openclaw/) before creating or publishing worktrees on a gateway.
