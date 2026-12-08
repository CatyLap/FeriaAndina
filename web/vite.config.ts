/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // Lo que empieza con /api va a la API en el puerto 3000 (sin problemas de CORS).
    proxy: {
      '/api': { target: 'http://localhost:3000', rewrite: (ruta) => ruta.replace(/^\/api/, '') },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.ts',
  },
});
