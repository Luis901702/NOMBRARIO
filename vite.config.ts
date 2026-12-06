import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/        (carpeta para servidor o PWA)
// `npm run build:unico`  -> dist-unico/  (un solo HTML con todo dentro, funciona sin servidor)
// Nombres de archivo estables (sin hash): al recompilar se sobrescriben en lugar de acumularse.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'unico' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'unico' ? 'dist-unico' : 'dist',
    emptyOutDir: false,
    chunkSizeWarningLimit: 4000,
    assetsInlineLimit: mode === 'unico' ? 200_000_000 : 4096,
    rollupOptions: {
      output: {
        entryFileNames: 'juego.js',
        chunkFileNames: '[name].js',
        assetFileNames: 'recursos/[name][extname]',
      },
    },
  },
  // 5173 suele estar ocupado por otros proyectos
  server: { host: true, port: 5180, strictPort: false },
  preview: { host: true, port: 4321 },
}));
