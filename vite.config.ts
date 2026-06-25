import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 3401,
    host: true,
  },
  build: {
    target: 'es2020',
    outDir: 'dist',
  },
});
