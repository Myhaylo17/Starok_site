import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { ordersApi } from './server/ordersApi'

/**
 * Base path:
 *  - Vercel / Netlify (кореневий домен)  → "/"
 *  - GitHub Pages (https://<user>.github.io/Starok/) → "/Starok/"
 * Керується змінною VITE_BASE_PATH або режимом `--mode gh-pages`.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const base = env.VITE_BASE_PATH || (mode === 'gh-pages' ? '/Starok/' : '/')

  return {
    base,
    plugins: [react(), tailwindcss(), ordersApi()],
    server: { watch: { ignored: ['**/data/**'] } },
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 1200,
      // three.js та xlsx підвантажуються динамічно (import()) і не потрапляють у початковий бандл.
      // Стабільні вендорні чанки краще кешуються між релізами.
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react'
            if (/node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/.test(id)) return 'motion'
            return undefined
          },
        },
      },
    },
  }
})
