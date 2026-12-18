# The MCP server: where the work stands

The state file (`practice.md` § Sessions): what a session needs today. The log is `HISTORY.md`.

## Current Phase

**After M4, 2026-12-17; `main` at `a3ff348`.** M0, M1 and M4 are built (2026-11-21, PRs #1 and #2; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses. `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. The server's status and remaining work are kept here, in the README's status line, this file and the repo's GitHub issues; Armature keeps none (PR #11). `check` runs ESLint first (PR #13; `docs/plan.md` §13, question 18).

## What's Next

1. → GitHub issue #4: M3, the evaluation set.
2. → GitHub issue #5: M2, export, resources and prompts.
3. → GitHub issue #6: a contract test against a real workspace hub.
4. → GitHub issue #7, a question (Active Decisions): whether M5 is scheduled.
5. → GitHub issue #12, waiting: the `armature://` links, the second client of Armature's GitHub issue #176, when wanted.
6. *Done 2026-12-17 (PR #13): ESLint in `check`.*
7. → GitHub issue #10, waiting: `propose_decision`, once Armature's ADR-0093 is accepted (Proposed on 2026-12-17).

## Active Decisions

- → GitHub issue #7: whether M5, the remote read-only server, is scheduled; its trigger has passed.
- **The pinned-commit instruction** (pass the first answer's commit to every follow-up) stays until a read pinned to `main` is shown hiding a branch's change, as beat 3 could (Armature's `HISTORY.md`, 2026-11-22, Decisions taken; open to overrule). GitHub issue #4 tests it.
- **Question 18, the linter** (`docs/plan.md` §13): taken by Claude following armature-lint, open to overrule; Amos to accept it as decided or weigh the options.
- **The `ci/` branch prefix:** used for PR #13, not in `CLAUDE.md`'s Branches and commits; add it, or keep to `m<n>/` and `docs/`.

## Blockers

None.

## Notes for Next Session

**First:** check CI on `main` at `a3ff348` (GitHub issue #8's done-when: `check` with ESLint passing on `main`). Then Amos's choice among GitHub issues #4 to #7, and the two Active Decisions added 2026-12-17.

- **The work to do is this repo's GitHub issues;** What's Next points to them by number. Armature keeps no status for this server (its PR #312; its `SESSION.md` item 13 is a pointer here).
- **Moving the pin,** when a tool needs a newer route: read Armature's `docs/client-changes.md` since revision 2026-11-21 (the pin's), and move `HUB_REVISION` only if a tool cannot run without the new route (`CLAUDE.md`, Build and test; `hub-client.md`, The pin).
