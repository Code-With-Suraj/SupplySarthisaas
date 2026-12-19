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
      includeAssets: ['favicon.svg', 'supplysarthi-logo.png', 'icons/icon-192.svg', 'icons/icon-512.svg'],
      manifest: {
        name: 'SupplySarthi — B2B Distribution & Ordering',
        short_name: 'SupplySarthi',
        description: 'Smart Orders. Better Distribution. Faster Collections.',
        theme_color: '#15803D',
        background_color: '#F8FAFC',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        icons: [
          {
            src: '/icons/icon-192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
          {
            src: '/icons/icon-512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable',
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
