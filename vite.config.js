import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Ruta relativa para compatibilidad total con GitHub Pages (/presupuestos/) y desarrollo local
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
