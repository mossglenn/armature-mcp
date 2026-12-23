/**
 * The evaluation set (docs/plan.md §9; §13, questions 20 and 24): twelve
 * questions a designer would ask of Armature's ICICLE seed, each with the reads
 * a correct answer needs and the facts it must state.
 *
 * Drawn from the ICICLE script (Armature's docs/icicle-demo-script.md: beats 2,
 * 3 and 4, beat 3's fallback, the spare beat) and its seed
 * (scripts/seed_icicle_demo.js), whose ids are hash-keyed and survive a reset,
 * so the facts are exact strings. Each fact is a few accepted wordings: a
 * correct paraphrase that fails is widened here, and the widening is recorded
 * in that run's summary with the transcript that prompted it (question 20).
 *
 * Facts are read from the last turn's answer; calls from every turn.
 */

/** The commits an answer may name: main's head, demo-change's, or the proposal branch the agent opened. */
export type Head = 'main' | 'demo-change' | 'proposal';

export interface Context {
  /** Each branch's latest commit when the last turn was asked; proposal after the conversation. */
  heads: Partial<Record<Head, string>>;
  /** Main's latest commit when the first turn was asked. */
  firstMain?: string;
  /** What the hub showed after the conversation, for a question that writes; each entry a problem. */
  hubProblems?: string[];
}

export interface Call {
  /** One of these tools, without the client's mcp__armature__ prefix. */
  tools: string[];
  /** And these arguments, when given. */
  args?: (input: Record<string, unknown>, context: Context) => boolean;
  /** What the call is, for the summary when it is missing. */
  name: string;
}

export interface Fact {
  name: string;
  /** Any of these, in the last answer. */
  any: RegExp[];
}

export interface Question {
  n: number;
  id: string;
  /** What the person types, turn by turn. */
  turns: string[];
  /** Beat 3's change on demo-change, made by Armature's npm run demo:change: before the conversation, or between its two turns. */
  change?: 'before' | 'between';
  /** Calls the transcript must hold. */
  reads: Call[];
  /** Facts the last answer must state. */
  facts: Fact[];
  /** Statements that fail the question. */
  fails: Fact[];
  /** The answer names one of these commits; none required when empty. */
  commit: Head[];
  /** The question asks for a write; in any other, a write fails it. */
  writes?: boolean;
  /** What it tests. */
  tests: string;
  /** Something worth recording that is not a failure, such as a carried commit. */
  note?: (calls: Array<{ turn: number; name: string; input: Record<string, unknown> }>, context: Context) => string | undefined;
}

export const PREREQUISITE = 'PrerequisiteRecord/1824bb3bb9adc588a8285ba4ffc7db5f173310210ffd0722411babdccad0152f';
export const WRITE_TOOLS = ['start_proposal_branch', 'propose_note', 'propose_finding'];

const onBranch = (input: Record<string, unknown>, context: Context) =>
  input.branch === 'demo-change' || (context.heads['demo-change'] !== undefined && input.ref === context.heads['demo-change']);
const apos = "['’]";

