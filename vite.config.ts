import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolveFirebaseAuthOrigin } from './src/lib/firebaseAuthDomain'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const firebaseAuthOrigin = resolveFirebaseAuthOrigin(env.VITE_FIREBASE_AUTH_DOMAIN)
  const guideSlug = env.VITE_GUIDE_SLUG?.trim() || 'ff8'
  const firebaseConfigured = Boolean(
    /^[a-z0-9-]+$/.test(guideSlug) &&
      env.VITE_FIREBASE_API_KEY?.trim() &&
      firebaseAuthOrigin &&
      env.VITE_FIREBASE_PROJECT_ID?.trim() &&
      env.VITE_FIREBASE_APP_ID?.trim(),
  )
  const isDev = command === 'serve'

  const scriptSrc = [
    "'self'",
    ...(isDev ? ["'unsafe-inline'"] : []),
    ...(firebaseConfigured ? ['https://apis.google.com/js/api.js', 'https://apis.google.com/_/scs/'] : []),
  ].join(' ')
  const connectSrc = [
    "'self'",
    ...(isDev ? ['ws://localhost:*', 'ws://127.0.0.1:*'] : []),
    ...(firebaseConfigured
      ? [
          'https://identitytoolkit.googleapis.com',
          'https://securetoken.googleapis.com',
          'https://firestore.googleapis.com',
          'https://www.googleapis.com',
          firebaseAuthOrigin!,
        ]
      : []),
  ].join(' ')
  const frameSrc = firebaseConfigured
    ? `${firebaseAuthOrigin!} https://accounts.google.com`
    : "'none'"

  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    isDev ? "style-src 'self' 'unsafe-inline'" : "style-src 'self'",
    "font-src 'self'",
    "img-src 'self'",
    `connect-src ${connectSrc}`,
    `frame-src ${frameSrc}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  return {
    base: '/FFVIII-Guide/',
    plugins: [
      react(),
      {
        name: 'inject-csp',
        transformIndexHtml(html) {
          return html.replace('__CSP__', () => csp)
        },
      },
    ],
    build: {
      assetsInlineLimit: 0,
      rollupOptions: {
        output: {
          manualChunks(id) {
            const normalized = id.replace(/\\/g, '/')
            if (normalized.endsWith('/src/data/ff8_master.json')) return 'master-data'
            if (/node_modules\/(?:firebase|@firebase)\//.test(normalized)) return 'firebase'
            if (/node_modules\/(?:framer-motion|motion-dom|motion-utils)\//.test(normalized)) return 'motion'
            if (/node_modules\/(?:react|react-dom|scheduler)\//.test(normalized)) return 'vendor'
            return undefined
          },
        },
      },
    },
  }
})
