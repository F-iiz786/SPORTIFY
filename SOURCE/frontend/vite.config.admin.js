import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  root: '.',
  publicDir: 'public',
  server: {
    port: 3002,
    open: '/admin.html',
    host: 'localhost'
  },
  build: {
    rollupOptions: {
      input: resolve(__dirname, 'admin.html')
    }
  }
})

