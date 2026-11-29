import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { fileURLToPath, URL } from 'node:url'
import { demandApi } from './server/demandApi'
import { courseApi, createCourseCatalog } from './server/courseApi'

export default defineConfig(({ command, isPreview, mode }) => {
  const env = loadEnv(mode, process.cwd(), ['VITE_FIREBASE_', 'DATA_GO_KR_'])
  const getCatalog = createCourseCatalog(env.DATA_GO_KR_SERVICE_KEY?.trim())
  const useMockDemand = command === 'serve' && !isPreview && mode === 'mock'

  return {
    plugins: [react(), demandApi(env.VITE_FIREBASE_PROJECT_ID?.trim(), getCatalog, useMockDemand), courseApi(getCatalog)],
    server: {
      fs: {
        deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.bansanghoe/**'],
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@/styles/variables" as *;\n`,
        },
      },
    },
  }
})
