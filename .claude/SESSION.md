# The MCP server: where the work stands

The state file (`practice.md` § Sessions): what a session needs today. The log is `HISTORY.md`.

## Current Phase

**After M4, 2026-12-16; `main` at `954356c`.** M0, M1 and M4 are built (2026-11-21, PRs #1 and #2; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses. Amos's take of the demonstration with Claude Desktop went well (done 2026-11-25; Armature's `HISTORY.md`, that entry). `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. This repo moves onto the shared practice with this step's pull request (`armature-practice` GitHub issue #2).

## What's Next

1. **The migration's in-use check,** a new session here after this step's pull request merges, then the dated comment and box on `armature-practice` GitHub issue #2, naming what in Armature is out of date for Armature's step to fix: the pointer `docs/mcp-server-plan.md` ("private for now", "M1 and M4 come before the recording") and its `README.md`:62 (an MCP server "planned"). Expires when the box is ticked.
2. **M3, the evaluation** (`docs/plan.md` §12, §9): twelve questions drawn from the ICICLE script and what takes find (Armature's `SESSION.md` item 49), a runner, the descriptions revised until eleven of twelve pass on two runs. It also settles §5's deferred `outputSchema`. What the dry walk found is its starting material (Armature's `HISTORY.md`, 2026-11-21 and 2026-11-22, Facts worth keeping and Session notes): the trace carries a note's label, not its rationale, so beat 2 needs `get_record` too; `find_records` over the eight items is about 22 KB, a trace about 8 KB; attestations name the person by id; `branch` and `ref` together are refused with `ambiguous_ref`.
3. **M2, export, resources and prompts** (§4.4, §6).
4. **A contract test against a real workspace hub:** that path is tested against a fake hub only (§12, M4's note).
5. **M5, remote and read-only** (§12): its trigger, the hub's `oidc` resolver, has been met since 2026-11-05 (§11); not scheduled, so it waits for Amos's word.
6. **The `armature://workspace/…` links,** the second client of Armature's GitHub issue #176, when wanted.
7. **Moving the pin,** when a tool needs a newer route: read Armature's `docs/client-changes.md` since revision 2026-11-21 (the pin's), and move `HUB_REVISION` only if a tool cannot run without the new route (`CLAUDE.md`, Build and test).

## Active Decisions

None.

## Blockers

None.

## Notes for Next Session

**First:** the in-use check (What's Next 1).

- The pinned-commit instruction (pass the first answer's commit to every follow-up) stays as it is until a take shows a read pinned to `main` hiding a branch's change, as beat 3 could (Armature's `HISTORY.md`, 2026-11-22, Decisions taken). Nothing from the take of 2026-11-25 was brought back for the evaluation set; M3's evaluation is where to test it.
- Armature's `SESSION.md` item 13 still holds this repo's state; it becomes a pointer to this file at Armature's step of the migration.
