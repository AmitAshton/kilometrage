/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { pwa } from './pwa/plugin';

// Served from https://<user>.github.io/kilometrage/ (a GitHub Pages project site).
export default defineConfig({
  base: '/kilometrage/',
  plugins: [react(), pwa()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
    // Agent worktrees live under .claude/; never collect their tests.
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
});
