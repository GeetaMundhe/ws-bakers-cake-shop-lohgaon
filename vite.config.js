import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'   // keep whatever your file already had here

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/uploads': 'http://localhost:8000',
    },
  },
})