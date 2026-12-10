import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

const buildId = (process.env.GITHUB_SHA ?? '').slice(0, 12) || `local-${Date.now().toString(36)}`;

// `base: './'` keeps every asset reference relative so the built app can be
// served directly from GitHub Pages (project site or custom domain).
export default defineConfig({
  base: './',
  define: {
    __BUILD_ID__: JSON.stringify(buildId),
  },
  plugins: [
    react(),
    {
      // version.json permite detectar una nueva versión sin recargar la app
      // automáticamente (el usuario decide cuándo actualizar).
      name: 'kmsencasa-version-json',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ app: 'KmsEnCasa', buildId, builtAt: new Date().toISOString() }),
        });
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
});
