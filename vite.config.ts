import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        // Stable vendor chunks: app updates no longer invalidate the cached
        // libraries, and no single chunk exceeds Vite's size warning.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('@supabase')) return 'vendor-supabase';
          if (id.includes('dexie')) return 'vendor-dexie';
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
          // The PDF library and its dependencies load only when exporting.
          if (/[\\/]node_modules[\\/](jspdf|fflate|html2canvas|dompurify|canvg|core-js|raf|rgbcolor|stackblur-canvas|svg-pathdata|performance-now|@babel)[\\/]/.test(id)) return undefined;
          return 'vendor';
        }
      }
    }
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Install icons are fetched by the browser when installing; only the
      // small icons used offline (favicon, notifications, UI) are precached.
      includeManifestIcons: false,
      includeAssets: [
        'assets/favicon-48-v3.png',
        'assets/apple-touch-icon-v3.png',
        'assets/pwa-192-v3.png',
        'assets/productivity-symbol-ui-v2.png'
      ],
      manifest: {
        name: 'Productivity',
        short_name: 'Productivity',
        description: 'Organizá tus objetivos y ejecutá tu día con claridad.',
        theme_color: '#11120f',
        background_color: '#f5f2ea',
        display: 'standalone',
        id: '/',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/assets/pwa-192-v3.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/assets/pwa-512-v3.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/assets/pwa-maskable-192-v3.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/assets/pwa-maskable-512-v3.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        importScripts: ['/push-sw.js'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/pwa-*512*.png', '**/pwa-maskable-*.png']
      }
    })
  ]
});
