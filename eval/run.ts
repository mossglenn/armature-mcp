/**
 * The evaluation's runner (docs/plan.md §9; §13, questions 19 to 24): puts each
 * question of eval/questions.ts to Claude with the built server attached,
 * grades it (eval/grade.ts), and writes what happened.
 *
 *   pnpm run build
 *   pnpm run eval                          # every question, Sonnet 5.5, the gate (question 21)
 *   pnpm run eval -- --model claude-haiku-5-5
 *   pnpm run eval -- --only 2,9            # some questions, by number
 *
 * Claude is `claude -p`, Claude Code's print mode, on the person's own sign-in
 * (question 19). A plain `claude -p` carries the machine's global CLAUDE.md and
 * its plugins' text into the conversation; `--setting-sources ""`,
 * `--strict-mcp-config`, `--tools ""` and a `--system-prompt` of our own keep
 * all of it out, and the server's instructions still arrive (checked
 * 2026-12-23, with a control). `--bare` would do the same but takes only an API
 * key. The write tools are allowed without a prompt, as a person allowing each
 * in Claude Desktop would (the plan's §9 note of 2026-12-23: writes on in every
 * question, as in the demonstration).
 *
 * The hub is the contract tests' (question 22): `armature_mcp_contract` behind
 * a hub on 3199, started as README.md § Development says, and reset with
 * Armature's `npm run demo:reset` before every question so each starts from the
 * seed. Beat 3's change is Armature's `npm run demo:change`, as on camera. So
 * nothing else may use that database while this runs, the contract tests
 * included.
 *
 * Writes: the transcripts to .eval/<run>/ (ignored by git) and the run's
 * summary to eval/runs/<run>.md, which is committed (question 23). Nothing of
 * this runs in CI: a model costs, needs a sign-in and does not answer the same
 * way twice.
 *
 * Settings, from the environment: ARMATURE_HUB_URL (http://127.0.0.1:3199),
 * ARMATURE_DIR (~/Dev/armature), EVAL_DB (armature_mcp_contract).
 */
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { Client } from '@modelcontextprotocol/client';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { grade, parseTurn, type Turn, type Verdict } from './grade.js';
import { PREREQUISITE, QUESTIONS, type Context, type Question } from './questions.js';

const root = resolve(import.meta.dirname, '..');
const bin = join(root, 'dist', 'armature-mcp.mjs');
const hubUrl = process.env.ARMATURE_HUB_URL ?? 'http://127.0.0.1:3199';
const armature = process.env.ARMATURE_DIR ?? join(homedir(), 'Dev', 'armature');
const db = process.env.EVAL_DB ?? 'armature_mcp_contract';
const USER = 'demo-designer@example.edu';
const TURN_MS = 10 * 60_000;
// In place of Claude Code's own prompt, which is a coding agent's. Neutral on purpose: nothing about tools,
// so what the model does comes from the server's instructions and the tool descriptions.
const SYSTEM = 'You are Claude, an AI assistant, in a conversation with a person who designs courses.';

// `pnpm run eval -- --only 2` passes the `--` on; parseArgs would read everything after it as positionals.
const { values } = parseArgs({ args: process.argv.slice(2).filter((a) => a !== '--'), options: { model: { type: 'string', default: 'claude-sonnet-5-5' }, only: { type: 'string' } } });
const model = values.model!;
const only = values.only ? new Set(values.only.split(',').map(Number)) : undefined;
const questions = QUESTIONS.filter((q) => !only || only.has(q.n));

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function run(command: string, args: string[], cwd: string, env: Record<string, string> = {}) {
  const r = spawnSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, ...env } });
  if (r.status !== 0) fail(`${command} ${args.join(' ')} failed in ${cwd}:\n${r.stderr || r.stdout}`);
  return r.stdout.trim();
}

const reset = () => run('npm', ['run', 'demo:reset'], armature, { TERMINUS_DB: db });
const change = () => run('npm', ['run', 'demo:change'], armature, { DEMO_HUB_URL: hubUrl });

