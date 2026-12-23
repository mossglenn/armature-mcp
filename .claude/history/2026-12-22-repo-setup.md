## 2026-12-22 (Orca worktree setup and the start check; PR #26, armature-practice PR #50)

**Where things stood at the close.** **After M4, 2026-12-22; `main` at `90564f9`.** M0, M1 and M4 are built (2026-11-21, PRs #1 and #2; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses. `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. The server's status and remaining work are kept here, in the README's status line, this file and the repo's GitHub issues; Armature keeps none (PR #11). The work is grouped by release: GitHub issues #14 (`mcp 0.3.0`, blocked by Armature's GitHub issue #360), #15 (`mcp 0.4.0`) and #16 (`mcp 0.5.0`), each with its milestone. A new Orca worktree is installed and built by its setup (`orca.yaml`, `scripts/worktree-setup.sh`), and every session starts with a check of what it would lack (`scripts/session-preflight.sh`, run from `.claude/settings.json`; PR #26). `check` runs both scripts' self-tests and ESLint (PR #13; `docs/plan.md` §13, question 18).

### Done

- **PR #26: this repo's Orca worktree setup** (armature-practice GitHub issue #31). `orca.yaml` from the template: setup, `wait-for-setup`, the `issueCommand`, one agent tab; no `.worktreeinclude` and no archive script, since only `node_modules/` and `dist/` are missing from a new worktree and setup makes nothing outside it. `scripts/worktree-setup.sh` runs `pnpm install --frozen-lockfile` and `pnpm run build`, refusing the primary checkout, a subdirectory, another repository and a PATH with no `pnpm`; its `--self-test` has 11 cases. `scripts/session-preflight.sh`, cut from Armature's, reports armature-practice missing, its import unapproved, no github-issues skill, a worktree without `node_modules` or the build, and a branch not named for its work, and notes in every worktree that the contract tests' database and port are shared; 33 cases. Both self-tests in CI's `check`. `CLAUDE.md`: the skill as one personal link (two lines had the old project link), the map, a new worktree's line, the primary checkout as Claude Desktop's, the branch names.
- **Proven in a fresh workspace** from `main` after the merge (`orca worktree create … --setup inherit --agent claude`): Orca ran the committed script in a `Setup` tab (install 1 s, build 37 ms, exit 0), the agent's start check reported nothing missing, and lint, the type-check and the tests (34 passed, 23 skipped, the hub's) passed inside it; then removed with `orca worktree rm` and its branch with `git branch -d`.
- **armature-practice PR #50, merged:** `tooling.md` § Orca and `templates/orca.yaml` gain the merge-first order and three facts below. armature-mcp ticked on armature-practice GitHub issue #31.
- CI on `main` at `90564f9`, after the merge, passed (the previous hand-off's First, for `a3ff348`, had already passed).

### Session notes

- The start found GitHub issues #14 to #25 filed since the last close, grouping the work into three release milestones; What's Next now points to them.
- Amos asked why this repo lacked Armature's `.claude/` files and an `orca.yaml`. Three reasons: the skill had become one personal link on 2026-12-21, leaving an empty `.claude/skills/` in the primary checkout; `.claude/history/` was decided the same day and is adopted at a repo's first close after it, which is this one; the setup and start check were armature-practice GitHub issue #31, ticked for Armature only.
- The plan was to approve the setup from the branch and prove it before the merge. Amos found the Worktree hooks panel takes `orca.yaml` only once `main` has it, so PR #26 merged on the self-tests and a real run in this session's worktree, and the fresh workspace proved it after.
- Every refusal of the setup script was checked for its own message, not only for refusing: a refusal for a missing `grep` on the test's PATH would have passed as "no pnpm".

### Facts from 2026-12-22 worth keeping

- The panel offers "orca.yaml only" only once the primary checkout's `main` has an `orca.yaml` (`tooling.md` § Orca, PR #50).
- `orca repo show --repo id:<repoId> --json` gives the panel's stored `hookSettings`; armature-mcp's read `setupAgentStartupPolicy: start-immediately` while `orca.yaml` says `wait-for-setup`, and a two-second setup could not show which Orca followed (`tooling.md` § Orca).
- Setup's shell finds nvm's `pnpm`; setup runs in a `Setup` tab of its own (`tooling.md` § Orca).
- `orca worktree rm` leaves the branch (`branchDeleteOutcome: skipped`) (`tooling.md` § Orca).
- Orca's `branchPrefix` was still `git-username` after Amos changed the settings: the test workspace came on `mossglenn/orca-setup-check` (`SESSION.md`, Notes).
- A worktree has no entry in `~/.claude.json`; the import's approval is found through the primary checkout's, as the start check reads it.

### Decisions taken

- **Branch names follow the commit type,** `docs/`, `ci/`, `chore/`, `fix/`, `test/` or `feat/`, or `m<n>/` for a milestone (Amos, 2026-12-22; `CLAUDE.md`, Branches and commits; checked by `scripts/session-preflight.sh`). Settles the `ci/` prefix that PR #13 used.
- **One contract hub for every worktree,** not one each as Armature's setup makes: a suite run by hand a few times a month does not earn the machinery; the start check says so instead (`scripts/worktree-setup.sh`, its header).
- **The start check is a copy in each repo,** not a shared script in armature-practice, since one thing it reports is that armature-practice is missing (`scripts/session-preflight.sh`, its header).

### Moved from SESSION.md

- Active Decisions, "The `ci/` branch prefix": settled above.
- Notes, First: CI on `main` at `a3ff348` passed (2026-12-18), and GitHub issue #8 closed with PR #13.
