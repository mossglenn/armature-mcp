/*
 * The Claude Desktop bundle's manifest (bundle/manifest.json; plan §13,
 * question 29) against what it packs: the version package.json gives, the
 * variables config.ts reads, and the file the build writes. Claude Desktop
 * fills each variable from the bundle's settings, a checkbox as true or false
 * and a field left as it was as its default, so the defaults, read as the
 * server reads its environment, must start a server that reads and writes
 * nothing it was not asked to.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { configFromEnv } from '../src/config.js';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const manifest = JSON.parse(read('bundle/manifest.json')) as {
  version: string;
  server: { entry_point: string; mcp_config: { args: string[]; env: Record<string, string> } };
  user_config: Record<string, { type: string; default?: string | boolean }>;
};
const pkg = JSON.parse(read('package.json')) as { version: string; scripts: { build: string } };

/** The environment Claude Desktop gives the server from these settings: booleans as "true" or "false". */
function envFrom(settings: Record<string, string | boolean | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(manifest.server.mcp_config.env).map(([name, value]) => {
      const key = /^\$\{user_config\.(\w+)\}$/.exec(value)![1];
      return [name, String(settings[key])];
    })
  );
}
const defaults = Object.fromEntries(Object.entries(manifest.user_config).map(([key, option]) => [key, option.default]));

describe('the Claude Desktop bundle', () => {
  it('has the version package.json gives', () => {
    expect(manifest.version).toBe(pkg.version);
  });

  it('runs the file the build writes', () => {
    const outfile = /--outfile=dist\/([\w.-]+)/.exec(pkg.scripts.build)![1];
    expect(manifest.server.entry_point).toBe(`server/${outfile}`);
    expect(manifest.server.mcp_config.args).toEqual([`\${__dirname}/server/${outfile}`]);
  });

  it('sets every variable config.ts reads, each from one setting, and has no setting it does not use', () => {
    const reads = [...new Set([...read('src/config.ts').matchAll(/env\.(ARMATURE_\w+)/g)].map((m) => m[1]))].sort();
    expect(reads.length).toBeGreaterThan(0);
    expect(Object.keys(manifest.server.mcp_config.env).sort()).toEqual(reads);
    const used = Object.values(manifest.server.mcp_config.env).map((value) => /^\$\{user_config\.(\w+)\}$/.exec(value)?.[1]);
    expect(used).not.toContain(undefined);
    expect([...used].sort()).toEqual(Object.keys(manifest.user_config).sort());
  });

  it('gives every setting a default, so no variable is left unfilled', () => {
    for (const [key, option] of Object.entries(manifest.user_config)) expect(option.default, key).toBeDefined();
  });

  it('starts, from its defaults, a server that reads the local hub on main with proposals off', () => {
    expect(configFromEnv(envFrom(defaults))).toEqual({ hubUrl: 'http://localhost:3100', agent: 'agent:armature-mcp', branch: 'main', writes: false });
  });

  it('turns proposals on from its checkbox, given the person', () => {
    const config = configFromEnv(envFrom({ ...defaults, user: 'demo-designer@example.edu', writes: true }));
    expect(config).toMatchObject({ user: 'demo-designer@example.edu', agent: 'agent:armature-mcp', writes: true });
  });
});
