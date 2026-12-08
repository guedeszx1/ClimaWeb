import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serve em /ClimaWeb/ (VITE_BASE=/ClimaWeb/); a VM serve na raiz.
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    allowedHosts: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('echarts')) return 'vendor-echarts'
          if (id.includes('recharts')) return 'vendor-recharts'
          if (id.includes('@supabase/supabase-js')) return 'vendor-supabase'
          if (id.includes('react-dom') || id.includes('react-router-dom') || id.includes('/react/')) return 'vendor-react'
        }
      }
    }
  }
})
