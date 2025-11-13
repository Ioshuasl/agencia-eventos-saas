import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    allowedHosts: [
      'duly-organographic-nylah.ngrok-free.dev',
    ],
    host: true,
    port: 5173,
    open: true,
    proxy: {
      '/api/brasilapi': {
        target: 'https://brasilapi.com.br', 
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/brasilapi/, ''), 
        secure: false,
      },
      '/api/receitaws': {
        target: 'https://receitaws.com.br', // Alvo é o ReceitaWS
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/receitaws/, ''),
        secure: false,
      },
      '/api/viacep': {
        target: 'https://viacep.com.br', // O alvo é o ViaCEP
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/viacep/, ''),
        secure: false,
      },
      '/api': { 
        target: 'https://projeto-oppus-api.lwcbm0.easypanel.host',
        changeOrigin: true,
      },
    }
  }
})