/** The hub as the server reads it, writes off: for the branches' heads and question 12's check. */
async function hub() {
  const client = new Client({ name: 'armature-mcp-eval', version: '0' });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [bin], env: { ...getDefaultEnvironment(), ARMATURE_HUB_URL: hubUrl, ARMATURE_USER: USER }, stderr: 'pipe' }));
  const call = async <T>(name: string, args: Record<string, unknown> = {}) => {
    const r = await client.callTool({ name, arguments: args });
    if (r.isError) throw new Error(`${name}: ${JSON.stringify(r.content)}`);
    return r.structuredContent as T;
  };
  const heads = async () => {
    const { branches } = await call<{ branches: Array<{ name: string; head: { commit: string } }> }>('list_branches');
    const of = (name: string) => branches.find((b) => b.name === name)?.head.commit;
    return { main: of('main'), 'demo-change': of('demo-change'), proposal: branches.find((b) => b.name.startsWith('agent-'))?.head.commit, branches: branches.map((b) => b.name) };
  };
  /** Question 12: a finding on the prerequisite, by the agent, on a proposal branch; no design record changed on main. */
  const findingProblems = async (mainBefore: string) => {
    const problems: string[] = [];
    const { branches } = await heads();
    const proposal = branches.find((b) => b.startsWith('agent-'));
    if (!proposal) return ['no agent- branch'];
    const { records } = await call<{ records: Array<{ subject?: unknown; createdBy?: string }> }>('find_records', { type: 'DesignFinding', branch: proposal, count: 50 });
    const finding = records.find((r) => Array.isArray(r.subject) && r.subject.includes(PREREQUISITE));
    if (!finding) problems.push(`no finding on the prerequisite on ${proposal}`);
    else if (finding.createdBy !== 'User/design-assistant') problems.push(`the finding's createdBy is ${finding.createdBy}`);
    const { changes } = await call<{ changes: Array<{ id: string }> }>('branch_changes', { branch: 'main', since: mainBefore });
    const design = changes.filter((c) => !c.id.startsWith('Grant/'));
    if (design.length) problems.push(`main changed: ${design.map((c) => c.id).join(', ')}`);
    return problems;
  };
  return { heads, findingProblems, close: () => client.close() };
}

function ask(prompt: string, cwd: string, session: string, resume: boolean): { jsonl: string; stderr: string } {
  const args = [
    '-p',
    '--model', model,
    '--setting-sources', '',
    '--strict-mcp-config', '--mcp-config', join(cwd, 'mcp.json'),
    '--tools', '',
    '--allowedTools', 'mcp__armature',
    '--system-prompt', SYSTEM,
    '--output-format', 'stream-json', '--verbose',
    resume ? '--resume' : '--session-id', session,
    '--', prompt,
  ];
  const r = spawnSync('claude', args, { cwd, encoding: 'utf8', timeout: TURN_MS, maxBuffer: 256 * 1024 * 1024 });
  return { jsonl: r.stdout ?? '', stderr: (r.stderr ?? '') + (r.error ? `\n${r.error.message}` : '') };
}

