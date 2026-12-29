import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, globalIgnores } from 'eslint/config'
import tseslint from 'typescript-eslint'

/** Prohíbe las importaciones que cumplan `regex`. */
const prohibir = (regex, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ regex, message }] }],
})

export default defineConfig(
  globalIgnores(['dist', 'coverage', '.github']),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  reactHooks.configs.flat['recommended-latest'],
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  // Este archivo no forma parte del proyecto de TypeScript.
  { files: ['*.js', 'public/**/*.js'], extends: [tseslint.configs.disableTypeChecked] },
  { files: ['public/**/*.js'], languageOptions: { globals: { window: 'readonly' } } },

  {
    files: ['src/**'],
    rules: prohibir(
      '^\\.\\.|/\\.\\.(/|$)|^@/funcionalidades/[^/]+/',
      'Una funcionalidad solo se usa por su index: @/funcionalidades/<nombre>.',
    ),
  },
  {
    files: ['src/compartido/**'],
    rules: prohibir('^\\.\\.|/\\.\\.(/|$)|^@/(app|funcionalidades)', 'Lo compartido no conoce a quien lo usa.'),
  },
  {
    files: ['src/funcionalidades/**'],
    rules: prohibir(
      '^\\.\\.|/\\.\\.(/|$)|^@/app|^@/funcionalidades/[^/]+/',
      'Una funcionalidad no conoce la aplicación ni el interior de otras.',
    ),
  },
)
