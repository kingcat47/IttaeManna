import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { fileURLToPath, URL } from 'node:url'
import { courseApi, createCourseCatalog } from './server/courseApi'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['DATA_GO_KR_'])
  const getCatalog = createCourseCatalog(env.DATA_GO_KR_SERVICE_KEY?.trim())

  return {
    plugins: [react(), courseApi(getCatalog)],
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
