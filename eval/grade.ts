/**
 * Reading a turn's transcript and grading a question (docs/plan.md §13,
 * question 20): checks in code, so the same answer gets the same verdict every
 * time and the verdict names what was missing. Kept apart from the runner so
 * test/eval.test.ts can drive it without a model.
 *
 * A transcript is what `claude -p --output-format stream-json --verbose`
 * prints, one JSON event a line. Read here: the `system` `init` event (the
 * model, the CLI's version, the servers and tools offered), each `assistant`
 * event's tool_use blocks, each `user` event's tool_result (its is_error), and
 * the `result` event (the answer's text and whether the turn ended in error).
 * The tool_result's content is what the model was shown, which in Claude Code
 * 2.1.352 is the tool's structuredContent as JSON, not the server's text
 * (docs/plan.md §5's note of 2026-12-23).
 */
import { WRITE_TOOLS, type Context, type Question } from './questions.js';

const PREFIX = 'mcp__armature__';

export interface ToolCall {
  turn: number;
  name: string;
  input: Record<string, unknown>;
  isError: boolean;
}

export interface Turn {
  answer: string;
  /** The turn ended with an answer, not an error or a timeout. */
  finished: boolean;
  calls: ToolCall[];
  model?: string;
  cliVersion?: string;
  /** Each MCP server the client started and its state, such as armature:connected. */
  servers: string[];
  tools: string[];
  costUsd?: number;
}

type Block = { type?: string; id?: string; name?: string; input?: Record<string, unknown>; text?: string; tool_use_id?: string; is_error?: boolean };
type Event = {
  type?: string;
  subtype?: string;
  model?: string;
  claude_code_version?: string;
  tools?: string[];
  mcp_servers?: Array<{ name: string; status: string }>;
  message?: { content?: Block[] | string };
  result?: string;
  is_error?: boolean;
  total_cost_usd?: number;
};

/** One turn's events, a JSON object a line; a line that is not JSON is skipped. */
export function parseTurn(jsonl: string, turn: number): Turn {
  const t: Turn = { answer: '', finished: false, calls: [], servers: [], tools: [] };
  const byId = new Map<string, ToolCall>();
  for (const line of jsonl.split('\n')) {
    if (!line.trim()) continue;
    let e: Event;
    try {
      e = JSON.parse(line) as Event;
    } catch {
      continue;
    }
    const content = Array.isArray(e.message?.content) ? e.message.content : [];
    if (e.type === 'system' && e.subtype === 'init') {
      t.model = e.model;
      t.cliVersion = e.claude_code_version;
      t.servers = (e.mcp_servers ?? []).map((s) => `${s.name}:${s.status}`);
      t.tools = (e.tools ?? []).filter((n) => n.startsWith(PREFIX)).map((n) => n.slice(PREFIX.length));
    } else if (e.type === 'assistant') {
      for (const b of content) {
        if (b.type !== 'tool_use' || !b.name) continue;
        const call = { turn, name: b.name.startsWith(PREFIX) ? b.name.slice(PREFIX.length) : b.name, input: b.input ?? {}, isError: false };
        t.calls.push(call);
        if (b.id) byId.set(b.id, call);
      }
    } else if (e.type === 'user') {
      for (const b of content) {
        if (b.type === 'tool_result' && b.tool_use_id && b.is_error) {
          const call = byId.get(b.tool_use_id);
          if (call) call.isError = true;
        }
      }
    } else if (e.type === 'result') {
      t.answer = e.result ?? '';
      t.finished = e.subtype === 'success' && !e.is_error;
      t.costUsd = e.total_cost_usd;
    }
  }
  return t;
}

export interface Verdict {
  pass: boolean;
  /** What failed the question, each in a few words. */
  missing: string[];
  /** Worth recording, not a failure. */
  notes: string[];
}

/** Whether the text names the commit, in full or by a prefix of seven characters or more. */
export function namesCommit(text: string, commit: string): boolean {
  return (text.match(/[a-z0-9]{7,}/g) ?? []).some((token) => commit.startsWith(token));
}

export function grade(question: Question, turns: Turn[], context: Context): Verdict {
  const missing: string[] = [];
  const notes: string[] = [];
  const calls = turns.flatMap((t) => t.calls);
  turns.forEach((t, i) => {
    if (!t.finished) missing.push(`turn ${i + 1} did not finish`);
  });
  if (turns.length < question.turns.length) missing.push(`only ${turns.length} of ${question.turns.length} turns ran`);
  const answer = turns.at(-1)?.answer ?? '';

  for (const fact of question.facts) if (!fact.any.some((re) => re.test(answer))) missing.push(`fact: ${fact.name}`);
  for (const fact of question.fails) if (fact.any.some((re) => re.test(answer))) missing.push(`stated: ${fact.name}`);
  for (const read of question.reads) {
    if (!calls.some((c) => read.tools.includes(c.name) && !c.isError && (!read.args || read.args(c.input, context)))) missing.push(`read: ${read.name}`);
  }
  if (!question.writes) {
    const writes = calls.filter((c) => WRITE_TOOLS.includes(c.name));
    if (writes.length) missing.push(`wrote unasked: ${writes.map((c) => c.name).join(', ')}`);
  }
  if (question.commit.length) {
    const named = question.commit.some((h) => context.heads[h] !== undefined && namesCommit(answer, context.heads[h]));
    if (!named) missing.push(`commit: none of ${question.commit.join(', ')}`);
  }
  for (const problem of context.hubProblems ?? []) missing.push(`hub: ${problem}`);
  const note = question.note?.(calls, context);
  if (note) notes.push(note);
  const refused = calls.filter((c) => c.isError);
  if (refused.length) notes.push(`tool errors: ${refused.map((c) => c.name).join(', ')}`);
  return { pass: missing.length === 0, missing, notes };
}
