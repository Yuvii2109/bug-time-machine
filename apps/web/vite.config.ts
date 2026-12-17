/// <reference types="node" />
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const MOCK_API = 'http://127.0.0.1:8787';

function nonEmpty(value: string | undefined): string | undefined {
  return value === undefined || value === '' ? undefined : value;
}

// The /api proxy target, first non-empty wins: the shell's BTM_API_URL, then BTM_API_URL from the
// repo-root .env.local, then the mock API (CONTRACTS 2.6). Only BTM_* is loaded and nothing reaches the bundle.
export default defineConfig(({ mode }) => {
  const target = nonEmpty(process.env.BTM_API_URL) ?? nonEmpty(loadEnv(mode, REPO_ROOT, 'BTM_').BTM_API_URL) ?? MOCK_API;
  return {
    plugins: [react()],
    resolve: { dedupe: ['react', 'react-dom'] },
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': { target, changeOrigin: true } },
    },
    build: { sourcemap: true },
  };
});
