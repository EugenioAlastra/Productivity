import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    // Component tests opt into jsdom with `// @vitest-environment jsdom`.
    setupFiles: ['src/test-setup.ts']
  }
});
