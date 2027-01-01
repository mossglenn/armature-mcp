# armature-mcp

An MCP (Model Context Protocol) server that lets an AI assistant (Claude Desktop, Claude Code, any MCP client) ask an Armature hub about a learning design: what it holds, why each decision was made, what a change would touch, each answer read at a named commit. With writes on, it also opens a proposal branch and files notes and findings there as an agent acting for the person; a person reads them and decides. It is a client of the hub like any other tool: it reads `/api/v1` through `@armatureproject/client` and never touches the store. `README.md` says how to run and attach it.

## Where this repo's instructions live

- **Shared rules** for every Armature repo: imported at the end of this section, from `armature-practice` (private).
- **Rules for a repo that uses a hub:** imported after them, `armature-practice/claude/modules/hub-client.md`.
- **Issues:** the `github-issues` skill, one personal link (`~/.claude/skills/github-issues`) made once per machine by `armature-practice/scripts/link-skill.sh`.
- **State and log:** `.claude/SESSION.md` and `.claude/history/`, one file per session (`.claude/HISTORY.md` the archive before 2026-12-22), kept as the shared rules' Sessions section says; the close is `armature-practice/claude/update-session.md`.
- **Tooling facts** about this Mac, `git`, `gh`, auto mode and Claude Code: `armature-practice/claude/tooling.md`, read before scripting `git`, `gh` or shell work.
- **If `~/Dev/armature-practice` is missing** on this machine, the imports and the close load nothing and say nothing: say so before any work.
- **This repo's own facts:** the rest of this file. Where it disagrees with the shared rules, this file wins here and the disagreement goes to Amos.

@~/Dev/armature-practice/claude/practice.md
@~/Dev/armature-practice/claude/modules/hub-client.md

## The repo

- `mossglenn/armature-mcp` on GitHub, public, MIT, created 2026-11-21, cloned at `~/Dev/armature-mcp`.
- Unlike Lint's, this tool's design lives here: `docs/plan.md` is the design and what building decided, moved from Armature on 2026-11-21; Armature's `docs/mcp-server-plan.md` is a pointer to it. §1 to §11 the design, with dated notes where building chose; §12 the milestones, each with its *Built* note; §13 the questions, each decided (a new one is numbered on from 31). Code, tests and Armature cite these sections by number: never renumber them.
- Read at the start: nothing else.

## Repository map

