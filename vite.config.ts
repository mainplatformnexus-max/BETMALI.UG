import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
    port: 5000,
    allowedHosts: true,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/ug/v2": {
        target: "https://fx.banda.software",
        changeOrigin: true,
      },
      "/api/fortebet": {
        target: "https://www.fortebet.ug",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/fortebet/, "/api/web/v1/virtual-soccer"),
      },
      "/api/timing": {
        target: "https://zweb4ug.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/timing/, "/forteugvideo/api.php/timing"),
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
      manifest: {
        name: 'BETMALI',
        short_name: 'BETMALI',
        description: 'Best Sports Betting platform in Uganda',
        theme_color: '#ff6600',
        background_color: '#1a1c23',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'https://i.ibb.co/7tcfdj6S/pngwing-com.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'https://i.ibb.co/7tcfdj6S/pngwing-com.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true
      },
      devOptions: {
        enabled: true,
        type: 'module'
      }
    })
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
