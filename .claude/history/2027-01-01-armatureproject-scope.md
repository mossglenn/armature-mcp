## 2027-01-01 (the packages' new scope, `@armatureproject`; PR #37)

**Where things stood at the close.** **0.3.0 released, 2026-12-28; `main` at `c05b482`.** Armature MCP 0.3.0, the server's first release, is published (GitHub issue #14; PRs #30 and #32 to #35): seventeen read tools and three proposal tools (M0, M1, M3 and M4; `docs/plan.md` §12), as a Claude Desktop bundle and a file on each GitHub release, which `release.yml` drafts from a version tag and a person publishes (§13, question 29). It works with Armature 0.3.0 or later, before 0.4.0, and Armature Desktop the same (`WORKS_WITH`, `src/compatibility.ts`); `describe_hub`, a version refusal and the start line say which side to update. `@armatureproject/client` and `@armatureproject/types` are pinned at Armature `97ed1a5`, v0.3.1 with its packages' new scope (PR #37, GitHub issue #36; client revision 2026-12-23), and this package is `@armatureproject/mcp`; `HUB_REVISION` stays `2026-11-20`. No tool lists or reads the classes about people, but `get_record` opens one `User` (§13, question 30). Every answer and refusal carries the server's summary as `serverSummary` in its structured content, which Claude Code and Claude Desktop both show the model (§5). The server's status and remaining work are kept here, in the README's status line, this file and the repo's GitHub issues; Armature keeps none (PR #11). The next release is GitHub issue #15 (`mcp 0.4.0`, in Now, blocked by Armature's GitHub issue #361), then #16 (`mcp 0.5.0`). A new Orca worktree is installed and built by its setup (`orca.yaml`, `scripts/worktree-setup.sh`), and every session starts with a check of what it would lack (`scripts/session-preflight.sh`, run from `.claude/settings.json`; PR #26). `check` runs both scripts' self-tests, ESLint and the bundle's manifest's validation.

### Done

- **PR #37 (GitHub issue #36), three commits:** the pin moved from `79fa30b` (v0.3.0) to `97ed1a5`, and the dependency keys and every import to `@armatureproject/client` and `@armatureproject/types` (`d27164d`), with CI's `contract` step, which finds Armature's commit through the client's key; this package named `@armatureproject/mcp`, with `scripts/worktree-setup.sh`'s check and self-test (`43ad700`); the README, `CLAUDE.md`'s pin line, `docs/plan.md` §1 to §8 and a dated note on §13's question 11 (`c05b482`).
- **Checks:** lint, typecheck, build, `pnpm test` (67 passed, 23 skipped for want of a hub), both scripts' `--self-test`, CI's pin step run by hand; the old name check shown to refuse the worktree and the new one to pass it; a sweep for `@armature/` and `79fa30b` with a control file it was first seen to find. `/code-review medium`, one round: no important findings. CI's `contract` job ran all 22 contract tests against Armature at `97ed1a5`; CI on `main` after the merge passed.
- **GitHub issue #36:** given `mcp 0.4.0`, placed under GitHub issue #15 as work (not a feature: a single issue), closed by hand with a comment; `check-project.py` clean.

### Session notes

- The workspace was made for GitHub issue #36 on the day it was filed; the start's report came first, then the approach, then Amos's word.
- Armature had 56 commits since the pin. Between `79fa30b` and `97ed1a5` the packages' source changed in nothing but the names, and `CLIENT_REVISION` stayed 2026-12-23. The next change to the packages, `fc92ce4` (`users.correct`, revision 2027-01-01), was left out: the server does not use it, and it would have put an API change into a rename. The server sends its own `HUB_REVISION` anyway, so the client's revision does not reach the hub.
- The `armature/…` strings in `src/tools/` are the hub's capability names, served by `GET /discover`, and were left alone; a blanket replace of `armature/` would have broken discovery.
- `package.json`'s two changes sat in one hunk, so the first commit was staged from an intermediate copy with the old name.
- PR #37's body said "Closes GitHub issue #36" without the `Closes #36` line that `issues.md` (The life of an issue, item 3) and the github-issues skill ask for, so the merge closed nothing: the skill was not loaded before the body was written. The rule already exists; nothing new is needed.

### Facts from 2027-01-01 worth keeping

- The contract tests ran against `97ed1a5` in CI only, not on this Mac.
- Docker's Armature hub (`docker-hub-1`) still held port 3100 at the close (SESSION.md's note, which this session counts as one of its two).

### Decisions taken

- **The pin is `97ed1a5`, not Armature's `main`:** the smallest move past the rename (`CLAUDE.md`, Build and test; commit `d27164d`).
- **The plan's records keep their names:** §12's *Built* note and §13's decided questions 1, 11 and 30 keep `@armature/…`; question 11 carries a dated note on the rename (`docs/plan.md` §13).

### Moved from SESSION.md

- The hand-off's line that the primary checkout `~/Dev/armature-mcp` was at `4163c6a`: it is at `31d397a` now, still behind `main`, which its next session's start pulls.
