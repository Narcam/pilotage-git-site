import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const DEV_PORT = 5174;

/**
 * En développement uniquement, Vite injecte un script de préambule React Refresh et des balises
 * <style> (HMR) incompatibles avec la CSP stricte de index.html. On assouplit donc la balise meta
 * en mode `serve` ; le build de production conserve la CSP stricte telle quelle.
 * shortcut: CSP dev assouplie (unsafe-inline + ws), à retirer si le HMR n'est plus utilisé.
 */
function relaxedDevCsp(): Plugin {
  return {
    name: 'pilotage-relaxed-dev-csp',
    apply: 'serve',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html
          .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
          .replace("connect-src 'self'", `connect-src 'self' ws://localhost:${DEV_PORT}`);
      },
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: mode === 'production' ? '/pilotage-git-site/' : '/',
  plugins: [react(), tailwindcss(), relaxedDevCsp()],
  server: { port: DEV_PORT, strictPort: true },
  preview: { port: DEV_PORT, strictPort: true },
  build: { assetsInlineLimit: 0 },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['e2e/**', 'node_modules/**', 'dist/**'],
  },
}));
