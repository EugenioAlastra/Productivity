import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'assets/favicon-48.png',
        'assets/apple-touch-icon.png',
        'assets/productivity-symbol.png',
        'assets/productivity-symbol-ui.png',
        'assets/productivity-wordmark.png'
      ],
      manifest: {
        name: 'Productivity',
        short_name: 'Productivity',
        description: 'Organizá tus objetivos y ejecutá tu día con claridad.',
        theme_color: '#11120f',
        background_color: '#f5f2ea',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/assets/pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/assets/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }
        ]
      },
      workbox: {
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}']
      }
    })
  ]
});
