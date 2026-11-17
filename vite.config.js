import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('plotly.js-dist-min') || id.includes('react-plotly.js')) return 'vendor-plotly'
          if (id.includes('@kanaries/graphic-walker')) return 'vendor-graphic-walker'
          if (id.includes('recharts')) return 'vendor-recharts'
          if (id.includes('@supabase/supabase-js')) return 'vendor-supabase'
          if (id.includes('react-dom') || id.includes('react-router-dom') || id.includes('/react/')) return 'vendor-react'
        }
      }
    }
  }
})
