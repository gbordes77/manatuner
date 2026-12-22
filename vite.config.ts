import { sentryVitePlugin } from '@sentry/vite-plugin'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig, type PluginOption } from 'vite'
import { generateLibraryFeeds } from './scripts/generate-library-feeds.mjs'
import { generateSitemap } from './scripts/generate-sitemap.mjs'
import { articlesReferenceSeed } from './src/data/articlesReferenceSeed'
import { buildPrerenderRoutes } from './src/utils/prerenderLib'

/**
 * Sentry Vite plugin uploads source maps only when credentials are present.
 * Default local/Vercel builds: plugin omitted → no Sentry network, no map upload.
 * Enable with: SENTRY_AUTH_TOKEN + SENTRY_ORG + SENTRY_PROJECT (+ VITE_SENTRY_DSN for runtime).
 */
function maybeSentryPlugin(outDir: string): PluginOption[] {
  const token = process.env.SENTRY_AUTH_TOKEN
  const org = process.env.SENTRY_ORG
  const project = process.env.SENTRY_PROJECT
  if (!token || !org || !project) {
    return []
  }
  return [
    sentryVitePlugin({
      org,
      project,
      authToken: token,
      sourcemaps: {
        filesToDeleteAfterUpload: [resolve(outDir, '**/*.map')],
      },
      telemetry: false,
    }),
  ]
}

export default defineConfig(({ mode, command }) => {
  // Read the resolved output directory so CLI --outDir and CI use the same path.
  const sentryEnabled =
    command === 'build' &&
    Boolean(process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT)
  const sentryOutDir = process.env.PRERENDER_DIST || 'dist'
  return {
    define: {
      // Only a boolean reaches the browser. The Blob credential stays server-side.
      'import.meta.env.VITE_FEEDBACK_ENABLED': JSON.stringify(
        process.env.VERCEL_ENV === 'production'
          ? Boolean(process.env.BLOB_READ_WRITE_TOKEN)
          : !process.env.VERCEL && process.env.MANATUNER_FEEDBACK_PREVIEW === '1'
      ),
    },
    plugins: [
      react(),
      {
        name: 'manatuner-editorial-feeds',
        apply: 'build',
        writeBundle({ dir }) {
          if (!dir) throw new Error('Missing build directory for editorial feeds')
          generateLibraryFeeds(articlesReferenceSeed, dir)
          generateSitemap(
            articlesReferenceSeed,
            buildPrerenderRoutes(articlesReferenceSeed).routes,
            dir
          )
        },
      },
      ...(sentryEnabled
        ? [
            {
              name: 'manatuner-sentry-output',
              configResolved(config) {
                if (resolve(config.root, config.build.outDir) !== resolve(sentryOutDir))
                  throw new Error('Set PRERENDER_DIST to the Sentry build output directory')
              },
            },
            ...maybeSentryPlugin(sentryOutDir),
          ]
        : []),
    ],
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    build: {
      // 2026-04-17: bumped from 'es2015' to Vite 7's modern default.
      // Targets Baseline Widely Available (chrome107/edge107/firefox104/safari16)
      // — covers the browser footprint of MTG Arena/MTGO players. Smaller
      // bundles + native features instead of polyfills.
      target: 'baseline-widely-available',
      minify: 'esbuild',
      // CSS minified with lightningcss — more aggressive shorthand collapsing
      // and vendor-prefix stripping than esbuild's CSS minifier.
      cssMinify: 'lightningcss',
      // Source maps only when Sentry upload is configured (keeps public dist lean)
      outDir: sentryOutDir,
      sourcemap: sentryEnabled ? 'hidden' : false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              // T12: keep icons out of the eager MUI material chunk
              if (id.includes('@mui/icons-material')) {
                return 'vendor-mui-icons'
              }
              if (
                id.includes('@mui/material') ||
                id.includes('@emotion/react') ||
                id.includes('@emotion/styled')
              ) {
                return 'vendor-mui'
              }
              if (
                id.includes('react-dom') ||
                id.includes('react-router') ||
                id.includes('/react/')
              ) {
                return 'vendor-react'
              }
              if (id.includes('recharts')) {
                return 'vendor-charts'
              }
              if (
                id.includes('@reduxjs/toolkit') ||
                id.includes('react-redux') ||
                id.includes('redux')
              ) {
                return 'vendor-redux'
              }
            }
          },
        },
      },
      chunkSizeWarningLimit: 1000,
    },
    server: {
      port: 3000,
      host: true,
      https: false,
    },
    preview: {
      port: 4173,
      host: true,
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom', '@mui/material', 'recharts'],
    },
    // T14: drop console/debugger only in production builds (keep logs in dev)
    esbuild: {
      drop: mode === 'production' ? (['console', 'debugger'] as ('console' | 'debugger')[]) : [],
    },
    worker: {
      format: 'es',
    },
  }
})
