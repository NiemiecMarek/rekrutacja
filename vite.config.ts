import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Ścieżki względne — działa lokalnie i na GitHub Pages (podścieżka /rekrutacja/)
  base: './',
})
