import { defineConfig } from 'vite';

// Relative base keeps the build working from any GitHub Pages sub-path.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1800,
  },
  server: {
    host: '127.0.0.1',
  },
});
