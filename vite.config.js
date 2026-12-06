import { defineConfig } from 'vite';

// GitHub Pages project-site URL: /neon-escape/
export default defineConfig({
  base: '/neon-escape/',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1800,
  },
  server: {
    host: '127.0.0.1',
  },
});
