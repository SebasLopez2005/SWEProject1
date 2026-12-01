import { defineConfig } from 'vitest/config';

// Domain and data layers are plain TypeScript, so tests run in Node without React Native
// (research R3). Repository tests use node:sqlite through tests/nodeDriver.ts.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
