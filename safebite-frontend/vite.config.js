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
            // ✅ CACHE API CALLS (Product data, Library, etc.)
            urlPattern: ({ url }) => url.pathname.startsWith('/api') || url.href.includes('/api'),
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'safebite-api-cache',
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
        description: 'Scan food for toxins and allergens instantly.',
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