import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: { dedupe: ['react', 'react-dom', 'prop-types'] },
  server: {
    port: 5173,
    proxy: Object.fromEntries(['auth', 'student', 'tutor', 'teacher', 'analytics', 'profile', 'question-bank', 'health']
      .map(path => [`/${path}`, { target: 'http://127.0.0.1:8000', changeOrigin: true }])),
  },
  build: { chunkSizeWarningLimit: 2500 },
});
