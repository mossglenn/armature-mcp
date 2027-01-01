# armature-mcp

An [MCP](https://modelcontextprotocol.io) server that lets an AI assistant (Claude Desktop, Claude Code, any MCP client) ask an [Armature](https://github.com/mossglenn/armature) hub about a learning design: what it holds, why each decision was made, what a change would touch. It is a client of the hub like any other tool: it reads `/api/v1` through `@armatureproject/client` and never touches the store.

**Status: M4 and M3's evaluation** (2026-12-23). Seventeen read tools (the hub, its schema and branches, records and their history, and the hub's design intelligence), and, when writes are on, three proposal tools that open a proposal branch and file notes and findings on it as an agent acting for the person. That is every tool the ICICLE demonstration uses. Twelve questions about the ICICLE seed, put to Claude with the server attached, pass on two runs in a row (`eval/`; [GitHub issue #4](https://github.com/mossglenn/armature-mcp/issues/4)). Next: M2 (export, resources, prompts; [GitHub issue #5](https://github.com/mossglenn/armature-mcp/issues/5)); the work still to do is tracked in [this repository's issues](https://github.com/mossglenn/armature-mcp/issues). The plan, with every decision and its reason, is [docs/plan.md](docs/plan.md).

## Which Armature it works with

Armature MCP 0.3.0 works with **Armature 0.3.0 or later, before 0.4.0**, and with Armature Desktop the same. Armature 0.4.0 is planned as a breaking release, and from a breaking release a hub refuses the API revision this server asks for, so a later version of this server is needed then.

The server decides by API revision, not by release number, as every Armature tool does: it asks for revision `2026-11-20` and reads which revisions the hub serves. When the two do not fit, `describe_hub`, every refusal of the revision and the line the server writes to standard error at start say which to update, the hub or the server, and `describe_hub` gives the hub's release beside the server's own version.

## Running it

Each [release](https://github.com/mossglenn/armature-mcp/releases) carries two files, built from the same source: `armature-mcp-<version>.mcpb`, a bundle Claude Desktop installs, and `armature-mcp-<version>.mjs`, the server as one file, for Claude Code and any other MCP client. Its notes name the Armature it works with (above).

It needs an Armature hub to talk to. A hub with the ICICLE demonstration's seed, from an Armature checkout:

```sh
npm run demo:reset      # seeds the database armature_icicle on the local store
npm run demo:start      # a hub on http://localhost:3100 and the viewer on :3000
```

### In Claude Desktop

Download the `.mcpb` file and open it. Claude Desktop installs it and asks for its settings: the hub's address, your identifier, the branch, whether the assistant may propose, the agent it writes as, and on Armature Desktop's hub the pairing key, which it keeps in the system's keychain. Each is one of the variables under Configuration. It runs on the Node that comes with Claude Desktop, so nothing else is installed. The bundle is not signed yet, so Claude Desktop may say so before it installs.

Ask: *"Describe the Armature hub."* Then the demonstration's questions: *"Why does the .org item have C as its key?"*, *"What would raising the lateral-reading objective to Evaluate affect?"*

### In Claude Code

Download the `.mjs` file; it needs Node 22 or later.

```sh
claude mcp add armature \
  -e ARMATURE_HUB_URL=http://localhost:3100 \
  -e ARMATURE_USER=demo-designer@example.edu \
  -- node /absolute/path/to/armature-mcp-<version>.mjs
```

### From a checkout

Needs Node 22 or later and pnpm 10 (`corepack enable` gives it).

```sh
pnpm install
pnpm run build          # → dist/armature-mcp.mjs
```

Give `dist/armature-mcp.mjs` to Claude Code as above, or to Claude Desktop in `claude_desktop_config.json` (Settings → Developer → Edit Config):

```json
{
  "mcpServers": {
    "armature": {
      "command": "node",
      "args": ["/absolute/path/to/armature-mcp/dist/armature-mcp.mjs"],
      "env": {
        "ARMATURE_HUB_URL": "http://localhost:3100",
        "ARMATURE_USER": "demo-designer@example.edu"
      }
    }
  }
}
```

Claude Desktop does not read the shell's `PATH`: if Node comes from nvm or another version manager, give its absolute path (`which node`) as `command`. Restart Claude Desktop; `armature` appears among its tools.

## Configuration

Environment variables only; the server reads nothing else.

| Variable | Default | Meaning |
| --- | --- | --- |
| `ARMATURE_HUB_URL` | `http://localhost:3100` | The hub's origin |
| `ARMATURE_USER` | none | The person's external identifier, sent as `Armature-User`; on a workspace hub, its owner |
| `ARMATURE_AGENT` | none | The agent's external identifier (`agent:…`), sent as `Armature-Agent` on writes; registered on the hub as an agent `User` (the ICICLE seed has `agent:armature-mcp`) |
| `ARMATURE_BRANCH` | `main` | The branch read when a tool names none |
| `ARMATURE_WRITES` | `off` | `on` (or `true`, as the bundle's checkbox sends it) offers the proposal tools; needs `ARMATURE_USER` and `ARMATURE_AGENT` |
| `ARMATURE_LOCAL_TOKEN` | none | A workspace hub's pairing key, from Armature Desktop |

A bad value stops the server at start with a message on standard error and exit code 2. Standard output is the protocol, so the server never writes anything else there.

## Tools

The server reads `GET /discover` when it starts and offers only the tools whose capability the hub serves; if the hub cannot be reached then, it offers every tool and says so in `describe_hub`. Restart it after the hub is upgraded.

Every read takes `branch` or `ref` (a commit id), not both, and reads `ARMATURE_BRANCH` when given neither. Records are named by `type` (a class, such as `LearningObjective`) and `id` (`Type/local` or the local part).

| Tool | Reads | Answers |
| --- | --- | --- |
| `describe_hub` | `GET /discover` | The instance, the release it runs, its role, the revisions it serves, how it identifies callers, its capabilities; and how this server reads, with its own version and whether the two fit |
| `describe_schema` | `GET /schema` | Every class by category with its fields, or one class in full with what each field means |
| `list_branches` | `GET /branches` | Every branch with its latest commit, author and message |
| `list_modules` | `GET /documents/Module` | Every module by course and sequence |
| `get_record` | `GET /documents/:type/:id` | One record whole: its fields, its parts, its rationale; or one person, by the id an answer gave |
| `find_records` | `GET /documents/:type` | Records of a class whose fields equal given values, paged; never people or their access |
| `record_history` | `GET /documents/:type/:id/history` | The commits that touched a record, with author, reason and the person an assistant acted for |
| `compare_record` | `GET /documents/:type/:id/diff` | Each field of a record that changed between two commits, before and after |
| `branch_changes` | `GET /branches/:name/changes` | What a branch inserted, updated and deleted since a commit |
| `module_coverage` | `GET /intelligence/coverage/:module` | Each declared objective's coverage verdict, delivered and projected |
| `course_coverage` | `GET /intelligence/coverage` | The same for every module of a course |
| `alignment_gaps` | `GET /intelligence/alignment` | Items below their objective's Bloom's level, objectives no item or activity reaches |
| `trace_record` | `GET /intelligence/trace/:type/:id` | From evidence to metric, both ways, with the notes and findings on the way |
| `what_references` | `GET /intelligence/impact/:type/:id` | Every record that points at this one, and through which field |
| `attestation_status` | `GET /intelligence/attestations/:type/:id` | Who affirmed or declined what, and whether the record changed since |
| `module_content` | `GET /intelligence/module-content/:module` | Activities and lessons in teaching order, with practice items |
| `item_statistics` | `GET /intelligence/item-statistics` | Every metric about each item, as recorded |

Each answer is a short summary the server writes, naming the commit it read, followed by the hub's JSON, which is also the result's structured content with `commit` and `revision` added and the summary as `serverSummary`, since some assistants (Claude Code among them) show the model only the structured content. An answer over 40,000 characters is cut to fit, its largest list first, and says how much is shown and how to narrow the question. A refusal from the hub is a tool error carrying the hub's code and message, what the code means, and what to try next, so the assistant can explain it: Armature refuses to list records by the person who made them, and the refusal says why.

## Proposals (writes)

With `ARMATURE_WRITES=on` the server also offers three tools. Each writes as the agent (`ARMATURE_AGENT`) acting for the person (`ARMATURE_USER`). The agent is the commit's author and the record's `createdBy`, and the hub itself adds an `Armature-On-Behalf-Of` trailer naming the person, so the history says who did it for whom.

| Tool | Writes | What |
| --- | --- | --- |
| `start_proposal_branch` | `POST /branches` | A branch `agent-<topic>` from the branch or commit the conversation read; answers with its latest commit |
| `propose_note` | `POST /documents` | One `DesignNote` on a proposal branch: a reason or an intent, on the records it is about |
| `propose_finding` | `POST /documents` | One `DesignFinding`, status `Open`, on a proposal branch: a concern, its evidence, a suggestion |

The server applies its own rules before the hub sees a write:
- Nothing is written to `main`.
- On a shared hub, writes go only to branches named `agent-…`. On a workspace hub, they go to the person's workspace, and `start_proposal_branch` is not offered, since the hub refuses branch creation there.
- It writes only notes and findings, never objectives, items or activities, and it never merges or deletes.

Pass `basedOn`, the branch's latest commit as last read, and the hub refuses the write with `precondition_failed` if someone has written to the branch since. A person reads the proposal and decides; a finding is marked Addressed or Dismissed by a person, not by the agent.

For the demonstration's fourth beat, add the two variables to the configuration above:

```json
"ARMATURE_AGENT": "agent:armature-mcp",
"ARMATURE_WRITES": "on"
```

A host asks the person before it runs a tool that writes; each write tool's description says what it will write and where.

## Development

```sh
pnpm run lint                                  # ESLint; no formatter
pnpm run typecheck
pnpm run build
pnpm test                                      # unit tests, and the built server over stdio
ARMATURE_HUB_URL=http://localhost:3199 pnpm test   # also against a hub with a fresh ICICLE seed (below)
```

The contract tests expect `main` as the seed leaves it, and their last block writes a branch, so each run needs a fresh seed. Give them a database and a hub of their own, so they stay off the demonstration's: in Armature, `TERMINUS_DB=armature_mcp_contract npm run demo:reset`, then `TERMINUS_DB=armature_mcp_contract PORT=3199 HOST=127.0.0.1 node dist/server.mjs` in `app/` (after `npm run build:hub`), and `ARMATURE_HUB_URL=http://localhost:3199 pnpm test` here; reset before each run. CI's `contract` job checks out Armature at the commit `package.json` pins for `@armatureproject/client`, seeds it and starts its hub.

**The evaluation set** (`eval/`; `docs/plan.md` §9) puts twelve questions about the ICICLE seed to Claude with the built server attached, and grades each answer in code: the facts it states, the tools it called and the commit it names. It runs on this machine only, never in CI, through `claude -p` on your own sign-in, against the contract tests' hub, which it resets before every question; so start that hub as above and run nothing else against its database meanwhile:

```sh
pnpm run build
pnpm run eval                                  # every question, on Sonnet 5.5
pnpm run eval -- --only 2,9 --model claude-haiku-5-5
```

Each run writes its summary to `eval/runs/` (committed) and its transcripts to `.eval/` (not). `ARMATURE_DIR` names the Armature checkout whose `demo:reset` and `demo:change` it calls, `~/Dev/armature` by default.

The server asks the hub for API revision `HUB_REVISION` (`src/compatibility.ts`), the oldest that has every route it calls, so a hub one revision behind still answers. Raise it only when a tool needs a newer route, and move the Armature pin with it; `WORKS_WITH` beside it, and Which Armature it works with above, change with it, and when the breaking release that ends it is named again.

**A release** is a tag: `v<version>` with `package.json`'s version, or `v<version>-<label>` for a rehearsal, drafted as a prerelease. `.github/workflows/release.yml` checks the tag (`scripts/release.mjs`), runs the checks that need no hub, builds, packs the Claude Desktop bundle from `bundle/manifest.json` with `mcpb`, and drafts the release with both files and its notes; a person reads the draft and publishes it. The manifest's version and settings follow `package.json` and the variables `src/config.ts` reads (`test/bundle.test.ts`).

## License

MIT
