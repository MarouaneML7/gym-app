import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Expose Vite server to your local Wi-Fi network
    port: 5173  // Run on the default port
  }
})
