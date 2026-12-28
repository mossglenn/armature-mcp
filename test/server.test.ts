/* The tools through the protocol, against a fake hub. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configFromEnv } from '../src/config.js';
import { discoverHub, HUB_REVISION, SERVER_VERSION } from '../src/server.js';
import { type Asked, ALL_TOOLS, connected, fakeHub, text } from './helpers.js';

const DISCOVERY = {
  role: 'remote',
  versions: ['2026-11-21', '2026-11-20'],
  identity: { resolver: 'header', headers: { 'Armature-User': 'person' } },
  instance: { name: 'Demo Armature' },
  capabilities: { 'armature/branches': { fallback: 'reject' }, 'armature/intelligence': { fallback: 'reject' } },
  schema: { route: '/api/v1/schema' },
};
const commit = (id: string, author: string, message: string, timestamp: number) => ({ commit: id, author, message, timestamp });
const BRANCHES = [
  { name: 'demo-change', head: commit('demochangehead00', 'User/demo-designer', 'Raise the objective\n\nArmature-On-Behalf-Of: x', 1_790_000_200) },
  { name: 'main', head: commit('mainhead00000000', 'User/demo-reviewer', "SME review: the .org item's key affirmed", 1_790_000_100) },
];

describe('the server', () => {
  it('offers every read tool, in a fixed order, each read-only, when the hub could not be asked', async () => {
    const { client, close } = await connected(configFromEnv({}), fakeHub({}).fetch);
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toEqual(ALL_TOOLS);
    for (const t of tools) expect(t.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false });
    await close();
  });

  it("describe_hub summarizes the hub's discovery and returns it whole, with how this server reads", async () => {
    const hub = fakeHub({ '/api/v1/discover': { body: DISCOVERY } });
    const { client, close } = await connected(configFromEnv({ ARMATURE_USER: 'demo-designer@example.edu' }), hub.fetch);
    const result = await client.callTool({ name: 'describe_hub', arguments: {} });
    expect(result.isError).toBeFalsy();
    expect(text(result)).toContain('Demo Armature: a shared hub at http://localhost:3100.');
    expect(text(result)).toContain('Newest API revision 2026-11-21; 2 served.');
    expect(text(result)).toContain('This server reads main unless a tool names another branch or a commit, as demo-designer@example.edu; writes are off.');
    expect(result.structuredContent).toMatchObject({ role: 'remote', server: { branch: 'main', writes: false, user: 'demo-designer@example.edu' } });
    // The hub is asked at the revision the server relies on, as the configured person.
    expect(hub.asked[0].headers).toMatchObject({ 'armature-version': HUB_REVISION, 'armature-user': 'demo-designer@example.edu' });
    await close();
  });

  it('list_branches lists main first, each head with its author and first line', async () => {
    const { client, close } = await connected(configFromEnv({}), fakeHub({ '/api/v1/branches': { body: BRANCHES } }).fetch);
    const result = await client.callTool({ name: 'list_branches', arguments: {} });
    const lines = text(result).split('\n');
    expect(lines[0]).toBe('2 branches:');
    expect(lines[1]).toMatch(/^main: mainhead00000000 by User\/demo-reviewer, .* UTC: SME review: the \.org item's key affirmed$/);
    expect(lines[2]).toMatch(/^demo-change: demochangehead00 by User\/demo-designer, .*: Raise the objective$/);
    expect((result.structuredContent as { branches: unknown[] }).branches).toHaveLength(2);
    await close();
  });

  it("answers a hub's refusal as a tool error carrying its code, and an unreachable hub as one too", async () => {
    const refusing = fakeHub({ '/api/v1/branches': { status: 403, body: { error: 'forbidden', message: 'Not yours to read' } } });
    const a = await connected(configFromEnv({}), refusing.fetch);
    const refused = await a.client.callTool({ name: 'list_branches', arguments: {} });
    expect(refused.isError).toBe(true);
    expect(text(refused)).toBe('The hub refused (403 forbidden): Not yours to read\nThe hub does not let the configured person read this. ARMATURE_USER names who the server reads as.');
    expect(refused.structuredContent).toMatchObject({ error: 'forbidden', status: 403 });
    await a.close();

    const down = (async () => { throw new TypeError('fetch failed'); }) as typeof globalThis.fetch;
    const b = await connected(configFromEnv({}), down);
    const unreachable = await b.client.callTool({ name: 'list_branches', arguments: {} });
    expect(unreachable.isError).toBe(true);
    expect(text(unreachable)).toContain('The hub could not be reached: fetch failed.');
    await b.close();
  });
});

/**
 * A hub that serves `versions` and refuses any other Armature-Version as
 * Armature's does (its app/lib/api/version.ts): a revision older than its
 * oldest is refused everywhere, discovery included; a newer one is served for
 * reads and refused for writes; a request with none is served.
 */
