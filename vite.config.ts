import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The main bundle is ~160 kB gzipped, mostly React and the Supabase client.
  build: { chunkSizeWarningLimit: 700 },
})
