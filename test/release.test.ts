/*
 * scripts/release.mjs as release.yml runs it, against this repository's own
 * package.json and src/compatibility.ts: which tags it takes, and the notes.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HUB_REVISION, SERVER_VERSION } from '../src/server.js';

const script = new URL('../scripts/release.mjs', import.meta.url).pathname;
const run = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const WORKS_WITH = /export const WORKS_WITH = '([^']+)';/.exec(readFileSync(new URL('../src/compatibility.ts', import.meta.url), 'utf8'))![1];

describe('the release script', () => {
  it("takes v and package.json's version as the release, and a label after it as a rehearsal", () => {
    expect(run('check', `v${SERVER_VERSION}`).stdout).toBe(`version=${SERVER_VERSION}\nprerelease=false\n`);
    expect(run('check', `v${SERVER_VERSION}-rehearsal.1`).stdout).toBe(`version=${SERVER_VERSION}-rehearsal.1\nprerelease=true\n`);
  });

  it('refuses a tag that names another version, or is not a release tag, and says why', () => {
    const other = run('check', 'v9.9.9');
    expect(other.status).toBe(1);
    expect(other.stderr).toContain(`names 9.9.9, but package.json's version is ${SERVER_VERSION}`);
    expect(run('check', SERVER_VERSION).status).toBe(1);
    expect(run('check', `v${SERVER_VERSION}-`).status).toBe(1);
  });

  it('writes notes that name the Armature the version works with, the revision, and both files', () => {
    const notes = execFileSync(process.execPath, [script, 'notes', `v${SERVER_VERSION}`], { encoding: 'utf8' });
    expect(notes).toContain(`# Armature MCP ${SERVER_VERSION}`);
    expect(notes).toContain(`**Works with ${WORKS_WITH}.**`);
    expect(notes).toContain(`API revision ${HUB_REVISION}`);
    expect(notes).toContain(`armature-mcp-${SERVER_VERSION}.mcpb`);
    expect(notes).toContain(`armature-mcp-${SERVER_VERSION}.mjs`);
    expect(notes).not.toContain('rehearsal');
    expect(execFileSync(process.execPath, [script, 'notes', `v${SERVER_VERSION}-rehearsal.1`], { encoding: 'utf8' })).toContain(`A rehearsal of ${SERVER_VERSION}, not the release`);
  });
});
