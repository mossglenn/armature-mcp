// ESLint for this repo's own code (GitHub issue #8; docs/plan.md §13, question 18).
//
// typescript-eslint's `recommended`, and four rules that read the types, the set
// armature-lint chose (its docs/plan.md §2, decision 20). Every tool handler is
// async and calls the hub, and the proposal tools write: a promise not awaited
// there loses its error, or answers before the write is done, without a word,
// and only a rule that reads the types sees that. The whole type-checked set was
// tried and left out; question 18 says what it flagged.
//
// No formatting rules: ESLint 10 has none, and nothing here formats (CLAUDE.md).
import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(
  { ignores: ['dist/', 'node_modules/'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      // A new capability, record type or answer form must be handled wherever a switch lists them.
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },
  // scripts/release.mjs runs under Node before the build, so it is JavaScript; it uses these two of Node's globals.
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: { globals: { process: 'readonly', URL: 'readonly' } },
  },
);
