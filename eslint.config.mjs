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
      // Clear names instead of single letters.
      'id-length': ['error', { min: 2 }],
      // One class or file must not do everything.
      'max-lines': ['error', { max: 250 }],
    },
  },
  {
    files: ['src/**/*.ts', 'tests/support/**/*.ts'],
    rules: {
      // Every number has a name that explains it.
      '@typescript-eslint/no-magic-numbers': ['error', { ignore: [-1, 0, 1, 2] }],
    },
  },
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Some checks live in helper functions and in the grid, tell the rule about them.
      'playwright/expect-expect': ['error', { assertFunctionNames: ['expectRows', 'expectNoMatchingRows'] }],
      // Test-case tags come from loop data (variables); this rule only understands literal strings.
      // Playwright itself rejects a tag that does not start with "@" when the tests are loaded.
      'playwright/valid-test-tags': 'off',
    },
  },
  {
    files: ['eslint.config.mjs'],
    ...tseslint.configs.disableTypeChecked,
  },
);
