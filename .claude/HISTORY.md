# The MCP server: the log

> **The archive, from 2026-12-22.** The entries below, through 2026-12-17, stay here, and every citation of "HISTORY.md, <date>" still finds its entry. Each later session's entry is a file of its own in `.claude/history/` (its `README.md` says how they are named and read), so that sessions running in parallel, each in its own Orca worktree, never close into the same lines of one file (armature-practice's `update-session.md`, step 3). Nothing is added below this banner.

One entry per session, newest first, never trimmed (`practice.md` § Sessions). Read only when `SESSION.md` points here, or when no decision record or document says why something is as it is.

## 2026-12-17 (status kept here, not in Armature; ESLint in check; PRs #11 and #13)

**Where things stood at the close.** **After M4, 2026-12-17; `main` at `a3ff348`.** M0, M1 and M4 are built (2026-11-21, PRs #1 and #2; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses. `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. The server's status and remaining work are kept here, in the README's status line, this file and the repo's GitHub issues; Armature keeps none (PR #11). `check` runs ESLint first (PR #13; `docs/plan.md` §13, question 18).

### Done

- **GitHub issue #9, PR #11: this server's status and work live here, not in Armature.** `CLAUDE.md`'s Documents that follow a change keeps only Armature's `docs/icicle-demo-script.md` and says where the status lives; the README's status line links M2 and M3 to GitHub issues #5 and #4 and to the issue list; the plan's status line points to this repo's issues. In `SESSION.md`, the stale note on Armature's item 13 (now a pointer here) was replaced, the pin's rule moved to Notes, and GitHub issue #10 added.
- **GitHub issue #12 filed** (`enhancement`, `waiting`): the `armature://` links, replacing What's Next item 5's prose; trigger, Armature's GitHub issue #176 losing `waiting`.
- **GitHub issue #8, PR #13: ESLint in `check`.** ESLint 10.17.0 with typescript-eslint 8.72.1, `recommended` and four type-aware rules (`eslint.config.mjs`); `pnpm run lint` first in `check`; `docs/plan.md` §13 question 18; `CLAUDE.md`, the README's Development and `ci.yml`'s header updated. CI passed on the PR.

### Session notes

- The start found GitHub issues #9 and #10, filed from Armature after the last close. ADR-0093 still reads Proposed on Armature's `main`, so #10 stays `waiting`.
- Amos asked that this repo manage its own development through its GitHub issues: What's Next now holds only issue pointers and done items, and the one item without an issue (the `armature://` links) became GitHub issue #12.
- A survey of workflow issues, as opposed to features or bugs: here #8 and #6; in `armature-practice`, #22, #24, #20, #15 and #5 (GitHub issue #24 may already be done in `hub-client.md`, not checked).
- The linter followed armature-lint's GitHub issue #9 (its decision 20). Tried over `src/` and `test/`: the chosen set and `recommended` alone flagged nothing; the whole type-checked set flagged 44, none a defect; a probe with an un-awaited `client.documents.get(...)` in a handler failed with `no-floating-promises`.

### Facts from 2026-12-17 worth keeping

- Pull requests and issues share one number sequence: PR #11 took the number expected for the new issue, which became #12.
- A README does not link a bare "#n"; issue references there are written as full links (`README.md`, status line).
- `check` went from about 10 s to 21 s with the lint step, mostly typescript-eslint's `projectService` building the program.
- `gh` prints a preview hint ("gh event listen …") after pull request commands; it is noise, not an error.

### Decisions taken

- **The linter:** ESLint with typescript-eslint's `recommended` and four type-aware rules, taken by Claude following armature-lint; `docs/plan.md` §13, question 18, open to overrule (`SESSION.md`, Active Decisions).
- **What's Next holds only issue pointers and done items;** a standing rule goes to Notes with its home (`SESSION.md`; PR #11).

### Moved from SESSION.md

- The note that Armature's `SESSION.md` item 13 held this repo's state: it is a pointer here now (Armature's `SESSION.md`, checked 2026-12-17).
- What's Next item 6, GitHub issue #8: done (PR #13).

## 2026-12-16, evening (the migration's in-use check; `armature-practice` PR #8)

**Where things stood at the close.** **After M4, 2026-12-16; `main` at `ae7d4b3`.** M0, M1 and M4 are built (2026-11-21, PRs #1 and #2; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses. Amos's take of the demonstration with Claude Desktop went well (done 2026-11-25; Armature's `HISTORY.md`, that entry). `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. This repo is on the shared practice since PR #3, and `check-sync.sh armature-mcp` reports `ok`; a new session passed the migration's in-use check on 2026-12-16, recorded on `armature-practice` GitHub issue #2 and in its PR #8.

### Done

- **The migration's in-use check passed:** this new session showed `practice.md` and `modules/hub-client.md` loaded and answered this repo's rules from them; `check-sync.sh armature-mcp` reports `ok`.
- **The dated comment on `armature-practice` GitHub issue #2,** naming PR #3 here and `armature-practice` PRs #7 and #8, with what is out of date in Armature for Armature's step: the pointer `docs/mcp-server-plan.md`, `README.md`:62, and its `SESSION.md` item 13.
- **`armature-practice` PR #8** (rebase, `45fac50`): row G18 of `migration/armature-mcp.md` marked checked, after confirming both flags in `~/.claude.json` are `true` for this checkout.
- CI on `main` passed for the previous close commit, `ae7d4b3`.

### Session notes

- A clean start: `.planning/` empty, CI green, no `waiting` issues.
- G18's Checked cell now reads `yes`, as Lint's G13 does.
- Issue #2's first box covers Ledger, Lint, MCP and A4L, so it stays open for A4L; the comment says so, as Lint's did.
- PR #8's one commit was made on Amos's "do steps 1-3" without being shown for approval first; flagged to him, with no answer, so nothing is recorded as a rule.

### Decisions taken

- The first box of `armature-practice` GitHub issue #2 left unticked until A4L's step (that issue's comment of this date).

### Moved from SESSION.md

- What's Next 1, the in-use check: done; the rest renumbered, since nothing cites them and all but two point to issues.

## 2026-12-16 (this repo moved onto the shared practice; PR #3, `armature-practice` PR #7)

**Where things stood at the close.** **After M4, 2026-12-16; `main` at `6534f28`.** M0, M1 and M4 are built (2026-11-21, PRs #1 and #2; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses. Amos's take of the demonstration with Claude Desktop went well (done 2026-11-25; Armature's `HISTORY.md`, that entry). `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. This repo is on the shared practice since PR #3, and `check-sync.sh armature-mcp` reports `ok`; the migration's in-use check is left (What's Next 1).

### Done

- **This repo's step of the migration** (GitHub issue #2 in `armature-practice`, `claude/migration.md` §6 included). PR #3 (rebase, `3dc5262` to `6534f28`): `CLAUDE.md` in the shape of `templates/CLAUDE.md`, importing `practice.md` and `hub-client.md`; `.claude/SESSION.md` and this file; `docs/plan.md`'s status line now says what the file holds and points to `SESSION.md`; `README.md`'s contract hub on `HOST=127.0.0.1`, and Claude Desktop's need for Node's absolute path; the issue templates and `SECURITY.md`; `.gitignore` gains `.planning/` and `.DS_Store`. CI passed on the pull request and on `main`.
- **`armature-practice` PR #7** (`3d1ba46`): the statement table, `migration/armature-mcp.md`, 68 rows, each checked forward (G18 after the in-use check), with the backward check's findings and the eleven decisions.
- **On GitHub:** the label `waiting` created; private vulnerability reporting turned on; GitHub issues #4 to #8 filed (M3, M2, the workspace-hub contract test, the M5 question, a linter).
- **The import flags** for this checkout set `true` in `~/.claude.json` (D8), a backup in the session's scratchpad.

### Session notes

- The session started from the practice's start steps, since this repo had no state files: no `.planning/`, `main` clean at `954356c`, CI green, no issues. Amos then gave the migration's brief.
- The table was built and shown before any other file was written; Amos accepted all eleven recommendations. No conflict with the shared rules: `HUB_REVISION` already fits `hub-client.md` as amended at Lint's step, and Lint's open question (dated notes on Armature's design documents) needs no change, since this server's design lives here.
- A reader that had not seen the table found nothing important lost and eight findings, each spot-checked true and fixed (the table's "The backward check"). The weightiest: Claude Desktop on this Mac runs this checkout's build, which no file said.
- D10 (delete `m1/…` and `m4/…` on GitHub) was moot: GitHub had already deleted them; the checkout's tracking refs were stale. A `.planning/` log was kept this time, which Lint's session had missed.

### Facts from 2026-12-16 worth keeping

- Claude Desktop's `armature` server runs `dist/armature-mcp.mjs` in this checkout, writes on: a build on a branch is what the next take runs (`CLAUDE.md`, Build and test).
- `check-sync.sh` reads the default branch on GitHub, so a step's files show as missing until its pull request merges (the table, G18's note).
- The repository was created 2026-11-21 local time; GitHub's `createdAt` is 2026-11-22T00:35Z (`CLAUDE.md`, The repo).

### Decisions taken

- D1 to D11 of the table, as recommended (Amos, 2026-12-16): `armature-practice`'s `migration/armature-mcp.md`, "For Amos: decided 2026-12-16".
- The open work filed as GitHub issues #4 to #8, as D3 proposed.

## Before this file

Every session on this server until 2026-12-16 ran from Armature, and its log is Armature's `.claude/HISTORY.md`:

- **2026-11-21:** the plan's questions 14 to 17 decided, the plan moved here, and M0, M1 and M4 built (PRs #1 and #2 here; Armature's PRs #196 to #198).
- **2026-11-22:** the ICICLE demonstration set up on Amos's Mac and walked dry through the built server; the pinned-commit instruction left as it is.
- **2026-11-25:** Amos's take of the demonstration with Claude Desktop, which went well.
- **2026-12-01, evening:** Armature's `docs/demo-coverage.md` counts the server as built (Armature's PR #214).
