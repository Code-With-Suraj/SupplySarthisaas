import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Replace any stale Workbox SW on existing mobile browsers & installed PWAs so they never serve broken/stale CSS
      selfDestroying: true,
      includeAssets: [
        'favicon.svg',
        'supplysarthi-logo.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
        'icons/apple-touch-icon.png',
      ],
      manifest: {
        name: 'SupplySarthi',
        short_name: 'SupplySarthi',
        description: 'Smart Orders. Better Distribution. Faster Collections.',
        theme_color: '#15803D',
        background_color: '#FFFFFF',
        display: 'standalone',
        orientation: 'any',
        start_url: '/auth/callback',
        scope: '/',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Never precache index.html so browsers always fetch the latest hashed JS/CSS manifest after deploys
        globPatterns: ['**/*.{js,css,svg,png,ico,woff2}'],
        globIgnores: ['**/index.html', 'index.html'],
        navigateFallback: null,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        // Automatically activate updated service workers so mobile browsers never get stuck on stale CSS/JS hashes
        skipWaiting: true,
        // Never cache private Supabase API / accounting data or return HTML for missing asset chunks
        navigateFallbackDenylist: [
          /^\/rest\/v1/,
          /^\/auth\/v1/,
          /^\/functions\/v1/,
          /^\/assets\//,
          /^\/sw\.js$/,
          /\.[^/?]+$/,
        ],
        runtimeCaching: [],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query', '@tanstack/react-table', 'zustand'],
          charts: ['recharts'],
          documents: ['jspdf', 'jspdf-autotable', 'exceljs'],
        },
      },
    },
  },
});
