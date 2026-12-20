import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    cssMinify: true,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // React отдельным файлом: он почти не меняется и кэшируется у пользователя между релизами
        manualChunks: { react: ['react', 'react-dom'] },
      },
    },
  },
})
