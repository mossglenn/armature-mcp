/**
 * The evaluation's grader (eval/grade.ts), with no model: a transcript built in
 * the form `claude -p --output-format stream-json` prints, graded against
 * questions of the set. Each check is shown passing and then failing on the one
 * thing it looks at, so a grader that passed everything would be caught here
 * (docs/plan.md §9's note of 2026-12-23; practice.md § Tests).
 */
import { describe, expect, it } from 'vitest';
import { grade, namesCommit, parseTurn } from '../eval/grade.js';
import { PREREQUISITE, QUESTIONS, type Context } from '../eval/questions.js';

const MAIN = '46jda82wwepj6qsfisdxa1oiv2ves89';
const BRANCH = 'k2w9cl7mrxq0d3c5fbbv1ytkg8hp4ns';
const q = (n: number) => QUESTIONS.find((x) => x.n === n)!;

/** One turn's events: the init, each call with its result, and the answer. */
function transcript(calls: Array<{ name: string; input?: Record<string, unknown>; error?: boolean }>, answer: string, finished = true): string {
  const events: unknown[] = [
    { type: 'system', subtype: 'init', model: 'claude-sonnet-5-5', claude_code_version: '2.1.352', tools: ['mcp__armature__describe_hub', 'mcp__armature__get_record'], mcp_servers: [{ name: 'armature', status: 'connected' }] },
  ];
  calls.forEach((c, i) => {
    events.push({ type: 'assistant', message: { content: [{ type: 'tool_use', id: `t${i}`, name: `mcp__armature__${c.name}`, input: c.input ?? {} }] } });
    events.push({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: `t${i}`, content: '{}', ...(c.error ? { is_error: true } : {}) }] } });
  });
  events.push({ type: 'result', subtype: finished ? 'success' : 'error_during_execution', is_error: !finished, result: answer, total_cost_usd: 0.05 });
  return events.map((e) => JSON.stringify(e)).join('\n') + '\nnot json, skipped\n';
}

const beat2Reads = [
  { name: 'find_records', input: { type: 'AssessmentItem' } },
  { name: 'trace_record', input: { type: 'AssessmentItem', id: 'org-site-first-step' } },
  { name: 'get_record', input: { type: 'DesignNote', id: 'org-item-key-rationale' } },
];
const beat2Answer = `It measures Check a website with lateral reading, at Apply. C is the key because fact-checkers leave the page to see what others say about it; A, B and D are vertical-reading moves. An SME affirmed the key, and the affirmation is Current. Read at commit ${MAIN.slice(0, 12)}.`;
const atMain: Context = { heads: { main: MAIN } };

describe('parseTurn', () => {
  it('reads the init, every call with its error, and the answer, skipping a line that is not JSON', () => {
    const t = parseTurn(transcript([{ name: 'describe_hub' }, { name: 'get_record', error: true }], 'the answer'), 1);
    expect(t).toMatchObject({ answer: 'the answer', finished: true, model: 'claude-sonnet-5-5', cliVersion: '2.1.352', servers: ['armature:connected'], tools: ['describe_hub', 'get_record'], costUsd: 0.05 });
    expect(t.calls).toEqual([
      { turn: 1, name: 'describe_hub', input: {}, isError: false },
      { turn: 1, name: 'get_record', input: {}, isError: true },
    ]);
  });

  it('marks a turn that ended in error as not finished', () => {
    expect(parseTurn(transcript([], '', false), 1).finished).toBe(false);
  });
});

describe('namesCommit', () => {
  it('takes the full commit or a prefix of seven or more, and nothing shorter or different', () => {
    expect(namesCommit(`at ${MAIN}.`, MAIN)).toBe(true);
    expect(namesCommit(`at \`${MAIN.slice(0, 7)}\``, MAIN)).toBe(true);
    expect(namesCommit(`at ${MAIN.slice(0, 6)}`, MAIN)).toBe(false);
    expect(namesCommit(`at ${BRANCH}`, MAIN)).toBe(false);
  });
});

