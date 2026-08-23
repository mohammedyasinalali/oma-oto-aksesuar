import { defineConfig } from 'vitest/config';

// No `vite-tsconfig-paths` and no `@vitejs/plugin-react` here on purpose.
// Every Phase 1 test imports its subject by relative path ('./shop',
// './site-url', './routing') and none renders a React component, so neither
// plugin would do anything. Add them in the phase that first needs them.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
