import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

/** Link previews need an absolute address of the picture: the published game's. */
const SITE_URL = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'octopus-game-psi.vercel.app'}`;

export default defineConfig({
  plugins: [{ name: 'site-url', transformIndexHtml: (html: string) => html.replaceAll('%SITE_URL%', SITE_URL) }],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  define: {
    __SITE_URL__: JSON.stringify(SITE_URL),
    // Vercel tells its builds apart: 'production' (main) or 'preview' (other branches).
    __BRANCH_PREVIEW__: JSON.stringify(process.env.VERCEL_ENV === 'preview'),
  },
  build: {
    target: 'es2022',
  },
});
