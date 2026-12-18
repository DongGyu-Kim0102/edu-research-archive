import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// 개발용: `npm run dev` 할 때도 /api/* 서버 함수가 동작하도록 연결합니다.
// (배포 환경에서는 Vercel 이 api/ 폴더를 자동으로 서버 함수로 실행합니다.)
function localApi() {
  return {
    name: 'local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()
        const name = req.url.slice(5).split('?')[0].replace(/[^a-z0-9-]/gi, '')
        try {
          const mod = await server.ssrLoadModule(`/api/${name}.js`)
          await mod.default(req, res)
        } catch (error) {
          console.error(error)
          res.statusCode = 500
          res.end(JSON.stringify({ error: String(error.message || error) }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // .env.local 의 서버용 비밀 값(ANTHROPIC_API_KEY 등)을 개발 서버의 process.env 로만 읽어 옵니다.
  // VITE_ 로 시작하지 않는 값은 브라우저 코드에 절대 포함되지 않습니다.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  return {
    plugins: [react(), tailwindcss(), localApi()],
    build: { chunkSizeWarningLimit: 1500 },
  }
})
