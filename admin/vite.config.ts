import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate', includeAssets: ['favicon.png'], manifest: {
      name: "Clash 规则管理面板",
      short_name: "Clash 规则管理面板",
      description: "Clash 规则管理面板",
      theme_color: "#ffffff",
      icons: [
        {
          src: "/pwa-192x192.png",
          sizes: "192x192",
          type: "image/png"
        },
        {
          src: '/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png'
        }
      ]
    }
  })],
  server: {
    proxy: {
      '/api': {
        target: "http://localhost:3020",
        changeOrigin: true
      }
    }
  }
})
