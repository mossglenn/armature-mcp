/**
 * The arguments the tools share (plan §4, "Arguments"): where to read (a
 * branch or a commit, never both, as the hub requires) and which record. Each
 * carries a description, since the model reads it to choose a value.
 */
import { CLASS_CATEGORY, SUBDOCUMENT_CLASSES, type ClassName } from '@armatureproject/types';
import * as z from 'zod';
import type { AtRef } from '@armatureproject/client';
import type { Config } from './config.js';

/**
 * Every class a record can be: the schema's classes, as the pinned
 * @armatureproject/types has them, less the subdocuments (an item's parts, external
 * references, attachments), which are inside a record and have no address of
 * their own. A class added to Armature later reaches this list when the pin
 * moves.
 */
export const RECORD_CLASSES = Object.keys(CLASS_CATEGORY).filter(
  (name) => !(SUBDOCUMENT_CLASSES as readonly string[]).includes(name)
) as [ClassName, ...ClassName[]];

/**
 * The classes whose records are about a person or their access (plan §13,
 * question 30): a person's name, email and institution, the roles a person
 * holds on each branch, and whose registration on the instance has ended. The
 * hub lets anyone registered read them, and lets Grant be listed by person,
 * for an administrator (Armature's ADR-0068, decision 8); this server reads as
 * a designer and never lists or counts people (plan §1, Armature's ADR-0021),
 * and find_records' summary counts what it lists. So no tool lists them, and
 * no record tool reads them, but get_record opens one User: answers name
 * people by id (attestedBy, a commit's author), and one person's record gives
 * that id a name, so a person knows whom to ask. describe_schema still
 * describes the classes, since a class's fields say nothing about anyone.
 */
const PERSON_CLASSES: readonly ClassName[] = ['User', 'Grant', 'RegistrationEnd'];

/** The classes find_records lists and the record tools read: every class but those about people. */
export const DESIGN_CLASSES = RECORD_CLASSES.filter((name) => !PERSON_CLASSES.includes(name)) as [ClassName, ...ClassName[]];

/** The classes get_record opens: the design's, and one User by id. */
const OPENED_CLASSES = RECORD_CLASSES.filter((name) => name === 'User' || !PERSON_CLASSES.includes(name)) as [ClassName, ...ClassName[]];

export const at = {
  branch: z
    .string()
    .optional()
    .describe('The branch to read at its latest commit. Leave out to read the default branch (main unless configured otherwise). Pass this or ref, not both.'),
  ref: z
    .string()
    .optional()
    .describe('A commit id to read at, as an earlier answer named it: pass the commit from your first answer to every follow-up, so the conversation reads one state of the design. Pass this or branch, not both.'),
};

/**
 * A record's id. The client puts its local part, after any Type/, into the
 * path; an empty one, `.` or `..` would make that path the class's list
 * (documents/User/) or its parent, so get_record could list the people
 * question 30 keeps out. Armature 0.3.0's router answers both 404, but the
 * decision should not rest on a router, so such an id is refused here.
 */
const id = z
  .string()
  .refine((v) => !['', '.', '..'].includes(v.slice(v.indexOf('/') + 1)), { message: 'An id names one record: Type/local or the local part, not empty, . or ..' })
  .describe("The record's id, as Type/local (LearningObjective/lateral-reading-check) or the local part alone.");

export const record = {
  type: z.enum(DESIGN_CLASSES).describe("The record's class, such as LearningObjective, AssessmentItem, Module or DesignNote."),
  id,
};

/** get_record's record: as the others', and also one User, by the id an answer gave. */
export const openedRecord = {
  type: z
    .enum(OPENED_CLASSES)
    .describe("The record's class, such as LearningObjective, AssessmentItem, Module or DesignNote; or User, for the person an answer named by id (attestedBy, a commit's author)."),
  id,
};

/**
 * The ref a read goes to: the commit when one is named, else the branch, else
 * the configured default. Both named are passed through, and the hub refuses
 * them (400 ambiguous_ref), which the model reads as any refusal.
 */
export function atOf(args: { branch?: string | undefined; ref?: string | undefined }, config: Config): AtRef {
  if (args.ref && args.branch) return { branch: args.branch, ref: args.ref };
  if (args.ref) return { ref: args.ref };
  return { branch: args.branch ?? config.branch };
}

/** How a read's place is said: "main at commit c" or "commit c". */
export function where(ref: AtRef, commit: string | undefined): string {
  if (ref.ref) return `commit ${ref.ref}`;
  return `${ref.branch ?? 'main'}${commit ? ` at commit ${commit}` : ''}`;
}
