import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`        -> dist/        (carpeta para servidor o PWA)
// `npm run build:unico`  -> dist-unico/  (un solo HTML con todo dentro, funciona sin servidor)
// Nombres de archivo estables (sin hash).
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'unico' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'unico' ? 'dist-unico' : 'dist',
    emptyOutDir: true,   // borra lo viejo en cada compilación (evita que se cuelen audios o imágenes que ya no se usan)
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
    // Puertos del catálogo NEM: dev 48+juego, preview 49+juego, INICIAR.bat 47+juego (juego 001)
  server: { host: true, port: 48001, strictPort: false },
  preview: { host: true, port: 49001, strictPort: false },
}));
