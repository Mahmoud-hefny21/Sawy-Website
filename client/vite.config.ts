import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Gives dist/sw.js a new version on every build, so installed apps pick up each deploy by themselves.
const stampServiceWorker = (): Plugin => ({
  name: 'stamp-sw',
  apply: 'build',
  closeBundle() {
    const file = resolve(__dirname, 'dist/sw.js');
    const id = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || Date.now().toString(36);
    writeFileSync(file, readFileSync(file, 'utf8').replace('__BUILD_ID__', id));
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), stampServiceWorker()],
  server: {
    port: 5252, strictPort: true,
    // API calls go to the Express server during development
    proxy: { '/api': 'http://localhost:4000' },
  },
});
