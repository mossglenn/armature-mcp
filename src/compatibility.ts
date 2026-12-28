/**
 * Which Armature this server works with (GitHub issue #19; plan §8).
 *
 * The server decides as the hub does, by API revision and capability, never by
 * release number (Armature's ADR-0059; ADR-0094 decision 3 leaves tools out of
 * the compatibility number): it sends HUB_REVISION and reads the revisions a
 * hub serves. WORKS_WITH is the same fact for a person, who knows releases and
 * not revisions: the first release that serves HUB_REVISION, and the breaking
 * release that ends it, since from a breaking revision a hub serves no earlier
 * one (ADR-0084 decision 2; ADR-0094 decision 5 makes 0.4.0 that release).
 * Armature Desktop's hub serves what the Armature of the same compatibility
 * number does (ADR-0094 decision 3), so the same numbers hold for it.
 *
 * WORKS_WITH changes when HUB_REVISION does, or when the breaking release that
 * ends it is named again. The decision rests on discovery's `versions` and a
 * refusal's `supported` listing only what the hub serves, as Armature's API
 * reference says today; ADR-0084, which adds the boundary, is not built yet.
 */

/**
 * The API revision this server relies on, sent as Armature-Version: the oldest
 * that has every route it calls, not the newest the client knows, so a hub one
 * revision behind still answers (the lesson of Armature's REMOTE_REVISION,
 * ADR-0065 decision 5's note of 2026-11-21). Raised only when a tool needs a
 * newer route.
 */
export const HUB_REVISION = '2026-11-20';

/** This server's release, as `package.json` gives it (a test holds the two equal). */
export const SERVER_VERSION = '0.3.0';
export const SERVER_PRODUCT = 'Armature MCP';

export const WORKS_WITH = 'Armature 0.3.0 or later, before 0.4.0, and Armature Desktop the same';

/** Whether a hub serves HUB_REVISION, and when it does not, which of the two is behind. */
export type Fit = 'fits' | 'update_server' | 'update_hub';

/** A revision is a date, YYYY-MM-DD, so revisions compare as strings. */
export function fitOf(versions: readonly string[]): Fit {
  if (versions.includes(HUB_REVISION)) return 'fits';
  const oldest = [...versions].sort()[0];
  return oldest !== undefined && oldest > HUB_REVISION ? 'update_server' : 'update_hub';
}

/** What a person reads about the fit: which side to update, and to what. */
export function fitSentence(versions: readonly string[]): string {
  const asks = `This server, ${SERVER_PRODUCT} ${SERVER_VERSION}, asks for API revision ${HUB_REVISION}`;
  const sorted = [...versions].sort();
  switch (fitOf(versions)) {
    case 'fits':
      return `${asks}, which this hub serves.`;
    case 'update_server':
      return `${asks}, which this hub no longer serves: its oldest is ${sorted[0]}, so it has passed a breaking release. Update this server; this version works with ${WORKS_WITH}.`;
    case 'update_hub':
      return `${asks}, which this hub does not serve: its newest is ${sorted[sorted.length - 1] ?? 'not given'}. Update the hub; this server works with ${WORKS_WITH}.`;
  }
}
