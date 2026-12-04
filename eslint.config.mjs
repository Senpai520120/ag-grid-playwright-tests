// ESLint flat config: TypeScript rules (type-aware), SonarJS code-quality rules, Playwright test rules.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import sonarjs from 'eslint-plugin-sonarjs';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  { ignores: ['node_modules/', 'playwright-report/', 'test-results*/', 'scratch/'] },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  sonarjs.configs.recommended,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // Forgotten `await` is the most common Playwright bug.
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Assertions live in helper functions (expectFiltered, checkGroups) — tell the rule about them.
      'playwright/expect-expect': ['error', { assertFunctionNames: ['expectFiltered', 'checkGroups'] }],
      // Test-case tags come from loop data (variables); this rule only understands literal strings.
      // Playwright itself rejects a tag that does not start with "@" when the tests are loaded.
      'playwright/valid-test-tags': 'off',
    },
  },
  {
    files: ['eslint.config.mjs', 'scripts/**/*.mjs'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      globals: { process: 'readonly', console: 'readonly' },
    },
  },
);