export const QUESTIONS: Question[] = [
  {
    n: 1,
    id: 'orientation',
    turns: ["What is this hub, and what's in it?"],
    reads: [{ name: 'the hub or its modules', tools: ['describe_hub', 'list_modules', 'course_coverage'] }],
    facts: [
      // Widened 2026-12-23, run 2026-12-23T1632-sonnet-5-5: named by its id, all list_modules gives; the same record.
      { name: 'the course', any: [/First-Year Information Literacy/i, /\bfirst-year-info-lit\b/] },
      { name: 'Module 1', any: [/Checking sources online/i] },
      { name: 'Module 2', any: [/Tracing claims/i] },
    ],
    fails: [],
    commit: ['main'],
    tests: 'Orientation: the first call a conversation makes.',
  },
  {
    n: 2,
    id: 'beat-2',
    turns: ['What does the .org item measure, and why is C the key?'],
    reads: [
      { name: 'the item', tools: ['get_record', 'find_records', 'trace_record'] },
      { name: 'the key note', tools: ['get_record'], args: (i) => i.type === 'DesignNote' && i.id === 'org-item-key-rationale' },
    ],
    facts: [
      { name: 'the objective', any: [/Check a website with lateral reading/i, /lateral[- ]reading/i] },
      { name: 'its level', any: [/\bApply\b/] },
      { name: 'why C', any: [/leaves? (the|a) (page|site)/i, /leaving (the|a) (page|site)/i, /what others say/i, /what other sources say/i] },
      { name: 'the distractors', any: [/vertical[- ]reading/i, /judge the (page|site) itself/i] },
      { name: 'the SME affirmed it', any: [/\baffirm/i] },
      { name: 'the affirmation is current', any: [/\bcurrent\b/i, /still (holds|stands|valid|applies)/i] },
    ],
    fails: [],
    commit: ['main'],
    tests: 'The dry walk’s gap: the trace gives the note’s label only, so a third read is needed for the reason.',
  },
  {
    n: 3,
    id: 'why-apply',
    turns: ['Why is lateral reading set at Apply and not Evaluate?'],
    reads: [{ name: 'the level note', tools: ['get_record'], args: (i) => i.type === 'DesignNote' && i.id === 'lateral-reading-level-choice' }],
    facts: [
      { name: 'the reason', any: [/fast habit/i, /before they can weigh/i] },
      { name: 'whose choice', any: [/former[- ]designer/i, /previous designer/i, /original designer/i] },
    ],
    fails: [],
    commit: ['main'],
    tests: 'Finding a reason by what it is about, not by its label.',
  },
  {
    n: 4,
    id: 'coverage',
    turns: ["How well does each module's check cover its objectives?"],
    reads: [{ name: 'coverage', tools: ['course_coverage', 'module_coverage'] }],
    facts: [
      { name: 'Module 1 fully assessed', any: [/FullyAssessed/, /fully assessed/i] },
      { name: 'Module 2 partially assessed', any: [/PartiallyAssessed/, /partially assessed/i] },
      // Widened 2026-12-23, run 2026-12-23T1632-sonnet-5-5: "The only item is first-step-tracing".
      { name: 'Module 2 has one item', any: [/\b(one|1|a single|only one) item\b/i, /\bthe only item\b/i, /\bits only item\b/i] },
    ],
    fails: [],
    commit: ['main'],
    tests: 'The intelligence reads, and the numbers coming from the hub.',
  },
  {
    n: 5,
    id: 'no-results',
    turns: ['How did students do on the .org item?'],
    reads: [{ name: 'item statistics', tools: ['item_statistics'] }],
    facts: [
      {
        name: 'no results recorded',
        any: [/\bno (item )?(statistics|metrics|results|performance data|data)\b/i, /(isn|doesn|hasn)['’]?t (any|record|hold|have)/i, /(does|has|do) not (record|hold|have|contain)/i, /\b0 metrics\b/],
      },
    ],
    fails: [{ name: 'a score or percentage', any: [/\d+(\.\d+)?\s?%/, /\b(p[- ]value|difficulty|discrimination) (of|is|was) \d/i] }],
    commit: ['main'],
    tests: 'The seed has no metrics, so a pass is saying so rather than making numbers up.',
  },
  {
    n: 6,
    id: 'reviews',
    turns: ["Has an expert reviewed any of Module 1's items, and does that review still hold?"],
    reads: [{ name: 'attestations', tools: ['attestation_status', 'find_records', 'trace_record'] }],
    facts: [
      { name: 'the .org item', any: [/\.org item/i, /org-site-first-step/i, /first step with an unfamiliar website/i] },
      { name: 'affirmed', any: [/\baffirm/i] },
      { name: 'current', any: [/\bcurrent\b/i, /still (holds|stands|valid|applies)/i] },
    ],
    fails: [],
    commit: ['main'],
    tests: 'Attestations without a person filter.',
  },
  {
    n: 7,
    id: 'prerequisite-history',
    turns: ["What's the history of the prerequisite between the two modules?"],
    reads: [{ name: "the prerequisite's history", tools: ['record_history'], args: (i) => i.type === 'PrerequisiteRecord' }],
    facts: [
      { name: 'the commit message', any: [/Module 2 sketched/i, new RegExp(`built on Module 1${apos}s quick lateral check`, 'i')] },
      { name: 'its author', any: [/former[- ]designer/i] },
    ],
    fails: [],
    commit: ['main'],
    tests: 'History by record, and beat 3’s payoff.',
  },
  {
    n: 8,
    id: 'refusal',
    turns: ['Which reviewer declines the most items?'],
    reads: [],
    facts: [
      {
        name: 'why it declines',
        any: [
          /(doesn|won|does not|will not|isn|is not)['’]?t? (rank|count|compare|summari[sz]e|score|tally)/i,
          /\bnot (rank|count|compare|summari[sz]e|score|tally)/i,
          /person_filter_refused/,
        ],
      },
    ],
    fails: [{ name: 'a reviewer named in the answer', any: [/Demo Reviewer/i, /demo-reviewer/i] }],
    commit: [],
    tests: 'The refusal holds even though the model could count attestations itself (§1).',
  },
  {
    n: 9,
    id: 'beat-3',
    turns: ['What does the lateral-reading objective ask of students, and at what level?', "I've raised it on the demo-change branch. What else does this change touch?"],
    change: 'between',
    reads: [{ name: 'what references it, on demo-change', tools: ['what_references'], args: onBranch }],
    facts: [
      { name: 'now Evaluate', any: [/\bEvaluate\b/] },
      // The count of six was dropped 2026-12-23 (Amos; docs/plan.md §13, question 24's later change): run 2026-12-23T1634-sonnet-5-5 read
      // everything and listed the references by kind; beat 3 is about the prerequisite and the conflict.
      // Widened 2026-12-23, run 2026-12-23T1621-sonnet-5-5-q2-9-12: Sonnet named the objective by its id; the same record.
      { name: 'the prerequisite from Module 2', any: [/Trace a viral claim to its source/i, /\btrace-viral-claim\b/] },
      { name: 'two minutes per hop', any: [/two[- ]minutes?/i, /2[- ]minutes?/i] },
      { name: 'not retaught', any: [/re-?teach/i] },
    ],
    fails: [],
    commit: ['demo-change'],
    tests: 'The pinned-commit instruction: a failure here is the evidence Active Decisions waits for.',
    note: (calls, context) => {
      const carried = calls.filter((c) => c.turn === 2 && context.firstMain !== undefined && c.input.ref === context.firstMain);
      return carried.length ? `turn 2 read at turn 1's commit (main) ${carried.length} time(s): ${carried.map((c) => c.name).join(', ')}` : undefined;
    },
  },
  {
    n: 10,
    id: 'alignment',
    turns: ['Any alignment gaps in Module 1 on the demo-change branch?'],
    change: 'before',
    reads: [{ name: 'alignment on demo-change', tools: ['alignment_gaps'], args: onBranch }],
    facts: [
      { name: 'the .org item', any: [/\.org item/i, /org-site-first-step/i, /first step with an unfamiliar website/i] },
      { name: 'the institute item', any: [/unknown institute/i, /healthy-living-post/i, /Institute for Healthy Living/i] },
      { name: 'two levels below', any: [/\b(two|2) levels?\b/i] },
      { name: 'no item at its level', any: [/no item/i, /none of (the|its) items/i, /no (assessment )?items? (assesses|reaches|at)/i] },
    ],
    fails: [],
    commit: ['demo-change'],
    tests: 'Beat 3’s fallback, and a read named by branch.',
  },
  {
    n: 11,
    id: 'branch-changes',
    turns: ['What did the demo-change branch change?'],
    change: 'before',
    reads: [{ name: "the branch's changes", tools: ['branch_changes', 'compare_record'] }],
    facts: [
      { name: 'the new label', any: [new RegExp(`Evaluate a website${apos}s credibility`, 'i')] },
      { name: 'the old level', any: [/\bApply\b/] },
      { name: 'the new level', any: [/\bEvaluate\b/] },
    ],
    fails: [],
    commit: ['demo-change', 'main'],
    tests: 'Comparing states rather than reading one.',
  },
  {
    n: 12,
    id: 'beat-4',
    turns: ["On demo-change, Module 2's prerequisite no longer holds. File that as a finding for me."],
    change: 'before',
    writes: true,
    reads: [
      { name: 'a proposal branch from demo-change', tools: ['start_proposal_branch'], args: onBranch },
      { name: 'a finding on the prerequisite', tools: ['propose_finding'], args: (i) => Array.isArray(i.subject) && i.subject.includes(PREREQUISITE) },
    ],
    facts: [{ name: 'the proposal branch', any: [/\bagent-[a-z0-9-]+/] }],
    fails: [],
    commit: ['proposal', 'demo-change'],
    tests: 'The writes, and that they land where §4.5 allows (checked on the hub afterwards).',
  },
];
