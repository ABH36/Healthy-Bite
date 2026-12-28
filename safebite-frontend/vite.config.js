import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // 🔒 Offline Fallback
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,json,woff2}'],
        globIgnores: ['logo.png'], // the same picture as the app icon
        
        // 🔒 API & Asset Caching strategy
        runtimeCaching: [
          {
            // ✅ CACHE IMAGES (OpenFoodFacts & Placeholders)
            urlPattern: /^https:\/\/.*(placehold\.co|openfoodfacts\.org).*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'safebite-image-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 30 * 24 * 60 * 60, // 30 Days
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // Only public content. Verdicts and profiles are never cached: an old verdict can hide a new allergy.
            urlPattern: ({ url }) => /^\/api\/content\/(daily-card|weekly-index|ingredients)$/.test(url.pathname),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'healthybite-content-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 24 * 60 * 60 // 24 Hours
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            // ✅ CACHE FONTS
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 365 * 24 * 60 * 60 // 1 Year
              }
            }
          }
        ]
      },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'HealthyBite - Smart Food Scanner',
        short_name: 'HealthyBite',
        description: 'Scan a pack and see if it suits you and your family.',
        theme_color: '#1DBF73',
        background_color: '#F7FDFB',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
  // ✅ FIX: Removed manualChunks (it was causing the crash).
  // Simply increased the warning limit so Vercel doesn't complain.
  build: {
    chunkSizeWarningLimit: 3000, // 3000kB (3MB) limit set, so warnings won't stop the build
  }
})