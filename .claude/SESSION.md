# The MCP server: where the work stands

The state file (`practice.md` § Sessions): what a session needs today. The log is `.claude/history/`, one file per session; `HISTORY.md` is the archive of the entries before 2026-12-22.

## Current Phase

**0.3.0 released, 2026-12-28; `main` at `c05b482`.** Armature MCP 0.3.0, the server's first release, is published (GitHub issue #14; PRs #30 and #32 to #35): seventeen read tools and three proposal tools (M0, M1, M3 and M4; `docs/plan.md` §12), as a Claude Desktop bundle and a file on each GitHub release, which `release.yml` drafts from a version tag and a person publishes (§13, question 29). It works with Armature 0.3.0 or later, before 0.4.0, and Armature Desktop the same (`WORKS_WITH`, `src/compatibility.ts`); `describe_hub`, a version refusal and the start line say which side to update. `@armatureproject/client` and `@armatureproject/types` are pinned at Armature `97ed1a5`, v0.3.1 with its packages' new scope (PR #37, GitHub issue #36; client revision 2026-12-23), and this package is `@armatureproject/mcp`; `HUB_REVISION` stays `2026-11-20`. No tool lists or reads the classes about people, but `get_record` opens one `User` (§13, question 30). Every answer and refusal carries the server's summary as `serverSummary` in its structured content, which Claude Code and Claude Desktop both show the model (§5). The server's status and remaining work are kept here, in the README's status line, this file and the repo's GitHub issues; Armature keeps none (PR #11). The next release is GitHub issue #15 (`mcp 0.4.0`, in Now, blocked by Armature's GitHub issue #361), then #16 (`mcp 0.5.0`). A new Orca worktree is installed and built by its setup (`orca.yaml`, `scripts/worktree-setup.sh`), and every session starts with a check of what it would lack (`scripts/session-preflight.sh`, run from `.claude/settings.json`; PR #26). `check` runs both scripts' self-tests, ESLint and the bundle's manifest's validation.

## What's Next

1. *Done 2026-12-23 (PR #28): M3, the evaluation set (GitHub issue #4).*
2. → GitHub issue #5 (`mcp 0.5.0`): M2, export, resources and prompts.
3. → GitHub issue #6 (`mcp 0.4.0`): a contract test against a real workspace hub.
4. → GitHub issue #7 (`mcp 0.5.0`), a question (Active Decisions): whether M5 is scheduled.
5. → GitHub issue #12 (`mcp 0.4.0`): the `armature://` links, the second client of Armature's GitHub issue #176.
6. *Done 2026-12-17 (PR #13): ESLint in `check`.*
7. → GitHub issue #10 (`mcp 0.5.0`), waiting: `propose_decision`, once Armature's ADR-0093 is accepted.
8. → The releases. *0.3.0 done 2026-12-28 (PRs #30, #32 to #35; GitHub issue #14).* Next GitHub issue #15 (`mcp 0.4.0`, in Now, blocked by Armature's GitHub issue #361), its work GitHub issues #21 to #25, #6 and #12; then #16 (`mcp 0.5.0`).
9. *Done 2026-12-28 (PR #34): Claude Desktop shows the model the structured content (GitHub issue #29).*
10. *Done 2027-01-01 (PR #37): the packages' new scope, `@armatureproject` (GitHub issue #36).*

## Active Decisions

- → GitHub issue #7: whether M5, the remote read-only server, is scheduled; its trigger has passed, and it now sits in `mcp 0.5.0`.
- **The pinned-commit instruction** (pass the first answer's commit to every follow-up) stays until a read pinned to `main` is shown hiding a branch's change, as beat 3 could (Armature's `HISTORY.md`, 2026-11-22, Decisions taken; open to overrule). The evaluation tests it: across nine runs, beat 3's second turn always read `demo-change` (`docs/plan.md` §12, M3's *Built* note).
- **The release's defaults,** taken by Claude and open to overrule (`docs/plan.md` §13, question 29's *Built* note): the bundle is unsigned until an unsigned one is seen to cost a person something; it is offered for macOS and Windows only; `release.yml` runs no contract tests, which `ci.yml` ran on the commit on `main`.
- **Question 18, the linter** (`docs/plan.md` §13): taken by Claude following armature-lint, open to overrule; Amos to accept it as decided or weigh the options.

## Blockers

None.

## Notes for Next Session

**First:** Amos's choice in `mcp 0.4.0` (GitHub issue #15, blocked by Armature 0.4.0): read its sub-issues for what can start before Armature 0.4.0 ships. The primary checkout `~/Dev/armature-mcp` is at `31d397a`, behind `main`: pull it at its next session's start. Claude Desktop runs the rehearsal's bundle, without PR #35's change, until Amos installs `armature-mcp-0.3.0.mcpb` from the release. The README's status line still reads "M4 and M3's evaluation (2026-12-23)": it names the 0.3.0 release on a `docs/` branch. Armature's demo script follows in its GitHub issue #378.

- **The work to do is this repo's GitHub issues,** grouped by release milestone; What's Next points to them by number. Armature keeps no status for this server (its PR #312; its `SESSION.md` item 13 is a pointer here).
- **Moving the pin,** when a tool needs a newer route: read Armature's `docs/client-changes.md` above its toolkit notice of 2026-12-31, which the pin is past (revision 2026-12-23; the next entry, 2027-01-01's `users.correct`, asks nothing of this server), and move `HUB_REVISION` only if a tool cannot run without the new route (`CLAUDE.md`, Build and test; `hub-client.md`, The pin).
- **The evaluation has not run since 2026-12-23:** `describe_hub`, `find_records` and `get_record` changed their descriptions since (PRs #32 and #35), none to pass the set, so no run is owed (`docs/plan.md` §9, the note of 2026-12-23). Amos's `claude` sign-in expired on 2026-12-26: `claude setup-token`, or signing in again, before the next `pnpm run eval`. Home: `eval/run.ts`'s header once a run needs it; expires two sessions from 2026-12-28.
- **Docker's Armature 0.3.0 hub holds port 3100 on this Mac** (`docker-hub-1`, the `hub` profile of Armature's `docker/`, database `armature`, up since 2026-12-26): the demonstration runs as `DEMO_HUB_PORT=3110 DEMO_VIEWER_PORT=3001 npm run demo:start`, `demo:change` with `DEMO_HUB_URL=http://localhost:3110`, and the bundle's hub setting `http://localhost:3110`. Expires when that container stops, or two sessions from 2026-12-28.
