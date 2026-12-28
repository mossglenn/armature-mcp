#!/usr/bin/env node
/**
 * What .github/workflows/release.yml asks of a tag (docs/plan.md §13, question 29;
 * GitHub issue #18), kept here so a test can run it.
 *
 *   node scripts/release.mjs check <tag>   the tag names package.json's version:
 *                                          writes version=, prerelease= for $GITHUB_OUTPUT
 *   node scripts/release.mjs notes <tag>   the release's notes, on standard output
 *
 * A tag is v<version>, the release, or v<version>-<label>, a rehearsal of it
 * (v0.3.0-rehearsal.1), drafted as a prerelease: a rehearsal can be added to an
 * assistant before the version is published, without a version of its own.
 * Any other tag fails, so a release never carries a version package.json and
 * the bundle's manifest do not (test/bundle.test.ts holds those two equal).
 *
 * The notes name the Armature the version works with from src/compatibility.ts,
 * read as text since this runs before the build: WORKS_WITH and HUB_REVISION
 * are each one string literal there.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

/** The version and whether the tag is a rehearsal; throws when the tag does not name `version`. */
export function checkTag(tag, version) {
  const match = /^v(\d+\.\d+\.\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(tag);
  if (!match) throw new Error(`${tag} is not a release tag: v<version>, or v<version>-<label> for a rehearsal`);
  if (match[1] !== version) throw new Error(`${tag} names ${match[1]}, but package.json's version is ${version}`);
  return { version: tag.slice(1), prerelease: match[2] !== undefined };
}

/** A string literal's value in src/compatibility.ts. */
export function constant(source, name) {
  const match = new RegExp(`export const ${name} = '([^']+)';`).exec(source);
  if (!match) throw new Error(`src/compatibility.ts has no ${name}`);
  return match[1];
}

export function notes(tag, version, compatibility) {
  const { version: named, prerelease } = checkTag(tag, version);
  const worksWith = constant(compatibility, 'WORKS_WITH');
  const revision = constant(compatibility, 'HUB_REVISION');
  return [
    `# Armature MCP ${named}`,
    '',
    ...(prerelease ? [`A rehearsal of ${version}, not the release: it is published only so the release can be tried first.`, ''] : []),
    `**Works with ${worksWith}.** It asks a hub for API revision ${revision}. When a hub does not serve it, \`describe_hub\` and the server's refusals say whether to update the hub or the server.`,
    '',
    '## Adding it to an assistant',
    '',
    `**Claude Desktop:** download \`armature-mcp-${named}.mcpb\` and open it. Claude Desktop installs it and asks for the hub's address and your identifier; it runs on Claude Desktop's own Node.`,
    '',
    `**Claude Code and other MCP clients:** download \`armature-mcp-${named}.mjs\` (it needs Node 22 or later), then, in Claude Code:`,
    '',
    '```sh',
    'claude mcp add armature \\',
    '  -e ARMATURE_HUB_URL=http://localhost:3100 \\',
    '  -e ARMATURE_USER=you@example.edu \\',
    `  -- node /absolute/path/to/armature-mcp-${named}.mjs`,
    '```',
    '',
    'The settings, and turning proposals on, are in the [README](https://github.com/mossglenn/armature-mcp#configuration).',
    '',
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, tag] = process.argv.slice(2);
  const { version } = JSON.parse(read('package.json'));
  try {
    if (command === 'check') {
      const result = checkTag(tag, version);
      process.stdout.write(`version=${result.version}\nprerelease=${result.prerelease}\n`);
    } else if (command === 'notes') {
      process.stdout.write(notes(tag, version, read('src/compatibility.ts')));
    } else {
      throw new Error('usage: release.mjs check <tag> | notes <tag>');
    }
  } catch (err) {
    process.stderr.write(`release.mjs: ${err.message}\n`);
    process.exit(1);
  }
}
