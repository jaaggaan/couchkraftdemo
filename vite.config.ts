import react from '@vitejs/plugin-react'
import path from 'node:path'
import type { PluginOption } from 'vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(async ({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const plugins: PluginOption[] = [react()]
  // API middleware is dev-only; production uses `api/index.js` on Vercel.
  if (command === 'serve') {
    const { authApiPlugin } = await import('./server/auth-middleware.ts')
    plugins.push(authApiPlugin(env))
  }
  const root = path.resolve(import.meta.dirname ?? '.')
  const reactRoot = path.join(root, 'node_modules', 'react')
  const reactDomRoot = path.join(root, 'node_modules', 'react-dom')

  return {
    plugins,
    resolve: {
      alias: {
        '@shared': path.join(root, 'shared'),
        react: reactRoot,
        'react-dom': reactDomRoot,
        'react/jsx-runtime': path.join(reactRoot, 'jsx-runtime.js'),
        'react/jsx-dev-runtime': path.join(reactRoot, 'jsx-dev-runtime.js'),
      },
      dedupe: ['react', 'react-dom'],
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react/jsx-runtime'],
    },
  }
})
