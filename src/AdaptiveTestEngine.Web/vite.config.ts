import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // @ts-ignore
    devTools: false,
    proxy: {
      '/api': {
        target: 'http://localhost:5283',
        changeOrigin: true,
      },
    },
  },
})