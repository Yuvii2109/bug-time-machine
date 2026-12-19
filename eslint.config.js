import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

const TS = ['**/*.ts', '**/*.tsx'];
const DETERMINISM = 'use the frozen clock or performance.now(); replays must be deterministic';

export default defineConfig(
  {
    ignores: ['node_modules/', '.aws-sam/', 'dist/', 'apps/web/dist/', '.btm/', 'events/', 'coverage/', 'darwaza/**', 'services/btm-api/src/web-entry-gen.ts'],
  },
  { ...js.configs.recommended, files: TS },
  ...tseslint.configs.recommendedTypeChecked.map((config) => ({ ...config, files: TS })),
  {
    files: TS,
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      'no-console': 'error',
      '@typescript-eslint/no-floating-promises': [
        'error',
        { allowForKnownSafeCalls: [{ from: 'package', package: 'node:test', name: ['test', 'it', 'describe', 'suite'] }] },
      ],
      '@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
      '@typescript-eslint/no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      eqeqeq: 'error',
      'no-restricted-syntax': ['error', 'TSEnumDeclaration', 'TSModuleDeclaration', 'TSParameterProperty'],
    },
  },
  {
    files: [
      'scripts/**/*.ts',
      'tools/cli/src/**/*.ts',
      'services/analyze/src/local.ts',
      'apps/web/mock/**/*.ts',
      'services/control/src/control.ts',
      'packages/replay/src/silence.ts',
      'packages/replay/test/silence.test.ts',
      'packages/replay/test/run-replay.test.ts',
    ],
    rules: { 'no-console': 'off' },
  },
  {
    files: ['packages/shared/src/**/*.ts', 'packages/browser/src/**/*.ts', 'apps/web/src/**/*.ts', 'apps/web/src/**/*.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'node:*',
                '@aws-sdk/*',
                '@btm/node',
                '@btm/replay',
                '@btm/causes',
                '@btm/darwaza-btm',
                '@darwaza/api',
                '@darwaza/api/*',
                '@playwright/*',
              ],
              message: 'Browser code imports only @btm/shared, @btm/browser, @darwaza/web, react and react-dom (CONTRACTS 1.5).',
            },
          ],
        },
      ],
      'no-restricted-globals': ['error', 'process', 'Buffer', 'require', '__dirname', 'global'],
    },
  },
  {
    files: ['packages/replay/src/**/*.ts', 'packages/causes/src/**/*.ts'],
    ignores: ['packages/replay/src/clock.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: DETERMINISM },
        { object: 'Math', property: 'random', message: DETERMINISM },
      ],
    },
  },
);
