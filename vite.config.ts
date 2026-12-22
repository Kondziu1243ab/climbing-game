import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  define: {
    // Vercel tells its builds apart: 'production' (main) or 'preview' (other branches).
    __BRANCH_PREVIEW__: JSON.stringify(process.env.VERCEL_ENV === 'preview'),
  },
  build: {
    target: 'es2022',
  },
});
