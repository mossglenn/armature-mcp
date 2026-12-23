## 2026-12-23 (M3: the evaluation set, its runner and the descriptions it revised; PR #28)

**Where things stood at the close.** **After M3, 2026-12-23; `main` at `292ee1f`.** M0, M1, M3 and M4 are built (PRs #1, #2 and #28; `docs/plan.md` §12): seventeen read tools and three proposal tools, every tool the ICICLE demonstration uses, and an evaluation set of twelve questions that passes 12 of 12 on two runs in a row (`pnpm run eval`, local only, never in CI). Every answer and refusal carries the server's summary as `serverSummary` in its structured content, since Claude Code shows the model only that. `@armature/client` and `@armature/types` are pinned at Armature `7a8e48c`; `HUB_REVISION` is `2026-11-20`. The server's status and remaining work are kept here, in the README's status line, this file and the repo's GitHub issues; Armature keeps none (PR #11). The work is grouped by release: GitHub issues #14 (`mcp 0.3.0`, blocked by Armature's GitHub issue #360), #15 (`mcp 0.4.0`) and #16 (`mcp 0.5.0`), each with its milestone. A new Orca worktree is installed and built by its setup (`orca.yaml`, `scripts/worktree-setup.sh`), and every session starts with a check of what it would lack (`scripts/session-preflight.sh`, run from `.claude/settings.json`; PR #26). `check` runs both scripts' self-tests and ESLint (PR #13; `docs/plan.md` §13, question 18).

### Done

- **PR #28, M3 (GitHub issue #4, closed):** `eval/questions.ts` (the twelve, each with its reads, facts, failures and commit), `eval/grade.ts` (a transcript graded in code), `eval/run.ts` (`claude -p` with the built server, the contract hub reset before every question, beat 3's change made between its turns, question 12's finding checked on the hub), `test/eval.test.ts` (14 cases, each check shown passing and failing), `eval/runs/` (eight summaries); `pnpm run eval`, `.eval/` ignored; README Development and status line; `CLAUDE.md`'s map.
- **The server:** `serverSummary` in every answer's and refusal's structured content, clipped to a quarter of the budget and counted in it (`src/answer.ts`); two rules in the instructions (the branch and commit read; trace when asked why); `get_record`, `find_records`, `trace_record` and `what_references` say where a record's reasons and reviews are.
- **The runs:** baseline Sonnet 5.5 8 of 12 (`T1623`); after the first revisions 8 and 9 (`T1632`, `T1634`), Haiku 10 (`T1636`); after the second, Sonnet 12 and 12 on build `e4ae78732ddd` (`T1646`, `T1649`), Haiku 10 (`T1651`, reported). 71 of 71 tests with the hub; CI `check` and `contract` passed on PR #28 before the rebase merge.
- **Filed:** armature-mcp GitHub issue #29 (Claude Desktop's view of a tool's answer; `mcp 0.3.0`, under GitHub issue #14, in the project) and Armature's GitHub issue #378 (its demo script after PR #28).

### Session notes

- Two decision pages (12 cards, then 4) and two questions by the question tool; Amos took every recommendation, with no notes on the pages. `practice.md` § Decisions' check on a long run of accepted recommendations applies to the next page.
- The runner was chosen by probing `claude -p` against a control: a plain run listed the global `CLAUDE.md` and plugins; the isolated one (`--setting-sources ""`, `--strict-mcp-config`, `--tools ""`, `--system-prompt`) saw none.
- The baseline's failures traced to the host, not the descriptions: Claude Code hands the model `JSON.stringify(structuredContent)`, so the server's summary, its commit line and its cut note never reached it.
- Revised descriptions alone did not move beat 2 in three runs (`find_records`, then `get_record` on the objective, no trace, since the item's option feedback reads as a reason); one rule in the instructions did, at once. Question 28 was reopened for it.
- The budget test caught `find_records`' line-per-record summary overrunning the budget once it went into the structured content; hence the clip.

### Facts from 2026-12-23 worth keeping

- Claude Code (2.1.352) shows the model a tool's structured content as JSON and not its text content (`docs/plan.md` §5's note and §13, questions 25 and 26). Claude Desktop is unchecked (GitHub issue #29).
- `claude -p --bare` reads only `ANTHROPIC_API_KEY`, which this Mac does not set, so the runner uses the person's sign-in with `--setting-sources ""`; there is no `--max-turns` (`eval/run.ts`'s header).
- The prompt goes last, after `--`, or `--tools ""` reads it as a tool name; `pnpm run eval -- --only …` passes the `--` on, which the runner drops (`eval/run.ts`).
- The first call to a tool in a run sometimes goes out with `{}` and gets "No such tool available", then a retry works: lazy tool loading in the host; the grader counts only calls without an error (`eval/grade.ts`).
- The field is `serverSummary`, not `summary`: the hub's impact and attestation answers already have a `summary` (`src/answer.ts`'s header).

### Decisions taken

- `docs/plan.md` §13, questions 19 to 24 (the runner, checks in code, Sonnet 5.5 the gate, the contract hub reset per question, local only, the twelve) and 25 to 28 (no `outputSchema`, `serverSummary`, the commit rule, beat 2), with later changes on 24 (question 9's count of six dropped) and 28 (reopened for the instruction); dated notes on §5, §8 and §9; M3's *Built* note in §12. PR #28.

### Moved from SESSION.md

- The Orca prefix note: this session's workspace too came on a `git-username` branch, renamed before the first edit; the start check flags it every time, so the note was removed (home: Amos's Orca settings, `tooling.md` § Orca).
- What's Next item 1's pointer to GitHub issue #4, now done.
