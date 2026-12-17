# The MCP server: where the work stands

The state file (`practice.md` § Sessions): what a session needs today. The log is `HISTORY.md`.

## Current Phase

**After M4, 2026-12-16; `main` at `6534f28`.** M0, M1 and M4 are built (2026-11-21, PRs #1 and #2; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses. Amos's take of the demonstration with Claude Desktop went well (done 2026-11-25; Armature's `HISTORY.md`, that entry). `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. This repo is on the shared practice since PR #3, and `check-sync.sh armature-mcp` reports `ok`; the migration's in-use check is left (What's Next 1).

## What's Next

1. **The migration's in-use check,** a new session here: the imports shown loaded, this repo's rules answered from them. Then the dated comment and box on `armature-practice` GitHub issue #2, naming PR #3 here and `armature-practice` PR #7, and what in Armature is out of date for Armature's step to fix: the pointer `docs/mcp-server-plan.md` ("private for now", "M1 and M4 come before the recording") and its `README.md`:62 (an MCP server "planned"). Then row G18 of `armature-practice`'s `migration/armature-mcp.md` marked checked, in a pull request there. Expires when the box is ticked.
2. → GitHub issue #4: M3, the evaluation set.
3. → GitHub issue #5: M2, export, resources and prompts.
4. → GitHub issue #6: a contract test against a real workspace hub.
5. → GitHub issue #7, a question (Active Decisions): whether M5 is scheduled.
6. **The `armature://workspace/…` links,** the second client of Armature's GitHub issue #176, when wanted.
7. **Moving the pin,** when a tool needs a newer route: read Armature's `docs/client-changes.md` since revision 2026-11-21 (the pin's), and move `HUB_REVISION` only if a tool cannot run without the new route (`CLAUDE.md`, Build and test).
8. → GitHub issue #8: a linter in the `check` job.

## Active Decisions

- → GitHub issue #7: whether M5, the remote read-only server, is scheduled; its trigger has passed.
- **The pinned-commit instruction** (pass the first answer's commit to every follow-up) stays until a read pinned to `main` is shown hiding a branch's change, as beat 3 could (Armature's `HISTORY.md`, 2026-11-22, Decisions taken; open to overrule). GitHub issue #4 tests it.

## Blockers

None.

## Notes for Next Session

**First:** the in-use check (What's Next 1), then the comment on `armature-practice` GitHub issue #2 and the table's row G18.

- Armature's `SESSION.md` item 13 still holds this repo's state; it becomes a pointer to this file at Armature's step of the migration.
