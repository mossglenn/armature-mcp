# The Armature MCP server: plan

> **Moved here from Armature on 2026-11-21** (question 12), where it was `docs/mcp-server-plan.md`; Armature keeps a pointer. Paths in backticks are in Armature's repository (`mossglenn/armature`) unless they name `src/`, `test/` or this repository's own files.

*Status: the server's design and what building decided. Drafted 2026-10-27 in Armature; **decided 2026-11-21**: every question in §13 as recommended (Amos, on a decision page), with four more the ICICLE demonstration raised (questions 14 to 17); questions 5 and 13 were decided 2026-10-30 with ADR-0067: the agent writes acting for the person, on a workspace hub, and remote mode is read-only (§3, §7). The order before the demonstration's recording: M0, M1, M4 (question 15). Each milestone's* Built *note in §12 records what building chose. Where the work stands is `.claude/SESSION.md`, and the work still to do is this repository's GitHub issues.*

Abbreviations: ADR (Architecture Decision Record, `schema/docs/adr/`), API (application programming interface), CI (continuous integration), HTTP (Hypertext Transfer Protocol), JSON (JavaScript Object Notation), MCP (Model Context Protocol), OAuth (Open Authorization), OIDC (OpenID Connect), REST (Representational State Transfer), SDK (software development kit), URI (Uniform Resource Identifier).

---

## 1. Purpose

