import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import {pdfAssets} from './build/pdfAssets'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  return {
    base: env.VITE_APP_CONTEXT_PATH,
    server: {
      host: '0.0.0.0',
      port: 1239,
      proxy: { '/hr/hr-server-test': { target: 'http://127.0.0.1:38083', changeOrigin: true }, '/hr/rtc-proxy': { target: 'http://127.0.0.1:7880', ws: true, rewrite: path => path.replace(/^\/hr\/rtc-proxy(?=\/|$)/, '') } },
    },
    plugins: [vue(), pdfAssets()],
    resolve: {
      dedupe: ['vue', 'pdfjs-dist'],
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
