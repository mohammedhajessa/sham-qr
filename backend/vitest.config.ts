import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    include: ['src/**/*.test.ts'],
    fileParallelism: false, // shared SQLite — tests must run serially
    sequence: { concurrent: false },
  },
});
