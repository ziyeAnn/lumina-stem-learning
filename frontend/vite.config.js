import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: Object.fromEntries(['auth', 'student', 'tutor', 'teacher', 'analytics', 'profile', 'question-bank', 'health'].map(path => [`/${path}`, { target: 'http://127.0.0.1:8000', changeOrigin: true }])) },
  resolve: { dedupe: ['react', 'react-dom', 'prop-types'] },
})
