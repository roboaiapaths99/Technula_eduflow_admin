import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('react')) return 'vendor-react';
            return 'vendor';
          }
          if (id.includes('/components/admin/')) return 'portal-admin';
          if (id.includes('/components/teacher/')) return 'portal-teacher';
          if (id.includes('/components/parent/')) return 'portal-parent';
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
  },
})