function hubServing(versions: string[], release?: { product: string; version: string }) {
  const refused = (requested: string) => ({
    status: 400,
    body: { error: 'unsupported_version', message: `This hub does not serve revision ${requested}`, requested, supported: versions },
  });
  const route = (body: unknown) => (a: Asked) => {
    const requested = a.headers['armature-version'];
    const served = !requested || versions.includes(requested) || (requested > versions[0] && a.method === 'GET');
    return served ? { body } : refused(requested);
  };
  return fakeHub({
    '/api/v1/discover': route({ ...DISCOVERY, versions, ...(release ? { release } : {}) }),
    '/api/v1/branches': route(BRANCHES),
  });
}

const TOO_NEW = ['2027-03-01', '2027-02-15'];
const TOO_OLD = ['2026-11-16', '2026-11-15'];

describe('which Armature the server works with', () => {
  it('gives its own version, the release the hub runs, and that the two fit', async () => {
    const hub = hubServing(['2026-12-23', '2026-11-20'], { product: 'Armature', version: '0.3.0' });
    const { client, close } = await connected(configFromEnv({}), hub.fetch);
    const result = await client.callTool({ name: 'describe_hub', arguments: {} });
    expect(result.isError).toBeFalsy();
    expect(text(result)).toContain('Runs Armature 0.3.0.');
    expect(text(result)).toContain(`This server, Armature MCP ${SERVER_VERSION}, asks for API revision ${HUB_REVISION}, which this hub serves.`);
    expect(result.structuredContent).toMatchObject({ server: { version: SERVER_VERSION, revision: HUB_REVISION, fit: 'fits', worksWith: 'Armature 0.3.0 or later, before 0.4.0, and Armature Desktop the same' } });
    expect(hub.asked).toHaveLength(1);
    await close();
  });

  it('on a hub too new for it, reads discovery without a revision and says to update this server, as every refusal does', async () => {
    const hub = hubServing(TOO_NEW, { product: 'Armature', version: '0.4.0' });
    const { client, close } = await connected(configFromEnv({}), hub.fetch);
    const described = await client.callTool({ name: 'describe_hub', arguments: {} });
    expect(described.isError).toBeFalsy();
    expect(text(described)).toContain('Runs Armature 0.4.0.');
    expect(text(described)).toContain('its oldest is 2027-02-15, so it has passed a breaking release. Update this server');
    expect(described.structuredContent).toMatchObject({ server: { fit: 'update_server' } });
    expect(hub.asked.map((a) => a.headers['armature-version'])).toEqual([HUB_REVISION, undefined]);

    const refused = await client.callTool({ name: 'list_branches', arguments: {} });
    expect(refused.isError).toBe(true);
    expect(text(refused)).toContain('The hub refused (400 unsupported_version)');
    expect(text(refused)).toContain('Update this server');
    expect(text(refused)).not.toContain('Update the hub');
    await close();
  });

  it('on a hub too old for it, says to update the hub, in describe_hub and when a write is refused', async () => {
    const hub = hubServing(TOO_OLD);
    const writer = configFromEnv({ ARMATURE_USER: 'demo-designer@example.edu', ARMATURE_AGENT: 'agent:armature-mcp', ARMATURE_WRITES: 'on' });
    const { client, close } = await connected(writer, hub.fetch, { discovered: { served: ['armature/discover', 'armature/documents', 'armature/branches'] } });
    const described = await client.callTool({ name: 'describe_hub', arguments: {} });
    expect(text(described)).toContain('its newest is 2026-11-16. Update the hub');
    expect(described.structuredContent).toMatchObject({ server: { fit: 'update_hub' } });

    // A newer revision is served for reads, so a read answers; a write is refused.
    expect((await client.callTool({ name: 'list_branches', arguments: {} })).isError).toBeFalsy();
    const refused = await client.callTool({ name: 'start_proposal_branch', arguments: { topic: 'split-objective' } });
    expect(refused.isError).toBe(true);
    expect(text(refused)).toContain('The hub refused (400 unsupported_version)');
    expect(text(refused)).toContain('Update the hub');
    expect(text(refused)).not.toContain('Update this server');
    await close();
  });

  it('at start, takes a hub too new for it as reached, with what it serves, not as one it could not reach', async () => {
    const found = await discoverHub(configFromEnv({}), hubServing(TOO_NEW).fetch);
    expect(found).toEqual({ served: Object.keys(DISCOVERY.capabilities), versions: TOO_NEW });
  });

  it('names the version package.json gives, which a release is tagged by', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };
    expect(SERVER_VERSION).toBe(pkg.version);
  });
});
