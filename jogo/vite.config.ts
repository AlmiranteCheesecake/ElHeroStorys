import { defineConfig } from 'vite';

// Build estático em dist/, pronto para a Vercel (Root Directory: jogo).
export default defineConfig({
  base: '/',
  build: {
    outDir: 'dist',
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
  },
  // O Rapier compat traz o WASM embutido; não precisa pré-otimizar.
  optimizeDeps: {
    exclude: ['@dimforge/rapier3d-compat'],
  },
});