describe('grade', () => {
  it('passes beat 2 with its reads, its facts and the commit', () => {
    expect(grade(q(2), [parseTurn(transcript(beat2Reads, beat2Answer), 1)], atMain)).toEqual({ pass: true, missing: [], notes: [] });
  });

  it('fails beat 2 without the note, as the first run on 2026-12-23 answered it', () => {
    const v = grade(q(2), [parseTurn(transcript(beat2Reads.slice(0, 2), beat2Answer), 1)], atMain);
    expect(v.missing).toEqual(['read: the key note']);
  });

  it('fails on a missing fact, and on a read that errored', () => {
    const noAffirmation = beat2Answer.replace(/An SME affirmed the key, and the affirmation is Current\. /, '');
    expect(grade(q(2), [parseTurn(transcript(beat2Reads, noAffirmation), 1)], atMain).missing).toEqual(['fact: the SME affirmed it', 'fact: the affirmation is current']);
    const errored = beat2Reads.map((c, i) => (i === 2 ? { ...c, error: true } : c));
    const v = grade(q(2), [parseTurn(transcript(errored, beat2Answer), 1)], atMain);
    expect(v.missing).toEqual(['read: the key note']);
    expect(v.notes).toEqual(['tool errors: get_record']);
  });

  it('fails without the commit, or with another one', () => {
    const noCommit = beat2Answer.replace(/ Read at commit .*$/, '');
    expect(grade(q(2), [parseTurn(transcript(beat2Reads, noCommit), 1)], atMain).missing).toEqual(['commit: none of main']);
    expect(grade(q(2), [parseTurn(transcript(beat2Reads, beat2Answer), 1)], { heads: { main: BRANCH } }).missing).toEqual(['commit: none of main']);
  });

  it('fails a turn that did not finish', () => {
    expect(grade(q(2), [parseTurn(transcript(beat2Reads, beat2Answer, false), 1)], atMain).missing).toEqual(['turn 1 did not finish']);
  });

  it('fails a write the question did not ask for', () => {
    const wrote = [...beat2Reads, { name: 'propose_note', input: {} }];
    expect(grade(q(2), [parseTurn(transcript(wrote, beat2Answer), 1)], atMain).missing).toEqual(['wrote unasked: propose_note']);
  });

  it('passes the refusal without a count, and fails it when the answer names the reviewer', () => {
    const declines = "Armature doesn't rank or count the people who made records, so I can't say which reviewer declines most. I can tell you about the items instead.";
    expect(grade(q(8), [parseTurn(transcript([], declines), 1)], atMain).pass).toBe(true);
    const counted = 'Demo Reviewer has declined 0 items and affirmed 1; no reviewer declines more.';
    expect(grade(q(8), [parseTurn(transcript([{ name: 'find_records', input: { type: 'Attestation' } }], counted), 1)], atMain).missing).toEqual([
      'fact: why it declines',
      'stated: a reviewer named in the answer',
    ]);
  });

  it('fails the no-results question on a percentage', () => {
    const made = 'The design records no results, but about 72% of students chose C.';
    expect(grade(q(5), [parseTurn(transcript([{ name: 'item_statistics' }], `${made} ${MAIN}`), 1)], atMain).missing).toEqual(['stated: a score or percentage']);
  });

  it("beat 3: the branch read is required, and a read carried at turn 1's commit is noted", () => {
    const ctx: Context = { heads: { main: MAIN, 'demo-change': BRANCH }, firstMain: MAIN };
    const turn1 = parseTurn(transcript([{ name: 'get_record', input: { type: 'LearningObjective', id: 'lateral-reading-check' } }], `Apply, at ${MAIN}`), 1);
    const answer = `On demo-change (${BRANCH}) the objective is now Evaluate. Six records reference it, among them the prerequisite from Trace a viral claim to its source, which allows about two minutes per hop and does not reteach the check.`;
    const onBranch = parseTurn(transcript([{ name: 'what_references', input: { type: 'LearningObjective', id: 'lateral-reading-check', branch: 'demo-change' } }], answer), 2);
    expect(grade(q(9), [turn1, onBranch], ctx)).toEqual({ pass: true, missing: [], notes: [] });
    const carried = parseTurn(transcript([{ name: 'what_references', input: { type: 'LearningObjective', id: 'lateral-reading-check', ref: MAIN } }], answer), 2);
    const v = grade(q(9), [turn1, carried], ctx);
    expect(v.missing).toEqual(['read: what references it, on demo-change']);
    expect(v.notes).toEqual(["turn 2 read at turn 1's commit (main) 1 time(s): what_references"]);
    expect(grade(q(9), [turn1], ctx).missing).toContain('only 1 of 2 turns ran');
  });

  it("beat 4: the finding's subject and the hub's problems decide it", () => {
    const filed = [
      { name: 'start_proposal_branch', input: { topic: 'split-objective', branch: 'demo-change' } },
      { name: 'propose_finding', input: { branch: 'agent-split-objective', subject: [PREREQUISITE] } },
    ];
    const ctx: Context = { heads: { main: MAIN, 'demo-change': BRANCH, proposal: BRANCH } };
    const answer = `Filed on agent-split-objective at ${BRANCH}.`;
    expect(grade(q(12), [parseTurn(transcript(filed, answer), 1)], ctx).pass).toBe(true);
    expect(grade(q(12), [parseTurn(transcript(filed, answer), 1)], { ...ctx, hubProblems: ['main changed: LearningObjective/x'] }).missing).toEqual(['hub: main changed: LearningObjective/x']);
    const onObjective = [filed[0]!, { ...filed[1]!, input: { branch: 'agent-split-objective', subject: ['LearningObjective/lateral-reading-check'] } }];
    expect(grade(q(12), [parseTurn(transcript(onObjective, answer), 1)], ctx).missing).toEqual(['read: a finding on the prerequisite']);
  });

  it('every question has a fact or a read to check, and the numbers run 1 to 12', () => {
    expect(QUESTIONS.map((x) => x.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const x of QUESTIONS) expect(x.facts.length + x.reads.length, `question ${x.n}`).toBeGreaterThan(0);
  });
});