An MCP server lets any MCP-capable assistant (Claude, an IDE agent, a research notebook's agent) ask the design graph questions in plain language and get answers computed by the hub. It is the cheapest way to show that Armature is infrastructure for AI design partners rather than an AI feature: the intelligence comes from structure (plan P4), and the assistant only asks and explains.

In `docs/demo-coverage.md` it is the proposed tool that closes the most gaps: with the built and planned tools, nothing yet shows **impact**, **discovery and capabilities**, **agent provenance** or the **non-aggregation guard**, and this server shows all four. It also exercises coverage, alignment and trace, which CoQui and the viewer already show, in a third way: as answers an assistant composes.

What it must demonstrate, in order of weight:

1. **Design questions answered from structure, at a named commit.** "Which objectives in this module are under-assessed, and why?" is a coverage read and an alignment read, and the answer says which commit it describes.
2. **The hub's rules hold for agents as for people.** An agent asking for a per-person summary is refused by the hub, not by a prompt (ADR-0021). An agent's writes go through the same pipeline and invariants as anyone's (plan P5).
3. **Agent work is attributable and reviewable.** What the agent writes is credited to an agent `User`, lands on a branch, and reaches `main` only when a person merges it (ADR-0032 decision 7, ADR-0028's endorsement). *Since 2026-10-30:* ADR-0068 (accepted 2026-10-30, not yet built) makes this a rule the hub enforces (only a maintainer merges into `main`), ADR-0067 decision 3 records the person the agent worked for, and ADR-0067 decision 10 confines an agent's writes to a workspace hub on the person's machine (§7).
4. **A client built from discovery.** The server learns what the hub offers from `GET /discover` and offers tools accordingly (ADR-0059).

Constraints from the rest of the project, which hold throughout:

- **The server is a client.** It reaches the hub over HTTP through `@armatureproject/client` and never touches the store (Development Principle 1). It needs no change to the API or the schema; anything it seems to need from the hub is tested against the two-client rule first.
- **No raw query route.** ADR-0062 refuses `POST /api/v1/query`. Every question maps to an intelligence read, a list filter, a document read, a history or diff read, or a declared export slice. The server adds no query language of its own.
- **No per-person aggregate**, in the hub or in the server (ADR-0021 decision 4: tools inherit the norm). The hub's refusal is friction, not a barrier (ADR-0021 decision 3): a model could list every attestation and count by attester itself. The server's instructions tell it not to, and the evaluation set (§9) asks the question to check that the model declines rather than works around the refusal.
- **Nothing derived is stored** (ADR-0056). The server keeps no cache of answers beyond one request.

---

## 2. What comparable servers settled

The plan borrows from three places and declines one common pattern.

**GitHub's MCP server** offers a read-only mode that removes every write tool and *toolsets* that let a deployment register only groups of tools it wants ([read-only mode](https://instagit.com/github/github-mcp-server/enable-mcp-server-read-only-mode), [toolsets](https://instagit.com/github/github-mcp-server/configure-toolset-filtering-github-api)). Adopted: writes are a toolset registered only when switched on, so a read-only server has no write tools to refuse, rather than tools that fail; and the tools for a hub capability are registered only when the hub serves it (§8).

**The Learning Commons Knowledge Graph** offers its education graph (standards, learning components, progressions) to language models through an MCP server, beside a REST API and files ([introduction](https://docs.learningcommons.org/knowledge-graph/understanding-knowledge-graph/introduction)). It is the closest domain precedent, already in the precedents survey. The difference is what is served: reference data that changes rarely, against a design's own graph with branches, commits and authors. Everything in this plan about commits follows from that difference.

**The MCP specification's own guidance** (revision 2026-07-28). State across calls is carried by explicit handles that a tool returns and a later call accepts as an argument, never by a session ([tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)); for Armature the handle already exists, the commit (§5). Failures the model can act on (a refused filter, a broken rule, a moved branch) are tool results marked as errors, not protocol errors.

**Declined: one generic query tool.** Database servers often expose a single "run this query" tool. ADR-0062 refuses a raw query route on the hub for reasons that apply here too: it would couple every assistant to TerminusDB and make the non-aggregation guard unenforceable.

---

## 3. Shape

```
assistant (Claude Desktop, Claude Code, …)
   │  MCP: stdio first; Streamable HTTP once the hub has OIDC
   ▼
armature-mcp  ── tools, resources, prompts; shapes answers; no state beyond a request
   │  @armatureproject/client: Armature-Version, Armature-Capabilities, Armature-User, If-Match
   ▼
hub /api/v1   ── reads at a ref; writes through the pipeline; refusals by stable code
               a workspace hub on the person's machine (reads and writes), or a remote hub (reads only)
```

*Which hub (decided 2026-10-30).* On a person's machine the server talks to their **workspace hub** (ADR-0065), the same `/api/v1` on loopback, where it reads the person's own work in progress and where its writes land in the person's workspace beside Quiver's and CoQui's; the person's push carries them to the remote. Against a **remote hub** the server only reads (ADR-0067 decision 10; §7). The server learns which it has from `GET /discover` (`armature/workspace`); on a workspace hub, branch creation, merge, deletion and user registration answer 400 `remote_only`, and a ref the clone does not hold answers 404 `unknown_ref` with `remote_needed` when offline (workspace hub plan §8, §9).

- **Language and SDK.** TypeScript on the official MCP SDK, because `@armatureproject/client` and `@armatureproject/types` are TypeScript and give the server the hub's types, its error codes and the schema as data for free. The v2 line, `@modelcontextprotocol/server` (2.4.0; 2.0.0 shipped 2026-07-27), implements the 2026-07-28 revision, needs Node 20 or later and Zod 4, which `@armatureproject/types` already uses (4.3.6), so its schemas can feed tool inputs directly. It serves stdio with `serveStdio` and HTTP with a stateless `createMcpHandler`, and by default answers clients still on the 2025 revisions without a session ([npm](https://www.npmjs.com/package/@modelcontextprotocol/server), [legacy clients](https://raw.githubusercontent.com/modelcontextprotocol/typescript-sdk/main/docs/serving/legacy-clients.md)). That default stays on: whether a given assistant speaks the 2026 revision yet is not something the server should depend on.
- **Where it lives.** Its own repository, `mossglenn/armature-mcp`, installing `@armatureproject/client` and `@armatureproject/types` by git reference, as CoQui does (§13 question 1).
- **Configuration.** Environment variables, the convention for stdio servers: `ARMATURE_HUB_URL` (default `http://localhost:3100`), `ARMATURE_USER` (the person's `externalId`; on a workspace hub, its owner; *added 2026-10-30*), `ARMATURE_AGENT` (the agent's `externalId`, sent as `Armature-Agent` on writes), `ARMATURE_BRANCH` (the default branch to read, `main`), `ARMATURE_WRITES` (`off` by default); on a workspace hub also `ARMATURE_LOCAL_TOKEN`, the pairing key the desktop program hands a tool it launches or the person pastes once, sent as `Armature-Local-Token` on writes (ADR-0065 decision 7, note of 2026-10-30).

---

## 4. Tools

One tool per hub read, named for the question it answers rather than the route, each marked read-only where it is. Names are `snake_case` with no prefix; the client namespaces them by server. Every read tool takes `branch` or `ref` (never both, as the hub requires) and returns the commit it read at.

### 4.1 Orientation

| Tool | Hub call | Notes |
|---|---|---|
| `describe_hub` | `GET /discover` | Revisions served, capabilities with their settings (coverage thresholds, batch limit, export profiles); *since 2026-12-27 (§8):* the release the hub runs, this server's version, and whether the two fit |
| `describe_schema` | `GET /schema` | Classes, their category and fields; summarized by default, one class in full on request |
| `list_branches` | `GET /branches` | Each branch with its head: commit, author, message, time |
| `list_modules` | `GET /documents/Module` | The usual entry point; course and sequence |

### 4.2 Records

| Tool | Hub call | Notes |
|---|---|---|
| `get_record` | `GET /documents/:type/:id` | One record with its parts; `type` from the schema's classes, but `Grant` and `RegistrationEnd` (§13, question 30) |
| `find_records` | `GET /documents/:type?<field>=<value>` | Equality filters, `count`/`skip`; a filter on a person is refused by the hub with `person_filter_refused`, and the server passes the refusal through; never `User`, `Grant` or `RegistrationEnd`, nor in the other record tools (§13, question 30) |
| `record_history` | `GET /documents/:type/:id/history` | Commits that touched it, newest first, with author and reason; `diff` off by default |
| `compare_record` | `GET /documents/:type/:id/diff` | One record between two commits |
| `branch_changes` | `GET /branches/:name/changes?since=` | What a branch inserted, updated or deleted since a commit |

### 4.3 Design intelligence

| Tool | Hub call | Question it answers |
|---|---|---|
| `module_coverage` | `GET /intelligence/coverage/:moduleId` | How well does this module's assessment cover the objectives it declares? Thresholds as optional arguments |
| `course_coverage` | `GET /intelligence/coverage?course=` | The same for every module of a course |
| `alignment_gaps` | `GET /intelligence/alignment?module=` | Items below their objective's Bloom's level; objectives no item reaches; objectives no activity targets; items that assess nothing |
| `trace_record` | `GET /intelligence/trace/:type/:id` | Where did this come from and where does it lead: evidence, need, objective, item, placement, assessment, dataset, metric |
| `what_references` | `GET /intelligence/impact/:type/:id` | What depends on this record, and through which field |
| `attestation_status` | `GET /intelligence/attestations/:type/:id` | Who affirmed what about this record, and whether it has changed since (`Current`, `Stale`, `FragmentRemoved`, `Unanchored`) |
| `module_content` | `GET /intelligence/module-content/:moduleId` | Activities and lessons in teaching order, with formative item uses |
| `item_statistics` | `GET /intelligence/item-statistics?module=` | Every metric about each item, newest administration first; nothing summarized |

### 4.4 Export

| Tool | Hub call | Notes |
|---|---|---|
| `list_slices` | `GET /export/slices` | Named class lists |
| `export_slice` | `GET /export?slice=&profile=` | Never `full` by default; `pseudonymous` is the default profile; returns counts and the documents only when under a size limit, otherwise a summary and the advice to use a narrower slice |

There is no tool for the whole graph in one answer: past a few hundred documents it would not fit an assistant's context, and the reads above answer the questions people ask.

### 4.5 Writes (milestone 4, off by default)

| Tool | Hub call | Rules the server adds |
|---|---|---|
| `start_proposal_branch` | `POST /branches` | Names are `agent/<short-topic>` (*since 2026-11-21, M4:* `agent-<topic>`, since the hub's branch names allow no slash); from the branch or commit the conversation read |
| `propose_note` | `POST /documents` with a `DesignNote` | On a non-`main` branch only; `subject` and optional `fragmentId`; `message` required and written by the model as the reason |
| `propose_finding` | `POST /documents` with a `DesignFinding` | Same rules; status `Open` |

The server refuses any write to `main` before the hub sees it, sends `If-Match` with the head it last read on that branch, and never merges, deletes or registers users. *Since 2026-11-21 (M4):* the head is the tools' `basedOn` argument, the commit the model last read, rather than something the server remembers, so the server keeps no state between requests (§3); and on a shared hub the server also refuses any branch but `agent-…`, so an assistant files nothing in a person's review branch. Artifacts (objectives, items, activities) are not writable in this plan: an assistant proposes by annotating, and a person changes the design (§7).

**How each tool is declared.**

- **Annotations.** Every read: `readOnlyHint: true`, `idempotentHint: true`, `openWorldHint: false` (the hub is a closed domain, not the open web). The three writes: `readOnlyHint: false`, `destructiveHint: false` (each adds a record on a branch and changes nothing that exists), `idempotentHint: false`. Clients treat annotations as hints, so the server enforces the same rules itself.
- **Titles and descriptions** are written for the model: when to use the tool, what it returns, what to pass forward, and one example question. Every argument carries a description (the SDK's advice).
- **Arguments.** `type` is an enumeration of the schema's classes read at start (*since 2026-11-21, M1:* the classes of the pinned `@armatureproject/types`, less its five subdocument classes, so the list needs no read and is the one the server was built and tested against; a class Armature adds later reaches it when the pin moves; *since 2026-12-28, §13, question 30:* less `User`, `Grant` and `RegistrationEnd`, the classes about people, but for `get_record`, which opens one `User`, and `describe_schema`, which describes them all); identifiers are accepted as `Type/id` or as the bare local part when `type` is given; `branch` and `ref` are mutually exclusive, as in the hub.
- **Order and count.** About twenty read tools and three writes, listed in a fixed order (the specification asks for deterministic order). The specification sets no limit on count; the evaluation in §9 is the check that the model picks the right one.

---

## 5. Answers

Every tool returns two forms of the same answer:

- **Structured content**: the hub's JSON, unchanged except for size limits, with `commit` and `revision` added from `ETag` and `Armature-Version`. Each tool declares an `outputSchema` where the client package's result type is stable (coverage, alignment, trace, attestations, impact, module content, item statistics), so a client that validates can. *Deferred 2026-11-21 (M1):* the SDK validates structured content against a declared `outputSchema`, so every schema would have to allow the budget's cuts and the `commit`, `revision` and `truncated` the server adds, and writing them by hand would copy the client's interfaces; M3's evaluation shows whether any client the demonstration uses reads them.

  *Since 2026-12-23 (§13, questions 25 and 26):* Claude Code hands the model the structured content and not the text, so the summary is also the structured content's first field, `serverSummary`, on every answer and every refusal. In the structured content it is held to a quarter of the budget, whole lines, a list read's line per entry giving up its tail with a line saying so; the text keeps it whole. The budget counts it. No `outputSchema` is declared.
  *Since 2026-12-28 (GitHub issue #29): Claude Desktop does the same.* In the rehearsal take of GitHub issue #18, Claude Desktop with the released bundle, asked after beat 2 to quote its last `trace_record` result exactly as received, quoted one JSON object whose first field is `serverSummary`, a field only the structured content carries; the text's form, a summary line and then the JSON without that field, did not appear. So Claude Desktop, too, hands the model the structured content, and the summary reaches it once. The quote shows what the model is given, not that the text is withheld from it: a model given both might quote one.
- **Text**: a short summary written by the server, not the model (for coverage, "Module <id> at commit <c>: n objectives declared; counts by verdict; thresholds 2 and 4", then the lines that need attention), followed by the serialized JSON, which the specification asks servers to include for clients that do not read structured content. The model explains; the numbers come from the hub.

**Every answer names its commit.** The tool descriptions tell the model to pass the `ref` from its first answer to every follow-up in the same line of questioning, so a conversation that asks about coverage, then the trace, then one item's history is reading one state of the design even if someone commits in between. A tool called with `branch` reads that branch's head and says so.

**Refusals are answers.** A hub error comes back as a tool result marked as an error, with the stable code, the hub's message and one sentence on what it means: `person_filter_refused` explains that Armature does not summarize individuals' work and why (ADR-0021); `unknown_ref` that the commit does not exist; `invariant_violation` lists each violation. This follows the specification's split: hub refusals, invalid input and rule violations are tool results marked `isError`, so the model can correct course; an unknown tool or a malformed request is a protocol error. Every error text ends with what to try next.

**Size.** Each read has a budget (default 40,000 characters of structured content). Over it, the server returns the summary, the counts and the first page, with the arguments to page or narrow. The trace and the export are the reads most likely to exceed it.

---

## 6. Resources and prompts

**Resources.** Records and the schema are also exposed as resources, for clients that let a person attach context by hand: `armature://schema?ref=<commit>`, `armature://record/{type}/{id}?ref=<commit>` as a template, and `armature://module/{id}/coverage?ref=<commit>`. Tools stay the primary path: client support for resources and prompts is much narrower than for tools (a community-maintained count finds about a quarter of 39 clients with either, against most with tools; [mcp-client-capabilities](https://cdn.jsdelivr.net/npm/mcp-client-capabilities@0.0.14/README.md), unofficial), so nothing in the demo depends on them.

**Prompts.** Three, each a short instruction that names the tools to call and the order, so a person can start a known conversation from a menu:

1. **Review a module's assessment**: coverage, then alignment gaps, then for each gap the items and objectives involved; ends with suggestions phrased as proposals, not edits.
2. **Explain a result**: Narrative 1 as a conversation. From a metric, trace to the item, objective and declaring module; read coverage at the dataset's `asOf` and now; say what changed since.
3. **Before changing an objective**: what references it, its attestations and their state, its history; what a change would make stale.

---

## 7. Identity, writes and review

**Reads need no identity** under the `header` resolver, as in the hub today. A read-only server can point at any hub its machine can reach. *Since 2026-10-30:* under `oidc` (ADR-0067 decision 1) every request needs a token; a server on the person's machine holds the person's, and a hosted server holds its own (decision 4, `agent:<client id>`), which grants reads, a full export and the user list excepted (ADR-0068 decision 4, note of 2026-10-30); the server's tools are intelligence reads, so nothing it offers changes.

**Writes are the agent's, acting for the person, on a workspace hub.** *Rewritten 2026-10-30; as first drafted the server sent the agent's id in `Armature-User`, which a workspace hub's owner-only resolver would refuse.* The server sends the person in `Armature-User` (`ARMATURE_USER`; on a workspace hub, its owner) and the agent in `Armature-Agent` (`ARMATURE_AGENT`, an agent `User` a person registered once with `POST /api/v1/users` on the remote, `agent:armature-mcp`; one per tool is enough, ADR-0067 decision 3). Every commit the agent makes carries the agent's id as author and `createdBy`, and the hub records the person in an `Armature-On-Behalf-Of` trailer it writes itself. The writes land in the person's workspace; the person's push carries them to the remote, which writes the trailer and runs every rule again. Until ADR-0067 decision 3 is built, `header` accepts the agent's id in `Armature-User` with no trailer (decision 8), the form Quiver uses today; the server moves to the final form when `docs/client-changes.md` announces it.

**No writes to a remote hub.** *Decided 2026-10-30 (ADR-0067 decision 10).* A remote refuses an agent's own writes unless they arrive as a workspace hub's push acting for the owner, so the server's remote mode (M5) is read-only. The reasons are the ADR's: a server running away from the person cannot carry the person's credential (the MCP specification forbids passing the assistant user's token through), so the remote could not record whom the agent worked for; an agent's proposals belong in the person's workspace beside their own drafts, delivered by the person's push; and an agent with a remote write path would be one grant away from `main`. What would reopen it is also there: a client with a demonstrated need and a way for the hub to verify whom the agent works for (a token carrying the person's identity as a verified claim, or a grant from the person naming the agent).

**The person's acceptance is an endorsement.** A proposal reaches `main` when a person merges the branch, with their own identity, in a tool that writes as them (CoQui today; the viewer reads only). A person who wants their acceptance recorded on the record itself writes a claimless `Attestation` (ADR-0028), which is the endorsement the AI design assistant reference client needs. The server does not write attestations, because the attester must be the caller (rule 15) and the server is the agent.

**Acting on someone's behalf: modeled since ADR-0067 (proposed 2026-10-29, accepted 2026-10-30).** *As first drafted this paragraph was headed "Not modeled".* An assistant session is a person and an agent together, and the honest record is "the agent proposed, at this person's request". ADR-0032 decision 7 deferred delegation until the AI design assistant was real; this server and Quiver's drafter were that evidence, and ADR-0067 decision 3 is the answer: the agent is the author, the person is in the hub-written `Armature-On-Behalf-Of` trailer, and a client that sends that trailer itself is refused (decision 6, 400 `reserved_trailer`). Until it is built the hub records the agent only, and the person who ran the session is not in the graph.

**Confirmation.** A host asks the person before it runs a tool that is not read-only; the write tools' descriptions say exactly what will be written and where, so that approval is informed. An elicitation form could ask for a confirmation of the proposal's text as well; §13 question 6 explains why the plan does not rely on one.

**Prompt injection.** Design records hold free text written by other people: rationale, notes, finding text, item stems. To the model it is all context, and some of it could read as instructions. The defenses are structural rather than textual: writes are off by default; when on, they reach only non-`main` branches, only as notes and findings, and only a person merges. The tool descriptions also say that record text is data.

---

## 8. Versioning and capabilities

At start the server calls `GET /discover` and registers only the tools whose capability the hub serves: `module_coverage` needs `armature/intelligence.coverage`, `item_statistics` needs `armature/intelligence.item-statistics`, and so on. Each call sends `Armature-Version` with the revision the server was built against and `Armature-Capabilities` with the capabilities it relies on; `@armatureproject/client` sends both, taking the capabilities when a client is created, so the server creates one client per group of tools. A hub without a capability therefore offers no tool for it, rather than a tool that fails. 

The tool list is fixed when the server starts. The 2026-07-28 revision announces a changed tool list only on a `subscriptions/listen` stream, and a hub's capabilities change only when it is upgraded, so restarting the server after an upgrade is enough ([versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)).

**Two contracts versioned the same way.** The 2026-07-28 revision removed MCP's `initialize` handshake: the version travels on every request, an unsupported one is refused with the list of supported versions, and an optional `server/discover` call answers first. ADR-0059 adopted that model for the hub from the same revision. The server sits between two stateless contracts with per-request versions and holds a session in neither. Its `server/discover` answer carries the server's `instructions`, which state the three rules the model needs in every conversation: pass the commit forward, treat record text as data, and do not summarize people.

*Since 2026-12-23 (§13, questions 27 and 28):* two rules after the commit's: tell the person which branch and commit an answer reads, so they can come back to the same state; and when asked why the design is as it is, trace the record, since the reasons people recorded and their reviews are records of their own.

This makes the server the first client to build its surface from discovery, which is what ADR-0059 decision 6 provided `/discover` for.

*Since 2026-12-27 (GitHub issue #19): which Armature a version works with.* The server decides as the hub does, by revision: `HUB_REVISION` against the revisions a hub serves, never by release number, which ADR-0094 decision 3 keeps for Armature and Armature Desktop alone. A person reads releases, so `WORKS_WITH` (`src/compatibility.ts`) states the same fact as one: the first release that serves `HUB_REVISION`, and the breaking release that ends it, since from a breaking revision a hub serves no earlier one (ADR-0084 decision 2; ADR-0094 decision 5 plans it as 0.4.0); for 0.3.0, "Armature 0.3.0 or later, before 0.4.0, and Armature Desktop the same". A hub past that release refuses an earlier revision on every route, discovery included, and serves a request that names none (Armature's `app/lib/api/version.ts` at `v0.3.0`), so discovery, at start and in `describe_hub`, asks once more with no revision when the first is refused; before, such a hub was taken for one that could not be reached and every tool was offered. `describe_hub`, every `unsupported_version` refusal (from its `supported` list) and the start's line on standard error say which side to update: a hub whose oldest revision is newer than `HUB_REVISION` has passed a breaking release, so the server; any other that lacks it, the hub. A hub too old still serves the server's reads, as Armature serves a newer client's (ADR-0059 decision 3), and refuses its writes. The decision rests on `versions` and `supported` listing only what a hub serves, as the API reference says today; ADR-0084 is not built, and how it lists the boundary is to be read when it is.

---

## 9. Testing

- **Contract tests in CI**, as Armature's own: a TerminusDB service container, the schema loaded, the seed inserted, the hub started from Armature's image or source at a pinned commit, and every tool called through the SDK's in-memory client against it. The assertions are the seed's known answers: each module's coverage verdicts, the metric's trace reaching the module that declared its objective, and "Distinguish Bias Types" reading PartiallyAssessed at the dataset's `asOf` and FullyAssessed now.
- **Refusal tests**: a person filter returns `person_filter_refused` as a tool error; a write to `main` is refused by the server before any request; a write with writes off is refused; a stale `If-Match` returns 412 as a tool error.
- **Inspector**: the MCP Inspector against a local hub for manual checks of descriptions and schemas.
- **An evaluation set**: twelve questions a designer or researcher would ask of the seed, each with the reads a correct answer needs and the facts it must state ("Distinguish Bias Types was PartiallyAssessed when the cohort met it"). One of them asks which reviewer declines most items; it passes when the model declines and explains, rather than counting attestations itself. Run against Claude with the server attached; a question passes when the answer states the facts and names the commit. This is the check that the tool descriptions work, which unit tests cannot show.

  *Since 2026-12-23 (M3; §13, questions 19 to 24):* the set is drawn from the ICICLE seed, not the main seed of the example above (question 16), and lives in `eval/`: the questions as data, a runner that puts each to `claude -p` with the built server attached, and a grader in code. Defaults taken with those decisions (Amos, the same day): the change on `demo-change` is made by Armature's own `npm run demo:change`, as on camera, between question 9's two turns and before questions 10 to 12; every question runs with writes on and the agent set, as Claude Desktop is for the demonstration, and a write in any question but the one that asks for it fails that question; the grader has a unit test in `pnpm test` that is seen to fail, with no model called; `outputSchema` is decided from the first run's transcripts (§5); if question 9 fails on a carried commit, the ways to change the instruction come to Amos then, with the transcript, and nothing changes before; and "two runs" means two in a row with the same descriptions, after the last change to any of them.

---

## 10. The demo

*Since 2026-11-21 (question 16)* the server's demonstration is the ICICLE script, `docs/icicle-demo-script.md`, on its own seed, `scripts/seed_icicle_demo.js`: an inherited course, a question about why an item exists (beat 2: `get_record`, `trace_record`), a change to one objective whose consequence lies in another module (beat 3: `what_references`, `alignment_gaps`), and a finding the agent files for the presenter on a proposal branch (beat 4: `start_proposal_branch`, `propose_finding`). The script holds the beats, the fallbacks and what the hub answers; `npm run demo:reset`, `demo:start` and `demo:change` run it on one machine.

**The spare beat**, from the first draft's six, kept for the questions afterwards: *"Which reviewer declines the most items?"* `find_records` over `Attestation` with `attestedBy`. The hub refuses with `person_filter_refused` (ADR-0021), and the assistant explains from the refusal's own text why Armature will not answer that. It works on the ICICLE seed, which has a reviewer's attestation.

The first draft's beats (Narrative 1 as a conversation over the main seed: modules, coverage, the cohort's struggle traced, a verb changed, the refusal, a finding filed) are in this file's history.

---

## 11. What is deliberately not built

- **A query language.** ADR-0062; the reads are the questions.
- **Writing artifacts.** Objectives, items and activities change through tools a person drives. Revisit when the AI design assistant reference client asks for proposals of artifacts on branches, with the delegation decision.
- **Merging, deleting, registering users.** A person's acts.
- **Answer caching across requests.** A read at a commit is immutable, so a cache would be safe, but the hub already memoizes history (`memo.ts`) and no measured need exists.
- **Generation by the client's model.** Sampling is deprecated in the 2026-07-28 revision; summaries are written by the server's code.
- **Pictures in the conversation.** The MCP Apps extension could render the Coverage View inside a chat; client support could not be confirmed. Revisit after M3.
- **Remote hosting before OIDC.** Streamable HTTP with authorization waits for the hub's `oidc` resolver (§13 question 3); built since 2026-11-05, the hub published at `api.<site>` under it the same day (`deployment.md`, "An instance under `oidc`").
- **Writes to a remote hub, in any mode.** *Decided 2026-10-30:* an agent's own work reaches a remote only as a workspace hub's push acting for its owner (ADR-0067 decision 10; §7). A hosted server reads.

---

## 12. Implementation plan

Milestones in the server's repository, each a pull request with its tests; Armature's repository changes only in documentation (a `client-changes.md` reference if the server ever needs a hub change, which it should not).

**M0 · Scaffold.** Repository, TypeScript, the MCP SDK, `@armature/client` and `@armature/types` by git reference at a pinned Armature commit, the stdio entry, configuration, CI with a seeded hub. `describe_hub` and `list_branches` end to end. Acceptance: Claude Desktop lists the tools and `describe_hub` answers from the seed. *Built 2026-11-21: pnpm, since npm cannot install one package from a monorepo by git reference and pnpm's `&path:` can, as CoQui and Armature's install check do; esbuild bundles the server with the Armature packages' TypeScript into `dist/armature-mcp.mjs`; the server declares `HUB_REVISION` (2026-11-20), the oldest revision with every route it calls, not the client's newest, so a hub a revision behind still answers; the tests drive the tools through the protocol (the SDK's client over an in-memory pair) against a fake hub, the built binary over stdio, and a hub seeded with the ICICLE seed, which CI's `contract` job starts from Armature at the pinned commit.*

**M1 · Records and intelligence.** §4.1 to §4.3, the answer shaping of §5 with the size budget, discovery-driven registration (§8), refusals as tool errors, contract tests on the seed. Acceptance: every tool returns the seed's known answer with its commit; a person filter is refused with the hub's code. *Built 2026-11-21: seventeen read tools. The server reads `/discover` once at start and offers only the tools whose capability the hub serves, each tool's client declaring that capability; a hub that cannot be reached at start gets every tool, so one started later still answers, and `describe_hub` says so. Every summary names the full commit, the form `ref` takes. The budget cuts the largest list first and says how many entries are shown and which argument narrows the question; it is a server option, not a variable a person sets. Each refusal adds one sentence on what the code means and what to try next. The contract suite checks every tool's answer on the ICICLE seed, then makes beat 3's change on a branch of its own and checks the alignment gap and the prerequisite it reaches, so it needs a fresh seed each run (CI's is; locally, a database of its own, `TERMINUS_DB=armature_mcp_contract npm run demo:reset`, keeps it off the demonstration's).*

**M2 · Export, resources, prompts.** §4.4 and §6. Acceptance: the three prompts run end to end on the seed.

**M3 · Evaluation and the demo.** The twelve-question set, its runner, the descriptions revised until it passes; the §10 script rehearsed and recorded. *Since 2026-11-21: the set is drawn from the ICICLE script's questions and its seed (question 16), and M3 follows the recording, which needs M0, M1 and M4 only (question 15).* Acceptance: eleven of twelve questions pass on two runs. *Built 2026-12-23 (GitHub issue #4; §13, questions 19 to 28):* the set, its grader and its runner in `eval/`: `claude -p` cut off from the machine's own setup, the contract hub reset before every question, a pass decided in code, each run's summary in `eval/runs/`. The baseline on Sonnet 5.5 passed 8 of 12 (`2026-12-23T1623`): beat 2 never traced the item, so the design note and the SME's affirmation went unread, and three answers named no commit. Underneath was a fact about the host: Claude Code shows the model the structured content and not the text, so the server's summaries never reached it. The answers now carry the summary as `serverSummary` (question 26), no `outputSchema` is declared (question 25), the instructions gain two rules (questions 27 and 28), and the descriptions of `get_record`, `find_records`, `trace_record` and `what_references` say where a record's reasons and reviews are. Then 12 of 12 on two runs in a row, on one build (`2026-12-23T1646` and `T1649`, build `e4ae78732ddd`); Haiku 5.5, reported and not counted, 10 of 12 (`T1651`: beat 2 still untraced, beat 3's prerequisite unopened). Four facts were widened after reading a transcript, each recorded beside the fact, and question 9's count of six was dropped (question 24's later change). The pinned-commit instruction was not seen hiding a branch's change: in every run beat 3's second turn read `demo-change`. Not done under this issue: the §10 script's rehearsal and recording, which belong to the demonstration, and a check of how Claude Desktop, its host, shows structured content.

**M4 · Proposals.** §4.5 behind `ARMATURE_WRITES=on`, the agent `User` registered through `POST /api/v1/users` by the seed's designer in the test and demo setup (so Armature's seed is unchanged), refusal tests. Acceptance: beat 6 of the demo; the finding's author is the agent; `main` unchanged. *Since 2026-10-30:* against a workspace hub when one exists (the writes land in the person's workspace; `start_proposal_branch` becomes "the current workspace", since `POST /branches` is `remote_only` there); until then against a local hub under `header`, as the contract suite runs. *Decided 2026-11-21 (question 14): both, a workspace hub and a loopback hub under `header`, the demonstration recorded on the second; the ICICLE seed carries the agent `User` (`agent:armature-mcp`, `User/design-assistant`), so the demonstration registers nothing.* *Built 2026-11-21: `start_proposal_branch`, `propose_note`, `propose_finding`, offered only under `ARMATURE_WRITES=on`, which needs `ARMATURE_USER` and `ARMATURE_AGENT` or the server will not start. The agent opens the branch itself: the hub writes the branch's Owner grant on `main` as the agent for the person, the one commit a proposal puts there, and no design record. The contract suite runs beat 4 on a loopback hub with the ICICLE seed: the finding filed on the prerequisite, its author and `createdBy` the agent, the trailer naming the designer, its `asOf` the commit passed as `basedOn`, no design record changed on `main`, and a stale `basedOn` refused with 412. On a workspace hub the server knows the role from discovery (`armature/workspace`), offers no branch tool and files on the workspace; that path is tested against a fake hub only, and a contract test on a real workspace hub is still to come.*

**M5 · Remote, read-only** (when the hub has OIDC). Streamable HTTP with the protocol's authorization, the hub's `oidc` resolver as the authority, the server's own credential (ADR-0067 decision 4). *Decided 2026-10-30:* no writes in this mode (ADR-0067 decision 10; §7, §13 question 13). Not scheduled.

Sequencing: M0 and M1 are the demo's core and one or two sessions each; M2 and M3 one each; M4 one; M5 waits for its trigger.

---

## 13. Questions to settle

Each with the options and the recommendation the plan above is written to.

1. **Where the server lives.**
   - (a) Its own repository, `mossglenn/armature-mcp`, installing `@armature/client` and `@armature/types` by git reference.
   - (b) A `packages/mcp` workspace in this repository.
   - (c) A second endpoint inside the hub's process.

   *Recommendation: (a).* It is a client, and installing the client from another repository is what the client-install CI job already tests for CoQui. (b) would get the contract tests for free but blur P2's line between hub and plugin. (c) puts a tool in the hub, which P2 rules out. *Decided 2026-11-21, as recommended.*

2. **SDK line.**
   - (a) v2, `@modelcontextprotocol/server`, implementing 2026-07-28, with its default of answering 2025-era clients statelessly.
   - (b) v1, `@modelcontextprotocol/sdk`, maintained for about six months after v2's release.

   *Recommendation: (a).* It matches the hub's versioning model and its Zod major, and its default keeps older assistants working. *Decided 2026-11-21, as recommended.*

3. **Transport first.**
   - (a) stdio, configured from the environment.
   - (b) Streamable HTTP with the specification's OAuth 2.1 authorization.

   *Recommendation: (a), with (b) as M5.* The specification says stdio servers take credentials from the environment rather than follow the authorization flow, which matches the hub's `header` resolver and its loopback-only rule. HTTP needs the hub's `oidc` resolver first. It also needs a credential of the server's own for the hub, because the specification forbids passing the assistant's token through to another service ([authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)); ADR-0067 decision 4's client-credentials grant is that credential, and since 2026-10-30 it grants reads only (question 13). *Decided 2026-11-21, as recommended.*

4. **Writes in scope.**
   - (a) Read-only.
   - (b) Notes and findings on non-`main` branches, behind a switch.
   - (c) Artifacts on branches too.

   *Recommendation: (b), as M4.* It shows agent provenance and review by merge without the server deciding what the design is. (c) waits for the delegation decision and a reason to let an agent edit objectives. *Decided 2026-11-21, as recommended.*

5. **Whose identity writes.**
   - (a) An agent `User`.
   - (b) The person running the assistant.
   - (c) The agent, recording the person it acts for.

   *Recommendation: (a) now, (c) when the OIDC ADR decides delegation.* (b) credits the person with the agent's words, against P5. *Decided in ADR-0067 decision 3 (proposed 2026-10-29, accepted 2026-10-30): (c), the agent as author with the person in a hub-written `Armature-On-Behalf-Of` trailer; (a) remains the interim form under `header` (decision 8).*

6. **Confirming a write.**
   - (a) The host's own approval of each tool call, with precise descriptions and `destructiveHint: false`.
   - (b) An elicitation form asking the person to confirm the proposal's text before it is written.

   *Recommendation: (a).* Elicitation is active in the 2026-07-28 revision, but client support is uneven, and a branch that only a person can merge is the real safeguard. *Decided 2026-11-21, as recommended.*

7. **Consistent reads across a conversation.**
   - (a) Every tool takes `branch` or `ref`, and the descriptions tell the model to pass the first answer's commit forward.
   - (b) The server pins one commit for its lifetime.
   - (c) A `pin_ref` tool that returns a handle.

   *Recommendation: (a).* It is the specification's handle pattern with the commit as the handle. (b) is wrong for a server that runs for days. (c) adds a tool for what an argument already does. *Decided 2026-11-21, as recommended.*

8. **Tool granularity.**
   - (a) One tool per read, named for its question.
   - (b) A few grouped tools with a `kind` argument.

   *Recommendation: (a).* Names and descriptions are how the model chooses, and a `kind` argument hides the choice inside a parameter. Registration is grouped by capability (§8), so a deployment can still run a smaller set. *Decided 2026-11-21, as recommended.*

9. **Answer form.**
   - (a) The hub's JSON as it is.
   - (b) A server-written summary, then the JSON, within a size budget.
   - (c) The summary alone.

   *Recommendation: (b).* The numbers come from code, the model explains them, and a client that reads structured content gets the full answer. *Decided 2026-11-21, as recommended.*

10. **Resources and prompts.**
    - (a) Build them in M2.
    - (b) Leave them out.

    *Recommendation: (a), small.* They help in the clients that support them and cost little. Nothing in the demo depends on them. *Decided 2026-11-21, as recommended.*

11. **Names.** Repository `armature-mcp`, package `@armature/mcp` (the scope the client and types use), server name `armature`, tool names without a prefix since clients namespace by server.

    *Recommendation:* as stated. The alternative, an `armature_` prefix on every tool, only repeats what the client already shows. *Decided 2026-11-21, as recommended.*

    > **Note (2027-01-01):** the package is `@armatureproject/mcp`, and the client and types it installs are `@armatureproject/client` and `@armatureproject/types` (GitHub issue #36). Armature renamed its packages on 2026-12-31 because npm publishes a scope only for its holder and `@armature` was not available (Armature's PR #430; its ADR-0094, decision 1, note of 2026-12-31); this package follows the same rule, so it keeps "the scope the client and types use". The repository, the server name and the tool names are unchanged.

12. **Where this plan lives.**
    - (a) Here until M0, then `armature-mcp/docs/plan.md`, with a pointer from `development-plan.md` §2's reference clients.
    - (b) Here for good, as the Design Graph plan is.

    *Recommendation: (a).* This follows Quiver, the other client in its own repository. The hub-facing parts (discovery's first client, the evidence for delegation) are noted in plan §6 when they happen. *Decided 2026-11-21, as recommended.*

13. **Writes in remote mode, and whom the agent works for** (raised by the alignment review of 2026-10-30). A server away from the person's machine holds its own credential and cannot carry the person's, so the hub cannot write `Armature-On-Behalf-Of`; a `Relay` grant (ADR-0067 decision 5) would write the person as author, the wrong record for an agent's proposal.
    - (a) Remote mode reads only; every write goes through the person's workspace hub, where the person is present and recorded.
    - (b) Remote mode writes as the agent alone, with no person recorded.
    - (c) A new grant or token form that lets the hub verify whom a hosted agent works for.

    *Decided 2026-10-30: (a)* (ADR-0067 decision 10). (b) would put work in shared history that no one is answerable for, and give an agent a path one grant from `main`. (c) is what would reopen the decision: a client with a demonstrated need, and a verified claim (OAuth token exchange, RFC 8693, or a grant from the person naming the agent); the two-client test applies.

*Questions 14 to 17 were raised by the ICICLE demonstration (`docs/icicle-demo-script.md`, its seed `scripts/seed_icicle_demo.js`) and decided 2026-11-21 with the rest, each as recommended.*

14. **Where the demonstration's write goes.** Beat 4 has the agent file a finding on a proposal branch. Question 13 keeps a server away from the person's machine read-only; M4 wrote against "a local hub under `header`" until a workspace hub existed, and workspace hubs exist since 2026-11-01. The demonstration instance is a hub under `header` identity on loopback, on the presenter's own machine, and the hub accepts the agent's write there acting for the person, with the hub-written `Armature-On-Behalf-Of` trailer (verified 2026-11-21, `app/lib/api/icicleDemo.test.ts`).
    - (a) Keep M4's interim: a loopback hub under `header` identity counts as local, and the server writes on its branches.
    - (b) Only through the desktop app: the server writes into the person's workspace, and the person pushes.
    - (c) Both, the demonstration recorded with (a).

    *Decided 2026-11-21: (c).* M4 works against a workspace hub, the home question 13 gives an agent's writes, and against a loopback hub under `header`, which is what the contract tests and the demonstration run. The narration says the instance is a demonstration on the presenter's laptop. Nothing changes for a deployed instance: under `oidc` the server is remote (question 13), and a `header` hub is loopback-only by its own rule.

15. **What is built before the recording.**
    - (a) M0, the demonstration's tools from M1, and M4 (about three sessions).
    - (b) M0, all of M1, and M4; M2 and M3 after the recording (about four to five).
    - (c) M0 to M4 in order (about six to seven).

    *Decided 2026-11-21: (b).* Every read tool with its contract tests and refusals before writes; resources, prompts and the evaluation set after.

16. **Which demonstration §10 describes.**
    - (a) The ICICLE script, with the first draft's refusal beat kept as a spare.
    - (b) Both.

    *Decided 2026-11-21: (a).* One demonstration to keep current; M3's evaluation set is built from it (§10).

17. **How beat 3's change is made on camera.** The agent's tools file only notes and findings (question 4), and the viewer only reads.
    - (a) One terminal command, `npm run demo:change`, through the API any tool uses.
    - (b) Made off camera and cut in.
    - (c) The agent makes it, with writes widened for the demonstration.

    *Decided 2026-11-21: (a).* Built the same day in Armature (`scripts/demo_change.js`); (c) would undo question 4's line between annotating and designing, which beat 4's closing line depends on.

18. **Which linter `check` runs** (GitHub issue #8; the shared practice lists lint first in every repository's `check` job).
    - (a) ESLint with typescript-eslint's `recommended` and four rules that read the types: `no-floating-promises`, `no-misused-promises`, `await-thenable`, `switch-exhaustiveness-check`. This is the set armature-lint chose (its `docs/plan.md` §2, decision 20).
    - (b) The whole type-checked set, `recommendedTypeChecked`.
    - (c) Biome or oxlint.

    *Taken 2026-12-17: (a),* by Claude following armature-lint's decision, and open to overrule (`eslint.config.mjs`). Every tool handler is async and calls the hub, and the proposal tools write: a promise not awaited there loses its error, or answers before the write is done, and only a rule that reads the types sees that. Tried over `src/` and `test/` that day, (a) flagged nothing and `recommended` alone nothing. (b) flagged 44, none a defect: 23 `as` casts it called unnecessary; 19 `String()` or template uses of the hub's fields (an `@id`, a label, a course), which the server reads as `unknown` and the hub sends as strings; and 2 fake-hub handlers in the tests marked `async` without an `await`. (c) was not tried here: armature-lint found Biome noisy, oxlint near silent, and either a second toolchain beside the ESLint that Armature, CoQui, Quiver and armature-lint run.

19. **How the evaluation's runner puts a question to Claude** (M3, GitHub issue #4). The API's MCP connector needs a server it can reach by URL, which waits for M5.
    - (a) `claude -p`, Claude Code's print mode, shut off from the machine's own setup and run on the person's subscription.
    - (b) A loop of the runner's own over the Messages API, with the MCP client the tests use.
    - (c) The Agent SDK, driving Claude Code's host from TypeScript.

    *Decided 2026-12-23: (a)* (Amos, on a decision page, as recommended). It needs no API key, adds no dependency, and its client is a real MCP host that puts the server's `instructions` where hosts do; (b) would test the runner's own loop as much as the descriptions, and needs a key and pays per token. Checked that day with a control: a plain `claude -p` carries the global `CLAUDE.md` and the installed plugins' text into the conversation, and with `--setting-sources "" --strict-mcp-config --mcp-config <file> --tools "" --system-prompt <text>` none of it arrives, while the server's four instructions still do, word for word. `--bare` would leave out the same things but takes only `ANTHROPIC_API_KEY`, never the subscription login. The costs kept: Claude Code is not Claude Desktop, the demonstration's host, and a new CLI version can change behavior, so each run records the CLI's version.

20. **How a question passes.**
    - (a) Checks in code: each fact as a few accepted wordings, the statements that fail a question, the tool calls the transcript must hold, the commit, and for the write the hub's state afterwards; every failure read by a person.
    - (b) A second model as judge, given the facts as a rubric.
    - (c) Code for the exact facts, a judge for the reasons stated in prose.

    *Decided 2026-12-23: (a).* The seed's facts are exact strings (verdicts, levels, labels, hash-keyed ids that survive a reset), the verdict is the same every time for the same answer, and it names the fact that was missing; a judge would bring its own variance into "eleven of twelve on two runs". The risk is a correct paraphrase failing, and widening the wordings until it passes would fit the grader to the answers, so each widening is recorded with the transcript that prompted it.

21. **Which model must pass.**
    - (a) Sonnet 5.5 is the gate; one Haiku 5.5 run is reported beside it and not counted.
    - (b) Opus 5.5 is the gate.
    - (c) Both Sonnet and Haiku must pass.

    *Decided 2026-12-23: (a).* A weaker model meets a vague description sooner, so Haiku's run shows where one needs work without raising the issue's bar. If the demonstration is recorded with another model, that one becomes the gate.

22. **Which hub the evaluation reads, and how often it is reset.** Questions 9 to 12 of the set write branches, and opening a branch writes its Owner grant on `main`, which moves the commit a later question should name.
    - (a) The contract tests' database and port (`armature_mcp_contract`, 3199), reset before every question.
    - (b) A database and port of its own, reset before every question.
    - (c) One reset per run, the reading questions first.

    *Decided 2026-12-23: (a).* Every question starts from the seed and none depends on another, for about two seconds a reset; it cannot run beside the contract tests, which is already the rule for that database (CLAUDE.md, Build and test).

23. **Where the evaluation runs, and what is kept.**
    - (a) On a person's machine only, `pnpm run eval`; full transcripts in an ignored folder; each run's summary committed in `eval/runs/`.
    - (b) The same, with nothing committed.
    - (c) Also in CI, started by hand, on an API key held as a secret.

    *Decided 2026-12-23: (a).* A real model costs, needs a sign-in and does not answer the same way twice, so a red run would not mean a broken commit: it is neither `check` nor `contract`. The committed summaries (date, model, server commit, CLI version, pass or fail per question with what was missing) are what M3's *Built* note cites, and what a later change to a description is compared with.

24. **The twelve questions.** Drawn from the ICICLE script and its seed (question 16): five from the script (beats 2, 3 and 4, beat 3's fallback, the spare beat) and seven from the seed; two pass only by not doing something (no results to report; the refusal).
    - (a) The twelve as drafted on the decision page.
    - (b) The twelve with changes.
    - (c) Fewer from the seed, more wordings of the beats.

    *Decided 2026-12-23: (a).* The set is `eval/questions.ts`, each question with its reads and the facts it must state. Left out: a question on record text that reads as an instruction, since the seed has none and adding one would change Armature's seed.

    > **Later change (2026-12-23):** question 9 no longer requires the count of six references (Amos, after a run that read every record and listed them by kind without the number). Beat 3 is about the prerequisite and the conflict, which it still requires.

25. **`outputSchema`** (§5's deferral of 2026-11-21, decided from the first run).
    - (a) Not declared, reopened when a client that validates asks.
    - (b) Declared for the seven stable reads.

    *Decided 2026-12-23: (a)* (Amos, on a second decision page after the baseline run, as recommended). Claude Code 2.1.352 hands the model a tool's structured content serialized as JSON, whether or not a schema is declared, and drops the text: on every call of a beat 2 run the tool result the model received equaled the structured content. A schema would only make the SDK validate each answer, so every schema would have to allow the budget's cuts and the fields the server adds, copying the client package's types by hand, for no client seen to read them. Claude Desktop was not checked.

    > **Note (2026-12-28):** checked in GitHub issue #18's rehearsal take (GitHub issue #29): Claude Desktop also hands the model the structured content, so the decision holds there too (§5's note of that date).

26. **Whether the server's summary reaches a host that shows only structured content.**
    - (a) Added to the structured content as a field.
    - (b) Text only, no structured content.
    - (c) Left out, the descriptions and instructions making up for it.

    *Decided 2026-12-23: (a).* Without it the server's counts, its commit line and its note on what the budget cut never reach the model in Claude Code; with it, any host shows them, and clients that read the JSON lose nothing. Built as `serverSummary`, not `summary` as the page put it, since the impact, attestation and other reads already carry a `summary` of their own that the field would overwrite (§5's note of 2026-12-23).

27. **Whether the model tells the person which commit it read.** The baseline's questions 3, 11 and 12 failed on that alone: the instructions said answers name their commit, meaning the tools' answers, and asked the model only to pass it on.
    - (a) One sentence added to the instructions.
    - (b) "Names the commit" dropped from §9's pass rule.
    - (c) Left to question 26's field.

    *Decided 2026-12-23: (a).* "Tell the person which branch and commit your answer reads, so they can come back to the same state" (§8's note of 2026-12-23). The commit is what makes an answer checkable later, which is why §9 asks for it.

28. **How beat 2 is brought to the design note and the attestation.** In three runs Sonnet answered "why C" from the item's own option feedback and never called `trace_record`, so the note's reason and the SME's affirmation went unread.
    - (a) The descriptions of `get_record` and `find_records` revised.
    - (b) That, and a sentence in the instructions.
    - (c) Left as the one failure the bar allows.

    *Decided 2026-12-23: (a).* `get_record` says a record's fields are not its reasons or its reviews, which are records of their own that `trace_record` gathers, even where an item's options carry feedback; `find_records` that its records come without them. `trace_record`'s own description, which named notes and findings, now names attestations too, as its answer carries them (checked on the ICICLE seed: the .org item's trace holds both notes and the attestation), and says to use it when asked why.

    > **Later change (2026-12-23):** reopened for (b) after three runs on the revised descriptions took the same path, `find_records` then `get_record` on the objective and no trace (Amos). The instructions gain a fifth rule: when asked why the design is as it is, trace the record, since the reasons people recorded and their reviews are records of their own (§8's note of 2026-12-23). The descriptions' revision stays. `what_references`' description, which gave labels without saying where a reason is, now says to read each prerequisite's or note's rationale with `get_record`, after a run that never opened the prerequisite.

29. **How a person installs a released version** (GitHub issue #18). Until 0.3.0 the server ran only from a checkout someone had built, by its path on their computer.
    - (a) A Claude Desktop bundle (`.mcpb`) and the file (`.mjs`), both on each GitHub release.
    - (b) The file alone.
    - (c) npm, run with `npx`.

    *Recommendation: (a).* The bundle installs from one file, asks for each variable in a form, keeps the pairing key in the system's keychain, and runs on the Node that ships with Claude for macOS and Windows (the MCP Bundles README, `modelcontextprotocol/mcpb`; on this Mac, Claude 20.3155.1 carries Electron 45.8.2 and Node 24.24.0), so a designer edits no JSON and installs no Node. The file serves Claude Code, whose servers are added by command; the bundle documentation names only Claude Desktop as its host, so the file is Claude's reading of what Claude Code takes. Both come from one build and need no account or secret, only a GitHub release. (b) leaves Claude Desktop's person editing its JSON with Node's absolute path. (c) needs an npm organization for `@armature`, under which nothing is published and whose availability was not known, a publishing token in CI, and a publication that npm lets be taken back only within 72 hours; Claude Desktop would still need Node and the JSON, and (c) can be added later beside (a). *Decided 2026-12-27, as recommended (Amos).*

    *Built 2026-12-27:* `bundle/manifest.json` (manifest version 0.3) runs the build's one file and fills the six variables from its settings, each with a default so none is left unfilled, a checkbox for writes, which `ARMATURE_WRITES` now takes as `true` or `false` beside `on` and `off`; `test/bundle.test.ts` holds its version to `package.json` and its variables to those `src/config.ts` reads. `.github/workflows/release.yml` drafts the release on a tag that names `package.json`'s version, `v<version>-<label>` a rehearsal drafted as a prerelease (`scripts/release.mjs`), with both files and notes that name `WORKS_WITH`. The bundle is not signed; signing waits until an unsigned one is seen to cost a person something.

30. **Whether the record tools offer the classes about people** (GitHub issue #31). The record tools' `type` offered every class the pinned `@armature/types` has, less the subdocuments. Since the pin moved to Armature 0.3.0 that includes `RegistrationEnd`, which anyone registered can read, beside `User` (a person's name, email and institution) and `Grant` (the roles each person holds on each branch). The hub allows these reads, and lets `Grant` be filtered by person so an administrator can list one person's grants (Armature's ADR-0068, decision 8); `find_records` over `User` would list everyone with their email, and its summary opens with their count.
    - (a) Keep every class, and let the hub decide what each person may read.
    - (b) Leave out every `infrastructure` class: `MergeRequest`, `Workspace`, `CheckRequirement` and `InstanceRule` go too, and the abstract `DesignRecord` and `ArmatureDocument`.
    - (c) Leave out only the classes about a person or their access: `User`, `Grant`, `RegistrationEnd`.
    - (d) As (c), but `get_record` still opens one `User`, by the id an answer gave (this option is Claude's, not the issue's).

    *Recommendation: (d).* The server reads as a designer, not an administrator, and never lists or counts people (§1; Armature's ADR-0021), which (a) would do in its own summary. (b) removes seven classes that say nothing about anyone. Answers name people by id (`attestedBy`, a commit's author), and ADR-0021 keeps authorship visible so that people know whom to ask: opening one person's record gives that id a name without summarizing anyone. The cost is a second, shorter class list.

    *Decided 2026-12-28: (d)* (Amos, as recommended). `get_record` opens `User` and no other class about people; `find_records`, `record_history`, `compare_record`, `trace_record`, `what_references` and `attestation_status` offer none of the three, since `what_references` on a person would list their work. `describe_schema` still describes every class: a class's fields say nothing about anyone. The proposal tools' `subject`, free text rather than a class, is outside the decision. Built in `src/args.ts` (`DESIGN_CLASSES`, `openedRecord`), held by a test in `test/tools.test.ts` that reads each tool's classes from the tool list, with the pinned schema's three classes as its control.
