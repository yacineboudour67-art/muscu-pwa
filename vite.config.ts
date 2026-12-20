import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Nom du dépôt GitHub -> base pour GitHub Pages (https://<user>.github.io/muscu-pwa/)
const REPO = 'muscu-pwa'

export default defineConfig(({ command }) => {
  const base = command === 'build' ? `/${REPO}/` : '/'
  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Muscu — Programme Yacine',
          short_name: 'Muscu',
          description: 'Suivi de mes séances de musculation',
          lang: 'fr',
          theme_color: '#0f1115',
          background_color: '#0f1115',
          display: 'standalone',
          orientation: 'portrait',
          start_url: base,
          scope: base,
          icons: [
            { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'pwa-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,json,woff2}'],
          navigateFallback: base + 'index.html',
        },
      }),
    ],
    server: {
      host: true,
      port: 5173,
    },
  }
})
