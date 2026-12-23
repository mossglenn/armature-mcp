# The MCP server: where the work stands

The state file (`practice.md` § Sessions): what a session needs today. The log is `.claude/history/`, one file per session; `HISTORY.md` is the archive of the entries before 2026-12-22.

## Current Phase

**After M3, 2026-12-23; `main` at `292ee1f`.** M0, M1, M3 and M4 are built (PRs #1, #2 and #28; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses, and an evaluation set of twelve questions that passes 12 of 12 on two runs in a row (`pnpm run eval`, local only, never in CI). Every answer and refusal carries the server's summary as `serverSummary` in its structured content, since Claude Code shows the model only that. `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. The server's status and remaining work are kept here, in the README's status line, this file and the repo's GitHub issues; Armature keeps none (PR #11). The work is grouped by release: GitHub issues #14 (`mcp 0.3.0`, blocked by Armature's GitHub issue #360), #15 (`mcp 0.4.0`) and #16 (`mcp 0.5.0`), each with its milestone. A new Orca worktree is installed and built by its setup (`orca.yaml`, `scripts/worktree-setup.sh`), and every session starts with a check of what it would lack (`scripts/session-preflight.sh`, run from `.claude/settings.json`; PR #26). `check` runs both scripts' self-tests and ESLint (PR #13; `docs/plan.md` §13, question 18).

## What's Next

1. *Done 2026-12-23 (PR #28): M3, the evaluation set (GitHub issue #4).*
2. → GitHub issue #5 (`mcp 0.5.0`): M2, export, resources and prompts.
3. → GitHub issue #6 (`mcp 0.3.0`): a contract test against a real workspace hub.
4. → GitHub issue #7 (`mcp 0.5.0`), a question (Active Decisions): whether M5 is scheduled.
5. → GitHub issue #12 (`mcp 0.3.0`): the `armature://` links, the second client of Armature's GitHub issue #176.
6. *Done 2026-12-17 (PR #13): ESLint in `check`.*
7. → GitHub issue #10 (`mcp 0.5.0`), waiting: `propose_decision`, once Armature's ADR-0093 is accepted.
8. → The releases, GitHub issues #14 to #16, their milestones holding the work. In 0.3.0, GitHub issues #18 (publish as a version) and #19 (say which Armature it works with) can start before Armature 0.3.0 ships; GitHub issue #20 needs that release.
9. → GitHub issue #29 (`mcp 0.3.0`): what Claude Desktop shows the model from a tool's answer.

## Active Decisions

- → GitHub issue #7: whether M5, the remote read-only server, is scheduled; its trigger has passed, and it now sits in `mcp 0.5.0`.
- **The pinned-commit instruction** (pass the first answer's commit to every follow-up) stays until a read pinned to `main` is shown hiding a branch's change, as beat 3 could (Armature's `HISTORY.md`, 2026-11-22, Decisions taken; open to overrule). The evaluation tests it: across nine runs, beat 3's second turn always read `demo-change` (`docs/plan.md` §12, M3's *Built* note).
- **Question 18, the linter** (`docs/plan.md` §13): taken by Claude following armature-lint, open to overrule; Amos to accept it as decided or weigh the options.

## Blockers

None.

## Notes for Next Session

**First:** Amos's choice among the `mcp 0.3.0` work; GitHub issues #18, #19 and #29 need nothing from Armature. Before a take, pull `main` in the primary checkout and rebuild it: Claude Desktop runs that build, which has no `serverSummary` until then (`CLAUDE.md`, Build and test). Armature's demo script follows in its GitHub issue #378.

- **The work to do is this repo's GitHub issues,** grouped by release milestone; What's Next points to them by number. Armature keeps no status for this server (its PR #312; its `SESSION.md` item 13 is a pointer here).
- **Moving the pin,** when a tool needs a newer route: read Armature's `docs/client-changes.md` since revision 2026-11-21 (the pin's), and move `HUB_REVISION` only if a tool cannot run without the new route (`CLAUDE.md`, Build and test; `hub-client.md`, The pin).
- **`pnpm run eval` runs on Amos's `claude` sign-in,** which ends by 2026-12-26; `claude setup-token` makes a token for unattended runs. Home: `eval/run.ts`'s header once a run needs it; expires 2026-12-26.
