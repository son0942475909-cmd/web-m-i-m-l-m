import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {pageDocument, siteOrigin} from './server/pageMetadata.ts';
import {getRouteMetadata} from './src/services/routing.ts';
import {cameraAvifSource, cameraSource, views} from './src/components/public/tour/itinerary.ts';

const rootDir = import.meta.dirname;

export default defineConfig(({ mode }) => {
  const origin = siteOrigin(loadEnv(mode, rootDir, 'SITE_ORIGIN').SITE_ORIGIN);
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'public-page-metadata',
        transformIndexHtml: (html) => pageDocument(html, getRouteMetadata('public'), origin),
      },
      {
        name: 'early-tour-image',
        transformIndexHtml() {
          const first = cameraSource(views[0], false);
          return [{
            tag: 'script',
            injectTo: 'head-prepend',
            attrs: {
              async: true,
              src: '/first-view.js',
              'data-srcset': cameraAvifSource(views[0], false)!,
              'data-sizes': first.sizes!,
            },
          }];
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const rawAiStudioAssets = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(rawAiStudioAssets)) {
            fs.rmSync(rawAiStudioAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      // Firebase's realtime SDK only loads on a write or a verified session.
      sourcemap: false,
      chunkSizeWarningLimit: 500,
      rolldownOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('@firebase/firestore/') || id.includes('firebase/firestore/')) {
              // Keep Lite and realtime independent, and let Vite share their small common helpers.
              return undefined;
            }
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'vendor-react';
            }
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