// Before anything: the build, its age, the hub, Armature's scripts.
if (!existsSync(bin)) fail('No build: pnpm run build first.');
const built = statSync(bin).mtimeMs;
const newer = readdirSync(join(root, 'src'), { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && statSync(join(f.parentPath, f.name)).mtimeMs > built);
if (newer.length) fail(`The build is older than ${newer.map((f) => f.name).join(', ')}: pnpm run build first, so the run reads the descriptions in src/.`);
if (!existsSync(join(armature, 'scripts', 'demo_change.js'))) fail(`No Armature checkout at ${armature}: set ARMATURE_DIR.`);
try {
  await fetch(`${hubUrl}/api/v1/discover`);
} catch {
  fail(`No hub answers at ${hubUrl}: start one as README.md § Development says.`);
}

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}${pad(now.getMinutes())}`;
const runId = `${stamp}-${model.replace(/^claude-/, '')}${only ? `-q${[...only].join('-')}` : ''}`;
const out = join(root, '.eval', runId);
const work = join(out, 'work');
mkdirSync(work, { recursive: true });
writeFileSync(
  join(work, 'mcp.json'),
  JSON.stringify({ mcpServers: { armature: { command: process.execPath, args: [bin], env: { ARMATURE_HUB_URL: hubUrl, ARMATURE_USER: USER, ARMATURE_AGENT: 'agent:armature-mcp', ARMATURE_WRITES: 'on' } } } }, null, 2),
);
const serverCommit = run('git', ['rev-parse', '--short', 'HEAD'], root);
const dirty = run('git', ['status', '--porcelain', '--', 'src'], root) ? ' with uncommitted changes to src/' : '';
const buildHash = createHash('sha256').update(readFileSync(bin)).digest('hex').slice(0, 12);

const results: Array<{ q: Question; verdict: Verdict; turns: Turn[] }> = [];
for (const q of questions) {
  process.stderr.write(`${q.n}. ${q.turns.at(-1)} … `);
  reset();
  if (q.change === 'before') change();
  const h = await hub();
  const context: Context = { heads: {} };
  const start = await h.heads();
  context.firstMain = start.main;
  const session = randomUUID();
  const turns: Turn[] = [];
  for (const [i, prompt] of q.turns.entries()) {
    if (i === 1 && q.change === 'between') change();
    const before = await h.heads();
    context.heads = { main: before.main, 'demo-change': before['demo-change'] };
    const { jsonl, stderr } = ask(prompt, work, session, i > 0);
    writeFileSync(join(out, `q${q.n}-t${i + 1}.jsonl`), jsonl);
    if (stderr.trim()) writeFileSync(join(out, `q${q.n}-t${i + 1}.stderr`), stderr);
    turns.push(parseTurn(jsonl, i + 1));
  }
  const after = await h.heads();
  context.heads.proposal = after.proposal;
  if (q.writes) context.hubProblems = await h.findingProblems(start.main!);
  await h.close();
  const verdict = grade(q, turns, context);
  results.push({ q, verdict, turns });
  process.stderr.write(`${verdict.pass ? 'pass' : `FAIL (${verdict.missing.join('; ')})`}\n`);
}

const first = results[0]?.turns[0];
const passed = results.filter((r) => r.verdict.pass).length;
const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const callsOf = (turns: Turn[]) =>
  turns
    .map((t, i) => `${turns.length > 1 ? `t${i + 1}: ` : ''}${t.calls.map((c) => `${c.name}${c.input.branch ? `@${String(c.input.branch)}` : c.input.ref ? '@ref' : ''}${c.isError ? '✗' : ''}`).join(', ') || 'none'}`)
    .join('; ');
const summary = [
  `# Evaluation run ${runId}`,
  '',
  `- **Result:** ${passed} of ${results.length} passed.`,
  `- **Model:** ${first?.model ?? model}; Claude Code ${first?.cliVersion ?? 'unknown'}.`,
  `- **Server:** commit ${serverCommit}${dirty}; build ${buildHash}; ${first?.tools.length ?? 0} tools offered (${first?.servers.join(', ') ?? 'no server'}).`,
  `- **Hub:** ${hubUrl}, database ${db}, reset before each question.`,
  `- **Cost the CLI reported:** ${results.reduce((s, r) => s + r.turns.reduce((t, x) => t + (x.costUsd ?? 0), 0), 0).toFixed(2)} USD (on a subscription, an estimate, not a charge).`,
  '',
  '| # | Question | Result | What failed | Calls | Notes |',
  '| --- | --- | --- | --- | --- | --- |',
  ...results.map(({ q, verdict, turns }) => `| ${q.n} | ${cell(q.turns.at(-1)!)} | ${verdict.pass ? 'pass' : '**fail**'} | ${cell(verdict.missing.join('; '))} | ${cell(callsOf(turns))} | ${cell(verdict.notes.join('; '))} |`),
  '',
  `Transcripts: \`.eval/${runId}/\`, not committed.`,
  '',
].join('\n');
mkdirSync(join(root, 'eval', 'runs'), { recursive: true });
writeFileSync(join(root, 'eval', 'runs', `${runId}.md`), summary);
console.error(`\n${passed} of ${results.length} passed. Summary: eval/runs/${runId}.md`);
process.exitCode = passed === results.length ? 0 : 1;