- `src/index.ts`: the stdio entry. `src/config.ts`: the configuration, from the environment only. `src/server.ts`: the server, discovery, and the `instructions` every conversation gets (`docs/plan.md` §8).
- `src/compatibility.ts`: `HUB_REVISION`, the server's version, and which Armature they work with (`WORKS_WITH`, §8), with its reasons at its top.
- `src/answer.ts`: the summary and the size budget (§5). `src/args.ts`: the shared arguments, `branch` or `ref` and the record (§4).
- `src/tools/`: `hub.ts` (orientation, §4.1), `records.ts` (§4.2), `intelligence.ts` (§4.3), `proposals.ts` (§4.5, writes), `format.ts` (how the summaries say things); each but `format.ts` with its reasons at its top.
- `test/`: `helpers.ts` (the SDK's client over an in-memory pair, and a fake hub); `server`, `tools` and `proposals` against the fake hub; `config` the environment's parsing; `bundle` the Claude Desktop bundle's manifest; `release` the release script; `stdio` the built server; `contract` against a real hub; `eval` the evaluation's grader, with no model.
- `eval/`: the evaluation set (`docs/plan.md` §9; §13, questions 19 to 24): `questions.ts` (the twelve, each with its reads and facts), `grade.ts` (a transcript read and graded in code), `run.ts` (puts each question to `claude -p` with the built server attached, on the contract hub); each with its reasons at its top. `runs/` holds each run's summary, committed; the transcripts go to `.eval/`, ignored by git.
- `docs/plan.md`: the design and what building decided (The repo, above).
- `eslint.config.mjs`: the linter's rules and their reasons (`docs/plan.md` §13, question 18).
- `dist/`: the built `armature-mcp.mjs`, ignored by git.
- `scripts/`: `worktree-setup.sh` (a new Orca worktree's install and build, run by `orca.yaml`) and `session-preflight.sh` (the start check, run by `.claude/settings.json`); each with its reasons at its top and a `--self-test`, both run in CI. `release.mjs`: what `release.yml` asks of a tag, and the release's notes, tested by `test/release.test.ts`.
- `bundle/manifest.json`: the Claude Desktop bundle's manifest (`docs/plan.md` §13, question 29), packed with the build by `release.yml`.
- `orca.yaml`: Orca's setup for a new worktree (`armature-practice/claude/tooling.md`, § Orca).
- `.github/`: `workflows/ci.yml` (CI), `workflows/release.yml` (a release, on a tag) and the issue templates, copies of `armature-practice/templates/`. `SECURITY.md`: the same.
- `.claude/`: `SESSION.md`; `history/`, the log, with its `README.md`; `HISTORY.md`, the archive before it; and `settings.json`, the start check's hook.

## Build and test

- pnpm 10.28.0; Node 22 or later (22 in CI); TypeScript 5.9.3, esbuild 0.25.12, Vitest 4.0.8; `@modelcontextprotocol/server` 2.4.0 with Zod 4.3.6, and `@modelcontextprotocol/client` 2.4.0 for the tests; ESLint 10.17.0 with typescript-eslint 8.72.1; `@anthropic-ai/mcpb` 2.1.2, which validates and packs the bundle. No formatter is configured: never run Prettier or any other over the files. The build is not committed, so there is no drift check.
- `pnpm install`; `pnpm run lint`; `pnpm run build` writes `dist/armature-mcp.mjs`; `pnpm run typecheck`; `pnpm test` runs everything that needs no hub. `stdio.test.ts` needs the build first and is skipped without it. `pnpm run eval` (after the build, with the contract hub up and nothing else using its database) puts the evaluation set to Claude on the person's own `claude` sign-in; it is never in `pnpm test` or CI (`docs/plan.md` §13, question 23).
- The pin: `@armatureproject/client` and `@armatureproject/types` at Armature `97ed1a5`, after the `v0.3.1` release, where its packages took the scope `@armatureproject` (client revision 2026-12-23; GitHub issue #36); this package is `@armatureproject/mcp`. `HUB_REVISION`, `2026-11-20` (`src/compatibility.ts`), is the oldest revision with every route the server calls; a capability the hub lacks removes its tools at start (`GET /discover`, `docs/plan.md` §8) rather than requiring a newer revision. It moves, with the pin in the same commit, only when a tool comes to require a newer route; the pin may move alone. `WORKS_WITH` beside it, the release a person reads (README, Which Armature it works with), moves with it and when the breaking release that ends it is named again; `SERVER_VERSION` there equals `package.json`'s version, which a test holds.
- Real-hub tests: database `armature_mcp_contract`, the hub on port 3199, both started from Armature as `README.md` § Development says. Run them as `ARMATURE_HUB_URL=http://localhost:3199 pnpm test`; without that variable, `contract.test.ts` and the hub case of `stdio.test.ts` are skipped.
- **Claude Desktop on this Mac runs the released bundle,** since 2026-12-28 (GitHub issue #18's take): the extension Armature, installed from `v0.3.0-rehearsal.1`'s `.mcpb`, its settings in Claude Desktop's own form, run on Claude Desktop's built-in Node. A change reaches it only as a new bundle (a rehearsal tag), not a rebuild. The `armature` entry that ran the primary checkout's build with Node by absolute path (set up 2026-11-22) is removed from `claude_desktop_config.json`, and kept in `claude_desktop_config.json.before-rehearsal` beside it. A worktree's build is its own, so worktree setup refuses the primary checkout.
- **A new Orca worktree** is installed and built by its setup (`orca.yaml`, `scripts/worktree-setup.sh`); the start check (`scripts/session-preflight.sh`) reports one whose setup did not run. The contract tests' database and port are one for every worktree: one run at a time.
- **Reset before every run,** with `TERMINUS_DB=armature_mcp_contract npm run demo:reset` in Armature, not `hub-client.md`'s recreate, which loads the main seed: the suite reads the ICICLE seed, expects `main` as that seed leaves it, and its last block opens a branch, whose Owner grant lands on `main`.

## CI

Two workflows, each with its jobs described in its header. `.github/workflows/ci.yml`: `check` (the two scripts' self-tests, ESLint, typecheck, build, the tests that need no hub, the bundle's manifest) and `contract` (TerminusDB v12.0.7 as a service, Armature checked out at the pin, `npm run demo:reset` over the container's own `armature_icicle`, its hub on 3100, every test with `ARMATURE_HUB_URL`). Its runs on `main`: `gh run list --workflow ci.yml --branch main`. `.github/workflows/release.yml`, on a tag `v<version>` with `package.json`'s version (`v<version>-<label>` a rehearsal, as a prerelease): `build`, read-only, checks, builds and packs the bundle, the file and their notes; `draft`, the one job that may write, installs nothing and drafts the GitHub release from them; a person publishes the draft. `pnpm/action-setup` is pinned by commit in both workflows. A tag is pushed only on Amos's word.

## Branches and commits

- Branches: `m<n>/<topic>` for a milestone of `docs/plan.md` §12 (`m4/proposals`); otherwise the type of the commits it holds, `docs/<topic>` for documents and instructions, `ci/`, `chore/`, `fix/`, `test/` or `feat/` for the rest. `scripts/session-preflight.sh` checks the name.
- Commit scopes: none so far; `feat`, `fix`, `test`, `docs`, `chore` and `ci` are written without one. `docs` takes one scope only, `docs(.claude)`, the session close's commit.

## Documents that follow a change

- `README.md`: its status line when a milestone is built; Configuration, the tools tables and Proposals when a tool, argument or variable changes; Development when a test needs another hub or writes something new; Which Armature it works with when `HUB_REVISION` or `WORKS_WITH` changes.
- `eval/questions.ts` when a tool, argument or fact a question names changes; a description changed to pass the set is followed by two full runs (`docs/plan.md` §9, the note of 2026-12-23).
- `docs/plan.md`: §4 a tool or argument, §5 the answer form, §8 discovery or the instructions, §12 a milestone's *Built* note, §13 a decision; a building choice as a dated note where the design describes it.
- `.github/workflows/ci.yml`'s or `release.yml`'s header when a job changes.
- `bundle/manifest.json` when a variable changes (`test/bundle.test.ts` fails until it follows), and its version with `package.json`'s.
- In Armature, by an Armature pull request: `docs/icicle-demo-script.md` when a tool a beat uses changes. Nothing else there: Armature keeps no status for a tool with its own repo (Armature's PR #312), so where this server stands is this repo's `README.md` status line, `.claude/SESSION.md` and its GitHub issues.

## Sessions

Nothing added.

## What not to do

- **Never write anything but the protocol to standard output:** it is the MCP channel; a message for a person goes to standard error (`src/index.ts`; `README.md`, Configuration).
- **Never widen the writes** past notes and findings on a branch other than `main` (on a shared hub, only `agent-…` branches), or let the server merge, delete or register users, without a decision in `docs/plan.md` §13 (questions 4, 13 and 17; §4.5, §7).
- **Never summarize, rank or count people,** in a tool or a summary; the hub refuses a person filter and the server explains why (Armature's ADR-0021; `docs/plan.md` §1).
- **Never put a contract test that reads `main`'s head after one that opens a branch:** opening a branch writes its Owner grant on `main` (`docs/plan.md` §12, M4's note). The suite opens its branches last.
